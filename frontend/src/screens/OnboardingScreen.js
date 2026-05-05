import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/colors';
import { calculateBmiCalorieGoal } from '../utils/health';

export default function OnboardingScreen() {
  const { updateUser, user } = useAuth();
  
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!age || !gender || !height || !weight) {
      Alert.alert('Missing Info', 'Please fill out all fields so we can personalize your experience.');
      return;
    }

    const ageNum = parseInt(age, 10);
    const heightNum = parseFloat(height);
    const weightNum = parseFloat(weight);

    if (isNaN(ageNum) || isNaN(heightNum) || isNaN(weightNum)) {
      Alert.alert('Invalid Input', 'Please enter valid numbers for age, height, and weight.');
      return;
    }

    setLoading(true);

    try {
      // Calculate baseline goals based on utility
      const { dailyCalories, bmi } = calculateBmiCalorieGoal({
        age: ageNum,
        gender,
        height: heightNum,
        currentWeight: weightNum,
      });
      
      const waterMl = Math.round(weightNum * 35);

      const payload = {
        personalInfo: {
          age: ageNum,
          gender,
          height: heightNum,
          currentWeight: weightNum,
          bmi: parseFloat(bmi),
        },
        goals: {
          weight: weightNum,
          sleepHours: 8,
          waterMl,
          exerciseMinutes: 30,
          dailyCalories,
        }
      };

      await updateUser(payload);
      // Once updated, the AppNavigator will automatically re-render and navigate to MainTabs
    } catch (err) {
      Alert.alert('Error', 'Failed to save your details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          
          <View style={styles.header}>
            <Image source={require('../../assets/logo.png')} style={styles.logoImage} resizeMode="contain" />
            <Text style={styles.title}>Let's get to know you</Text>
            <Text style={styles.subtitle}>
              We'll use this info to calculate your daily calorie and water goals.
            </Text>
          </View>

          <View style={styles.form}>
            {/* Age */}
            <Text style={styles.label}>Age</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.input}
                placeholder="e.g. 25"
                placeholderTextColor={colors.textLight}
                keyboardType="numeric"
                value={age}
                onChangeText={setAge}
                maxLength={3}
              />
              <Text style={styles.unitText}>years</Text>
            </View>

            {/* Gender */}
            <Text style={styles.label}>Gender</Text>
            <View style={styles.genderRow}>
              {['Male', 'Female', 'Other'].map((g) => (
                <TouchableOpacity
                  key={g}
                  style={[styles.genderBtn, gender === g && styles.genderBtnActive]}
                  onPress={() => setGender(g)}
                >
                  <Text style={[styles.genderTxt, gender === g && styles.genderTxtActive]}>{g}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Height */}
            <Text style={styles.label}>Height</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.input}
                placeholder="e.g. 170"
                placeholderTextColor={colors.textLight}
                keyboardType="numeric"
                value={height}
                onChangeText={setHeight}
                maxLength={5}
              />
              <Text style={styles.unitText}>cm</Text>
            </View>

            {/* Weight */}
            <Text style={styles.label}>Weight</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.input}
                placeholder="e.g. 70"
                placeholderTextColor={colors.textLight}
                keyboardType="numeric"
                value={weight}
                onChangeText={setWeight}
                maxLength={5}
              />
              <Text style={styles.unitText}>kg</Text>
            </View>
          </View>

          <View style={{ flex: 1 }} />

          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.submitBtnText}>Continue</Text>
                <Ionicons name="arrow-forward" size={20} color="#fff" />
              </>
            )}
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flexGrow: 1, padding: 24, paddingBottom: 40 },
  header: { alignItems: 'center', marginTop: 10, marginBottom: 30 },
  logoImage: { width: 120, height: 120 },
  title: { fontSize: 28, fontWeight: '800', color: colors.textPrimary, textAlign: 'center', marginBottom: 10 },
  subtitle: { fontSize: 15, color: colors.textSecondary, textAlign: 'center', lineHeight: 22, paddingHorizontal: 10 },
  form: { width: '100%' },
  label: { fontSize: 14, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', marginBottom: 8, marginTop: 16 },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 12,
    borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: 16, height: 56,
  },
  input: { flex: 1, fontSize: 16, color: colors.textPrimary },
  unitText: { fontSize: 16, color: colors.textSecondary, fontWeight: '600', marginLeft: 8 },
  genderRow: { flexDirection: 'row', gap: 10 },
  genderBtn: {
    flex: 1, height: 50, borderRadius: 12,
    backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border,
    justifyContent: 'center', alignItems: 'center',
  },
  genderBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  genderTxt: { fontSize: 15, fontWeight: '600', color: colors.textSecondary },
  genderTxtActive: { color: '#fff' },
  submitBtn: {
    backgroundColor: colors.primary, borderRadius: 16,
    height: 60, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10,
    marginTop: 40,
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  submitBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
