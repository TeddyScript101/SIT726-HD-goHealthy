import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Modal,
  TextInput, Alert, Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { calculateBmiCalorieGoal } from '../utils/health';

const GOAL_FIELDS = [
  { key: 'weight', label: 'Target Weight', unit: 'kg', icon: 'scale', color: '#9B59B6' },
  { key: 'sleepHours', label: 'Sleep Goal', unit: 'hrs', icon: 'moon', color: '#2980B9' },
  { key: 'waterMl', label: 'Water Goal', unit: 'ml', icon: 'water', color: colors.waterBlue },
  { key: 'exerciseMinutes', label: 'Exercise Goal', unit: 'min/day', icon: 'barbell', color: colors.primary },
  { key: 'dailyCalories', label: 'Daily Calories', unit: 'kcal', icon: 'flame', color: colors.accent },
];

const INFO_FIELDS = [
  { key: 'age', label: 'Age', unit: 'years', keyboard: 'numeric' },
  { key: 'gender', label: 'Gender', unit: '', keyboard: 'default' },
  { key: 'height', label: 'Height', unit: 'cm', keyboard: 'numeric' },
  { key: 'currentWeight', label: 'Current Weight', unit: 'kg', keyboard: 'numeric' },
  { key: 'bmi', label: 'BMI', unit: '', keyboard: 'numeric' },
];

