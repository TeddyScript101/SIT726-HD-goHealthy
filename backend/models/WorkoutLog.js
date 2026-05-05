const mongoose = require('mongoose');

const exerciseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, required: true },
  sets: { type: Number, default: 3 },
  reps: { type: Number, default: 10 },
  durationMinutes: { type: Number, default: 0 },
  weightKg: { type: Number, default: 0 },
});

const workoutLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true },
  exercises: [exerciseSchema],
  totalDurationMinutes: { type: Number, default: 0 },
  caloriesBurned: { type: Number, default: 0 },
  preferredCategories: [{ type: String }],
});

module.exports = mongoose.model('WorkoutLog', workoutLogSchema);
