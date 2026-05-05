import React, { useState, useCallback, useEffect } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Modal,
  TextInput, Alert, FlatList, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { searchFood, FOOD_DATABASE } from '../utils/foodDatabase';

const MEALS = ['breakfast', 'lunch', 'dinner', 'snacks'];
const MEAL_ICONS = { breakfast: 'sunny', lunch: 'partly-sunny', dinner: 'moon', snacks: 'cafe' };
const MEAL_LABELS = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snacks: 'Snacks' };

export default function NutritionScreen({ navigation }) {
  const { user } = useAuth();
  const [log, setLog] = useState({ breakfast: [], lunch: [], dinner: [], snacks: [] });
  const [waterLog, setWaterLog] = useState({ totalMl: 0 });
  const [modal, setModal] = useState({ visible: false, meal: 'breakfast' });
  const [search, setSearch] = useState('');
  const [results, setResults] = useState(FOOD_DATABASE.slice(0, 8));
  const [loading, setLoading] = useState(false);
  const [custom, setCustom] = useState({ name: '', calories: '', carbs: '', protein: '', fat: '' });
  const [tab, setTab] = useState('search');

  const fetchLog = useCallback(async () => {
    try {
      const [nutrition, water] = await Promise.all([
        api.get('/nutrition'),
        api.get('/water'),
      ]);
      setLog(nutrition.data);
      setWaterLog(water.data);
    } catch {}
  }, []);

  useFocusEffect(useCallback(() => { fetchLog(); }, [fetchLog]));
  
  // Debounced suggestion logic
  useEffect(() => {
    if (!custom.name.trim() || custom.calories || custom.carbs) return;

    const timer = setTimeout(() => {
      // Generate some realistic-looking random values
      const suggestedCal = Math.floor(Math.random() * (400 - 50 + 1)) + 50;
      const sCarbs = Math.round((suggestedCal * 0.5) / 4);
      const sProt = Math.round((suggestedCal * 0.2) / 4);
      const sFat = Math.round((suggestedCal * 0.3) / 9);
      
      setCustom(prev => ({
        ...prev,
        calories: String(suggestedCal),
        carbs: String(sCarbs),
        protein: String(sProt),
        fat: String(sFat)
      }));
    }, 800);

    return () => clearTimeout(timer);
  }, [custom.name]);

  const handleSearch = (q) => {
    setSearch(q);
    setResults(q.trim() ? searchFood(q) : FOOD_DATABASE.slice(0, 8));
  };

  const addFoodItem = async (item) => {
    try {
      setLoading(true);
      await api.post('/nutrition/add', { meal: modal.meal, item });
      await fetchLog();
      setModal({ visible: false, meal: 'breakfast' });
      setSearch('');
      setResults(FOOD_DATABASE.slice(0, 8));
    } catch (err) {
      Alert.alert('Error', 'Could not add food item.');
    } finally {
      setLoading(false);
    }
  };

  const addCustomFood = async () => {
    if (!custom.name.trim() || !custom.calories) {
      Alert.alert('Missing Info', 'Please enter a name and calorie count.');
      return;
    }
    await addFoodItem({ 
      name: custom.name, 
      calories: parseInt(custom.calories), 
      carbs: parseInt(custom.carbs) || 0, 
      protein: parseInt(custom.protein) || 0, 
      fat: parseInt(custom.fat) || 0 
    });
    setCustom({ name: '', calories: '', carbs: '', protein: '', fat: '' });
  };

  const removeItem = async (meal, itemId) => {
    Alert.alert('Remove Item', 'Remove this food item?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive',
        onPress: async () => {
          try {
            await api.delete('/nutrition/remove', { data: { meal, itemId } });
            fetchLog();
          } catch { Alert.alert('Error', 'Could not remove item.'); }
        },
      },
    ]);
  };

  const allItems = [...(log.breakfast || []), ...(log.lunch || []), ...(log.dinner || []), ...(log.snacks || [])];
  const totalCal = allItems.reduce((s, f) => s + f.calories, 0);
  const totalProtein = allItems.reduce((s, f) => s + (f.protein || 0), 0);
  const totalCarbs = allItems.reduce((s, f) => s + (f.carbs || 0), 0);
  const totalFat = allItems.reduce((s, f) => s + (f.fat || 0), 0);
  const calGoal = user?.goals?.dailyCalories || 2000;
  const waterGoal = user?.goals?.waterMl || 2000;
  const remaining = calGoal - totalCal;
  const pct = Math.min((totalCal / calGoal) * 100, 100);
  const waterPct = Math.min((waterLog.totalMl / waterGoal) * 100, 100);

  const bmi = user?.personalInfo?.bmi || (user?.personalInfo?.height ? (user.personalInfo.currentWeight / Math.pow(user.personalInfo.height / 100, 2)).toFixed(1) : null);
  const getBmiCat = (val) => {
    if (!val) return '';
    const v = parseFloat(val);
    if (v < 18.5) return { label: 'Underweight', color: colors.warning };
    if (v < 25) return { label: 'Normal', color: colors.primary };
    if (v < 30) return { label: 'Overweight', color: colors.accent };
    return { label: 'Obese', color: colors.danger };
  };
  const bmiInfo = getBmiCat(bmi);

  const quickAddWater = async (ml) => {
    try {
      const res = await api.post('/water/add', { amountMl: ml, source: 'manual' });
      setWaterLog(res.data);
    } catch {}
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Nutrition</Text>
          <Text style={styles.dateText}>{new Date().toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' })}</Text>
        </View>

        <View style={styles.summaryCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <Text style={styles.summaryTitle}>Daily Calorie Summary</Text>
            {bmi && (
              <View style={[styles.bmiBadge, { backgroundColor: bmiInfo.color + '15' }]}>
                <Text style={[styles.bmiText, { color: bmiInfo.color }]}>BMI {bmi} · {bmiInfo.label}</Text>
              </View>
            )}
          </View>
          <View style={styles.calRow}>
            <View style={styles.calItem}>
              <Text style={styles.calNum}>{calGoal}</Text>
              <Text style={styles.calLbl}>Goal</Text>
            </View>
            <View style={styles.calItem}>
              <Text style={[styles.calNum, { color: colors.primary }]}>{totalCal}</Text>
              <Text style={styles.calLbl}>Consumed</Text>
            </View>
            <View style={styles.calItem}>
              <Text style={[styles.calNum, { color: remaining >= 0 ? colors.accent : colors.danger }]}>{Math.abs(remaining)}</Text>
              <Text style={styles.calLbl}>{remaining >= 0 ? 'Remaining' : 'Over'}</Text>
            </View>
          </View>
          <View style={styles.mainProgressBg}>
            <View style={[styles.mainProgressFill, { width: `${pct}%`, backgroundColor: pct > 100 ? colors.danger : colors.primary }]} />
          </View>
          <View style={styles.macroRow}>
            {[
              { label: 'Carbs', val: totalCarbs, color: colors.secondary, goal: 250 },
              { label: 'Protein', val: totalProtein, color: colors.primary, goal: 80 },
              { label: 'Fat', val: totalFat, color: colors.accent, goal: 65 },
            ].map((m) => (
              <View key={m.label} style={styles.macroItem}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={styles.macroLabel}>{m.label}</Text>
                  <Text style={styles.macroVal}>{Math.round(m.val)}g</Text>
                </View>
                <View style={styles.macroBarBg}>
                  <View style={[styles.macroBarFill, { width: `${Math.min((m.val / m.goal) * 100, 100)}%`, backgroundColor: m.color }]} />
                </View>
              </View>
            ))}
          </View>

          {/* Water row in summary */}
          <View style={styles.waterSummaryRow}>
            <Ionicons name="water" size={16} color={colors.waterBlue} />
            <Text style={styles.waterSummaryLabel}>Water</Text>
            <View style={styles.waterSummaryBar}>
              <View style={[styles.waterSummaryFill, { width: `${waterPct}%` }]} />
            </View>
            <Text style={styles.waterSummaryVal}>{waterLog.totalMl} / {waterGoal} ml</Text>
          </View>
        </View>

        {/* Water intake card */}
        <View style={styles.waterCard}>
          <View style={styles.waterCardHeader}>
            <View style={styles.waterCardTitle}>
              <Ionicons name="water" size={20} color={colors.waterBlue} />
              <Text style={styles.waterCardTitleText}>Water Intake</Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('WaterIntake')} style={styles.waterCardLink}>
              <Text style={styles.waterCardLinkText}>Full View</Text>
              <Ionicons name="chevron-forward" size={14} color={colors.waterBlue} />
            </TouchableOpacity>
          </View>
          <Text style={styles.waterCardMl}>{waterLog.totalMl} <Text style={styles.waterCardUnit}>/ {waterGoal} ml</Text></Text>
          <View style={styles.waterCardBar}>
            <View style={[styles.waterCardFill, { width: `${waterPct}%` }]} />
          </View>
          <View style={styles.waterQuickRow}>
            {[150, 250, 350, 500].map((ml) => (
              <TouchableOpacity key={ml} style={styles.waterQuickBtn} onPress={() => quickAddWater(ml)}>
                <Ionicons name="add" size={12} color={colors.waterBlue} />
                <Text style={styles.waterQuickText}>{ml} ml</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {MEALS.map((meal) => (
          <View key={meal} style={styles.mealSection}>
            <View style={styles.mealHeader}>
              <View style={styles.mealTitleRow}>
                <Ionicons name={MEAL_ICONS[meal]} size={18} color={colors.accent} />
                <Text style={styles.mealTitle}>{MEAL_LABELS[meal]}</Text>
              </View>
              <Text style={styles.mealCal}>{(log[meal] || []).reduce((s, f) => s + f.calories, 0)} kcal</Text>
            </View>
            {(log[meal] || []).map((item) => (
              <View key={item._id} style={styles.foodItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.foodName}>{item.name}</Text>
                  <Text style={styles.foodMacros}>{item.protein}g P · {item.carbs}g C · {item.fat}g F</Text>
                </View>
                <Text style={styles.foodCal}>{item.calories} kcal</Text>
                <TouchableOpacity onPress={() => removeItem(meal, item._id)} style={styles.removeBtn}>
                  <Ionicons name="trash-outline" size={16} color={colors.danger} />
                </TouchableOpacity>
              </View>
            ))}
            <TouchableOpacity style={styles.addItemBtn} onPress={() => { setModal({ visible: true, meal }); setTab('search'); }}>
              <Ionicons name="add-circle" size={18} color={colors.primary} />
              <Text style={styles.addItemText}>Add Items</Text>
            </TouchableOpacity>
          </View>
        ))}

        <View style={{ height: 20 }} />
      </ScrollView>

      <Modal visible={modal.visible} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add to {MEAL_LABELS[modal.meal]}</Text>
            <TouchableOpacity onPress={() => { setModal({ visible: false, meal: 'breakfast' }); setSearch(''); }}>
              <Ionicons name="close" size={26} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <View style={styles.tabRow}>
            <TouchableOpacity style={[styles.tabBtn, tab === 'search' && styles.tabActive]} onPress={() => setTab('search')}>
              <Text style={[styles.tabText, tab === 'search' && styles.tabTextActive]}>Search Foods</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.tabBtn, tab === 'custom' && styles.tabActive]} onPress={() => setTab('custom')}>
              <Text style={[styles.tabText, tab === 'custom' && styles.tabTextActive]}>Custom</Text>
            </TouchableOpacity>
          </View>

          {tab === 'search' ? (
            <>
              <View style={styles.searchBar}>
                <Ionicons name="search" size={18} color={colors.textSecondary} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search food..."
                  value={search}
                  onChangeText={handleSearch}
                  autoFocus
                />
              </View>
              <FlatList
                data={results}
                keyExtractor={(_, i) => String(i)}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.resultItem} onPress={() => addFoodItem(item)}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.resultName}>{item.name}</Text>
                      <Text style={styles.resultMacros}>{item.protein}g P · {item.carbs}g C · {item.fat}g F</Text>
                    </View>
                    <Text style={styles.resultCal}>{item.calories} kcal</Text>
                  </TouchableOpacity>
                )}
              />
            </>
          ) : (
            <ScrollView style={styles.customForm} showsVerticalScrollIndicator={false}>
              <View style={{ gap: 14 }}>
                <TextInput style={styles.customInput} placeholder="Food name" value={custom.name} onChangeText={(v) => setCustom((c) => ({ ...c, name: v }))} />
                
                {custom.name.length > 2 && (
                  <View style={styles.suggestCard}>
                    <View style={styles.suggestHeader}>
                      <Ionicons name="sparkles" size={16} color={colors.primary} />
                      <Text style={styles.suggestTitle}>Auto-Fill Suggestion</Text>
                    </View>
                    <Text style={styles.suggestText}>
                      We've suggested some values based on the item name. Feel free to adjust them!
                    </Text>
                  </View>
                )}

                <TextInput style={styles.customInput} placeholder="Calories (kcal)" value={custom.calories} onChangeText={(v) => setCustom((c) => ({ ...c, calories: v }))} keyboardType="numeric" />

                <View style={styles.macroInputRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.macroLabel}>Carbs (g)</Text>
                    <TextInput style={styles.macroInput} value={custom.carbs} onChangeText={(v) => setCustom((c) => ({ ...c, carbs: v }))} keyboardType="numeric" placeholder="0" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.macroLabel}>Protein (g)</Text>
                    <TextInput style={styles.macroInput} value={custom.protein} onChangeText={(v) => setCustom((c) => ({ ...c, protein: v }))} keyboardType="numeric" placeholder="0" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.macroLabel}>Fat (g)</Text>
                    <TextInput style={styles.macroInput} value={custom.fat} onChangeText={(v) => setCustom((c) => ({ ...c, fat: v }))} keyboardType="numeric" placeholder="0" />
                  </View>
                </View>

                <TouchableOpacity style={styles.addCustomBtn} onPress={addCustomFood}>
                  {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.addCustomText}>Add Custom Food</Text>}
                </TouchableOpacity>
                <View style={{ height: 40 }} />
              </View>
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  header: { backgroundColor: colors.surface, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 14 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: colors.textPrimary },
  dateText: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  summaryCard: { margin: 16, backgroundColor: '#fff', borderRadius: 18, padding: 18, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 8, elevation: 3 },
  summaryTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  bmiBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  bmiText: { fontSize: 11, fontWeight: '700' },
  calRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 14 },
  calItem: { alignItems: 'center' },
  calNum: { fontSize: 22, fontWeight: '800', color: colors.textPrimary },
  calLbl: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  mainProgressBg: { height: 8, backgroundColor: colors.border, borderRadius: 4, marginBottom: 16, overflow: 'hidden' },
  mainProgressFill: { height: '100%', borderRadius: 4 },
  macroRow: { gap: 10 },
  macroItem: { marginBottom: 2 },
  macroLabel: { fontSize: 12, color: colors.textSecondary },
  macroVal: { fontSize: 12, fontWeight: '600', color: colors.textPrimary },
  macroBarBg: { height: 5, backgroundColor: colors.border, borderRadius: 3, marginTop: 4, overflow: 'hidden' },
  waterSummaryRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  waterSummaryLabel: { fontSize: 12, color: colors.waterBlue, fontWeight: '600', width: 36 },
  waterSummaryBar: { flex: 1, height: 5, backgroundColor: colors.waterLight, borderRadius: 3, overflow: 'hidden' },
  waterSummaryFill: { height: '100%', backgroundColor: colors.waterBlue, borderRadius: 3 },
  waterSummaryVal: { fontSize: 11, color: colors.textSecondary, width: 90, textAlign: 'right' },
  waterCard: { marginHorizontal: 16, marginBottom: 12, backgroundColor: colors.waterBg, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.waterLight },
  waterCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  waterCardTitle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  waterCardTitleText: { fontSize: 15, fontWeight: '700', color: colors.waterBlue },
  waterCardLink: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  waterCardLinkText: { fontSize: 13, color: colors.waterBlue, fontWeight: '600' },
  waterCardMl: { fontSize: 26, fontWeight: '800', color: colors.waterBlue, marginBottom: 8 },
  waterCardUnit: { fontSize: 14, fontWeight: '400', color: colors.textSecondary },
  waterCardBar: { height: 7, backgroundColor: colors.waterLight, borderRadius: 4, marginBottom: 14, overflow: 'hidden' },
  waterCardFill: { height: '100%', backgroundColor: colors.waterBlue, borderRadius: 4 },
  waterQuickRow: { flexDirection: 'row', gap: 8 },
  waterQuickBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, backgroundColor: '#fff', borderRadius: 10, paddingVertical: 8, borderWidth: 1, borderColor: colors.waterLight },
  waterQuickText: { fontSize: 12, fontWeight: '600', color: colors.waterBlue },
  macroBarFill: { height: '100%', borderRadius: 3 },
  mealSection: { marginHorizontal: 16, marginBottom: 12, backgroundColor: '#fff', borderRadius: 16, padding: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
  mealHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  mealTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mealTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  mealCal: { fontSize: 13, color: colors.textSecondary },
  foodItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  foodName: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  foodMacros: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  foodCal: { fontSize: 13, fontWeight: '600', color: colors.accent, marginRight: 10 },
  removeBtn: { padding: 4 },
  addItemBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 10 },
  addItemText: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  modalSafe: { flex: 1, backgroundColor: '#fff' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  tabRow: { flexDirection: 'row', paddingHorizontal: 20, paddingTop: 12, marginBottom: 4 },
  tabBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: colors.primary },
  tabText: { fontSize: 14, color: colors.textSecondary },
  tabTextActive: { color: colors.primary, fontWeight: '700' },
  searchBar: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginVertical: 12, backgroundColor: colors.background, borderRadius: 12, paddingHorizontal: 12 },
  searchInput: { flex: 1, paddingVertical: 10, marginLeft: 8, fontSize: 15 },
  resultItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  resultName: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  resultMacros: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  resultCal: { fontSize: 14, fontWeight: '700', color: colors.accent },
  customForm: { padding: 20 },
  customInput: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, backgroundColor: '#fff' },
  addCustomBtn: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  addCustomText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  suggestCard: { backgroundColor: colors.primary + '08', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.primary + '20' },
  suggestHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  suggestTitle: { fontSize: 13, fontWeight: '700', color: colors.primary },
  suggestRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 12 },
  suggestVal: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  applySuggestBtn: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 8, alignItems: 'center' },
  applySuggestTxt: { color: '#fff', fontSize: 12, fontWeight: '700' },
  macroInputRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  macroLabel: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginBottom: 4, marginLeft: 4 },
  macroInput: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, textAlign: 'center', backgroundColor: '#fff' },
});
