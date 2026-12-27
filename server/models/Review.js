const mongoose = require('mongoose');
const reviewSchema = new mongoose.Schema({
  alertId: { type: String, required: true, index: true },
  reviewerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  decision: { type: String, enum: ['Pending', 'Under Review', 'Needs More Evidence', 'Escalated', 'Dismissed'], required: true },
  reason: { type: String, required: true, trim: true },
  observations: { type: String, default: '' },
  evidenceReferences: { type: [String], default: [] }
}, { timestamps: true });
module.exports = mongoose.model('Review', reviewSchema);
