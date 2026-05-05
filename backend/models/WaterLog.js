const mongoose = require('mongoose');

const drinkEventSchema = new mongoose.Schema({
  amountMl: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now },
  source: { type: String, enum: ['bottle', 'manual'], default: 'manual' },
});

const waterLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true },
  totalMl: { type: Number, default: 0 },
  events: [drinkEventSchema],
});

module.exports = mongoose.model('WaterLog', waterLogSchema);
