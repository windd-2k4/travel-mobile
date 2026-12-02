const Joi = require('joi');
const { objectId } = require('./custom.validation');

const departure = Joi.object().keys({
  id: Joi.string().custom(objectId),
  _id: Joi.string().custom(objectId),
  startDate: Joi.date().required(),
  endDate: Joi.date().greater(Joi.ref('startDate')).required(),
  capacity: Joi.number().integer().min(1).max(1000).required(),
});
const category = Joi.string().valid('beach', 'mountain', 'heritage', 'city', 'adventure', 'family', 'other');
const discoveryQuery = {
  query: Joi.string().trim().max(100),
  destination: Joi.string().trim().max(100),
  category,
  minPrice: Joi.number().min(0),
  maxPrice: Joi.number().min(0),
  minDuration: Joi.number().integer().min(1),
  maxDuration: Joi.number().integer().min(1),
  minRating: Joi.number().min(0).max(5),
  date: Joi.date(),
  people: Joi.number().integer().min(1).max(100),
  availableOnly: Joi.boolean(),
  sortBy: Joi.string().valid('createdAt:desc', 'pricePerPerson:asc', 'pricePerPerson:desc', 'rating:desc'),
  limit: Joi.number().integer().min(1).max(100),
  page: Joi.number().integer().min(1),
};

const createTour = {
  body: Joi.object().keys({
    name: Joi.string().required(),
    description: Joi.string(),
    destination: Joi.string().required(),
    duration: Joi.string(),
    durationDays: Joi.number().integer().min(1),
    category,
    pricePerPerson: Joi.number().required().min(0),
    itinerary: Joi.array().items(
      Joi.object().keys({
        day: Joi.number().required(),
        activities: Joi.array().items(Joi.string()),
      })
    ),
    images: Joi.array().items(Joi.string()),
    includedServices: Joi.array().items(Joi.string()),
    hotels: Joi.array().items(Joi.string().custom(objectId)),
    departures: Joi.array().items(departure),
  }),
};

const getTours = {
  query: Joi.object().keys({
    name: Joi.string(),
    ...discoveryQuery,
  }),
};

const getTour = {
  params: Joi.object().keys({
    tourId: Joi.string().custom(objectId),
  }),
};

const updateTour = {
  params: Joi.object().keys({
    tourId: Joi.required().custom(objectId),
  }),
  body: Joi.object()
    .keys({
      name: Joi.string(),
      description: Joi.string(),
      destination: Joi.string(),
      duration: Joi.string(),
      durationDays: Joi.number().integer().min(1),
      category,
      pricePerPerson: Joi.number().min(0),
      itinerary: Joi.array().items(
        Joi.object().keys({
          day: Joi.number().required(),
          activities: Joi.array().items(Joi.string()),
        })
      ),
      images: Joi.array().items(Joi.string()),
      includedServices: Joi.array().items(Joi.string()),
      hotels: Joi.array().items(Joi.string().custom(objectId)),
      departures: Joi.array().items(departure),
    })
    .min(1),
};

const deleteTour = {
  params: Joi.object().keys({
    tourId: Joi.string().custom(objectId),
  }),
};

const searchTours = {
  query: Joi.object().keys(discoveryQuery),
};

module.exports = {
  createTour,
  getTours,
  getTour,
  updateTour,
  deleteTour,
  searchTours,
};
