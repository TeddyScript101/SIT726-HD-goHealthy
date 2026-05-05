const mongoose = require('mongoose');

const wellnessLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true },
  mood: { type: String, enum: ['great', 'good', 'okay', 'low', 'sad'], default: 'okay' },
  diaryEntry: { type: String, default: '' },
  mindfulnessCompleted: [{ type: String }],
  sleepHours: { type: Number, default: 0 },
});

module.exports = mongoose.model('WellnessLog', wellnessLogSchema);
