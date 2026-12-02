const httpStatus = require('http-status');
const { Booking, User, Tour, Hotel, Service } = require('../models');
const ApiError = require('../utils/ApiError');
const notificationService = require('./notification.service');
const emailService = require('./email.service');

const calculateBookingTotal = async (bookingBody) => {
  const serviceIds = [...new Set(bookingBody.services || [])];
  const [tour, hotel, services] = await Promise.all([
    Tour.findById(bookingBody.tourId),
    bookingBody.hotelId ? Hotel.findById(bookingBody.hotelId) : null,
    serviceIds.length ? Service.find({ _id: { $in: serviceIds } }) : [],
  ]);

  if (!tour) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Tour not found');
  }
  if (bookingBody.hotelId && !hotel) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Hotel not found');
  }
  if (services.length !== serviceIds.length) {
    throw new ApiError(httpStatus.NOT_FOUND, 'One or more services not found');
  }

  const startDate = new Date(bookingBody.startDate);
  let endDate = bookingBody.endDate ? new Date(bookingBody.endDate) : null;
  let departureId;
  if (tour.departures && tour.departures.length) {
    const departure = tour.departures.find(
      (item) => new Date(item.startDate).toISOString().slice(0, 10) === startDate.toISOString().slice(0, 10)
    );
    if (!departure) throw new ApiError(httpStatus.BAD_REQUEST, 'Ngày khởi hành không thuộc lịch đang mở của tour');
    const reserved = await Booking.aggregate([
      {
        $match: {
          tourId: tour._id,
          status: { $ne: 'cancelled' },
          startDate: {
            $gte: new Date(`${startDate.toISOString().slice(0, 10)}T00:00:00.000Z`),
            $lt: new Date(`${startDate.toISOString().slice(0, 10)}T23:59:59.999Z`),
          },
        },
      },
      { $group: { _id: null, seats: { $sum: '$numberOfPeople' } } },
    ]);
    const availableSeats = departure.capacity - (reserved[0]?.seats || 0);
    if (availableSeats < bookingBody.numberOfPeople) {
      throw new ApiError(httpStatus.CONFLICT, `Đợt khởi hành chỉ còn ${Math.max(0, availableSeats)} chỗ`);
    }
    endDate = new Date(departure.endDate);
    departureId = departure._id;
  }
  if (!endDate || Number.isNaN(endDate.getTime()) || endDate < startDate) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Ngày kết thúc không hợp lệ');
  }
  const nights = hotel ? Math.max(1, Math.ceil((endDate - startDate) / (24 * 60 * 60 * 1000))) : 0;
  const servicesTotal = services.reduce((total, service) => total + service.price, 0);
  const totalPrice =
    tour.pricePerPerson * bookingBody.numberOfPeople + (hotel ? hotel.pricePerNight * nights : 0) + servicesTotal;

  return { totalPrice, nights, endDate, departureId };
};

/**
 * Create a booking
 * @param {ObjectId} userId
 * @param {Object} bookingBody
 * @returns {Promise<Booking>}
 */
const createBooking = async (userId, bookingBody) => {
  const { totalPrice, endDate, departureId } = await calculateBookingTotal(bookingBody);
  const booking = await Booking.create({
    ...bookingBody,
    userId,
    totalPrice,
    endDate,
    departureId,
    status: 'pending',
    paymentStatus: 'unpaid',
    statusHistory: [{ status: 'pending', changedBy: userId, note: 'Đơn đặt tour được tạo' }],
  });
  const populatedBooking = await booking.populate(['userId', 'tourId', 'hotelId', 'services']);

  // Send notification to user about successful booking creation
  try {
    await notificationService.createBookingNotification(
      userId,
      {
        bookingId: populatedBooking._id,
        tourName: populatedBooking.tourId?.name || 'Tour của bạn',
      },
      'created'
    );
  } catch (error) {
    console.error('Error sending booking creation notification:', error);
  }

  // Send confirmation email (non-blocking for booking)
  try {
    const user = populatedBooking.userId;
    const tour = populatedBooking.tourId;
    const hotel = populatedBooking.hotelId;
    await emailService.sendBookingConfirmationEmail(user.email, {
      userName: user.name,
      bookingId: populatedBooking._id.toString(),
      tourName: tour?.name || 'Tour',
      startDate: populatedBooking.startDate ? new Date(populatedBooking.startDate).toLocaleDateString('vi-VN') : '',
      numberOfPeople: populatedBooking.numberOfPeople,
      hotelName: hotel?.name || '',
      totalPrice: populatedBooking.totalPrice,
      status: populatedBooking.status,
      paymentStatus: populatedBooking.paymentStatus,
    });
  } catch (error) {
    console.error('Error sending booking confirmation email:', error);
  }

  return populatedBooking;
};

/**
 * Query for bookings
 * @param {Object} filter - Mongo filter
 * @param {Object} options - Query options
 * @param {string} [options.sortBy] - Sort option in the format: sortField:(desc|asc)
 * @param {number} [options.limit] - Maximum number of results per page (default = 10)
 * @param {number} [options.page] - Current page (default = 1)
 * @returns {Promise<QueryResult>}
 */
