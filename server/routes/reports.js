const express = require('express');
const Alert = require('../models/Alert');
const auth = require('../middleware/auth');
const router = express.Router();
router.use(auth());

router.get('/summary', async (req, res, next) => {
  try {
    const alerts = await Alert.find();
    res.json({
      total: alerts.length,
      escalated: alerts.filter(a => a.status === 'Escalated').length,
      dismissed: alerts.filter(a => a.status === 'Dismissed').length,
      pending: alerts.filter(a => ['Pending', 'Under Review', 'Needs More Evidence'].includes(a.status)).length,
      byRegion: Object.entries(alerts.reduce((acc, a) => { acc[a.forestZone] = (acc[a.forestZone] || 0) + 1; return acc; }, {})).map(([name, value]) => ({ name, value })),
      byMonth: Object.entries(alerts.reduce((acc, a) => { const key = a.detectionDate.toISOString().slice(0, 7); acc[key] = (acc[key] || 0) + 1; return acc; }, {})).sort().map(([name, value]) => ({ name, value })),
      byPriority: ['High', 'Medium', 'Low'].map(name => ({ name, value: alerts.filter(a => a.priority === name).length }))
    });
  } catch (error) { next(error); }
});

router.get('/export', async (req, res, next) => {
  try {
    const alerts = await Alert.find();
    const rows = ['Alert ID,Forest Zone,Detection Date,Affected Area,Change %,Confidence,Priority,Status,Synthetic',
      ...alerts.map(a => [a.alertId, `"${a.forestZone}"`, a.detectionDate.toISOString().slice(0, 10), a.affectedArea, a.changePercentage, a.confidence, a.priority, a.status, 'Yes'].join(','))];
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=forestwatch-alerts.csv');
    res.send(rows.join('\n'));
  } catch (error) { next(error); }
});

module.exports = router;
