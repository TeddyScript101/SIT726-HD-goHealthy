const express = require('express');
const router = express.Router();
const FoodLog = require('../models/FoodLog');
const auth = require('../middleware/auth');

const todayStr = () => new Date().toISOString().split('T')[0];

router.get('/', auth, async (req, res) => {
  try {
    const date = req.query.date || todayStr();
    let log = await FoodLog.findOne({ userId: req.userId, date });
    if (!log) log = { userId: req.userId, date, breakfast: [], lunch: [], dinner: [], snacks: [] };
    res.json(log);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/add', auth, async (req, res) => {
  try {
    const { meal, item, date } = req.body;
    const d = date || todayStr();
    let log = await FoodLog.findOne({ userId: req.userId, date: d });
    if (!log) log = new FoodLog({ userId: req.userId, date: d, breakfast: [], lunch: [], dinner: [], snacks: [] });

    log[meal].push(item);
    await log.save();
    res.json(log);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/remove', auth, async (req, res) => {
  try {
    const { meal, itemId, date } = req.body;
    const d = date || todayStr();
    const log = await FoodLog.findOne({ userId: req.userId, date: d });
    if (!log) return res.status(404).json({ message: 'Log not found' });

    log[meal] = log[meal].filter((item) => item._id.toString() !== itemId);
    await log.save();
    res.json(log);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
