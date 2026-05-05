const express = require('express');
const router = express.Router();
const WaterLog = require('../models/WaterLog');
const auth = require('../middleware/auth');

const todayStr = () => new Date().toISOString().split('T')[0];

router.get('/', auth, async (req, res) => {
  try {
    const date = req.query.date || todayStr();
    let log = await WaterLog.findOne({ userId: req.userId, date });
    if (!log) log = { date, totalMl: 0, events: [] };
    res.json(log);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/add', auth, async (req, res) => {
  try {
    const { amountMl, source, date } = req.body;
    const d = date || todayStr();
    let log = await WaterLog.findOne({ userId: req.userId, date: d });
    if (!log) log = new WaterLog({ userId: req.userId, date: d, totalMl: 0, events: [] });

    log.events.push({ amountMl, source: source || 'manual', timestamp: new Date() });
    log.totalMl += amountMl;
    await log.save();
    res.json(log);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/remove/:eventId', auth, async (req, res) => {
  try {
    const date = req.query.date || todayStr();
    const log = await WaterLog.findOne({ userId: req.userId, date });
    if (!log) return res.status(404).json({ message: 'Log not found' });

    const event = log.events.id(req.params.eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    log.totalMl = Math.max(0, log.totalMl - event.amountMl);
    event.deleteOne();
    await log.save();
    res.json(log);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
