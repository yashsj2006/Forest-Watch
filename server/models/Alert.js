const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  alertId: { type: String, required: true, unique: true, index: true },
  forestZone: { type: String, required: true },
  coordinates: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }
  },
  detectionDate: { type: Date, required: true },
  affectedArea: { type: Number, required: true, min: 0 },
  changePercentage: { type: Number, required: true, min: 0, max: 100 },
  confidence: { type: Number, required: true, min: 0, max: 100 },
  priorityScore: { type: Number, required: true, min: 0, max: 100 },
  priority: { type: String, enum: ['High', 'Medium', 'Low'], required: true },
  status: { type: String, enum: ['Pending', 'Under Review', 'Needs More Evidence', 'Escalated', 'Dismissed'], default: 'Pending' },
  beforeImage: { type: String, required: true },
  afterImage: { type: String, required: true },
  beforeDate: { type: Date, required: true },
  afterDate: { type: Date, required: true },
  imageMetadata: {
    quality: { type: String, enum: ['Good', 'Moderate', 'Poor'], default: 'Good' },
    cloudCover: { type: Number, default: 0 },
    source: { type: String, default: 'Synthetic demonstration imagery' }
  },
  factors: { type: [mongoose.Schema.Types.Mixed], default: [] },
  observations: { type: String, default: '' },
  isSynthetic: { type: Boolean, default: true }
}, { timestamps: true });
alertSchema.index({ coordinates: '2dsphere' });

module.exports = mongoose.model('Alert', alertSchema);
