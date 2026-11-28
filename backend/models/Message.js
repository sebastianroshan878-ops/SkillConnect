const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking'
    },
    content: {
      type: String,
      default: '',
      trim: true
    },
    messageType: {
      type: String,
      enum: ['text', 'audio', 'image', 'document', 'quotation'],
      default: 'text'
    },
    audioUrl: {
      type: String,
      default: ''
    },
    audioDuration: {
      type: Number,
      default: 0
    },
    quotation: {
      visitCharge: { type: Number, default: 0 },
      labourCost: { type: Number, default: 0 },
      materialCost: { type: Number, default: 0 },
      totalAmount: { type: Number, default: 0 },
      notes: { type: String, trim: true },
      status: {
        type: String,
        enum: ['pending', 'accepted', 'rejected'],
        default: 'pending'
      },
      respondedAt: { type: Date }
    },
    attachments: [
      {
        url: { type: String },
        filename: { type: String },
        fileType: { type: String }
      }
    ],
    read: {
      type: Boolean,
      default: false
    },
    flaggedForReview: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

messageSchema.index({ sender: 1, recipient: 1, createdAt: 1 });
messageSchema.index({ recipient: 1, read: 1 });
messageSchema.index({ booking: 1, createdAt: 1 });

module.exports = mongoose.model('Message', messageSchema);
