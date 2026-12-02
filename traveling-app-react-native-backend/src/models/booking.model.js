const mongoose = require('mongoose');
const { toJSON, paginate } = require('./plugins');

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ['pending', 'confirmed', 'cancelled', 'completed'], required: true },
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: String,
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tourId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tour', required: true },
    departureId: { type: mongoose.Schema.Types.ObjectId },
    hotelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel' },
    services: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],
    numberOfPeople: { type: Number, required: true },
    contactName: { type: String, trim: true },
    contactEmail: { type: String, trim: true, lowercase: true },
    contactPhone: { type: String, trim: true },
    notes: { type: String, trim: true, maxlength: 1000 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    totalPrice: { type: Number, required: true },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'completed'],
      default: 'pending',
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid', 'refunded'],
      default: 'unpaid',
    },
    statusHistory: [statusHistorySchema],
  },
  { timestamps: true }
);

// add plugin that converts mongoose to json
bookingSchema.plugin(toJSON);
bookingSchema.plugin(paginate);

module.exports = mongoose.model('Booking', bookingSchema);
