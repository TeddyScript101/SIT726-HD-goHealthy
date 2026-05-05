const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const BodyMetric = require('../models/BodyMetric');
const User = require('../models/User');

// Get body metrics for a specific date
router.get('/', auth, async (req, res) => {
  const date = req.query.date || new Date().toISOString().split('T')[0];
  try {
    const metric = await BodyMetric.findOne({ userId: req.userId, date });
    res.json(metric || {});
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Add or update body metric
router.post('/log', auth, async (req, res) => {
  const fields = ['weight', 'muscleMass', 'bodyFat', 'bmi', 'bodyWater', 'boneMass', 'visceralFat', 'metabolicAge'];
  const sanitized = {};
  fields.forEach(f => {
    if (req.body[f] === undefined || req.body[f] === null || isNaN(req.body[f])) {
      sanitized[f] = null;
    } else {
      sanitized[f] = Number(req.body[f]);
    }
  });

  const { weight, muscleMass, bodyFat, bmi, bodyWater, boneMass, visceralFat, metabolicAge } = sanitized;
  const { date } = req.body;
  
  try {
    let metric = await BodyMetric.findOne({ userId: req.userId, date });

    try {
      if (metric) {
        metric.weight = weight;
        metric.muscleMass = muscleMass;
        metric.bodyFat = bodyFat;
        metric.bmi = bmi;
        metric.bodyWater = bodyWater;
        metric.boneMass = boneMass;
        metric.visceralFat = visceralFat;
        metric.metabolicAge = metabolicAge;
        await metric.save();
      } else {
        metric = new BodyMetric({
          userId: req.userId,
          date,
          weight,
          muscleMass,
          bodyFat,
          bmi,
          bodyWater,
          boneMass,
          visceralFat,
          metabolicAge
        });
        await metric.save();
      }
    } catch (saveErr) {
      throw saveErr;
    }

    // Also update current weight and calorie goal in User profile if it's today
    const today = new Date().toISOString().split('T')[0];
    if (date === today) {
      try {
        const user = await User.findById(req.userId);
        if (user) {
          // Re-calculate calorie goal based on latest weight
          const { age, gender, height } = user.personalInfo;
          if (age && height && weight) {
            const heightM = height / 100;
            const currentBmi = weight / (heightM * heightM);
            
            let bmr = (10 * weight) + (6.25 * height) - (5 * age);
            bmr += (gender === 'Male' ? 5 : -161);
            
            let dailyCalories = Math.round(bmr * 1.2);
            if (currentBmi < 18.5) dailyCalories += 400;
            else if (currentBmi > 25) dailyCalories -= 500;

            user.personalInfo.currentWeight = weight;
            user.personalInfo.bmi = bmi;
            user.goals.dailyCalories = dailyCalories;
            await user.save();
            console.log('User profile and calorie goal updated');
          } else {
            await User.findByIdAndUpdate(req.userId, {
              'personalInfo.currentWeight': weight,
              'personalInfo.bmi': bmi
            });
          }
        }
      } catch (userErr) {
        console.error('Error updating user profile:', userErr);
      }
    }

    res.json(metric);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get history of weight
router.get('/history', auth, async (req, res) => {
  try {
    const { start, end } = req.query;
    const query = { userId: req.userId };
    if (start || end) {
      query.date = {};
      if (start) query.date.$gte = start;
      if (end) query.date.$lte = end;
    }
    const history = await BodyMetric.find(query)
      .sort({ date: -1 })
      .limit(30);
    res.json(history);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
