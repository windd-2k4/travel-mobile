const mongoose = require('mongoose');
const { toJSON } = require('./plugins');

const chatMessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, maxlength: 8000 },
    tourIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Tour' }],
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const conversationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    messages: [chatMessageSchema],
  },
  { timestamps: true }
);

conversationSchema.plugin(toJSON);
module.exports = mongoose.model('ChatConversation', conversationSchema);
