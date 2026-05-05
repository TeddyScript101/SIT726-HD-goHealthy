import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal,
  TextInput, Alert, Animated, Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect, Defs, ClipPath, G } from 'react-native-svg';
import { colors } from '../theme/colors';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const BT_STATES = { OFF: 'off', SCANNING: 'scanning', CONNECTING: 'connecting', CONNECTED: 'connected' };
const QUICK_ML = [150, 250, 350, 500];

function WaterBottleSvg({ percentage }) {
  const pct = Math.min(Math.max(percentage, 0), 100);

  const BOTTLE_TOP = 58;
  const BOTTLE_H = 220;
  const fillH = (BOTTLE_H * pct) / 100;
  const fillY = BOTTLE_TOP + BOTTLE_H - fillH;

  const waterColor =
    pct > 75 ? '#1A5276' : pct > 50 ? '#2E86C1' : pct > 25 ? '#45B7D1' : '#7FB3D3';

  const BOTTLE_PATH =
    'M38,58 L38,26 Q38,14 48,14 L72,14 Q82,14 82,26 L82,58 Q97,72 101,95 L101,278 Q101,292 88,292 L32,292 Q19,292 19,278 L19,95 Q23,72 38,58 Z';

  return (
    <Svg width={120} height={310} viewBox="0 0 120 310">
      <Defs>
        <ClipPath id="bottleClip">
          <Path d={BOTTLE_PATH} />
        </ClipPath>
      </Defs>

      {/* Empty bottle background */}
      <Path
        d={BOTTLE_PATH}
        fill="rgba(255,255,255,0.10)"
        stroke="rgba(255,255,255,0.55)"
        strokeWidth={2}
      />

      {/* Water fill, clipped to bottle shape */}
      <G clipPath="url(#bottleClip)">
        <Rect x={19} y={fillY} width={82} height={fillH + 50} fill={waterColor} opacity={0.88} />
        {/* Wave shimmer at surface */}
        {pct > 0 && (
          <Rect x={19} y={fillY} width={82} height={7} fill="rgba(255,255,255,0.28)" />
        )}
        {/* Light reflection */}
        {fillH > 14 && (
          <Rect x={27} y={fillY + 10} width={12} height={fillH - 14} fill="rgba(255,255,255,0.10)" rx={6} />
        )}
      </G>

      {/* Bottle outline on top of water */}
      <Path
        d={BOTTLE_PATH}
        fill="none"
        stroke="rgba(255,255,255,0.75)"
        strokeWidth={2.5}
      />

      {/* Cap */}
      <Rect x={43} y={5} width={34} height={13} rx={4} fill="rgba(255,255,255,0.45)" stroke="rgba(255,255,255,0.65)" strokeWidth={1.5} />
      <Rect x={51} y={0} width={18} height={7} rx={3} fill="rgba(255,255,255,0.35)" />

      {/* Level tick marks */}
      {[25, 50, 75].map((p) => {
        const tickY = BOTTLE_TOP + BOTTLE_H - (BOTTLE_H * p) / 100;
        return <Rect key={p} x={19} y={tickY} width={9} height={1.5} fill="rgba(255,255,255,0.38)" />;
      })}

      {/* Side detail */}
      <Rect x={100} y={110} width={7} height={28} rx={3} fill="rgba(255,255,255,0.18)" />
      <Rect x={100} y={148} width={7} height={14} rx={3} fill="rgba(255,255,255,0.10)" />
    </Svg>
  );
}

