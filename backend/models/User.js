const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  avatar: { type: String, default: '' },
  goals: {
    weight: { type: Number },
    sleepHours: { type: Number },
    waterMl: { type: Number },
    exerciseMinutes: { type: Number },
    dailyCalories: { type: Number },
    steps: { type: Number },
  },
  personalInfo: {
    age: { type: Number },
    gender: { type: String },
    height: { type: Number },
    currentWeight: { type: Number },
    bmi: { type: Number },
  },
  notifications: {
    waterReminder: { type: Boolean, default: true },
    workoutReminder: { type: Boolean, default: true },
    mealReminder: { type: Boolean, default: false },
  },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('User', userSchema);
