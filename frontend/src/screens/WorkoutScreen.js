import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Modal,
  Alert, FlatList,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import api from '../utils/api';

const EXERCISE_DB = {
  Cardio: [
    { name: 'Running', duration: 30, calPerMin: 10 },
    { name: 'Cycling', duration: 30, calPerMin: 8 },
    { name: 'Jump Rope', duration: 15, calPerMin: 12 },
    { name: 'Swimming', duration: 30, calPerMin: 9 },
    { name: 'HIIT Circuit', duration: 20, calPerMin: 14 },
  ],
  Arm: [
    { name: 'Bicep Curl', sets: 3, reps: 12 },
    { name: 'Tricep Dip', sets: 3, reps: 15 },
    { name: 'Hammer Curl', sets: 3, reps: 12 },
    { name: 'Overhead Press', sets: 4, reps: 10 },
    { name: 'Lateral Raise', sets: 3, reps: 15 },
  ],
  Leg: [
    { name: 'Squat', sets: 4, reps: 12 },
    { name: 'Lunges', sets: 3, reps: 16 },
    { name: 'Leg Press', sets: 3, reps: 12 },
    { name: 'Calf Raise', sets: 4, reps: 20 },
    { name: 'Deadlift', sets: 3, reps: 8 },
  ],
  Chest: [
    { name: 'Push Up', sets: 4, reps: 15 },
    { name: 'Bench Press', sets: 4, reps: 10 },
    { name: 'Chest Fly', sets: 3, reps: 12 },
    { name: 'Incline Press', sets: 3, reps: 10 },
    { name: 'Dips', sets: 3, reps: 12 },
  ],
  Back: [
    { name: 'Pull Up', sets: 3, reps: 8 },
    { name: 'Bent Over Row', sets: 3, reps: 12 },
    { name: 'Lat Pulldown', sets: 3, reps: 12 },
    { name: 'Seated Row', sets: 3, reps: 12 },
  ],
  Core: [
    { name: 'Plank', duration: 3, calPerMin: 5 },
    { name: 'Crunches', sets: 3, reps: 20 },
    { name: 'Russian Twist', sets: 3, reps: 20 },
    { name: 'Leg Raise', sets: 3, reps: 15 },
  ],
};

const CAT_COLORS = {
  Cardio: '#E74C3C', Arm: '#9B59B6', Leg: '#27AE60',
  Chest: '#2980B9', Back: '#E67E22', Core: '#F39C12',
};

const exDetail = (ex) =>
  ex.sets ? `${ex.sets} sets × ${ex.reps} reps` : `${ex.duration} min`;

