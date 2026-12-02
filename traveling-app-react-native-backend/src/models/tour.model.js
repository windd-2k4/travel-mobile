const mongoose = require('mongoose');
const { toJSON, paginate } = require('./plugins');

const itinerarySchema = new mongoose.Schema({
  day: Number,
  activities: [String],
});

const departureSchema = new mongoose.Schema(
  {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    capacity: { type: Number, required: true, min: 1, default: 20 },
  },
  { _id: true }
);

const tourSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: String,
    destination: { type: String, required: true },
    duration: String,
    durationDays: { type: Number, min: 1 },
    category: {
      type: String,
      enum: ['beach', 'mountain', 'heritage', 'city', 'adventure', 'family', 'other'],
      default: 'other',
    },
    pricePerPerson: { type: Number, required: true },
    itinerary: [itinerarySchema],
    images: [String],
    includedServices: [String],
    hotels: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Hotel' }],
    departures: [departureSchema],
  },
  { timestamps: true }
);

// add plugin that converts mongoose to json
tourSchema.plugin(toJSON);
tourSchema.plugin(paginate);
tourSchema.index({ destination: 1, pricePerPerson: 1, category: 1 });
tourSchema.index({ 'departures.startDate': 1 });

module.exports = mongoose.model('Tour', tourSchema);
