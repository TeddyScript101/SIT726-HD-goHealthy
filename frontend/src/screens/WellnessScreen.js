import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Modal,
  TextInput, Alert, Animated, Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import api from '../utils/api';

const MOODS = [
  { key: 'great', label: 'Great', emoji: '😄', color: colors.moodGreat },
  { key: 'good', label: 'Good', emoji: '😊', color: colors.moodGood },
  { key: 'okay', label: 'Okay', emoji: '😐', color: colors.moodOkay },
  { key: 'low', label: 'Low', emoji: '😔', color: colors.moodLow },
  { key: 'sad', label: 'Sad', emoji: '😢', color: colors.moodSad },
];

const MINDFULNESS = [
  { id: 'breathing', title: '4-7-8 Breathing', duration: '5 min', icon: 'leaf', color: '#3498DB', description: 'Inhale 4s → Hold 7s → Exhale 8s. Repeat 4 times. This activates the parasympathetic nervous system, reducing anxiety and promoting calm.' },
  { id: 'body_scan', title: 'Body Scan', duration: '10 min', icon: 'body', color: '#9B59B6', description: 'Slowly bring awareness to each part of your body from toes to head. Notice sensations without judgment. A great technique for releasing physical tension.' },
  { id: 'meditation', title: 'Mindful Meditation', duration: '15 min', icon: 'flower', color: '#27AE60', description: 'Sit comfortably, close eyes, focus on your breath. When thoughts arise, gently return attention to breathing. Start with 5 minutes and build up.' },
  { id: 'gratitude', title: 'Gratitude Journal', duration: '3 min', icon: 'heart', color: '#E67E22', description: 'Write down 3 things you are grateful for today. Research shows daily gratitude practice improves mood, sleep quality, and overall wellbeing.' },
];

