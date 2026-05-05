export const calculateBmiCalorieGoal = (personalInfo) => {
  const { age, gender, height, currentWeight } = personalInfo;
  if (!age || !height || !currentWeight) return 2000;

  const heightM = height / 100;
  const bmi = currentWeight / (heightM * heightM);

  // Mifflin-St Jeor Equation
  let bmr = (10 * currentWeight) + (6.25 * height) - (5 * age);
  bmr += (gender === 'Male' ? 5 : -161);

  // Maintenance calories (sedentary)
  let dailyCalories = Math.round(bmr * 1.2);

  // BMI-based adjustment
  let strategy = 'Maintenance';
  if (bmi < 18.5) {
    dailyCalories += 400; // Surplus
    strategy = 'Weight Gain (Underweight)';
  } else if (bmi > 25) {
    dailyCalories -= 500; // Deficit
    strategy = 'Weight Loss (Overweight)';
  }

  return { dailyCalories, bmi: bmi.toFixed(1), strategy };
};
