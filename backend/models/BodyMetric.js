const mongoose = require('mongoose');

const bodyMetricSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  weight: { type: Number, required: true },
  muscleMass: { type: Number },
  bodyFat: { type: Number },
  bmi: { type: Number },
  bodyWater: { type: Number },
  boneMass: { type: Number },
  visceralFat: { type: Number },
  metabolicAge: { type: Number },
  timestamp: { type: Date, default: Date.now },
});

module.exports = mongoose.model('BodyMetric', bodyMetricSchema);
