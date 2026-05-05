const express = require('express');
const router = express.Router();
const WellnessLog = require('../models/WellnessLog');
const auth = require('../middleware/auth');

const todayStr = () => new Date().toISOString().split('T')[0];

router.get('/', auth, async (req, res) => {
  try {
    const date = req.query.date || todayStr();
    let log = await WellnessLog.findOne({ userId: req.userId, date });
    if (!log) log = { date, mood: null, diaryEntry: '', mindfulnessCompleted: [], sleepHours: 0 };
    res.json(log);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/checkin', auth, async (req, res) => {
  try {
    const { mood, diaryEntry, mindfulnessCompleted, sleepHours, date } = req.body;
    const d = date || todayStr();
    const log = await WellnessLog.findOneAndUpdate(
      { userId: req.userId, date: d },
      { $set: { mood, diaryEntry, mindfulnessCompleted, sleepHours } },
      { new: true, upsert: true }
    );
    res.json(log);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
