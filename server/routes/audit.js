const express = require('express');
const AuditLog = require('../models/AuditLog');
const auth = require('../middleware/auth');
const router = express.Router();

router.get('/:alertId', auth(), async (req, res, next) => {
  try {
    const logs = await AuditLog.find({ alertId: req.params.alertId }).populate('reviewerId', 'name role').sort({ createdAt: 1 });
    res.json(logs);
  } catch (error) { next(error); }
});

module.exports = router;
