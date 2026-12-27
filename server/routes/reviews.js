const express = require('express');
const { body, validationResult } = require('express-validator');
const Alert = require('../models/Alert');
const Review = require('../models/Review');
const AuditLog = require('../models/AuditLog');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth());

router.post('/', [
  body('alertId').trim().notEmpty(),
  body('decision').isIn(['Pending', 'Under Review', 'Needs More Evidence', 'Escalated', 'Dismissed']),
  body('reason').trim().notEmpty()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ message: 'Decision reason is required', errors: errors.array() });
    const alert = await Alert.findOne({ alertId: req.body.alertId });
    if (!alert) return res.status(404).json({ message: 'Alert not found' });
    if (['Escalated', 'Dismissed'].includes(req.body.decision) && !req.body.reason.trim()) {
      return res.status(400).json({ message: `A reason is required for ${req.body.decision.toLowerCase()} alerts` });
    }
    const previousStatus = alert.status;
    alert.status = req.body.decision;
    alert.observations = req.body.observations || alert.observations;
    await alert.save();
    const review = await Review.create({
      alertId: alert.alertId,
      reviewerId: req.user._id,
      decision: req.body.decision,
      reason: req.body.reason,
      observations: req.body.observations || '',
      evidenceReferences: req.body.evidenceReferences || []
    });
    await AuditLog.create({
      alertId: alert.alertId,
      reviewerId: req.user._id,
      action: req.body.decision === 'Dismissed' ? 'Dismissed false-positive candidate' : `Changed status to ${req.body.decision}`,
      previousStatus,
      newStatus: req.body.decision,
      reason: req.body.reason,
      reviewerNotes: req.body.observations || ''
    });
    res.status(201).json({ alert, review });
  } catch (error) { next(error); }
});

router.get('/:alertId', async (req, res, next) => {
  try {
    const reviews = await Review.find({ alertId: req.params.alertId }).populate('reviewerId', 'name role').sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) { next(error); }
});

module.exports = router;