const queryBookings = async (filter, options) => {
  // Extract and remove search from filter
  const { search, ...restFilter } = filter;

  // If search exists, find matching users and tours first
  if (search) {
    // Search in User collection
    const users = await User.find({
      $or: [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ],
    }).select('_id');

    // Search in Tour collection
    const tours = await Tour.find({
      name: { $regex: search, $options: 'i' },
    }).select('_id');

    // Add userId and tourId to filter with $or
    const userIds = users.map((u) => u._id);
    const tourIds = tours.map((t) => t._id);

    if (userIds.length > 0 || tourIds.length > 0) {
      restFilter.$or = [];
      if (userIds.length > 0) {
        restFilter.$or.push({ userId: { $in: userIds } });
      }
      if (tourIds.length > 0) {
        restFilter.$or.push({ tourId: { $in: tourIds } });
      }
    } else {
      // No matching users or tours, return empty result
      return {
        results: [],
        page: options.page || 1,
        limit: options.limit || 10,
        totalPages: 0,
        totalResults: 0,
      };
    }
  }

  const bookings = await Booking.paginate(restFilter, {
    ...options,
    populate: 'userId,tourId,hotelId,services',
  });
  return bookings;
};

/**
 * Get booking by id
 * @param {ObjectId} id
 * @returns {Promise<Booking>}
 */
const getBookingById = async (id) => {
  return Booking.findById(id).populate(['userId', 'tourId', 'hotelId', 'services']);
};

/**
 * Update booking by id
 * @param {ObjectId} bookingId
 * @param {Object} updateBody
 * @returns {Promise<Booking>}
 */
const updateBookingById = async (bookingId, updateBody, changedBy) => {
  const booking = await getBookingById(bookingId);
  if (!booking) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Booking not found');
  }

  const oldStatus = booking.status;
  const { statusNote, ...changes } = updateBody;
  Object.assign(booking, changes);
  if (changes.status && changes.status !== oldStatus) {
    booking.statusHistory.push({ status: changes.status, changedBy, note: statusNote });
  }
  await booking.save();

  // Send notification if status changed to cancelled by admin
  if (oldStatus !== 'cancelled' && updateBody.status === 'cancelled') {
    try {
      await notificationService.createBookingNotification(
        booking.userId._id || booking.userId,
        {
          bookingId: booking._id,
          tourName: booking.tourId?.name || 'Tour của bạn',
        },
        'cancelled'
      );
    } catch (error) {
      console.error('Error sending cancellation notification:', error);
    }
  }

  return booking;
};

/**
 * Delete booking by id
 * @param {ObjectId} bookingId
 * @returns {Promise<Booking>}
 */
const deleteBookingById = async (bookingId) => {
  const booking = await getBookingById(bookingId);
  if (!booking) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Booking not found');
  }
  await booking.remove();
  return booking;
};

/**
 * Cancel booking
 * @param {ObjectId} bookingId
 * @param {ObjectId} userId
 * @param {string} userRole - Role of the user making the request
 * @returns {Promise<Booking>}
 */
const cancelBooking = async (bookingId, userId, userRole) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Booking not found');
  }

  console.log('🔍 Cancel booking debug:');
  console.log('  - bookingId:', bookingId);
  console.log('  - userId:', userId);
  console.log('  - userRole:', userRole);
  console.log('  - booking.userId:', booking.userId.toString());
  console.log('  - Match:', booking.userId.toString() === userId.toString());

  // Admin can cancel any booking, user can only cancel their own
  if (userRole !== 'admin' && booking.userId.toString() !== userId.toString()) {
    throw new ApiError(httpStatus.FORBIDDEN, 'You can only cancel your own bookings');
  }

  if (booking.status === 'cancelled' || booking.status === 'completed') {
    throw new ApiError(httpStatus.BAD_REQUEST, `Cannot cancel a ${booking.status} booking`);
  }

  booking.status = 'cancelled';
  booking.statusHistory.push({
    status: 'cancelled',
    changedBy: userId,
    note: userRole === 'admin' ? 'Quản trị viên hủy đơn' : 'Khách hàng hủy đơn',
  });
  await booking.save();

  // Send notification to user about booking cancellation
  try {
    const populatedBooking = await booking.populate(['userId', 'tourId']);
    await notificationService.createBookingNotification(
      booking.userId,
      {
        bookingId: booking._id,
        tourName: populatedBooking.tourId?.name || 'Tour của bạn',
        cancelledBy: userRole === 'admin' ? 'admin' : 'user',
      },
      'cancelled'
    );
  } catch (error) {
    console.error('Error sending booking cancellation notification:', error);
  }

  return booking;
};

/**
 * Confirm booking
 * @param {ObjectId} bookingId
 * @returns {Promise<Booking>}
 */
const confirmBooking = async (bookingId, changedBy) => {
  const booking = await getBookingById(bookingId);
  if (!booking) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Booking not found');
  }
  if (booking.status !== 'pending') {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Only pending bookings can be confirmed');
  }
  booking.status = 'confirmed';
  booking.statusHistory.push({ status: 'confirmed', changedBy, note: 'Đơn đã được xác nhận' });
  await booking.save();

  // Send notification to user
  try {
    await notificationService.createBookingNotification(
      booking.userId._id || booking.userId,
      {
        bookingId: booking._id,
        tourName: booking.tourId?.name || 'Tour của bạn',
      },
      'confirmed'
    );
  } catch (error) {
    console.error('Error sending confirmation notification:', error);
    // Don't fail the booking confirmation if notification fails
  }

  // Send confirmation email
  try {
    const user = booking.userId;
    const tour = booking.tourId;
    await emailService.sendBookingStatusUpdateEmail(
      user.email,
      {
        userName: user.name,
        bookingId: booking._id.toString(),
        tourName: tour?.name || 'Tour',
        startDate: booking.startDate ? new Date(booking.startDate).toLocaleDateString('vi-VN') : '',
        numberOfPeople: booking.numberOfPeople,
      },
      'confirmed'
    );
  } catch (err) {
    console.error('Error sending confirmation email:', err);
  }

  return booking;
};

module.exports = {
  createBooking,
  queryBookings,
  getBookingById,
  updateBookingById,
  deleteBookingById,
  cancelBooking,
  confirmBooking,
};
