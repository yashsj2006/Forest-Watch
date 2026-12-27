const mongoose = require('mongoose');
const auditSchema = new mongoose.Schema({
  alertId: { type: String, required: true, index: true },
  reviewerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true },
  previousStatus: { type: String, required: true },
  newStatus: { type: String, required: true },
  reason: { type: String, required: true },
  reviewerNotes: { type: String, default: '' }
}, { timestamps: true });
module.exports = mongoose.model('AuditLog', auditSchema);
