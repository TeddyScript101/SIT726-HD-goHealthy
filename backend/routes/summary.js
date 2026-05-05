const express = require('express');
const router = express.Router();
const FoodLog = require('../models/FoodLog');
const WaterLog = require('../models/WaterLog');
const WorkoutLog = require('../models/WorkoutLog');
const WellnessLog = require('../models/WellnessLog');
const BodyMetric = require('../models/BodyMetric');
const auth = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const { start, end } = req.query;
    if (!start || !end) return res.status(400).json({ message: 'start and end required' });

    const query = { userId: req.userId, date: { $gte: start, $lte: end } };
    const [foodLogs, waterLogs, workoutLogs, wellnessLogs, bodyMetrics] = await Promise.all([
      FoodLog.find(query),
      WaterLog.find(query),
      WorkoutLog.find(query),
      WellnessLog.find(query),
      BodyMetric.find(query).sort({ date: 1 }),
    ]);

    const activeDates = new Set();

    const caloriesByDay = {};
    foodLogs.forEach((log) => {
      const cals = [...log.breakfast, ...log.lunch, ...log.dinner, ...log.snacks]
        .reduce((s, f) => s + f.calories, 0);
      if (cals > 0) { caloriesByDay[log.date] = cals; activeDates.add(log.date); }
    });

    const waterByDay = {};
    waterLogs.forEach((log) => {
      if (log.totalMl > 0) { waterByDay[log.date] = log.totalMl; activeDates.add(log.date); }
    });

    const workoutByDay = {};
    workoutLogs.forEach((log) => {
      if (log.exercises?.length > 0) {
        workoutByDay[log.date] = { mins: log.totalDurationMinutes, cals: log.caloriesBurned };
        activeDates.add(log.date);
      }
    });

    const moodByDay = {};
    wellnessLogs.forEach((log) => {
      if (log.mood) { moodByDay[log.date] = log.mood; activeDates.add(log.date); }
    });

    bodyMetrics.forEach((m) => {
      if (m.weight) activeDates.add(m.date);
    });

    const daysLogged = activeDates.size;
    const totalCalories = Object.values(caloriesByDay).reduce((s, v) => s + v, 0);
    const totalWater = Object.values(waterByDay).reduce((s, v) => s + v, 0);
    const workoutSessions = workoutLogs.filter((l) => l.exercises?.length > 0).length;
    const totalWorkoutMins = workoutLogs.reduce((s, l) => s + (l.totalDurationMinutes || 0), 0);
    const totalCalsBurned = workoutLogs.reduce((s, l) => s + (l.caloriesBurned || 0), 0);

    const moodCounts = { great: 0, good: 0, okay: 0, low: 0, sad: 0 };
    wellnessLogs.forEach((l) => { if (l.mood && moodCounts[l.mood] !== undefined) moodCounts[l.mood]++; });

    res.json({
      activeDates: [...activeDates],
      caloriesByDay,
      waterByDay,
      workoutByDay,
      moodByDay,
      totalCalories,
      avgCalories: daysLogged > 0 ? Math.round(totalCalories / daysLogged) : 0,
      totalWater,
      avgWater: daysLogged > 0 ? Math.round(totalWater / daysLogged) : 0,
      workoutSessions,
      totalWorkoutMins,
      totalCalsBurned,
      moodCounts,
      daysLogged,
      weightTrend: bodyMetrics.map(m => ({ date: m.date, weight: m.weight })),
      muscleTrend: bodyMetrics.map(m => ({ date: m.date, muscleMass: m.muscleMass })),
      fatTrend: bodyMetrics.map(m => ({ date: m.date, bodyFat: m.bodyFat })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
