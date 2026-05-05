const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

const healthKeywords = {
  water: [
    "Staying hydrated is essential! Aim for 2-2.5 litres of water daily. Your smart water bottle can help you track this automatically.",
    "Water makes up about 60% of your body. Drinking enough throughout the day improves energy, focus, and digestion.",
    "Try to drink a glass of water first thing in the morning to kick-start your metabolism!",
  ],
  calorie: [
    "Based on your profile, your daily calorie goal helps maintain a healthy weight. Focus on nutrient-dense foods over empty calories.",
    "Tracking calories helps build awareness. Aim for a balance of proteins (30%), carbs (40%), and fats (30%).",
    "Not all calories are equal. 200 calories from vegetables nourish your body differently than 200 calories from processed food.",
  ],
  workout: [
    "Consistency is key! Even 30 minutes of moderate exercise 5 days a week significantly improves cardiovascular health.",
    "Mix cardio with strength training for optimal results. Cardio burns calories; strength training builds muscle that burns calories at rest.",
    "Recovery is just as important as the workout itself. Ensure you rest for 24-48 hours between intense sessions for the same muscle group.",
  ],
  sleep: [
    "Adults need 7-9 hours of sleep per night. Poor sleep is linked to weight gain, mood issues, and reduced immunity.",
    "Try a consistent sleep schedule. Going to bed and waking up at the same time daily regulates your body clock.",
    "Avoid screens 1 hour before bed. Blue light suppresses melatonin, making it harder to fall asleep.",
  ],
  mood: [
    "Your mood is closely tied to lifestyle. Regular exercise, good sleep, and proper nutrition can significantly improve how you feel.",
    "Try a 5-minute breathing exercise when you're feeling low. Inhale for 4 seconds, hold for 4, exhale for 6.",
    "Journaling your thoughts can help process emotions. Even writing a few lines each day makes a big difference over time.",
  ],
  protein: [
    "Protein is essential for muscle repair and growth. Aim for 1.6-2.2g per kg of bodyweight if you're training.",
    "Great protein sources: chicken breast, eggs, Greek yogurt, legumes, tofu, and fish.",
    "Spreading protein intake across meals is more effective than eating it all in one sitting.",
  ],
  cardio: [
    "Cardio exercises like running, cycling, and swimming strengthen your heart and burn calories effectively.",
    "High-Intensity Interval Training (HIIT) can burn more calories in 20 minutes than steady-state cardio in 45 minutes.",
    "Walking is underrated! A 30-minute brisk walk daily can reduce the risk of heart disease by up to 35%.",
  ],
  weight: [
    "Sustainable weight loss is 0.5-1 kg per week. Rapid weight loss often leads to muscle loss and yo-yo effect.",
    "Focus on building habits rather than chasing a number on the scale. Consistent healthy behaviours lead to lasting results.",
    "Muscle weighs more than fat. If you're exercising, the scale might not move but your body composition is improving.",
  ],
  stress: [
    "Chronic stress raises cortisol levels, which can lead to weight gain and immune suppression. Mindfulness helps manage this.",
    "Try progressive muscle relaxation: tense each muscle group for 5 seconds then release. Works from toes to head.",
    "Even 10 minutes of meditation daily has measurable effects on stress and anxiety levels.",
  ],
  steps: [
    "10,000 steps a day is a great goal! That's roughly 7-8 km, and it can be spread throughout the day.",
    "Taking short walking breaks every hour is great for circulation, especially if you have a desk job.",
    "Use the stairs, park further away, or walk during lunch to naturally increase your daily step count.",
  ],
};

const greetings = ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening'];
const thanks = ['thank', 'thanks', 'thank you'];
const offTopic = [
  "I'm GoHealthy AI, so I can only help with health and wellness topics. Try asking me about nutrition, hydration, workouts, sleep, or mood!",
  "That's a bit outside my expertise! I'm focused on health and wellness. Ask me about your diet, exercise, water intake, or mental wellbeing.",
  "I specialise in health topics only. What can I help you with regarding your nutrition, fitness, or wellness today?",
];

function getResponse(message) {
  const msg = message.toLowerCase();

  if (greetings.some((g) => msg.includes(g))) {
    return "Hello! I'm your GoHealthy AI coach. How can I support your health journey today? You can ask me about nutrition, hydration, workouts, sleep, or mood.";
  }

  if (thanks.some((t) => msg.includes(t))) {
    return "You're welcome! Keep up the great work on your health journey. Is there anything else I can help you with?";
  }

  for (const [keyword, responses] of Object.entries(healthKeywords)) {
    if (msg.includes(keyword)) {
      return responses[Math.floor(Math.random() * responses.length)];
    }
  }

  if (msg.includes('goal') || msg.includes('target')) {
    return "Setting clear, measurable goals is the first step to success. Check your Profile to update your weight, water, sleep, and exercise goals. I'll tailor my suggestions to your targets!";
  }

  if (msg.includes('diet') || msg.includes('eat') || msg.includes('food') || msg.includes('meal') || msg.includes('nutrition')) {
    return healthKeywords.calorie[Math.floor(Math.random() * healthKeywords.calorie.length)];
  }

  if (msg.includes('drink') || msg.includes('hydrat') || msg.includes('bottle')) {
    return healthKeywords.water[Math.floor(Math.random() * healthKeywords.water.length)];
  }

  if (msg.includes('exercise') || msg.includes('gym') || msg.includes('train') || msg.includes('fitness')) {
    return healthKeywords.workout[Math.floor(Math.random() * healthKeywords.workout.length)];
  }

  if (msg.includes('tired') || msg.includes('fatigue') || msg.includes('energy')) {
    return "Fatigue can be caused by poor sleep, dehydration, or insufficient nutrition. Check your water intake, aim for 7-9 hours of sleep, and make sure you're eating enough calories and iron-rich foods.";
  }

  return offTopic[Math.floor(Math.random() * offTopic.length)];
}

router.post('/', auth, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ message: 'Message is required' });
    const response = getResponse(message);
    setTimeout(() => res.json({ response }), 600);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
