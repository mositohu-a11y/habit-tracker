import { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Animated, Dimensions, SafeAreaView, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as theme from '../utils/theme';
import { tapHaptic, celebrateHaptic } from '../utils/haptics';
import { requestPermission, scheduleDailyNotifications } from '../utils/notifications';

const { width } = Dimensions.get('window');

const SUGGESTED = [
  { id: 's1', label: 'Drink 8 glasses of water', emoji: '💧', color: theme.HABIT_COLORS[4] },
  { id: 's2', label: 'Exercise 30 minutes', emoji: '🏃', color: theme.HABIT_COLORS[0] },
  { id: 's3', label: 'Read for 20 minutes', emoji: '📚', color: theme.HABIT_COLORS[1] },
  { id: 's4', label: 'Meditate', emoji: '🧘', color: theme.HABIT_COLORS[7] },
  { id: 's5', label: 'No screens before bed', emoji: '🌙', color: theme.HABIT_COLORS[3] },
  { id: 's6', label: 'Eat a healthy meal', emoji: '🍎', color: theme.HABIT_COLORS[2] },
];

const MAX_SELECT = 5;

const CHALLENGE_OPTIONS = [
  { days: 3,  label: '3-Day',  desc: 'Quick win',       emoji: '⚡' },
  { days: 7,  label: '7-Day',  desc: 'Build momentum',  emoji: '🔥' },
  { days: 30, label: '30-Day', desc: 'Real change',      emoji: '🏆' },
];

export default function OnboardingScreen({ onComplete }) {
  const [step, setStep] = useState(0);
  const [habits, setHabits] = useState(SUGGESTED);
  const [selected, setSelected] = useState([]);
  const [customInput, setCustomInput] = useState('');
  const [challengeDays, setChallengeDays] = useState(7);
  const slideAnim = useRef(new Animated.Value(0)).current;

  function nextStep() {
    tapHaptic();
    Animated.timing(slideAnim, {
      toValue: -width,
      duration: 280,
      useNativeDriver: true,
    }).start(() => {
      setStep(1);
      slideAnim.setValue(width);
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 60,
        friction: 10,
        useNativeDriver: true,
      }).start();
    });
  }

  function toggleHabit(id) {
    tapHaptic();
    setSelected(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id].slice(0, MAX_SELECT)
    );
  }

  function addCustomHabit() {
    const label = customInput.trim();
    if (!label) return;
    tapHaptic();
    const colorIndex = habits.length % theme.HABIT_COLORS.length;
    const emojiIndex = habits.length % theme.HABIT_EMOJIS.length;
    const newHabit = {
      id: `custom_${Date.now()}`,
      label,
      emoji: theme.HABIT_EMOJIS[emojiIndex],
      color: theme.HABIT_COLORS[colorIndex],
    };
    setHabits(prev => [...prev, newHabit]);
    setSelected(prev => [...prev, newHabit.id].slice(0, MAX_SELECT));
    setCustomInput('');
  }

  async function startChallenge() {
    celebrateHaptic();
    try {
      const granted = await requestPermission();
      if (granted) await scheduleDailyNotifications();
    } catch (e) {
      console.warn('Notification setup failed:', e);
    }
    const challengeHabits = habits.filter(h => selected.includes(h.id));
    onComplete(challengeHabits, selected, challengeDays);
  }

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar style="light" />
      <Animated.View style={[s.container, { transform: [{ translateX: slideAnim }] }]}>
        {step === 0 ? (
          <View style={s.page}>
            <Text style={s.emoji}>🎯</Text>
            <Text style={s.title}>Build habits that{'\n'}actually stick.</Text>
            <Text style={s.subtitle}>
              Track your habits daily, earn streaks, and complete challenges — all in under 60 seconds a day.
            </Text>
            <View style={s.pillRow}>
              {['Streaks', 'Challenges', 'Progress', 'Rewards'].map(p => (
                <View key={p} style={s.pill}>
                  <Text style={s.pillText}>{p}</Text>
                </View>
              ))}
            </View>
            <TouchableOpacity style={s.btn} onPress={nextStep}>
              <Text style={s.btnText}>Get Started</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <View style={s.page}>
              <Text style={s.challengeTitle}>Your Challenge</Text>
              <Text style={s.subtitle}>Pick a duration, then choose up to {MAX_SELECT} habits.</Text>

              {/* Duration picker */}
              <View style={s.durationRow}>
                {CHALLENGE_OPTIONS.map(opt => (
                  <TouchableOpacity
                    key={opt.days}
                    style={[s.durationCard, challengeDays === opt.days && s.durationCardActive]}
                    onPress={() => { tapHaptic(); setChallengeDays(opt.days); }}
                    activeOpacity={0.75}
                  >
                    <Text style={s.durationEmoji}>{opt.emoji}</Text>
                    <Text style={[s.durationLabel, challengeDays === opt.days && s.durationLabelActive]}>{opt.label}</Text>
                    <Text style={s.durationDesc}>{opt.desc}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <ScrollView style={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                {habits.map(h => {
                  const isOn = selected.includes(h.id);
                  const atMax = selected.length >= MAX_SELECT && !isOn;
                  return (
                    <TouchableOpacity
                      key={h.id}
                      style={[s.habitCard, isOn && { borderColor: h.color, backgroundColor: h.color + '18' }, atMax && { opacity: 0.4 }]}
                      onPress={() => !atMax && toggleHabit(h.id)}
                      activeOpacity={0.75}
                    >
                      <View style={[s.habitIcon, { backgroundColor: h.color + '30' }]}>
                        <Text style={s.habitEmoji}>{h.emoji}</Text>
                      </View>
                      <Text style={[s.habitLabel, isOn && { color: h.color, fontWeight: '700' }]}>{h.label}</Text>
                      {isOn && <View style={[s.checkDot, { backgroundColor: h.color }]}><Text style={s.checkMark}>✓</Text></View>}
                    </TouchableOpacity>
                  );
                })}

                {/* Custom habit input */}
                <View style={s.customRow}>
                  <TextInput
                    style={s.customInput}
                    value={customInput}
                    onChangeText={setCustomInput}
                    placeholder="Add your own habit…"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    returnKeyType="done"
                    onSubmitEditing={addCustomHabit}
                    editable={selected.length < MAX_SELECT || customInput.length > 0}
                  />
                  <TouchableOpacity
                    style={[s.customBtn, !customInput.trim() && { opacity: 0.3 }]}
                    onPress={addCustomHabit}
                    disabled={!customInput.trim()}
                  >
                    <Text style={s.customBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ height: 12 }} />
              </ScrollView>

              <TouchableOpacity
                style={[s.btn, selected.length === 0 && s.btnDisabled]}
                onPress={startChallenge}
                disabled={selected.length === 0}
              >
                <Text style={s.btnText}>
                  {selected.length === 0 ? 'Pick at least 1 habit' : `Start ${challengeDays}-Day Challenge →`}
                </Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        )}
      </Animated.View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.PURPLE },
  container: { flex: 1 },
  page: { flex: 1, paddingHorizontal: 28, paddingTop: 40, paddingBottom: 24 },
  emoji: { fontSize: 64, textAlign: 'center', marginBottom: 20 },
  title: { fontSize: 36, fontWeight: '800', color: '#fff', textAlign: 'center', lineHeight: 44, marginBottom: 16 },
  challengeTitle: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 10 },
  subtitle: { fontSize: 16, color: 'rgba(255,255,255,0.75)', lineHeight: 24, marginBottom: 28, textAlign: 'left' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 40, justifyContent: 'center' },
  pill: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  pillText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  scroll: { flex: 1, marginBottom: 16 },
  habitCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16, padding: 16, marginBottom: 10,
    borderWidth: 2, borderColor: 'transparent',
  },
  habitIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  habitEmoji: { fontSize: 22 },
  habitLabel: { flex: 1, fontSize: 16, color: '#fff', fontWeight: '500' },
  checkDot: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  checkMark: { color: '#fff', fontSize: 13, fontWeight: '800' },
  btn: {
    backgroundColor: '#fff', borderRadius: 16, paddingVertical: 18,
    alignItems: 'center', marginTop: 8,
    ...theme.shadow,
  },
  btnDisabled: { opacity: 0.45 },
  btnText: { color: theme.PURPLE, fontSize: 17, fontWeight: '800' },
  durationRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  durationCard: {
    flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 2, borderColor: 'transparent',
  },
  durationCardActive: { borderColor: '#fff', backgroundColor: 'rgba(255,255,255,0.2)' },
  durationEmoji: { fontSize: 20, marginBottom: 4 },
  durationLabel: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.6)', marginBottom: 2 },
  durationLabelActive: { color: '#fff' },
  durationDesc: { fontSize: 10, color: 'rgba(255,255,255,0.45)', textAlign: 'center' },
  customRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16, padding: 10, marginTop: 4,
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)',
  },
  customInput: {
    flex: 1, color: '#fff', fontSize: 16, paddingHorizontal: 6, paddingVertical: 4,
  },
  customBtn: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  customBtnText: { color: '#fff', fontSize: 24, lineHeight: 28, fontWeight: '700' },
});
