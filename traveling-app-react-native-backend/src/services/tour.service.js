const httpStatus = require('http-status');
const { Tour, Booking, Review } = require('../models');
const ApiError = require('../utils/ApiError');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const startOfDay = (value) => {
  const date = new Date(value);
  date.setUTCHours(0, 0, 0, 0);
  return date;
};
const endOfDay = (value) => {
  const date = startOfDay(value);
  date.setUTCDate(date.getUTCDate() + 1);
  return date;
};

const createTour = async (tourBody) => Tour.create(tourBody);

const enrichTours = async (documents) => {
  if (!documents.length) return [];
  const ids = documents.map((tour) => tour._id);
  const [booked, ratings] = await Promise.all([
    Booking.aggregate([
      { $match: { tourId: { $in: ids }, status: { $ne: 'cancelled' } } },
      { $group: { _id: { tourId: '$tourId', startDate: '$startDate' }, seats: { $sum: '$numberOfPeople' } } },
    ]),
    Review.aggregate([
      { $match: { targetType: 'tour', targetId: { $in: ids } } },
      { $group: { _id: '$targetId', rating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } },
    ]),
  ]);
  const bookedMap = new Map(
    booked.map((item) => [`${item._id.tourId}:${startOfDay(item._id.startDate).toISOString()}`, item.seats])
  );
  const ratingMap = new Map(ratings.map((item) => [String(item._id), item]));
  const now = new Date();
  return documents.map((document) => {
    const tour = document.toJSON ? document.toJSON() : { ...document };
    const tourId = String(tour.id || tour._id);
    const departures = (tour.departures || []).map((departure) => {
      const startDate = new Date(departure.startDate);
      const seats = bookedMap.get(`${tourId}:${startOfDay(startDate).toISOString()}`) || 0;
      return { ...departure, availableSeats: Math.max(0, departure.capacity - seats) };
    });
    const rating = ratingMap.get(tourId);
    const nextDeparture = departures.find(
      (departure) => new Date(departure.startDate) >= now && departure.availableSeats > 0
    );
    return {
      ...tour,
      departures,
      rating: rating ? Math.round(rating.rating * 10) / 10 : 0,
      reviewCount: rating ? rating.reviewCount : 0,
      nextDeparture: nextDeparture || null,
      isAvailable: Boolean(nextDeparture),
    };
  });
};

const buildQuery = (filter) => {
  const query = {};
  if (filter.query) {
    const regex = new RegExp(escapeRegex(filter.query), 'i');
    query.$or = [{ name: regex }, { destination: regex }, { description: regex }];
  }
  if (filter.destination) query.destination = new RegExp(escapeRegex(filter.destination), 'i');
  if (filter.name) query.name = new RegExp(escapeRegex(filter.name), 'i');
  if (filter.category && filter.category !== 'all') query.category = filter.category;
  if (filter.minPrice !== undefined || filter.maxPrice !== undefined) {
    query.pricePerPerson = {};
    if (filter.minPrice !== undefined) query.pricePerPerson.$gte = Number(filter.minPrice);
    if (filter.maxPrice !== undefined) query.pricePerPerson.$lte = Number(filter.maxPrice);
  }
  if (filter.minDuration !== undefined || filter.maxDuration !== undefined) {
    query.durationDays = {};
    if (filter.minDuration !== undefined) query.durationDays.$gte = Number(filter.minDuration);
    if (filter.maxDuration !== undefined) query.durationDays.$lte = Number(filter.maxDuration);
  }
  if (filter.date) {
    query.departures = { $elemMatch: { startDate: { $gte: startOfDay(filter.date), $lt: endOfDay(filter.date) } } };
  }
  return query;
};

const searchTours = async (filter = {}, options = {}) => {
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(options.limit) || 10));
  const sortMap = {
    'pricePerPerson:asc': { pricePerPerson: 1 },
    'pricePerPerson:desc': { pricePerPerson: -1 },
    'rating:desc': null,
    'createdAt:desc': { createdAt: -1 },
  };
  const mongoSort = sortMap[options.sortBy] === undefined ? { createdAt: -1 } : sortMap[options.sortBy];
  let query = Tour.find(buildQuery(filter)).populate('hotels').limit(200);
  if (mongoSort) query = query.sort(mongoSort);
  let results = await enrichTours(await query.exec());
  if (filter.minRating !== undefined) results = results.filter((tour) => tour.rating >= Number(filter.minRating));
  if (filter.availableOnly === true || filter.availableOnly === 'true' || filter.date || filter.people) {
    const people = Math.max(1, Number(filter.people) || 1);
    results = results.filter((tour) => {
      const departures = filter.date
        ? tour.departures.filter(
            (departure) => startOfDay(departure.startDate).getTime() === startOfDay(filter.date).getTime()
          )
        : tour.departures.filter((departure) => new Date(departure.startDate) >= new Date());
      return departures.some((departure) => departure.availableSeats >= people);
    });
  }
  if (options.sortBy === 'rating:desc') results.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
  const totalResults = results.length;
  const offset = (page - 1) * limit;
  return {
    results: results.slice(offset, offset + limit),
    page,
    limit,
    totalPages: Math.ceil(totalResults / limit),
    totalResults,
  };
};

const queryTours = searchTours;

const getTourById = async (id) => {
  const tour = await Tour.findById(id).populate('hotels');
  if (!tour) return null;
  return (await enrichTours([tour]))[0];
};

const updateTourById = async (tourId, updateBody) => {
  const tour = await Tour.findById(tourId);
  if (!tour) throw new ApiError(httpStatus.NOT_FOUND, 'Tour not found');
  Object.assign(tour, updateBody);
  await tour.save();
  return getTourById(tourId);
};

const deleteTourById = async (tourId) => {
  const tour = await Tour.findById(tourId);
  if (!tour) throw new ApiError(httpStatus.NOT_FOUND, 'Tour not found');
  await tour.remove();
  return tour;
};

module.exports = { createTour, queryTours, getTourById, updateTourById, deleteTourById, searchTours, enrichTours };
