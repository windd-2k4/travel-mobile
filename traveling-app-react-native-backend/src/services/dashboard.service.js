const { Booking, User, Tour, Hotel, Service, Review } = require('../models');

// Money is attributed to booking creation date, not a payment date (not stored yet).
const overview = async (period = '30', now = new Date()) => {
  const since = period === 'all' ? null : new Date(now.getTime() - Number(period) * 86400000);
  const filter = { createdAt: { ...(since ? { $gte: since } : {}), $lte: now } };
  const local = new Date(now.getTime() + 7 * 3600000);
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - 5 + index, 1));
    return { key: date.toISOString().slice(0, 7), label: `T${date.getUTCMonth() + 1}`, booked: 0, paid: 0 };
  });
  // Include both partial boundary days in the rolling window, in Vietnam time.
  const dayKey = (date) => new Date(date.getTime() + 7 * 3600000).toISOString().slice(0, 10);
  const trendKeys = since
    ? Array.from({ length: Math.round((Date.parse(dayKey(now)) - Date.parse(dayKey(since))) / 86400000) + 1 }, (_, index) =>
        new Date(Date.parse(dayKey(since)) + index * 86400000).toISOString().slice(0, 10)
      )
    : months.map((month) => month.key);
  const isActive = { $ne: ['$status', 'cancelled'] };
  const isPaid = { $and: [isActive, { $eq: ['$paymentStatus', 'paid'] }] };
  const [aggregation, recent, upcoming, users, tours, hotels, services, reviews] = await Promise.all([
    Booking.aggregate([
      { $match: filter },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                bookings: { $sum: 1 },
                booked: { $sum: { $cond: [isActive, '$totalPrice', 0] } },
                paid: { $sum: { $cond: [isPaid, '$totalPrice', 0] } },
                travelers: { $sum: { $cond: [isActive, '$numberOfPeople', 0] } },
              },
            },
          ],
          statuses: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          bookingTrend: [
            {
              $group: {
                _id: {
                  $dateToString: {
                    format: since ? '%Y-%m-%d' : '%Y-%m',
                    date: '$createdAt',
                    timezone: 'Asia/Ho_Chi_Minh',
                  },
                },
                count: { $sum: 1 },
              },
            },
          ],
          monthly: [
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'Asia/Ho_Chi_Minh' } },
                booked: { $sum: { $cond: [isActive, '$totalPrice', 0] } },
                paid: { $sum: { $cond: [isPaid, '$totalPrice', 0] } },
              },
            },
          ],
          popular: [
            { $match: { status: { $ne: 'cancelled' } } },
            { $group: { _id: '$tourId', bookings: { $sum: 1 }, travelers: { $sum: '$numberOfPeople' } } },
            { $sort: { bookings: -1, _id: 1 } },
            { $limit: 3 },
            { $lookup: { from: 'tours', localField: '_id', foreignField: '_id', as: 'tour' } },
            { $unwind: '$tour' },
            {
              $project: {
                _id: 0,
                id: '$_id',
                bookings: 1,
                travelers: 1,
                name: '$tour.name',
                destination: '$tour.destination',
                image: { $arrayElemAt: ['$tour.images', 0] },
              },
            },
          ],
        },
      },
    ]),
    Booking.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(5)
      .populate('userId', 'name email')
      .populate('tourId', 'name destination')
      .lean(),
    Booking.find({ status: 'confirmed', startDate: { $gte: now } })
      .sort({ startDate: 1 })
      .limit(3)
      .populate('tourId', 'name destination')
      .lean(),
    User.countDocuments(),
    Tour.countDocuments(),
    Hotel.countDocuments(),
    Service.countDocuments(),
    Review.aggregate([{ $group: { _id: null, count: { $sum: 1 }, rating: { $avg: '$rating' } } }]),
  ]);
  const result = aggregation[0];
  const summary = result.summary[0] || { bookings: 0, booked: 0, paid: 0, travelers: 0 };
  const serialize = (booking) => ({
    id: String(booking._id),
    customer: booking.userId ? booking.userId.name : 'Khách hàng đã xóa',
    email: booking.userId ? booking.userId.email : '',
    tour: booking.tourId ? booking.tourId.name : 'Tour đã xóa',
    destination: booking.tourId ? booking.tourId.destination : '',
    startDate: booking.startDate,
    numberOfPeople: booking.numberOfPeople,
    totalPrice: booking.totalPrice,
    status: booking.status,
    paymentStatus: booking.paymentStatus,
  });
  return {
    period,
    updatedAt: now,
    since,
    summary: { bookings: summary.bookings, booked: summary.booked, paid: summary.paid, travelers: summary.travelers },
    catalog: {
      users,
      tours,
      hotels,
      services,
      reviews: reviews[0] ? reviews[0].count : 0,
      rating: reviews[0] ? reviews[0].rating : 0,
    },
    statuses: ['pending', 'confirmed', 'completed', 'cancelled'].map((status) => ({
      status,
      count: (result.statuses.find((entry) => entry._id === status) || {}).count || 0,
    })),
    monthly: months.map((month) => ({ ...month, ...(result.monthly.find((entry) => entry._id === month.key) || {}) })),
    bookingTrend: trendKeys.map((key) => ({
      key,
      label: since ? `${key.slice(8, 10)}/${key.slice(5, 7)}` : `T${Number(key.slice(5, 7))}/${key.slice(2, 4)}`,
      count: (result.bookingTrend.find((entry) => entry._id === key) || {}).count || 0,
    })),
    trendScope: since ? 'Theo ngày tạo đơn · gồm cả đơn hủy' : '6 tháng gần nhất · gồm cả đơn hủy',
    popular: result.popular,
    recent: recent.map(serialize),
    upcoming: upcoming.map(serialize),
    pendingAllTime: await Booking.countDocuments({ status: 'pending' }),
  };
};

module.exports = { overview };
