import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function SmartWeightScreen({ navigation }) {
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [date] = useState(new Date().toISOString().split('T')[0]);
  
  const [metrics, setMetrics] = useState({
    weight: '',
    muscleMass: '',
    bodyFat: '',
    bmi: '',
    bodyWater: '',
    boneMass: '',
    visceralFat: '',
    metabolicAge: '',
  });
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/body-metrics?date=${date}`);
      if (res.data.weight) {
        setMetrics({
          weight: String(res.data.weight || ''),
          muscleMass: String(res.data.muscleMass || ''),
          bodyFat: String(res.data.bodyFat || ''),
          bmi: String(res.data.bmi || ''),
          bodyWater: String(res.data.bodyWater || ''),
          boneMass: String(res.data.boneMass || ''),
          visceralFat: String(res.data.visceralFat || ''),
          metabolicAge: String(res.data.metabolicAge || ''),
        });
      } else if (user?.personalInfo?.currentWeight) {
        // Pre-fill with current profile weight if no log exists for today
        setMetrics(m => ({ ...m, weight: String(user.personalInfo.currentWeight) }));
        calculateBmi(user.personalInfo.currentWeight);
      }
    } catch (err) {
      console.log('Error fetching metrics', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateBmi = (w) => {
    const weightNum = parseFloat(w);
    const heightCm = user?.personalInfo?.height;
    if (weightNum && heightCm) {
      const heightM = heightCm / 100;
      const bmiVal = (weightNum / (heightM * heightM)).toFixed(1);
      setMetrics(prev => ({ ...prev, bmi: String(bmiVal) }));
    }
  };

  const connectScale = () => {
    setConnecting(true);
    // Simulate connection delay
    setTimeout(() => {
      setConnecting(false);
      setConnected(true);
      
      // Simulate scale reading random values
      const weight = (70 + Math.random() * 5).toFixed(1);
      const muscle = (weight * 0.4 + Math.random() * 2).toFixed(1);
      const fat = (15 + Math.random() * 10).toFixed(1);
      const water = (55 + Math.random() * 5).toFixed(1);
      const bone = (2.5 + Math.random() * 0.5).toFixed(1);
      const visceral = Math.floor(Math.random() * 5) + 5;
      const age = (user?.personalInfo?.age || 25) + Math.floor(Math.random() * 5) - 2;

      setMetrics({
        weight,
        muscleMass: muscle,
        bodyFat: fat,
        bmi: '', // Will be calculated by useEffect or next line
        bodyWater: water,
        boneMass: bone,
        visceralFat: String(visceral),
        metabolicAge: String(age),
      });
      calculateBmi(weight);
      
      Alert.alert('Connected', 'Successfully received data from GoHealthy Smart Scale!');
    }, 1500);
  };

  const handleLog = async () => {
    if (!metrics.weight) {
      Alert.alert('Error', 'Weight is required.');
      return;
    }

    try {
      setSaving(true);
      
      const parseVal = (val) => {
        const num = parseFloat(val);
        return isNaN(num) ? null : num;
      };

      const payload = {
        date,
        weight: parseVal(metrics.weight) || 0,
        muscleMass: parseVal(metrics.muscleMass),
        bodyFat: parseVal(metrics.bodyFat),
        bmi: parseVal(metrics.bmi),
        bodyWater: parseVal(metrics.bodyWater),
        boneMass: parseVal(metrics.boneMass),
        visceralFat: parseVal(metrics.visceralFat),
        metabolicAge: parseVal(metrics.metabolicAge),
      };

      if (payload.weight === 0) {
        Alert.alert('Error', 'Please connect a scale to get a weight reading.');
        return;
      }

      await api.post('/body-metrics/log', payload);
      await refreshUser();
      Alert.alert('Success', 'Body metrics recorded successfully!');
      navigation.goBack();
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not save metrics. Please try again.';
      Alert.alert('Error', msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Smart Weight Log</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.infoCard}>
          <Ionicons name="barbell-outline" size={32} color={colors.primary} />
          <Text style={styles.infoTitle}>Track Your Composition</Text>
          <Text style={styles.infoSubtitle}>
            Log your advanced body metrics to see your progress over time.
          </Text>
          
          <TouchableOpacity 
            style={[styles.connectBtn, connected && styles.connectedBtn]} 
            onPress={connectScale}
            disabled={connecting || connected}
          >
            {connecting ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name={connected ? "checkmark-circle" : "bluetooth"} size={18} color="#fff" />
                <Text style={styles.connectBtnText}>
                  {connected ? "Connected to Smart Scale" : "Connect Smart Scale"}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.form}>
          <MetricInput 
            label="Weight (kg)" 
            value={metrics.weight} 
            onChangeText={(v) => {
              setMetrics(m => ({ ...m, weight: v }));
              calculateBmi(v);
            }}
            icon="speedometer-outline"
            placeholder="—"
            editable={false}
          />
          <MetricInput 
            label="BMI" 
            value={metrics.bmi} 
            onChangeText={(v) => setMetrics(m => ({ ...m, bmi: v }))}
            icon="body-outline"
            placeholder="—"
            editable={false}
          />
          <View style={styles.row}>
            <MetricInput 
              label="Muscle Mass (kg)" 
              value={metrics.muscleMass} 
              onChangeText={(v) => setMetrics(m => ({ ...m, muscleMass: v }))}
              icon="fitness-outline"
              placeholder="—"
              containerStyle={{ flex: 1 }}
              editable={false}
            />
            <MetricInput 
              label="Body Fat (%)" 
              value={metrics.bodyFat} 
              onChangeText={(v) => setMetrics(m => ({ ...m, bodyFat: v }))}
              icon="pie-chart-outline"
              placeholder="—"
              containerStyle={{ flex: 1, marginLeft: 12 }}
              editable={false}
            />
          </View>
          <View style={styles.row}>
            <MetricInput 
              label="Body Water (%)" 
              value={metrics.bodyWater} 
              onChangeText={(v) => setMetrics(m => ({ ...m, bodyWater: v }))}
              icon="water-outline"
              placeholder="—"
              containerStyle={{ flex: 1 }}
              editable={false}
            />
            <MetricInput 
              label="Bone Mass (kg)" 
              value={metrics.boneMass} 
              onChangeText={(v) => setMetrics(m => ({ ...m, boneMass: v }))}
              icon="skull-outline"
              placeholder="—"
              containerStyle={{ flex: 1, marginLeft: 12 }}
              editable={false}
            />
          </View>
          <View style={styles.row}>
            <MetricInput 
              label="Visceral Fat" 
              value={metrics.visceralFat} 
              onChangeText={(v) => setMetrics(m => ({ ...m, visceralFat: v }))}
              icon="disc-outline"
              placeholder="—"
              containerStyle={{ flex: 1 }}
              editable={false}
            />
            <MetricInput 
              label="Metabolic Age" 
              value={metrics.metabolicAge} 
              onChangeText={(v) => setMetrics(m => ({ ...m, metabolicAge: v }))}
              icon="calendar-outline"
              placeholder="—"
              containerStyle={{ flex: 1, marginLeft: 12 }}
              editable={false}
            />
          </View>
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={handleLog} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save Body Metrics</Text>}
        </TouchableOpacity>
        
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function MetricInput({ label, value, onChangeText, icon, placeholder, containerStyle, editable = true }) {
  return (
    <View style={[styles.inputGroup, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrapper, !editable && styles.disabledInput]}>
        <Ionicons name={icon} size={20} color={colors.textSecondary} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          keyboardType="numeric"
          placeholder={placeholder}
          placeholderTextColor={colors.textLight}
          editable={editable}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  content: { flex: 1, padding: 20 },
  infoCard: {
    backgroundColor: colors.primary + '10',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.primary + '20',
  },
  infoTitle: { fontSize: 18, fontWeight: '700', color: colors.primary, marginTop: 12, marginBottom: 4 },
  infoSubtitle: { fontSize: 13, color: colors.textSecondary, textAlign: 'center', lineHeight: 18, marginBottom: 16 },
  connectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 4,
  },
  connectedBtn: { backgroundColor: colors.secondary },
  connectBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  form: { gap: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  inputGroup: { marginBottom: 4 },
  label: { fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 8, marginLeft: 4 },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 56,
    borderWidth: 1,
    borderColor: colors.border,
  },
  disabledInput: { backgroundColor: colors.background, borderColor: colors.border },
  inputIcon: { marginRight: 12 },
  input: { flex: 1, fontSize: 16, color: colors.textPrimary, fontWeight: '600' },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 32,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
