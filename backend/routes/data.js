const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const WaterLog = require('../models/WaterLog');
const WellnessLog = require('../models/WellnessLog');
const FoodLog = require('../models/FoodLog');
const WorkoutLog = require('../models/WorkoutLog');
const BodyMetric = require('../models/BodyMetric');
const User = require('../models/User');

router.delete('/clear-all', auth, async (req, res) => {
  try {
    await Promise.all([
      WaterLog.deleteMany({ userId: req.userId }),
      WellnessLog.deleteMany({ userId: req.userId }),
      FoodLog.deleteMany({ userId: req.userId }),
      WorkoutLog.deleteMany({ userId: req.userId }),
      BodyMetric.deleteMany({ userId: req.userId }),
      User.findByIdAndUpdate(req.userId, {
        $set: {
          'personalInfo.currentWeight': null,
          'personalInfo.bmi': null
        }
      }),
    ]);
    res.json({ message: 'All records cleared successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
