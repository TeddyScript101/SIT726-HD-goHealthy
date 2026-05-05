const mongoose = require('mongoose');

const foodItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  calories: { type: Number, required: true },
  carbs: { type: Number, default: 0 },
  protein: { type: Number, default: 0 },
  fat: { type: Number, default: 0 },
  servingSize: { type: String, default: '100g' },
});

const foodLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true },
  breakfast: [foodItemSchema],
  lunch: [foodItemSchema],
  dinner: [foodItemSchema],
  snacks: [foodItemSchema],
});

module.exports = mongoose.model('FoodLog', foodLogSchema);