export default function WellnessScreen() {
  const [mood, setMood] = useState(null);
  const [diary, setDiary] = useState('');
  const [completed, setCompleted] = useState([]);
  const [saving, setSaving] = useState(false);
  const [mindModal, setMindModal] = useState({ visible: false, item: null });
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSecs, setTimerSecs] = useState(0);
  const [timerTarget, setTimerTarget] = useState(300);
  const timerRef = useRef(null);
  const progressAnim = useRef(new Animated.Value(0)).current;

  useFocusEffect(
    useCallback(() => {
      fetchLog();
    }, [])
  );

  const fetchLog = async () => {
    try {
      const res = await api.get('/wellness');
      setMood(res.data.mood || null);
      setDiary(res.data.diaryEntry || '');
      setCompleted(res.data.mindfulnessCompleted || []);
    } catch {}
  };

  const saveDiary = async () => {
    setSaving(true);
    try {
      await api.post('/wellness/checkin', { mood, diaryEntry: diary, mindfulnessCompleted: completed });
      Alert.alert('Saved', 'Your wellness check-in has been saved.');
    } catch {
      Alert.alert('Error', 'Could not save check-in.');
    } finally {
      setSaving(false);
    }
  };

  const startTimer = (item) => {
    const secs = parseInt(item.duration) * 60;
    setTimerTarget(secs);
    setTimerSecs(0);
    setTimerRunning(true);
    progressAnim.setValue(0);
    Animated.timing(progressAnim, { toValue: 1, duration: secs * 1000, easing: Easing.linear, useNativeDriver: false }).start();
    timerRef.current = setInterval(() => {
      setTimerSecs((s) => {
        if (s + 1 >= secs) {
          clearInterval(timerRef.current);
          setTimerRunning(false);
          setCompleted((c) => c.includes(item.id) ? c : [...c, item.id]);
          return secs;
        }
        return s + 1;
      });
    }, 1000);
  };

  const stopTimer = () => {
    clearInterval(timerRef.current);
    setTimerRunning(false);
    progressAnim.setValue(0);
  };

  const fmtTime = (s) => `${String(Math.floor((timerTarget - s) / 60)).padStart(2, '0')}:${String((timerTarget - s) % 60).padStart(2, '0')}`;

  const progressWidth = progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Wellness</Text>
          <Text style={styles.dateText}>{new Date().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'short' })}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Daily Check-In</Text>
          <Text style={styles.moodPrompt}>How are you feeling today?</Text>
          <View style={styles.moodRow}>
            {MOODS.map((m) => (
              <TouchableOpacity
                key={m.key}
                style={[styles.moodBtn, mood === m.key && { backgroundColor: m.color + '25', borderColor: m.color, borderWidth: 2 }]}
                onPress={() => setMood(m.key)}
              >
                <Text style={styles.moodEmoji}>{m.emoji}</Text>
                <Text style={[styles.moodLabel, mood === m.key && { color: m.color, fontWeight: '700' }]}>{m.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {mood && (
            <View style={[styles.moodFeedback, { backgroundColor: MOODS.find((m) => m.key === mood)?.color + '15' }]}>
              <Text style={styles.moodFeedbackText}>
                {mood === 'great' ? "Fantastic! Keep riding that positive energy!" :
                 mood === 'good' ? "Great to hear! A bit of exercise can boost your mood even more." :
                 mood === 'okay' ? "That's alright. A short walk or breathing exercise might help." :
                 mood === 'low' ? "I'm sorry to hear that. Try the 4-7-8 breathing technique below." :
                 "It's okay to have tough days. Consider the body scan mindfulness below."}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Mindfulness Techniques</Text>
          <View style={styles.mindGrid}>
            {MINDFULNESS.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.mindCard, completed.includes(item.id) && styles.mindCardDone]}
                onPress={() => setMindModal({ visible: true, item })}
              >
                {completed.includes(item.id) && (
                  <View style={styles.doneBadge}>
                    <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
                  </View>
                )}
                <View style={[styles.mindIcon, { backgroundColor: item.color + '20' }]}>
                  <Ionicons name={item.icon} size={24} color={item.color} />
                </View>
                <Text style={styles.mindTitle}>{item.title}</Text>
                <Text style={styles.mindDuration}>{item.duration}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Diary</Text>
          <Text style={styles.diaryPrompt}>Write your thoughts for today...</Text>
          <TextInput
            style={styles.diaryInput}
            multiline
            numberOfLines={5}
            placeholder="How was your day? What are you grateful for? Any challenges?"
            placeholderTextColor={colors.textLight}
            value={diary}
            onChangeText={setDiary}
            textAlignVertical="top"
          />
          <TouchableOpacity style={styles.saveBtn} onPress={saveDiary} disabled={saving}>
            <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save Check-In'}</Text>
          </TouchableOpacity>
        </View>
        <View style={{ height: 24 }} />
      </ScrollView>

      <Modal visible={mindModal.visible} animationType="slide" presentationStyle="pageSheet">
        {mindModal.item && (
          <SafeAreaView style={styles.modalSafe}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => { setMindModal({ visible: false, item: null }); stopTimer(); }}>
                <Ionicons name="close" size={26} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.mindModalContent}>
              <View style={[styles.mindModalIcon, { backgroundColor: mindModal.item.color + '20' }]}>
                <Ionicons name={mindModal.item.icon} size={48} color={mindModal.item.color} />
              </View>
              <Text style={styles.mindModalTitle}>{mindModal.item.title}</Text>
              <Text style={styles.mindModalDuration}>{mindModal.item.duration}</Text>
              <Text style={styles.mindModalDesc}>{mindModal.item.description}</Text>

              <View style={styles.timerBox}>
                <Text style={styles.timerLabel}>{timerRunning ? 'Time Remaining' : 'Ready to Start'}</Text>
                <Text style={styles.timerDisplay}>{fmtTime(timerSecs)}</Text>
                {timerRunning && (
                  <View style={styles.timerBarBg}>
                    <Animated.View style={[styles.timerBarFill, { width: progressWidth, backgroundColor: mindModal.item.color }]} />
                  </View>
                )}
              </View>

              <TouchableOpacity
                style={[styles.timerBtn, { backgroundColor: timerRunning ? colors.danger : mindModal.item.color }]}
                onPress={() => timerRunning ? stopTimer() : startTimer(mindModal.item)}
              >
                <Ionicons name={timerRunning ? 'stop' : 'play'} size={22} color="#fff" />
                <Text style={styles.timerBtnText}>{timerRunning ? 'Stop' : 'Start Session'}</Text>
              </TouchableOpacity>

              {completed.includes(mindModal.item.id) && (
                <View style={styles.completedBadge}>
                  <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                  <Text style={styles.completedText}>Completed today!</Text>
                </View>
              )}
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: '#fff', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 14 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: colors.textPrimary },
  dateText: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  card: { marginHorizontal: 16, marginTop: 16, backgroundColor: '#fff', borderRadius: 18, padding: 18, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: 14 },
  moodPrompt: { fontSize: 13, color: colors.textSecondary, marginBottom: 14 },
  moodRow: { flexDirection: 'row', justifyContent: 'space-between' },
  moodBtn: { alignItems: 'center', padding: 10, borderRadius: 14, flex: 1, marginHorizontal: 2, borderWidth: 1.5, borderColor: 'transparent' },
  moodEmoji: { fontSize: 26 },
  moodLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 4 },
  moodFeedback: { marginTop: 14, borderRadius: 12, padding: 12 },
  moodFeedbackText: { fontSize: 13, color: colors.textPrimary, lineHeight: 20 },
  mindGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  mindCard: { width: '47%', backgroundColor: colors.background, borderRadius: 14, padding: 16, position: 'relative' },
  mindCardDone: { borderWidth: 1.5, borderColor: colors.primary },
  doneBadge: { position: 'absolute', top: 8, right: 8 },
  mindIcon: { width: 46, height: 46, borderRadius: 13, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  mindTitle: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  mindDuration: { fontSize: 12, color: colors.textSecondary, marginTop: 3 },
  diaryPrompt: { fontSize: 13, color: colors.textSecondary, marginBottom: 10 },
  diaryInput: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, fontSize: 14, color: colors.textPrimary, minHeight: 120, lineHeight: 22 },
  saveBtn: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 14 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  modalSafe: { flex: 1, backgroundColor: '#fff' },
  modalHeader: { paddingHorizontal: 20, paddingTop: 16, alignItems: 'flex-start' },
  mindModalContent: { alignItems: 'center', padding: 28 },
  mindModalIcon: { width: 90, height: 90, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginBottom: 18 },
  mindModalTitle: { fontSize: 24, fontWeight: '800', color: colors.textPrimary, textAlign: 'center' },
  mindModalDuration: { fontSize: 14, color: colors.textSecondary, marginTop: 4, marginBottom: 18 },
  mindModalDesc: { fontSize: 15, color: colors.textPrimary, lineHeight: 24, textAlign: 'center', marginBottom: 28 },
  timerBox: { alignItems: 'center', marginBottom: 24, width: '100%' },
  timerLabel: { fontSize: 13, color: colors.textSecondary, marginBottom: 6 },
  timerDisplay: { fontSize: 56, fontWeight: '200', color: colors.textPrimary },
  timerBarBg: { width: '100%', height: 6, backgroundColor: colors.border, borderRadius: 3, marginTop: 12, overflow: 'hidden' },
  timerBarFill: { height: '100%', borderRadius: 3 },
  timerBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, paddingVertical: 16, paddingHorizontal: 40, marginBottom: 16 },
  timerBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  completedBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  completedText: { color: colors.primary, fontWeight: '600', fontSize: 14 },
});
