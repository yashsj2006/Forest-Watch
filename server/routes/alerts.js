const express = require('express');
const Alert = require('../models/Alert');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth());

router.get('/statistics', async (req, res, next) => {
  try {
    const [total, pending, high, escalated, dismissed] = await Promise.all([
      Alert.countDocuments(),
      Alert.countDocuments({ status: { $in: ['Pending', 'Under Review', 'Needs More Evidence'] } }),
      Alert.countDocuments({ priority: 'High' }),
      Alert.countDocuments({ status: 'Escalated' }),
      Alert.countDocuments({ status: 'Dismissed' })
    ]);
    const recent = await Alert.find().sort({ detectionDate: -1 }).limit(5);
    const priority = await Alert.aggregate([{ $group: { _id: '$priority', value: { $sum: 1 } } }]);
    const status = await Alert.aggregate([{ $group: { _id: '$status', value: { $sum: 1 } } }]);
    const regions = await Alert.aggregate([
      { $group: { _id: '$forestZone', value: { $sum: '$affectedArea' } } },
      { $sort: { value: -1 } }
    ]);
    res.json({
      stats: { total, pending, high, escalated, dismissed },
      recent,
      priority: priority.map(x => ({ name: x._id, value: x.value })),
      status: status.map(x => ({ name: x._id, value: x.value })),
      regions: regions.map(x => ({ name: x._id, value: Math.round(x.value * 10) / 10 }))
    });
  } catch (error) { next(error); }
});

router.get('/', async (req, res, next) => {
  try {
    const { search, priority, status, date, sort = 'detectionDate', page = 1, limit = 10 } = req.query;
    const query = {};
    if (search) query.alertId = { $regex: search, $options: 'i' };
    if (priority) query.priority = priority;
    if (status) query.status = status;
    if (date) {
      const start = new Date(date); start.setHours(0, 0, 0, 0);
      const end = new Date(date); end.setHours(23, 59, 59, 999);
      query.detectionDate = { $gte: start, $lte: end };
    }
    const sortOption = sort === 'alertId' ? { alertId: 1 } : { detectionDate: sort === 'oldest' ? 1 : -1 };
    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      Alert.find(query).sort(sortOption).skip(skip).limit(Number(limit)),
      Alert.countDocuments(query)
    ]);
    res.json({ items, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const alert = await Alert.findOne({ alertId: req.params.id });
    if (!alert) return res.status(404).json({ message: 'Alert not found' });
    res.json(alert);
  } catch (error) { next(error); }
});

router.post('/', auth('admin'), async (req, res, next) => {
  try { res.status(201).json(await Alert.create(req.body)); }
  catch (error) { next(error); }
});

router.put('/:id', auth('admin'), async (req, res, next) => {
  try {
    const alert = await Alert.findOneAndUpdate({ alertId: req.params.id }, req.body, { new: true, runValidators: true });
    if (!alert) return res.status(404).json({ message: 'Alert not found' });
    res.json(alert);
  } catch (error) { next(error); }
});

module.exports = router;