export default function WorkoutScreen() {
  const insets = useSafeAreaInsets();
  const [categories, setCategories] = useState(['Cardio', 'Arm', 'Leg', 'Chest']);
  const [records, setRecords] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [addCatModal, setAddCatModal] = useState(false);
  const [sessionModal, setSessionModal] = useState(false);
  const [playlist, setPlaylist] = useState([]);
  const [playlistIdx, setPlaylistIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const timer = useRef(null);

  useFocusEffect(
    useCallback(() => {
      fetchLog();
    }, [])
  );

  const fetchLog = async () => {
    try {
      const res = await api.get('/workout');
      setCategories(res.data.preferredCategories || ['Cardio', 'Arm', 'Leg', 'Chest']);
      setRecords(res.data.exercises || []);
    } catch {}
  };

  const startWorkout = () => {
    const list = categories.flatMap((cat) =>
      (EXERCISE_DB[cat] || []).map((ex) => ({ ...ex, category: cat }))
    );
    if (list.length === 0) {
      Alert.alert('No exercises', 'Add at least one category first.');
      return;
    }
    setPlaylist(list);
    setPlaylistIdx(0);
    setElapsed(0);
    setPaused(false);
    setSessionModal(true);
    timer.current = setInterval(() => setElapsed((e) => e + 1), 1000);
  };

  const nextExercise = () => {
    if (playlistIdx < playlist.length - 1) {
      setPlaylistIdx((i) => i + 1);
    } else {
      finishWorkout();
    }
  };

  const togglePause = () => {
    if (paused) {
      timer.current = setInterval(() => setElapsed((e) => e + 1), 1000);
      setPaused(false);
    } else {
      clearInterval(timer.current);
      setPaused(true);
    }
  };

  const exitWorkout = () => {
    clearInterval(timer.current);
    Alert.alert(
      'Discard Workout?',
      'Your progress will not be saved.',
      [
        {
          text: 'Keep Going', style: 'cancel',
          onPress: () => {
            if (!paused) timer.current = setInterval(() => setElapsed((e) => e + 1), 1000);
          },
        },
        { text: 'Discard', style: 'destructive', onPress: () => setSessionModal(false) },
      ]
    );
  };

  const finishWorkout = async () => {
    clearInterval(timer.current);
    const done = playlist.slice(0, playlistIdx + 1);
    Alert.alert(
      'Save Workout?',
      `${done.length} of ${playlist.length} exercises completed.`,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => { if (!paused) timer.current = setInterval(() => setElapsed((e) => e + 1), 1000); } },
        {
          text: 'Save', onPress: async () => {
            try {
              const mins = Math.round(elapsed / 60);
              const cals = done.reduce((s, e) => s + (e.calPerMin ? e.calPerMin * (e.duration || 5) : 30), 0);
              await api.post('/workout/save', { exercises: done, totalDurationMinutes: mins, caloriesBurned: cals });
              fetchLog();
            } catch {}
            setSessionModal(false);
          },
        },
      ]
    );
  };

  const removeCategory = (cat) => {
    setCategories((c) => c.filter((x) => x !== cat));
  };

  const addCategory = (cat) => {
    if (!categories.includes(cat)) setCategories((c) => [...c, cat]);
    setAddCatModal(false);
  };

  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const allCats = Object.keys(EXERCISE_DB);
  const available = allCats.filter((c) => !categories.includes(c));
  const currentEx = playlist[playlistIdx];
  const progress = playlist.length > 0 ? (playlistIdx + 1) / playlist.length : 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Workout</Text>
        </View>

        <TouchableOpacity style={styles.startBtn} onPress={startWorkout}>
          <Ionicons name="play-circle" size={26} color="#fff" />
          <Text style={styles.startBtnText}>Start Workout</Text>
        </TouchableOpacity>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Preferred Categories</Text>
            <TouchableOpacity onPress={() => setEditMode((v) => !v)}>
              <Text style={[styles.editText, editMode && styles.editTextActive]}>
                {editMode ? 'Done' : 'Edit'}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.catGrid}>
            {categories.map((cat) => (
              <View key={cat} style={styles.catCardWrapper}>
                <TouchableOpacity
                  style={[styles.catCard, { backgroundColor: (CAT_COLORS[cat] || colors.primary) + '18' }]}
                  onPress={() => !editMode && Alert.alert(cat, `${EXERCISE_DB[cat]?.length || 0} exercises in this category.`)}
                  activeOpacity={editMode ? 1 : 0.7}
                >
                  <View style={[styles.catDot, { backgroundColor: CAT_COLORS[cat] || colors.primary }]} />
                  <Text style={[styles.catLabel, { color: CAT_COLORS[cat] || colors.primary }]}>{cat}</Text>
                  <Text style={styles.catCount}>{EXERCISE_DB[cat]?.length || 0} exercises</Text>
                </TouchableOpacity>
                {editMode && (
                  <TouchableOpacity style={styles.removeBadge} onPress={() => removeCategory(cat)}>
                    <Ionicons name="remove-circle" size={22} color={colors.danger} />
                  </TouchableOpacity>
                )}
              </View>
            ))}
            {!editMode && (
              <TouchableOpacity style={styles.addCatBtn} onPress={() => setAddCatModal(true)}>
                <Ionicons name="add" size={22} color={colors.primary} />
                <Text style={styles.addCatText}>Add</Text>
              </TouchableOpacity>
            )}
          </View>
          {editMode && available.length > 0 && (
            <TouchableOpacity style={styles.addMoreRow} onPress={() => { setEditMode(false); setAddCatModal(true); }}>
              <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
              <Text style={styles.addMoreText}>Add a category</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Record</Text>
          {records.length === 0 ? (
            <Text style={styles.emptyText}>No workouts logged today. Start your session above!</Text>
          ) : (
            records.map((r, i) => (
              <View key={i} style={styles.recordItem}>
                <View style={[styles.recordDot, { backgroundColor: CAT_COLORS[r.category] || colors.primary }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordName}>{r.name}</Text>
                  <Text style={styles.recordDetail}>
                    {r.sets ? `${r.sets} sets × ${r.reps} reps` : `${r.duration} min`}
                  </Text>
                </View>
                <Text style={styles.recordCat}>{r.category}</Text>
              </View>
            ))
          )}
        </View>
        <View style={{ height: 24 }} />
      </ScrollView>

      {/* Active Workout Session Modal */}
      <Modal visible={sessionModal} animationType="slide" presentationStyle="fullScreen">
        <View style={[styles.sessionSafe, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
          {/* Header bar */}
          <View style={styles.sessionTopBar}>
            <TouchableOpacity style={styles.sessionIconBtn} onPress={exitWorkout} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
            <View style={styles.sessionTimerBlock}>
              <Text style={styles.sessionTopLabel}>Active Workout</Text>
              <Text style={[styles.sessionTopTimer, paused && styles.sessionTopTimerPaused]}>
                {fmtTime(elapsed)}
              </Text>
            </View>
            <TouchableOpacity style={styles.sessionIconBtn} onPress={togglePause} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <Ionicons name={paused ? 'play' : 'pause'} size={24} color={colors.primary} />
            </TouchableOpacity>
          </View>

          {/* Progress bar */}
          <View style={styles.progressRow}>
            <Text style={styles.progressLabel}>
              Exercise {playlistIdx + 1} of {playlist.length}
            </Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
            </View>
          </View>

          {/* Current exercise card */}
          {currentEx && (
            <View style={[styles.currentCard, { borderColor: CAT_COLORS[currentEx.category] || colors.primary }]}>
              <View style={[styles.currentCardBadge, { backgroundColor: (CAT_COLORS[currentEx.category] || colors.primary) + '18' }]}>
                <Text style={[styles.currentCardCat, { color: CAT_COLORS[currentEx.category] || colors.primary }]}>
                  {currentEx.category}
                </Text>
              </View>
              <Text style={styles.currentName}>{currentEx.name}</Text>
              <Text style={styles.currentDetail}>{exDetail(currentEx)}</Text>
            </View>
          )}

          {/* Upcoming queue */}
          <Text style={styles.queueLabel}>Up Next</Text>
          <FlatList
            data={playlist.slice(playlistIdx + 1)}
            keyExtractor={(_, i) => String(i)}
            style={styles.queueList}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <Text style={styles.queueEmpty}>This is the last exercise!</Text>
            }
            renderItem={({ item, index }) => (
              <View style={styles.queueItem}>
                <View style={[styles.queueDot, { backgroundColor: CAT_COLORS[item.category] || colors.primary }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.queueName}>{item.name}</Text>
                  <Text style={styles.queueDetail}>{exDetail(item)}</Text>
                </View>
                <Text style={styles.queueCat}>{item.category}</Text>
              </View>
            )}
          />

          {/* Paused banner */}
          {paused && (
            <View style={styles.pausedBanner}>
              <Ionicons name="pause-circle" size={16} color={colors.warning} />
              <Text style={styles.pausedText}>Paused — tap play to resume</Text>
            </View>
          )}

          {/* Action buttons */}
          <View style={styles.sessionActions}>
            <TouchableOpacity style={styles.nextBtn} onPress={nextExercise}>
              <Text style={styles.nextBtnText}>
                {playlistIdx < playlist.length - 1 ? 'Next Exercise' : 'Finish Workout'}
              </Text>
              <Ionicons
                name={playlistIdx < playlist.length - 1 ? 'arrow-forward' : 'checkmark'}
                size={20}
                color="#fff"
              />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Add Category Modal */}
      <Modal visible={addCatModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Category</Text>
            <TouchableOpacity onPress={() => setAddCatModal(false)}>
              <Ionicons name="close" size={26} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          {available.length === 0 ? (
            <Text style={{ padding: 20, color: colors.textSecondary }}>All categories added!</Text>
          ) : (
            available.map((cat) => (
              <TouchableOpacity key={cat} style={styles.exItem} onPress={() => addCategory(cat)}>
                <View style={[styles.catDot, { backgroundColor: CAT_COLORS[cat] || colors.primary }]} />
                <Text style={styles.exName}>{cat}</Text>
                <Ionicons name="add-circle" size={24} color={colors.primary} />
              </TouchableOpacity>
            ))
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: '#fff', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 14 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: colors.textPrimary },
  startBtn: {
    margin: 16, backgroundColor: colors.primary, borderRadius: 16,
    paddingVertical: 18, flexDirection: 'row', justifyContent: 'center',
    alignItems: 'center', gap: 10,
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35, shadowRadius: 10, elevation: 6,
  },
  startBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  section: {
    marginHorizontal: 16, marginBottom: 16, backgroundColor: '#fff',
    borderRadius: 16, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  editText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  editTextActive: { color: colors.textSecondary },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  catCardWrapper: { width: '47%', position: 'relative' },
  catCard: { borderRadius: 14, padding: 14, justifyContent: 'center' },
  catDot: { width: 10, height: 10, borderRadius: 5, marginBottom: 6 },
  catLabel: { fontSize: 15, fontWeight: '700' },
  catCount: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  removeBadge: { position: 'absolute', top: -8, right: -8, backgroundColor: '#fff', borderRadius: 11 },
  addCatBtn: {
    width: '47%', borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed',
    borderColor: colors.primary, padding: 14, justifyContent: 'center', alignItems: 'center',
  },
  addCatText: { color: colors.primary, fontSize: 13, fontWeight: '600', marginTop: 4 },
  addMoreRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  addMoreText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  emptyText: { color: colors.textSecondary, fontSize: 13, textAlign: 'center', paddingVertical: 16 },
  recordItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 10 },
  recordDot: { width: 10, height: 10, borderRadius: 5 },
  recordName: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  recordDetail: { fontSize: 12, color: colors.textSecondary },
  recordCat: { fontSize: 11, color: colors.textSecondary },
  // Session modal
  sessionSafe: { flex: 1, backgroundColor: colors.background },
  sessionTopBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  sessionIconBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background, borderRadius: 20 },
  sessionTimerBlock: { alignItems: 'center' },
  sessionTopLabel: { fontSize: 11, color: colors.textSecondary, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  sessionTopTimer: { fontSize: 28, fontWeight: '300', color: colors.textPrimary, marginTop: 2 },
  sessionTopTimerPaused: { color: colors.textLight },
  pausedBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: 16, marginTop: 4, backgroundColor: colors.warning + '18', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  pausedText: { fontSize: 13, color: colors.warning, fontWeight: '600' },
  progressRow: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  progressLabel: { fontSize: 13, color: colors.textSecondary, marginBottom: 6 },
  progressTrack: { height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: 6, backgroundColor: colors.primary, borderRadius: 3 },
  currentCard: {
    marginHorizontal: 16, backgroundColor: '#fff', borderRadius: 20,
    padding: 24, borderLeftWidth: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 8, elevation: 3,
  },
  currentCardBadge: { alignSelf: 'flex-start', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 12 },
  currentCardCat: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  currentName: { fontSize: 26, fontWeight: '800', color: colors.textPrimary, marginBottom: 6 },
  currentDetail: { fontSize: 16, color: colors.textSecondary },
  queueLabel: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginHorizontal: 20, marginTop: 20, marginBottom: 8 },
  queueList: { flex: 1, paddingHorizontal: 16 },
  queueEmpty: { color: colors.textSecondary, fontSize: 13, textAlign: 'center', paddingVertical: 16 },
  queueItem: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    borderRadius: 12, padding: 14, marginBottom: 8, gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  queueDot: { width: 8, height: 8, borderRadius: 4 },
  queueName: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  queueDetail: { fontSize: 12, color: colors.textSecondary, marginTop: 1 },
  queueCat: { fontSize: 11, color: colors.textSecondary },
  sessionActions: { padding: 16 },
  nextBtn: {
    backgroundColor: colors.primary, borderRadius: 16, paddingVertical: 16,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8,
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  nextBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  // Add category modal
  modalSafe: { flex: 1, backgroundColor: '#fff' },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  exItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 12 },
  exName: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.textPrimary },
});