export default function WaterIntakeScreen({ navigation }) {
  const { user } = useAuth();
  const [totalMl, setTotalMl] = useState(0);
  const [events, setEvents] = useState([]);
  const [btState, setBtState] = useState(BT_STATES.OFF);
  const [manualModal, setManualModal] = useState(false);
  const [manualMl, setManualMl] = useState('');
  const btTimerRef = useRef(null);
  const drinkTimerRef = useRef(null);
  const splashAnim = useRef(new Animated.Value(1)).current;
  const btPulseAnim = useRef(new Animated.Value(1)).current;
  const btPulseLoop = useRef(null);

  const goal = user?.goals?.waterMl || 2000;
  const pct = Math.min((totalMl / goal) * 100, 100);

  useEffect(() => {
    fetchLog();
    return () => {
      clearTimeout(btTimerRef.current);
      clearInterval(drinkTimerRef.current);
      btPulseLoop.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (btState === BT_STATES.SCANNING || btState === BT_STATES.CONNECTING) {
      btPulseLoop.current = Animated.loop(
        Animated.sequence([
          Animated.timing(btPulseAnim, { toValue: 1.15, duration: 600, useNativeDriver: true }),
          Animated.timing(btPulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      );
      btPulseLoop.current.start();
    } else {
      btPulseLoop.current?.stop();
      btPulseAnim.setValue(1);
    }
  }, [btState]);

  const fetchLog = async () => {
    try {
      const res = await api.get('/water');
      setTotalMl(res.data.totalMl || 0);
      setEvents(res.data.events || []);
    } catch {}
  };

  const splashEffect = () => {
    splashAnim.setValue(0.9);
    Animated.spring(splashAnim, { toValue: 1, friction: 3, tension: 200, useNativeDriver: true }).start();
  };

  const addWater = async (ml, source = 'manual') => {
    try {
      const res = await api.post('/water/add', { amountMl: ml, source });
      setTotalMl(res.data.totalMl);
      setEvents(res.data.events);
      splashEffect();
    } catch {
      Alert.alert('Error', 'Could not log water intake.');
    }
  };

  const connectBottle = () => {
    if (btState === BT_STATES.CONNECTED) {
      clearInterval(drinkTimerRef.current);
      setBtState(BT_STATES.OFF);
      return;
    }
    setBtState(BT_STATES.SCANNING);
    btTimerRef.current = setTimeout(() => {
      setBtState(BT_STATES.CONNECTING);
      btTimerRef.current = setTimeout(() => {
        setBtState(BT_STATES.CONNECTED);
        Vibration.vibrate(100);

        // First drink fires 1-2 seconds after connecting
        const firstDelay = Math.floor(Math.random() * 1000) + 1000;
        btTimerRef.current = setTimeout(async () => {
          const ml = Math.floor(Math.random() * 120) + 50;
          await addWater(ml, 'bottle');

          // Subsequent drinks every 25-35 seconds
          drinkTimerRef.current = setInterval(async () => {
            const ml2 = Math.floor(Math.random() * 120) + 50;
            await addWater(ml2, 'bottle');
          }, Math.floor(Math.random() * 10000) + 25000);
        }, firstDelay);
      }, 1500);
    }, 2000);
  };

  const removeEvent = (eventId) => {
    Alert.alert('Remove Entry', 'Remove this water entry?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive',
        onPress: async () => {
          try {
            const res = await api.delete(`/water/remove/${eventId}`);
            setTotalMl(res.data.totalMl);
            setEvents(res.data.events);
          } catch {}
        },
      },
    ]);
  };

  const handleManualAdd = async () => {
    const ml = parseInt(manualMl);
    if (!ml || ml <= 0 || ml > 2000) {
      Alert.alert('Invalid Amount', 'Please enter a value between 1 and 2000 ml.');
      return;
    }
    await addWater(ml);
    setManualModal(false);
    setManualMl('');
  };

  const fmtTime = (ts) =>
    new Date(ts).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' });

  const encouragement =
    pct >= 100 ? 'Goal achieved! Amazing work!'
    : pct >= 75 ? 'Almost there, keep drinking!'
    : pct >= 50 ? 'Halfway through your goal!'
    : pct >= 25 ? 'Good start, keep going!'
    : 'Start your hydration journey!';

  const BT_CONF = {
    [BT_STATES.OFF]:         { color: 'rgba(255,255,255,0.7)', bg: 'rgba(255,255,255,0.12)', text: 'Connect Smart Bottle', icon: 'bluetooth' },
    [BT_STATES.SCANNING]:    { color: '#AED6F1',               bg: 'rgba(174,214,241,0.15)', text: 'Scanning for SmartBottle X1...', icon: 'bluetooth' },
    [BT_STATES.CONNECTING]:  { color: '#F39C12',               bg: 'rgba(243,156,18,0.15)',  text: 'Connecting to SmartBottle X1...', icon: 'bluetooth' },
    [BT_STATES.CONNECTED]:   { color: '#2ECC71',               bg: 'rgba(46,204,113,0.15)',  text: 'SmartBottle X1  •  Connected', icon: 'bluetooth' },
  };
  const conf = BT_CONF[btState];

  return (
    <LinearGradient colors={['#1A3A5C', '#1A6FA8', '#2E9DC8']} style={styles.gradient}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Water Intake</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

          {/* Bottle + stats */}
          <View style={styles.bottleRow}>
            <Animated.View style={{ transform: [{ scale: splashAnim }] }}>
              <WaterBottleSvg percentage={pct} />
            </Animated.View>

            <View style={styles.statsBlock}>
              <Text style={styles.mlDisplay}>
                {totalMl}
                <Text style={styles.mlUnit}> ml</Text>
              </Text>
              <Text style={styles.goalText}>of {goal} ml goal</Text>

              <View style={styles.progressOuter}>
                <View style={[styles.progressInner, { width: `${pct}%` }]} />
              </View>

              <Text style={styles.pctText}>{Math.round(pct)}%</Text>
              <Text style={styles.encouragement}>{encouragement}</Text>

              {/* Breakdown */}
              <View style={styles.remainRow}>
                <Ionicons name="water-outline" size={14} color="rgba(255,255,255,0.65)" />
                <Text style={styles.remainText}>
                  {Math.max(goal - totalMl, 0)} ml remaining
                </Text>
              </View>
            </View>
          </View>

          {/* Bluetooth card */}
          <Animated.View style={[styles.btCard, { transform: [{ scale: btPulseAnim }] }]}>
            <TouchableOpacity style={[styles.btRow, { backgroundColor: conf.bg }]} onPress={connectBottle}>
              <Ionicons name={conf.icon} size={20} color={conf.color} />
              <Text style={[styles.btText, { color: conf.color }]}>{conf.text}</Text>
              {btState === BT_STATES.CONNECTED && <View style={styles.connDot} />}
              {btState === BT_STATES.OFF && <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.4)" />}
            </TouchableOpacity>
            {btState !== BT_STATES.OFF && (
              <Text style={styles.btSub}>
                {btState === BT_STATES.SCANNING    && 'Searching for nearby Bluetooth devices...'}
                {btState === BT_STATES.CONNECTING  && 'Establishing secure connection...'}
                {btState === BT_STATES.CONNECTED   && 'Receiving data automatically every ~20s. Tap to disconnect.'}
              </Text>
            )}
          </Animated.View>

          {/* Quick add */}
          <Text style={styles.sectionLabel}>Quick Add</Text>
          <View style={styles.quickRow}>
            {QUICK_ML.map((ml) => (
              <TouchableOpacity key={ml} style={styles.quickBtn} onPress={() => addWater(ml)}>
                <Ionicons name="water" size={16} color="#fff" />
                <Text style={styles.quickVal}>{ml}</Text>
                <Text style={styles.quickUnit}>ml</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={[styles.quickBtn, styles.quickCustom]} onPress={() => setManualModal(true)}>
              <Ionicons name="add-circle-outline" size={20} color="#fff" />
              <Text style={styles.quickVal}>Custom</Text>
            </TouchableOpacity>
          </View>

          {/* History */}
          <Text style={styles.sectionLabel}>Today's Log</Text>
          {events.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="water-outline" size={30} color="rgba(255,255,255,0.35)" />
              <Text style={styles.emptyText}>No drinks logged yet today.</Text>
            </View>
          ) : (
            [...events].reverse().map((ev) => (
              <View key={ev._id} style={styles.eventRow}>
                <View style={[styles.eventIcon, { backgroundColor: ev.source === 'bottle' ? 'rgba(46,204,113,0.2)' : 'rgba(255,255,255,0.12)' }]}>
                  <Ionicons
                    name={ev.source === 'bottle' ? 'bluetooth' : 'add-circle'}
                    size={15}
                    color={ev.source === 'bottle' ? '#2ECC71' : 'rgba(255,255,255,0.8)'}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.eventMl}>{ev.amountMl} ml</Text>
                  <Text style={styles.eventSrc}>
                    {ev.source === 'bottle' ? 'SmartBottle X1' : 'Manual entry'}  ·  {fmtTime(ev.timestamp)}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => removeEvent(ev._id)} style={styles.deleteBtn}>
                  <Ionicons name="trash-outline" size={15} color="rgba(255,255,255,0.45)" />
                </TouchableOpacity>
              </View>
            ))
          )}

          {/* Tips */}
          <View style={styles.tipsCard}>
            <View style={styles.tipsHeader}>
              <Ionicons name="bulb-outline" size={16} color="#F1C40F" />
              <Text style={styles.tipsTitle}>Hydration Tips</Text>
            </View>
            {[
              'Drink a glass of water first thing in the morning to boost metabolism.',
              'Sip water before each meal — it aids digestion and prevents overeating.',
              'Increase intake during workouts: 150–250 ml every 15–20 minutes.',
            ].map((tip, i) => (
              <View key={i} style={styles.tipRow}>
                <View style={styles.tipDot} />
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>

          <View style={{ height: 36 }} />
        </ScrollView>

        {/* Manual add modal */}
        <Modal visible={manualModal} animationType="fade" transparent>
          <View style={styles.overlay}>
            <View style={styles.manualCard}>
              <Text style={styles.manualTitle}>Log Water</Text>
              <Text style={styles.manualSub}>Enter the amount you drank</Text>

              <View style={styles.manualInputRow}>
                <TextInput
                  style={styles.manualInput}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={colors.textLight}
                  value={manualMl}
                  onChangeText={setManualMl}
                  autoFocus
                  maxLength={4}
                />
                <Text style={styles.manualUnitLabel}>ml</Text>
              </View>

              <View style={styles.presetRow}>
                {[150, 250, 350, 500].map((ml) => (
                  <TouchableOpacity key={ml} style={styles.presetChip} onPress={() => setManualMl(String(ml))}>
                    <Text style={styles.presetText}>{ml}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.manualBtns}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => { setManualModal(false); setManualMl(''); }}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.addBtn} onPress={handleManualAdd}>
                  <Text style={styles.addBtnText}>Add</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14 },
  backBtn: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },
  scrollContent: { paddingHorizontal: 20, paddingTop: 4 },

  bottleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 22 },
  statsBlock: { flex: 1, paddingLeft: 18 },
  mlDisplay: { fontSize: 46, fontWeight: '800', color: '#fff', lineHeight: 52 },
  mlUnit: { fontSize: 20, fontWeight: '400' },
  goalText: { fontSize: 13, color: 'rgba(255,255,255,0.65)', marginBottom: 12 },
  progressOuter: { height: 7, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 4, overflow: 'hidden', marginBottom: 8 },
  progressInner: { height: '100%', backgroundColor: '#2ECC71', borderRadius: 4 },
  pctText: { fontSize: 20, fontWeight: '700', color: '#2ECC71', marginBottom: 4 },
  encouragement: { fontSize: 13, color: 'rgba(255,255,255,0.85)', fontWeight: '600', marginBottom: 8 },
  remainRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  remainText: { fontSize: 12, color: 'rgba(255,255,255,0.6)' },

  btCard: { marginBottom: 22, borderRadius: 16, overflow: 'hidden' },
  btRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  btText: { fontSize: 14, fontWeight: '600', flex: 1 },
  connDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#2ECC71' },
  btSub: { fontSize: 12, color: 'rgba(255,255,255,0.55)', marginTop: 7, paddingHorizontal: 2 },

  sectionLabel: { fontSize: 14, fontWeight: '700', color: 'rgba(255,255,255,0.9)', marginBottom: 12 },
  quickRow: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  quickBtn: { flex: 1, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 14, paddingVertical: 14, alignItems: 'center', gap: 3 },
  quickCustom: { backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  quickVal: { fontSize: 15, fontWeight: '700', color: '#fff' },
  quickUnit: { fontSize: 10, color: 'rgba(255,255,255,0.65)' },

  emptyBox: { alignItems: 'center', paddingVertical: 24, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 16, gap: 10, marginBottom: 20 },
  emptyText: { color: 'rgba(255,255,255,0.45)', fontSize: 14 },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.09)', borderRadius: 14, padding: 13, marginBottom: 8 },
  eventIcon: { width: 34, height: 34, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  eventMl: { fontSize: 15, fontWeight: '700', color: '#fff' },
  eventSrc: { fontSize: 12, color: 'rgba(255,255,255,0.55)', marginTop: 2 },
  deleteBtn: { padding: 6 },

  tipsCard: { backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 16, padding: 16, marginTop: 4 },
  tipsHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  tipsTitle: { fontSize: 14, fontWeight: '700', color: '#fff' },
  tipRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 8 },
  tipDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#F1C40F', marginTop: 7, flexShrink: 0 },
  tipText: { fontSize: 13, color: 'rgba(255,255,255,0.75)', lineHeight: 20, flex: 1 },

  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 28 },
  manualCard: { backgroundColor: '#fff', borderRadius: 24, padding: 28, width: '100%', alignItems: 'center' },
  manualTitle: { fontSize: 20, fontWeight: '800', color: colors.textPrimary, marginBottom: 4 },
  manualSub: { fontSize: 14, color: colors.textSecondary, marginBottom: 22 },
  manualInputRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginBottom: 18 },
  manualInput: { fontSize: 52, fontWeight: '200', color: colors.textPrimary, textAlign: 'center', minWidth: 110, borderBottomWidth: 2, borderBottomColor: colors.border },
  manualUnitLabel: { fontSize: 20, color: colors.textSecondary },
  presetRow: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  presetChip: { borderWidth: 1.5, borderColor: '#2E9DC8', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  presetText: { color: '#2E9DC8', fontWeight: '700', fontSize: 14 },
  manualBtns: { flexDirection: 'row', gap: 12, width: '100%' },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1.5, borderColor: colors.border },
  cancelText: { color: colors.textSecondary, fontWeight: '600', fontSize: 15 },
  addBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center', backgroundColor: '#2E9DC8' },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
