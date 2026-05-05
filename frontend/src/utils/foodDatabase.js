export const FOOD_DATABASE = [
  { name: 'Chicken Breast (100g)', calories: 165, protein: 31, carbs: 0, fat: 3.6 },
  { name: 'Brown Rice (100g cooked)', calories: 111, protein: 2.6, carbs: 23, fat: 0.9 },
  { name: 'Broccoli (100g)', calories: 34, protein: 2.8, carbs: 7, fat: 0.4 },
  { name: 'Egg (1 large)', calories: 78, protein: 6, carbs: 0.6, fat: 5 },
  { name: 'Banana (medium)', calories: 105, protein: 1.3, carbs: 27, fat: 0.4 },
  { name: 'Oats (100g dry)', calories: 389, protein: 17, carbs: 66, fat: 7 },
  { name: 'Greek Yogurt (150g)', calories: 130, protein: 18, carbs: 7, fat: 3.5 },
  { name: 'Salmon (100g)', calories: 208, protein: 20, carbs: 0, fat: 13 },
  { name: 'Sweet Potato (100g)', calories: 86, protein: 1.6, carbs: 20, fat: 0.1 },
  { name: 'Almonds (30g)', calories: 174, protein: 6, carbs: 6, fat: 15 },
  { name: 'Milk (250ml)', calories: 122, protein: 8.5, carbs: 12, fat: 5 },
  { name: 'Toast (1 slice)', calories: 79, protein: 2.7, carbs: 15, fat: 1 },
  { name: 'Apple (medium)', calories: 95, protein: 0.5, carbs: 25, fat: 0.3 },
  { name: 'Tuna (100g canned)', calories: 116, protein: 26, carbs: 0, fat: 1 },
  { name: 'Pasta (100g cooked)', calories: 131, protein: 5, carbs: 25, fat: 1.1 },
  { name: 'Orange (medium)', calories: 62, protein: 1.2, carbs: 15, fat: 0.2 },
  { name: 'Avocado (half)', calories: 160, protein: 2, carbs: 9, fat: 15 },
  { name: 'Beef Mince 85% lean (100g)', calories: 215, protein: 26, carbs: 0, fat: 13 },
  { name: 'Cottage Cheese (100g)', calories: 98, protein: 11, carbs: 3.4, fat: 4.3 },
  { name: 'Protein Shake (1 scoop)', calories: 120, protein: 24, carbs: 4, fat: 2 },
  { name: 'Coffee with Milk', calories: 30, protein: 1.5, carbs: 3, fat: 1 },
  { name: 'Orange Juice (250ml)', calories: 112, protein: 1.7, carbs: 26, fat: 0.5 },
  { name: 'Sandwich (chicken)', calories: 320, protein: 28, carbs: 35, fat: 8 },
  { name: 'Salad (mixed green)', calories: 20, protein: 1.5, carbs: 3, fat: 0.3 },
  { name: 'Stir Fry Vegetables (150g)', calories: 70, protein: 3, carbs: 12, fat: 1.5 },
];

export const searchFood = (query) => {
  const q = query.toLowerCase();
  return FOOD_DATABASE.filter((f) => f.name.toLowerCase().includes(q)).slice(0, 8);
};
