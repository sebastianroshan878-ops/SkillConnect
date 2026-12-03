const mongoose = require('mongoose');

/**
 * Persistent binary file storage in MongoDB for serverless environments (e.g., Vercel)
 * where local filesystem directories like /tmp are ephemeral.
 */
const storedFileSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    originalName: {
      type: String,
      default: ''
    },
    mimeType: {
      type: String,
      default: 'application/octet-stream'
    },
    size: {
      type: Number,
      default: 0
    },
    data: {
      type: Buffer,
      required: true
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true
    },
    category: {
      type: String,
      default: 'general'
    },
    isPrivate: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('StoredFile', storedFileSchema);
