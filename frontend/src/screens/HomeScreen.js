import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Polyline, Circle, Line } from 'react-native-svg';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/colors';
import api from '../utils/api';

// ─── date helpers ────────────────────────────────────────────────────────────
const toStr = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
const addDays = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
const getMon = (d) => {
  const r = new Date(d); r.setHours(0, 0, 0, 0);
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7));
  return r;
};
const getMonthStart = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const getMonthEnd = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0);

const MOOD_EMOJI = { great: '😄', good: '😊', okay: '😐', low: '😔', sad: '😢' };
const QUOTES = [
  "The greatest wealth is health.",
  "Take care of your body. It's the only place you have to live.",
  "A healthy outside starts from the inside.",
  "Your body deserves the best. Feed it well.",
];
const AI_MESSAGES = [
  "Remember to hit your water goal today.",
  "A 10-minute walk after lunch can boost your energy by 20%.",
  "Great job tracking your meals! Keep it up.",
  "Don't forget your mindfulness check-in today.",
  "Consistency this week creates lasting change.",
];

// ─── WeekStrip ────────────────────────────────────────────────────────────────
function WeekStrip({ weekRef, selectedDate, calDots, today, onSelectDate, onPrevWeek, onNextWeek }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekRef, i));
  const weekLabel = `${days[0].toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })}`;
  return (
    <View>
      <View style={styles.calNavRow}>
        <TouchableOpacity onPress={onPrevWeek} style={styles.calNavBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="chevron-back" size={18} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.calNavLabel}>{weekLabel}</Text>
        <TouchableOpacity onPress={onNextWeek} style={styles.calNavBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="chevron-forward" size={18} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>
      <View style={styles.weekRow}>
        {days.map((day) => {
          const ds = toStr(day);
          const isSelected = ds === selectedDate;
          const isToday = ds === today;
          const hasDot = calDots.has(ds);
          return (
            <TouchableOpacity key={ds} style={styles.dayCell} onPress={() => onSelectDate(ds)}>
              <Text style={[styles.dayLetter, isSelected && styles.dayLetterSelected]}>
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'][day.getDay() === 0 ? 6 : day.getDay() - 1]}
              </Text>
              <View style={[
                styles.dayNumWrap,
                isSelected && styles.dayNumWrapSelected,
                isToday && !isSelected && styles.dayNumWrapToday,
              ]}>
                <Text style={[styles.dayNum, isSelected && styles.dayNumSelected]}>{day.getDate()}</Text>
              </View>
              <View style={[styles.dayDot, hasDot && styles.dayDotActive]} />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ─── MonthGrid ────────────────────────────────────────────────────────────────
function MonthGrid({ monthRef, selectedDate, calDots, today, onSelectDate, onPrevMonth, onNextMonth }) {
  const year = monthRef.getFullYear();
  const month = monthRef.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDow = new Date(year, month, 1).getDay();
  const startOffset = (firstDow + 6) % 7;

  const cells = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <View>
      <View style={styles.calNavRow}>
        <TouchableOpacity onPress={onPrevMonth} style={styles.calNavBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="chevron-back" size={18} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.calNavLabel}>
          {monthRef.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' })}
        </Text>
        <TouchableOpacity onPress={onNextMonth} style={styles.calNavBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="chevron-forward" size={18} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>
      <View style={styles.monthDayHeaders}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <Text key={i} style={styles.monthDayHeader}>{d}</Text>
        ))}
      </View>
      <View style={styles.monthGrid}>
        {cells.map((day, i) => {
          if (!day) return <View key={i} style={styles.monthCell} />;
          const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const isSelected = ds === selectedDate;
          const isToday = ds === today;
          const hasDot = calDots.has(ds);
          return (
            <TouchableOpacity key={i} style={styles.monthCell} onPress={() => onSelectDate(ds)}>
              <View style={[
                styles.monthDayNum,
                isSelected && styles.monthDayNumSelected,
                isToday && !isSelected && styles.monthDayNumToday,
              ]}>
                <Text style={[styles.monthDayText, isSelected && styles.monthDayTextSelected]}>{day}</Text>
              </View>
              {hasDot && <View style={styles.monthDot} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const today = toStr(new Date());

  const [selectedDate, setSelectedDate] = useState(today);
  const [calMode, setCalMode] = useState('week');
  const [weekRef, setWeekRef] = useState(() => getMon(new Date()));
  const [monthRef, setMonthRef] = useState(() => getMonthStart(new Date()));
  const [calDots, setCalDots] = useState(new Set());
  const [dayData, setDayData] = useState({ water: { totalMl: 0 }, wellness: { mood: null }, nutrition: null, workout: { totalDurationMinutes: 0 } });
  const [summary, setSummary] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [quote] = useState(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
  const [aiMsg] = useState(AI_MESSAGES[Math.floor(Math.random() * AI_MESSAGES.length)]);
  const didMount = useRef(false);

  const getPeriodRange = useCallback(() => {
    if (calMode === 'week') {
      return { start: toStr(weekRef), end: toStr(addDays(weekRef, 6)) };
    }
    return { start: toStr(monthRef), end: toStr(getMonthEnd(monthRef)) };
  }, [calMode, weekRef, monthRef]);

  const loadDayData = useCallback(async (date) => {
    try {
      const [w, we, n, wk] = await Promise.all([
        api.get(`/water?date=${date}`),
        api.get(`/wellness?date=${date}`),
        api.get(`/nutrition?date=${date}`),
        api.get(`/workout?date=${date}`),
      ]);
      setDayData({ water: w.data, wellness: we.data, nutrition: n.data, workout: wk.data });
    } catch {}
  }, []);

  const loadPeriodData = useCallback(async (start, end) => {
    try {
      const res = await api.get(`/summary?start=${start}&end=${end}`);
      setCalDots(new Set(res.data.activeDates));
      setSummary(res.data);
    } catch {}
  }, []);

  const loadAll = useCallback(async () => {
    const { start, end } = getPeriodRange();
    await Promise.all([loadDayData(selectedDate), loadPeriodData(start, end)]);
  }, [selectedDate, getPeriodRange, loadDayData, loadPeriodData]);

  useFocusEffect(useCallback(() => { loadAll(); }, [loadAll]));

  useEffect(() => {
    if (!didMount.current) { didMount.current = true; return; }
    const { start, end } = getPeriodRange();
    loadPeriodData(start, end);
  }, [weekRef, monthRef, calMode]);

  useEffect(() => {
    if (!didMount.current) return;
    loadDayData(selectedDate);
  }, [selectedDate]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  };

  const onSelectDate = (ds) => {
    setSelectedDate(ds);
    if (calMode === 'week') {
      const mon = getMon(new Date(ds + 'T00:00:00'));
      if (toStr(mon) !== toStr(weekRef)) setWeekRef(mon);
    } else {
      const ms = getMonthStart(new Date(ds + 'T00:00:00'));
      if (toStr(ms) !== toStr(monthRef)) setMonthRef(ms);
    }
  };

  const totalCalories = dayData.nutrition
    ? [...(dayData.nutrition.breakfast || []), ...(dayData.nutrition.lunch || []),
       ...(dayData.nutrition.dinner || []), ...(dayData.nutrition.snacks || [])]
        .reduce((s, f) => s + f.calories, 0)
    : 0;

  const waterGoal = user?.goals?.waterMl || 2000;
  const calGoal = user?.goals?.dailyCalories || 2000;
  const waterPct = Math.min((dayData.water.totalMl / waterGoal) * 100, 100);
  const calPct = Math.min((totalCalories / calGoal) * 100, 100);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const selectedLabel = new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-AU', {
    weekday: 'short', day: 'numeric', month: 'short',
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <LinearGradient colors={[colors.primaryDark, colors.primary]} style={styles.header}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.greeting}>{greeting()},</Text>
              <Text style={styles.userName}>{user?.name?.split(' ')[0] || 'User'} 👋</Text>
            </View>
            <TouchableOpacity style={styles.notifBtn}>
              <Ionicons name="notifications-outline" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
          <Text style={styles.dateText}>
            {new Date().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' })}
          </Text>
        </LinearGradient>

        <View style={styles.content}>
          {/* ── Calendar ── */}
          <View style={styles.card}>
            <View style={styles.calHeaderRow}>
              <View style={styles.calModeRow}>
                {['week', 'month'].map((m) => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.calModeBtn, calMode === m && styles.calModeBtnActive]}
                    onPress={() => setCalMode(m)}
                  >
                    <Text style={[styles.calModeTxt, calMode === m && styles.calModeTxtActive]}>
                      {m === 'week' ? 'Week' : 'Month'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {selectedDate !== today && (
                <TouchableOpacity style={styles.todayBtn} onPress={() => onSelectDate(today)}>
                  <Text style={styles.todayBtnTxt}>Today</Text>
                </TouchableOpacity>
              )}
            </View>

            {calMode === 'week' ? (
              <WeekStrip
                weekRef={weekRef}
                selectedDate={selectedDate}
                calDots={calDots}
                today={today}
                onSelectDate={onSelectDate}
                onPrevWeek={() => setWeekRef((d) => addDays(d, -7))}
                onNextWeek={() => setWeekRef((d) => addDays(d, 7))}
              />
            ) : (
              <MonthGrid
                monthRef={monthRef}
                selectedDate={selectedDate}
                calDots={calDots}
                today={today}
                onSelectDate={onSelectDate}
                onPrevMonth={() => setMonthRef((d) => getMonthStart(new Date(d.getFullYear(), d.getMonth() - 1, 1)))}
                onNextMonth={() => setMonthRef((d) => getMonthStart(new Date(d.getFullYear(), d.getMonth() + 1, 1)))}
              />
            )}
          </View>

          {/* ── Daily Dashboard ── */}
          <Text style={styles.sectionTitle}>
            {selectedDate === today ? 'Today' : selectedLabel}
          </Text>

          <View style={styles.metricsGrid}>
            <TouchableOpacity style={[styles.metricCard, styles.metricLarge]} onPress={() => navigation.navigate('Nutrition')}>
              <Text style={styles.metricLabel}>Calories</Text>
              <Text style={styles.metricValue}>{totalCalories}</Text>
              <Text style={styles.metricSub}>/ {calGoal} kcal</Text>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${calPct}%`, backgroundColor: colors.accent }]} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.metricCard, styles.metricSmall, { backgroundColor: colors.waterBg }]}
              onPress={() => navigation.navigate('WaterIntake')}
            >
              <Ionicons name="water" size={22} color={colors.waterBlue} />
              <Text style={[styles.metricLabel, { color: colors.waterBlue }]}>Water</Text>
              <Text style={[styles.metricValue, { color: colors.waterBlue, fontSize: 18 }]}>{dayData.water.totalMl}</Text>
              <Text style={[styles.metricSub, { color: colors.waterBlue }]}>ml</Text>
              <View style={[styles.progressBar, { backgroundColor: colors.waterLight }]}>
                <View style={[styles.progressFill, { width: `${waterPct}%`, backgroundColor: colors.waterBlue }]} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.metricCard, styles.metricSmall, { backgroundColor: colors.primary + '15' }]}
              onPress={() => navigation.navigate('Workout')}
            >
              <Ionicons name="barbell" size={22} color={colors.primary} />
              <Text style={[styles.metricLabel, { color: colors.primary }]}>Exercise</Text>
              <Text style={[styles.metricValue, { color: colors.primary, fontSize: 18 }]}>{dayData.workout?.totalDurationMinutes || 0}</Text>
              <Text style={[styles.metricSub, { color: colors.primary }]}>/ {user?.goals?.exerciseMinutes || 30} mins</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.metricCard, styles.metricSmall, { backgroundColor: '#FDEDEC' }]}
              onPress={() => navigation.navigate('Wellness')}
            >
              <Ionicons name="heart" size={22} color={colors.danger} />
              <Text style={[styles.metricLabel, { color: colors.danger }]}>Mood</Text>
              <Text style={{ fontSize: 26, marginTop: 2 }}>
                {dayData.wellness.mood ? MOOD_EMOJI[dayData.wellness.mood] : '—'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* ── Period Summary ── */}
          {summary && (
            <TouchableOpacity 
              style={styles.card} 
              onPress={() => navigation.navigate('HealthDetail', { date: selectedDate })}
              activeOpacity={0.7}
            >
              <View style={styles.cardHeader}>
                <Ionicons name="bar-chart" size={20} color={colors.secondary} />
                <Text style={styles.cardTitle}>{calMode === 'week' ? 'Weekly' : 'Monthly'} Summary</Text>
                {summary.daysLogged > 0 && (
                  <Text style={styles.daysLoggedBadge}>{summary.daysLogged} days active</Text>
                )}
                <Ionicons name="chevron-forward" size={16} color={colors.textLight} />
              </View>

              {summary.daysLogged === 0 ? (
                <Text style={styles.emptyText}>No data logged for this period yet.</Text>
              ) : (
                <>
                  <View style={styles.summaryGrid}>
                    <View style={styles.summaryCell}>
                      <Ionicons name="flame-outline" size={16} color={colors.accent} />
                      <Text style={[styles.summaryCellVal, { color: colors.accent }]}>{summary.avgCalories}</Text>
                      <Text style={styles.summaryCellLbl}>kcal/day</Text>
                    </View>
                    <View style={[styles.summaryCell, styles.summaryCellBorder]}>
                      <Ionicons name="water-outline" size={16} color={colors.waterBlue} />
                      <Text style={[styles.summaryCellVal, { color: colors.waterBlue }]}>
                        {(summary.avgWater / 1000).toFixed(1)}L
                      </Text>
                      <Text style={styles.summaryCellLbl}>water/day</Text>
                    </View>
                    <View style={styles.summaryCell}>
                      <Ionicons name="barbell-outline" size={16} color={colors.primary} />
                      <Text style={[styles.summaryCellVal, { color: colors.primary }]}>{summary.workoutSessions}</Text>
                      <Text style={styles.summaryCellLbl}>workouts</Text>
                    </View>
                  </View>

                  {summary.totalWorkoutMins > 0 && (
                    <Text style={styles.summaryFootnote}>
                      {summary.totalWorkoutMins} min total · {summary.totalCalsBurned} kcal burned
                    </Text>
                  )}

                  {Object.values(summary.moodCounts).some((v) => v > 0) && (
                    <View style={styles.moodRow}>
                      <Text style={styles.moodRowLabel}>Mood</Text>
                      <View style={styles.moodChips}>
                        {Object.entries(summary.moodCounts)
                          .filter(([, v]) => v > 0)
                          .map(([m, c]) => (
                            <View key={m} style={styles.moodChip}>
                              <Text style={styles.moodChipText}>{MOOD_EMOJI[m]} ×{c}</Text>
                            </View>
                          ))}
                      </View>
                    </View>
                  )}

                  {summary.weightTrend?.length > 0 && (
                    <View style={styles.trendRow}>
                      <Text style={styles.trendLabel}>Weight Trend (kg)</Text>
                      <View style={styles.chartContainer}>
                        {(() => {
                          const data = summary.weightTrend;
                          const targetWeight = user?.goals?.weight;
                          
                          if (data.length < 2) {
                            // Single point visualization: Progress to Target
                            const current = data[0]?.weight || user?.personalInfo?.currentWeight;
                            if (!current) return <Text style={styles.emptyTrendText}>No weight data yet</Text>;
                            
                            const diff = targetWeight ? (current - targetWeight).toFixed(1) : null;
                            const isLoss = diff > 0;
                            
                            return (
                              <View style={styles.singlePointView}>
                                <View style={styles.currentWeightCircle}>
                                  <Text style={styles.currentWeightVal}>{current}</Text>
                                  <Text style={styles.currentWeightUnit}>kg</Text>
                                </View>
                                <View style={styles.targetProgressBlock}>
                                  <Text style={styles.targetTitle}>Target: {targetWeight || '—'} kg</Text>
                                  {targetWeight ? (
                                    <View>
                                      <View style={styles.targetProgressBar}>
                                        <View style={[styles.targetProgressFill, { width: '40%', backgroundColor: isLoss ? colors.primary : colors.accent }]} />
                                      </View>
                                      <Text style={styles.targetStatusText}>
                                        {diff === 0 ? 'Goal reached!' : `${Math.abs(diff)}kg ${isLoss ? 'to go' : 'below target'}`}
                                      </Text>
                                    </View>
                                  ) : (
                                    <Text style={styles.targetHint}>Set a target in Profile</Text>
                                  )}
                                </View>
                              </View>
                            );
                          }
                          
                          const maxW = Math.max(...data.map(d => d.weight));
                          const minW = Math.min(...data.map(d => d.weight));
                          const range = Math.max(maxW - minW, 2) || 10;
                          const chartHeight = 60;
                          const chartWidth = 280;
                          const stepX = chartWidth / (data.length - 1);
                          
                          const points = data.map((d, i) => {
                            const x = i * stepX;
                            const y = chartHeight - ((d.weight - minW) / range) * chartHeight;
                            return `${x},${y}`;
                          }).join(' ');

                          return (
                            <Svg height={chartHeight + 25} width={chartWidth}>
                              <Polyline
                                points={points}
                                fill="none"
                                stroke={colors.primary}
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              {data.map((d, i) => {
                                const x = i * stepX;
                                const y = chartHeight - ((d.weight - minW) / range) * chartHeight;
                                return (
                                  <React.Fragment key={i}>
                                    <Circle cx={x} cy={y} r="4" fill="#fff" stroke={colors.primary} strokeWidth="2" />
                                    <Text style={[styles.trendDate, { left: x - 10, top: chartHeight + 8, position: 'absolute' }]}>
                                      {d.date.split('-')[2]}
                                    </Text>
                                  </React.Fragment>
                                );
                              })}
                            </Svg>
                          );
                        })()}
                      </View>
                      <View style={styles.trendInfo}>
                        <View style={styles.bmiStatusRow}>
                          <View style={[styles.bmiDot, { backgroundColor: user?.personalInfo?.bmi > 25 ? colors.danger : colors.primary }]} />
                          <Text style={styles.trendSub}>BMI: {user?.personalInfo?.bmi || '—'}</Text>
                        </View>
                        <Text style={styles.trendSub}>Muscle: {summary.muscleTrend[summary.muscleTrend.length-1]?.muscleMass || '—'} kg</Text>
                      </View>
                    </View>
                  )}
                </>
              )}
            </TouchableOpacity>
          )}

          {/* ── Quick Actions ── */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="fitness" size={20} color={colors.accent} />
              <Text style={styles.cardTitle}>Quick Actions</Text>
            </View>
            <View style={styles.quickActions}>
              {[
                { label: 'Log Meal', icon: 'restaurant', nav: 'Nutrition', color: colors.primary },
                { label: 'Log Water', icon: 'water', nav: 'WaterIntake', color: colors.waterBlue },
                { label: 'Workout', icon: 'barbell', nav: 'Workout', color: colors.accent },
                { label: 'Wellness', icon: 'heart', nav: 'Wellness', color: colors.danger },
                { label: 'Weight', icon: 'speedometer', nav: 'SmartWeight', color: '#9B59B6' },
              ].map((a) => (
                <TouchableOpacity key={a.label} style={styles.quickBtn} onPress={() => navigation.navigate(a.nav)}>
                  <View style={[styles.quickIcon, { backgroundColor: a.color + '20' }]}>
                    <Ionicons name={a.icon} size={22} color={a.color} />
                  </View>
                  <Text style={styles.quickLabel}>{a.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* ── AI tip ── */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="chatbubble-ellipses" size={20} color={colors.primary} />
              <Text style={styles.cardTitle}>AI Health Coach</Text>
            </View>
            <Text style={styles.aiText}>{aiMsg}</Text>
            <TouchableOpacity style={styles.aiChatBtn} onPress={() => navigation.navigate('AI')}>
              <Text style={styles.aiChatBtnText}>Ask a question</Text>
              <Ionicons name="arrow-forward" size={16} color={colors.primary} />
            </TouchableOpacity>
          </View>

          <View style={[styles.card, styles.quoteCard]}>
            <Ionicons name="chatbubble-ellipses-outline" size={20} color={colors.primaryLight} style={{ marginBottom: 8 }} />
            <Text style={styles.quoteText}>{quote}</Text>
          </View>

          <View style={{ height: 24 }} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.primary },
  scroll: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  greeting: { fontSize: 14, color: 'rgba(255,255,255,0.85)' },
  userName: { fontSize: 24, fontWeight: '800', color: '#fff' },
  notifBtn: { backgroundColor: 'rgba(255,255,255,0.2)', padding: 8, borderRadius: 12 },
  dateText: { fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 4 },
  content: { marginTop: -16, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: colors.background, padding: 16 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.textPrimary, marginBottom: 12, marginTop: 4 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary, flex: 1 },
  // Calendar
  calHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  calModeRow: { flexDirection: 'row', backgroundColor: colors.background, borderRadius: 10, padding: 3 },
  todayBtn: { backgroundColor: colors.primary + '20', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  todayBtnTxt: { fontSize: 13, fontWeight: '700', color: colors.primary },
  calModeBtn: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 8 },
  calModeBtnActive: { backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3, elevation: 2 },
  calModeTxt: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  calModeTxtActive: { color: colors.textPrimary },
  calNavRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  calNavBtn: { padding: 4 },
  calNavLabel: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  // Week strip
  weekRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dayCell: { alignItems: 'center', flex: 1 },
  dayLetter: { fontSize: 11, color: colors.textSecondary, fontWeight: '600', marginBottom: 4 },
  dayLetterSelected: { color: colors.primary },
  dayNumWrap: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  dayNumWrapSelected: { backgroundColor: colors.primary },
  dayNumWrapToday: { borderWidth: 1.5, borderColor: colors.primary },
  dayNum: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  dayNumSelected: { color: '#fff' },
  dayDot: { width: 4, height: 4, borderRadius: 2, marginTop: 3, backgroundColor: 'transparent' },
  dayDotActive: { backgroundColor: colors.primary },
  // Month grid
  monthDayHeaders: { flexDirection: 'row', marginBottom: 6 },
  monthDayHeader: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  monthCell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 4 },
  monthDayNum: { width: 30, height: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
  monthDayNumSelected: { backgroundColor: colors.primary },
  monthDayNumToday: { borderWidth: 1.5, borderColor: colors.primary },
  monthDayText: { fontSize: 13, fontWeight: '500', color: colors.textPrimary },
  monthDayTextSelected: { color: '#fff', fontWeight: '700' },
  monthDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.primary, marginTop: 1 },
  // Metrics
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  metricCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 8, elevation: 3 },
  metricLarge: { width: '100%' },
  metricSmall: { flex: 1, minWidth: '28%' },
  metricLabel: { fontSize: 12, color: colors.textSecondary, fontWeight: '600', textTransform: 'uppercase' },
  metricValue: { fontSize: 26, fontWeight: '800', color: colors.textPrimary, marginTop: 2 },
  metricSub: { fontSize: 12, color: colors.textSecondary },
  progressBar: { height: 5, backgroundColor: colors.border, borderRadius: 3, marginTop: 10, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  // Summary
  daysLoggedBadge: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  summaryGrid: { flexDirection: 'row', marginBottom: 10 },
  summaryCell: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  summaryCellBorder: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.border },
  summaryCellVal: { fontSize: 22, fontWeight: '800', color: colors.textPrimary, marginTop: 4 },
  summaryCellLbl: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  summaryFootnote: { fontSize: 12, color: colors.textSecondary, textAlign: 'center', marginBottom: 10 },
  emptyText: { fontSize: 13, color: colors.textSecondary, textAlign: 'center', paddingVertical: 12 },
  moodRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border },
  moodRowLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase' },
  moodChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  moodChip: { backgroundColor: colors.background, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 },
  moodChipText: { fontSize: 12, color: colors.textPrimary },
  // Quick actions
  quickActions: { flexDirection: 'row', justifyContent: 'space-between' },
  quickBtn: { alignItems: 'center', flex: 1 },
  quickIcon: { width: 50, height: 50, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  quickLabel: { fontSize: 11, color: colors.textSecondary, fontWeight: '600', textAlign: 'center' },
  // AI / quote
  aiText: { fontSize: 14, color: colors.textSecondary, lineHeight: 21 },
  aiChatBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  aiChatBtnText: { color: colors.primary, fontWeight: '600', fontSize: 14 },
  quoteCard: { backgroundColor: colors.primaryDark },
  quoteText: { fontSize: 14, color: 'rgba(255,255,255,0.9)', fontStyle: 'italic', lineHeight: 22 },
  trendRow: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  trendLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', marginBottom: 12 },
  chartContainer: { height: 90, marginBottom: 10, alignItems: 'center', justifyContent: 'center' },
  emptyTrendText: { fontSize: 12, color: colors.textLight, fontStyle: 'italic' },
  singlePointView: { flexDirection: 'row', alignItems: 'center', gap: 20, width: '100%', paddingHorizontal: 10 },
  currentWeightCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primary + '15', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: colors.primary },
  currentWeightVal: { fontSize: 20, fontWeight: '800', color: colors.primary },
  currentWeightUnit: { fontSize: 10, color: colors.primary, fontWeight: '600', textTransform: 'uppercase' },
  targetProgressBlock: { flex: 1 },
  targetTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary, marginBottom: 6 },
  targetProgressBar: { height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: 'hidden', marginBottom: 4 },
  targetProgressFill: { height: '100%', borderRadius: 3 },
  targetStatusText: { fontSize: 11, color: colors.textSecondary, fontWeight: '600' },
  targetHint: { fontSize: 12, color: colors.textLight, fontStyle: 'italic' },
  bmiStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bmiDot: { width: 8, height: 8, borderRadius: 4 },
  trendPoint: { alignItems: 'center' },
  trendDate: { fontSize: 9, color: colors.textLight, fontWeight: '600' },
  trendInfo: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  trendSub: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
});
