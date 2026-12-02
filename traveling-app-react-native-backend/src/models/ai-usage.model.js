const mongoose = require('mongoose');

const aiUsageSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    mode: { type: String, enum: ['gemini', 'catalog'], required: true },
    success: { type: Boolean, required: true },
    durationMs: { type: Number, required: true, min: 0 },
    estimatedInputTokens: { type: Number, required: true, min: 0 },
    estimatedOutputTokens: { type: Number, required: true, min: 0 },
    estimatedCostUsd: { type: Number, default: 0, min: 0 },
    errorCode: String,
  },
  { timestamps: true }
);

aiUsageSchema.index({ createdAt: -1 });
module.exports = mongoose.model('AiUsage', aiUsageSchema);
