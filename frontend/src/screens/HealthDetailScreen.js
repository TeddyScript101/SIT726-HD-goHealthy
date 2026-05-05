import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl,
  ActivityIndicator, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import api from '../utils/api';

const METRIC_CONFIG = [
  { key: 'weight', label: 'Weight', unit: 'kg', icon: 'speedometer', color: '#9B59B6' },
  { key: 'bmi', label: 'BMI', unit: '', icon: 'stats-chart', color: '#E74C3C' },
  { key: 'muscleMass', label: 'Muscle Mass', unit: 'kg', icon: 'barbell', color: '#27AE60' },
  { key: 'bodyFat', label: 'Body Fat', unit: '%', icon: 'flame', color: '#E67E22' },
  { key: 'bodyWater', label: 'Body Water', unit: '%', icon: 'water', color: '#2980B9' },
  { key: 'boneMass', label: 'Bone Mass', unit: 'kg', icon: 'layers', color: '#95A5A6' },
  { key: 'visceralFat', label: 'Visceral Fat', unit: 'Level', icon: 'fitness', color: '#D35400' },
  { key: 'metabolicAge', label: 'Metabolic Age', unit: 'yrs', icon: 'hourglass', color: '#34495E' },
];

const toStr = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
const getMonthStart = (d) => new Date(d.getFullYear(), d.getMonth(), 1);

// ─── MonthGrid Component ───
function MonthGrid({ monthRef, selectedDate, today, onSelectDate, onPrevMonth, onNextMonth }) {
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
    <View style={styles.calWrapper}>
      <View style={styles.calNavRow}>
        <TouchableOpacity onPress={onPrevMonth} style={styles.calNavBtn}>
          <Ionicons name="chevron-back" size={18} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.calNavLabel}>
          {monthRef.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' })}
        </Text>
        <TouchableOpacity onPress={onNextMonth} style={styles.calNavBtn}>
          <Ionicons name="chevron-forward" size={18} color={colors.primary} />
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
          return (
            <TouchableOpacity key={i} style={styles.monthCell} onPress={() => onSelectDate(ds)}>
              <View style={[
                styles.monthDayNum,
                isSelected && styles.monthDayNumSelected,
                isToday && !isSelected && styles.monthDayNumToday,
              ]}>
                <Text style={[styles.monthDayText, isSelected && styles.monthDayTextSelected]}>{day}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function HealthDetailScreen({ navigation, route }) {
  const today = toStr(new Date());
  const [date, setDate] = useState(route.params?.date || today);
  const [monthRef, setMonthRef] = useState(() => getMonthStart(new Date(date + 'T00:00:00')));
  const [showCalendar, setShowCalendar] = useState(false);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (d) => {
    setLoading(true);
    setMetrics(null); // Clear old data immediately to prevent "caching" feel
    try {
      const res = await api.get(`/body-metrics/history?start=${d}&end=${d}`);
      // Important: Ensure we only show data if it matches the current requested date
      setMetrics(res.data[0] || null);
    } catch (err) {
      console.log('Error loading health details', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(date);
  }, [date, loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData(date);
    setRefreshing(false);
  };

  const formattedDate = new Date(date + 'T00:00:00').toLocaleDateString('en-AU', {
    weekday: 'short', day: 'numeric', month: 'short'
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Health Insights</Text>
        <TouchableOpacity onPress={() => setShowCalendar(!showCalendar)} style={styles.calToggle}>
          <Ionicons name={showCalendar ? 'chevron-up' : 'calendar'} size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {showCalendar && (
        <View style={styles.calendarContainer}>
          <MonthGrid
            monthRef={monthRef}
            selectedDate={date}
            today={today}
            onSelectDate={(ds) => { setDate(ds); setShowCalendar(false); }}
            onPrevMonth={() => setMonthRef((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
            onNextMonth={() => setMonthRef((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
          />
        </View>
      )}

      <View style={styles.dateBar}>
        <Text style={styles.dateLabel}>Data for {formattedDate}</Text>
        {date === today && <View style={styles.todayBadge}><Text style={styles.todayBadgeText}>Today</Text></View>}
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Fetching metrics...</Text>
          </View>
        ) : !metrics ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconBox}>
              <Ionicons name="clipboard-outline" size={48} color={colors.textLight} />
            </View>
            <Text style={styles.emptyTitle}>No Data Found</Text>
            <Text style={styles.emptySub}>There is no record for this date.</Text>
            <TouchableOpacity 
              style={styles.logNowBtn}
              onPress={() => navigation.navigate('SmartWeight')}
            >
              <Text style={styles.logNowText}>Log Metrics</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.metricsList}>
            {METRIC_CONFIG.map((m) => (
              <View key={m.key} style={styles.metricItem}>
                <View style={[styles.iconBox, { backgroundColor: m.color + '15' }]}>
                  <Ionicons name={m.icon} size={22} color={m.color} />
                </View>
                <View style={styles.metricInfo}>
                  <Text style={styles.metricLabel}>{m.label}</Text>
                  <Text style={styles.metricValue}>
                    {metrics[m.key] ?? '—'} <Text style={styles.metricUnit}>{m.unit}</Text>
                  </Text>
                </View>
                {m.key === 'bmi' && metrics.bmi && (
                  <View style={[styles.statusBadge, { backgroundColor: metrics.bmi > 25 ? '#FDEDEC' : '#EAFAF1' }]}>
                    <Text style={[styles.statusText, { color: metrics.bmi > 25 ? colors.danger : colors.primary }]}>
                      {metrics.bmi > 25 ? 'Overweight' : 'Healthy'}
                    </Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  calToggle: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.primary + '10', borderRadius: 20 },
  calendarContainer: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 10 },
  dateBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, gap: 10 },
  dateLabel: { fontSize: 14, fontWeight: '700', color: colors.textSecondary },
  todayBadge: { backgroundColor: colors.primary, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  todayBadgeText: { fontSize: 10, color: '#fff', fontWeight: '800', textTransform: 'uppercase' },
  content: { flex: 1 },
  loadingBox: { marginTop: 80, alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 14, color: colors.textLight },
  emptyState: { padding: 40, alignItems: 'center', marginTop: 40 },
  emptyIconBox: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.border + '30', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginBottom: 8 },
  emptySub: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  logNowBtn: { backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  logNowText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  metricsList: { padding: 16 },
  metricItem: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    borderRadius: 16, padding: 16, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  iconBox: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  metricInfo: { flex: 1 },
  metricLabel: { fontSize: 13, color: colors.textSecondary, marginBottom: 2 },
  metricValue: { fontSize: 18, fontWeight: '800', color: colors.textPrimary },
  metricUnit: { fontSize: 12, fontWeight: '600', color: colors.textLight },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  // Calendar Styles
  calWrapper: { paddingHorizontal: 16 },
  calNavRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 12 },
  calNavBtn: { padding: 8, backgroundColor: colors.background, borderRadius: 10 },
  calNavLabel: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  monthDayHeaders: { flexDirection: 'row', marginBottom: 10 },
  monthDayHeader: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '700', color: colors.textLight },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  monthCell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 8 },
  monthDayNum: { width: 34, height: 34, borderRadius: 17, justifyContent: 'center', alignItems: 'center' },
  monthDayNumSelected: { backgroundColor: colors.primary },
  monthDayNumToday: { borderWidth: 2, borderColor: colors.primary },
  monthDayText: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  monthDayTextSelected: { color: '#fff', fontWeight: '800' },
});
