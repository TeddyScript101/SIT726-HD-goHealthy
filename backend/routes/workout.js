const express = require('express');
const router = express.Router();
const WorkoutLog = require('../models/WorkoutLog');
const auth = require('../middleware/auth');

const todayStr = () => new Date().toISOString().split('T')[0];

router.get('/', auth, async (req, res) => {
  try {
    const date = req.query.date || todayStr();
    let log = await WorkoutLog.findOne({ userId: req.userId, date });
    if (!log) log = { date, exercises: [], totalDurationMinutes: 0, caloriesBurned: 0, preferredCategories: ['Cardio', 'Arm', 'Leg', 'Chest'] };
    res.json(log);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/save', auth, async (req, res) => {
  try {
    const { exercises, totalDurationMinutes, caloriesBurned, date } = req.body;
    const d = date || todayStr();
    let log = await WorkoutLog.findOne({ userId: req.userId, date: d });
    if (!log) log = new WorkoutLog({ userId: req.userId, date: d });

    if (exercises) log.exercises.push(...exercises);
    if (totalDurationMinutes) log.totalDurationMinutes += totalDurationMinutes;
    if (caloriesBurned) log.caloriesBurned += caloriesBurned;
    await log.save();
    res.json(log);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/categories', auth, async (req, res) => {
  try {
    const { categories, date } = req.body;
    const d = date || todayStr();
    let log = await WorkoutLog.findOneAndUpdate(
      { userId: req.userId, date: d },
      { preferredCategories: categories },
      { new: true, upsert: true }
    );
    res.json(log);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