export default function ProfileScreen() {
  const { user, logout, updateUser, refreshUser } = useAuth();
  const [goalsModal, setGoalsModal] = useState(false);
  const [infoModal, setInfoModal] = useState(false);
  const [notifModal, setNotifModal] = useState(false);
  const [deviceModal, setDeviceModal] = useState(false);
  const [goalsDraft, setGoalsDraft] = useState(user?.goals || {});
  const [infoDraft, setInfoDraft] = useState(user?.personalInfo || {});
  const [notifs, setNotifs] = useState(user?.notifications || { waterReminder: true, workoutReminder: true, mealReminder: false });
  const [saving, setSaving] = useState(false);

  const initials = user?.name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'GH';

  const saveGoals = async () => {
    setSaving(true);
    try {
      await updateUser({ goals: goalsDraft });
      setGoalsModal(false);
      Alert.alert('Saved', 'Your goals have been updated.');
    } catch {
      Alert.alert('Error', 'Could not save goals.');
    } finally {
      setSaving(false);
    }
  };

  const saveInfo = async () => {
    setSaving(true);
    try {
      await updateUser({ personalInfo: infoDraft });
      setInfoModal(false);
      Alert.alert('Saved', 'Personal info updated.');
    } catch {
      Alert.alert('Error', 'Could not save info.');
    } finally {
      setSaving(false);
    }
  };

  const saveNotifs = async () => {
    setSaving(true);
    try {
      await updateUser({ notifications: notifs });
      setNotifModal(false);
    } catch {} finally { setSaving(false); }
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: logout },
    ]);
  };
  
  const handleClearRecords = () => {
    Alert.alert(
      'Clear All Records',
      'This will permanently delete all your logged data (water, workouts, meals, and mood). This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Clear All', 
          style: 'destructive', 
          onPress: async () => {
            try {
              setSaving(true);
              await api.delete('/data/clear-all');
              await refreshUser();
              Alert.alert('Success', 'All records have been cleared.');
            } catch (err) {
              Alert.alert('Error', 'Could not clear records. Please try again.');
            } finally {
              setSaving(false);
            }
          } 
        },
      ]
    );
  };

  const SettingRow = ({ icon, label, value, color, onPress }) => (
    <TouchableOpacity style={styles.settingRow} onPress={onPress}>
      <View style={[styles.settingIcon, { backgroundColor: (color || colors.primary) + '20' }]}>
        <Ionicons name={icon} size={20} color={color || colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.settingLabel}>{label}</Text>
        {value && <Text style={styles.settingValue}>{value}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={[colors.primaryDark, colors.primary]} style={styles.headerBg}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.userName}>{user?.name}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
        </LinearGradient>

        <View style={styles.content}>
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>My Goals</Text>
              <TouchableOpacity onPress={() => { setGoalsDraft(user?.goals || {}); setGoalsModal(true); }}>
                <Text style={styles.editText}>Edit</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.goalsGrid}>
              {GOAL_FIELDS.map((f) => (
                <View key={f.key} style={styles.goalChip}>
                  <Ionicons name={f.icon} size={16} color={f.color} />
                  <Text style={styles.goalChipVal}>{user?.goals?.[f.key] || '—'}</Text>
                  <Text style={styles.goalChipUnit}>{f.unit}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Settings</Text>
            <SettingRow icon="bluetooth" label="Connected Devices" value="SmartBottle X1" color="#2980B9" onPress={() => setDeviceModal(true)} />
            <View style={styles.divider} />
            <SettingRow 
              icon="person" 
              label="Personal Information" 
              value={`${user?.personalInfo?.currentWeight || '—'} kg · BMI ${user?.personalInfo?.bmi || '—'}`} 
              color="#9B59B6" 
              onPress={() => { setInfoDraft(user?.personalInfo || {}); setInfoModal(true); }} 
            />
            <View style={styles.divider} />
            <SettingRow icon="notifications" label="Notification Settings" color={colors.accent} onPress={() => setNotifModal(true)} />
            <View style={styles.divider} />
            <SettingRow icon="shield-checkmark" label="Privacy & Security" color={colors.primary} onPress={() => Alert.alert('Privacy', 'Your data is encrypted and never sold to third parties.')} />
            <View style={styles.divider} />
            <SettingRow icon="help-circle" label="Help & Support" color={colors.secondary} onPress={() => Alert.alert('Support', 'Contact: support@gohealthy.app')} />
            <View style={styles.divider} />
            <SettingRow icon="trash-outline" label="Clear All Records" color={colors.danger} onPress={handleClearRecords} />
          </View>

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color={colors.danger} />
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
          <View style={{ height: 24 }} />
        </View>
      </ScrollView>

      <Modal visible={goalsModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit My Goals</Text>
            <TouchableOpacity onPress={() => setGoalsModal(false)}>
              <Ionicons name="close" size={26} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent}>
            {GOAL_FIELDS.map((f) => (
              <View key={f.key} style={styles.editRow}>
                <View style={[styles.editIcon, { backgroundColor: f.color + '20' }]}>
                  <Ionicons name={f.icon} size={20} color={f.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.editLabel}>{f.label}</Text>
                  <Text style={styles.editUnit}>{f.unit}</Text>
                </View>
                <TextInput
                  style={styles.editInput}
                  keyboardType="numeric"
                  value={String(goalsDraft[f.key] || '')}
                  onChangeText={(v) => setGoalsDraft((d) => ({ ...d, [f.key]: Number(v) }))}
                />
              </View>
            ))}
            
            {/* BMI Suggestion Block */}
            <View style={styles.bmiSuggestionBox}>
              <View style={styles.bmiSuggestHeader}>
                <Ionicons name="bulb-outline" size={16} color={colors.primary} />
                <Text style={styles.bmiSuggestTitle}>BMI-Based Recommendation</Text>
              </View>
              {(() => {
                const rec = calculateBmiCalorieGoal(user?.personalInfo || {});
                return (
                  <View>
                    <Text style={styles.bmiSuggestText}>
                      Based on your current weight, height, and age, your recommended daily intake for <Text style={{fontWeight:'700'}}>{rec.strategy}</Text> is:
                    </Text>
                    <TouchableOpacity 
                      style={styles.applySuggestBtn}
                      onPress={() => setGoalsDraft(d => ({ ...d, dailyCalories: rec.dailyCalories }))}
                    >
                      <Text style={styles.applySuggestVal}>{rec.dailyCalories} kcal</Text>
                      <Text style={styles.applySuggestAction}>Apply Suggestion</Text>
                    </TouchableOpacity>
                  </View>
                );
              })()}
            </View>

            <TouchableOpacity style={styles.saveBtn} onPress={saveGoals} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save Goals'}</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal visible={infoModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Personal Information</Text>
            <TouchableOpacity onPress={() => setInfoModal(false)}>
              <Ionicons name="close" size={26} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent}>
            {INFO_FIELDS.map((f) => (
              <View key={f.key} style={styles.infoRow}>
                <Text style={styles.infoLabel}>{f.label} {f.unit ? `(${f.unit})` : ''}</Text>
                <TextInput
                  style={styles.infoInput}
                  keyboardType={f.keyboard}
                  value={String(infoDraft[f.key] || '')}
                  onChangeText={(v) => setInfoDraft((d) => ({ ...d, [f.key]: v }))}
                  placeholder={`Enter ${f.label.toLowerCase()}`}
                />
              </View>
            ))}
            <TouchableOpacity style={styles.saveBtn} onPress={saveInfo} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save Info'}</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal visible={notifModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Notification Settings</Text>
            <TouchableOpacity onPress={() => setNotifModal(false)}>
              <Ionicons name="close" size={26} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <View style={styles.modalContent}>
            {[
              { key: 'waterReminder', label: 'Water Reminders', sub: 'Remind every 2 hours' },
              { key: 'workoutReminder', label: 'Workout Reminder', sub: 'Daily at your chosen time' },
              { key: 'mealReminder', label: 'Meal Logging Reminder', sub: 'After meals' },
            ].map((n) => (
              <View key={n.key} style={styles.notifRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.notifLabel}>{n.label}</Text>
                  <Text style={styles.notifSub}>{n.sub}</Text>
                </View>
                <Switch
                  value={notifs[n.key]}
                  onValueChange={(v) => setNotifs((n2) => ({ ...n2, [n.key]: v }))}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="#fff"
                />
              </View>
            ))}
            <TouchableOpacity style={[styles.saveBtn, { marginTop: 24 }]} onPress={saveNotifs}>
              <Text style={styles.saveBtnText}>Save Settings</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      <Modal visible={deviceModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Connected Devices</Text>
            <TouchableOpacity onPress={() => setDeviceModal(false)}>
              <Ionicons name="close" size={26} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <View style={styles.modalContent}>
            <View style={styles.deviceCard}>
              <View style={styles.deviceIconBox}>
                <Ionicons name="water" size={32} color={colors.waterBlue} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.deviceName}>SmartBottle X1</Text>
                <View style={styles.deviceStatus}>
                  <View style={styles.statusDotGreen} />
                  <Text style={styles.deviceStatusText}>Connected via Bluetooth</Text>
                </View>
                <Text style={styles.deviceSub}>Battery: 87% · Last sync: just now</Text>
              </View>
              <TouchableOpacity>
                <Ionicons name="settings-outline" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.deviceHint}>
              Your SmartBottle syncs automatically when nearby. Open Water Intake to see real-time data.
            </Text>
            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.secondary, marginTop: 24 }]}
              onPress={() => Alert.alert('Scan', 'Scanning for nearby Bluetooth devices...')}>
              <Ionicons name="bluetooth" size={18} color="#fff" />
              <Text style={styles.saveBtnText}>Scan for New Device</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  headerBg: { paddingTop: 24, paddingBottom: 36, alignItems: 'center' },
  avatarCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.25)', justifyContent: 'center', alignItems: 'center', marginBottom: 12, borderWidth: 3, borderColor: 'rgba(255,255,255,0.5)' },
  avatarText: { fontSize: 30, fontWeight: '800', color: '#fff' },
  userName: { fontSize: 22, fontWeight: '700', color: '#fff' },
  userEmail: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 3 },
  content: { marginTop: -16, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: colors.background, paddingHorizontal: 16, paddingTop: 16 },
  card: { backgroundColor: '#fff', borderRadius: 18, padding: 18, marginBottom: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: 0 },
  editText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  goalsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  goalChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.background, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 },
  goalChipVal: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  goalChipUnit: { fontSize: 11, color: colors.textSecondary },
  settingRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 14 },
  settingIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  settingLabel: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  settingValue: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.border },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 14, paddingVertical: 15, borderWidth: 1.5, borderColor: colors.danger, marginBottom: 8 },
  logoutText: { color: colors.danger, fontWeight: '700', fontSize: 15 },
  modalSafe: { flex: 1, backgroundColor: '#fff' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  modalContent: { padding: 20 },
  editRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 12 },
  editIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  editLabel: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  editUnit: { fontSize: 12, color: colors.textSecondary },
  editInput: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, fontSize: 15, fontWeight: '700', color: colors.textPrimary, width: 80, textAlign: 'center' },
  infoRow: { marginBottom: 16 },
  infoLabel: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginBottom: 6 },
  infoInput: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: colors.textPrimary },
  saveBtn: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 24, flexDirection: 'row', justifyContent: 'center', gap: 8 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  notifRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  notifLabel: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  notifSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  deviceCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.waterBg, borderRadius: 16, padding: 16, gap: 14 },
  deviceIconBox: { width: 56, height: 56, borderRadius: 16, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  deviceName: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  deviceStatus: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  statusDotGreen: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary },
  deviceStatusText: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  deviceSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  deviceHint: { fontSize: 13, color: colors.textSecondary, marginTop: 14, lineHeight: 20 },
  bmiSuggestionBox: { backgroundColor: colors.background, borderRadius: 12, padding: 16, marginTop: 8 },
  bmiSuggestHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  bmiSuggestTitle: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  bmiSuggestText: { fontSize: 12, color: colors.textSecondary, lineHeight: 18 },
  applySuggestBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', borderRadius: 10, padding: 12, marginTop: 10, borderWidth: 1, borderColor: colors.primary + '30' },
  applySuggestVal: { fontSize: 16, fontWeight: '800', color: colors.primary },
  applySuggestAction: { fontSize: 12, fontWeight: '600', color: colors.primary, textTransform: 'uppercase' },
});
