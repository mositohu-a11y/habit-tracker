import { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  SafeAreaView, Animated, Modal, Dimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import * as theme from '../utils/theme';
import { useTheme } from '../utils/ThemeContext';
import { tapHaptic, completeHaptic, heavyCelebrate } from '../utils/haptics';
import { loadHabits, loadLogs, saveLogs, loadAppState, todayKey, calcChallengeProgress } from '../utils/storage';

const { width } = Dimensions.get('window');

const TODAY_LABEL = new Date().toLocaleDateString('en-US', {
  weekday: 'long', month: 'long', day: 'numeric',
});

function BurstDot({ anim, angle, color }) {
  const dist = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 40] });
  const opacity = anim.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 0.8, 0] });
  const x = Math.cos((angle * Math.PI) / 180);
  const y = Math.sin((angle * Math.PI) / 180);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', width: 8, height: 8, borderRadius: 4,
        backgroundColor: color,
        opacity,
        transform: [
          { translateX: Animated.multiply(dist, x) },
          { translateY: Animated.multiply(dist, y) },
        ],
      }}
    />
  );
}

function HabitRow({ habit, entry, onToggle, onIncrement, isChallenge, cardBg = '#fff', textColor = '#1A1A2E', mutedColor = '#9090A0' }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const burstAnim = useRef(new Animated.Value(0)).current;

  const isDone = habit.type === 'volume'
    ? entry.count >= habit.target
    : entry.done;

  const count = entry.count || 0;
  const progress = habit.type === 'volume' ? count / habit.target : (isDone ? 1 : 0);

  function animateBurst() {
    burstAnim.setValue(0);
    Animated.sequence([
      Animated.spring(scaleAnim, { toValue: 1.18, tension: 200, friction: 5, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 100, friction: 8, useNativeDriver: true }),
    ]).start();
    Animated.timing(burstAnim, { toValue: 1, duration: 500, useNativeDriver: false }).start();
  }

  function handlePress() {
    if (habit.type === 'volume') {
      if (isDone) return;
      onIncrement(habit.id);
      completeHaptic();
      animateBurst();
    } else {
      onToggle(habit.id);
      if (!isDone) {
        completeHaptic();
        animateBurst();
      } else {
        tapHaptic();
      }
    }
  }

  const ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

  return (
    <Animated.View style={[s.rowWrap, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        style={[s.row, { backgroundColor: cardBg }, isDone && { backgroundColor: habit.color + '15', borderColor: habit.color + '40', borderWidth: 1.5 }]}
        onPress={handlePress}
        activeOpacity={0.75}
      >
        {isChallenge && <View style={[s.challengeBadge, { backgroundColor: habit.color }]}><Text style={s.challengeBadgeText}>⚡</Text></View>}

        <View style={[s.iconBox, { backgroundColor: habit.color + '25' }]}>
          <Text style={s.iconEmoji}>{habit.emoji}</Text>
        </View>

        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={[s.habitLabel, { color: textColor }, isDone && { color: habit.color, textDecorationLine: 'line-through', opacity: 0.7 }]}>
              {habit.label}
            </Text>
            {habit.reminderTime && (
              <Text style={{ fontSize: 12, opacity: 0.5 }}>🔔</Text>
            )}
          </View>
          {habit.type === 'volume' && (
            <View style={s.volumeRow}>
              <View style={s.volumeTrack}>
                <View style={[s.volumeFill, { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: habit.color }]} />
              </View>
              <Text style={[s.volumeCount, { color: habit.color }]}>{count}/{habit.target}</Text>
            </View>
          )}
        </View>

        <View style={{ alignItems: 'center', justifyContent: 'center', position: 'relative', width: 34, height: 34 }}>
          <View style={[s.checkbox, isDone && { backgroundColor: habit.color, borderColor: habit.color }]}>
            {isDone && <Text style={s.checkmark}>✓</Text>}
          </View>
          {ANGLES.map(angle => (
            <BurstDot key={angle} anim={burstAnim} angle={angle} color={habit.color} />
          ))}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

function CelebrationOverlay({ visible, challengeDay, onClose, cardBg = '#fff', textColor = '#1A1A2E', mutedColor = '#9090A0' }) {
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, tension: 80, friction: 7, useNativeDriver: true }),
        Animated.timing(opacityAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
    } else {
      scaleAnim.setValue(0.5);
      opacityAnim.setValue(0);
    }
  }, [visible]);

  return (
    <Modal transparent visible={visible} animationType="none">
      <Animated.View style={[s.overlay, { opacity: opacityAnim }]}>
        <Animated.View style={[s.celebCard, { backgroundColor: cardBg, transform: [{ scale: scaleAnim }] }]}>
          <Text style={s.celebEmoji}>🎉</Text>
          <Text style={[s.celebTitle, { color: textColor }]}>All done!</Text>
          <Text style={[s.celebSub, { color: mutedColor }]}>
            {challengeDay > 0
              ? `Day ${challengeDay} of your challenge complete!`
              : 'You crushed it today.'}
          </Text>
          <TouchableOpacity style={s.celebBtn} onPress={onClose}>
            <Text style={s.celebBtnText}>Keep it up →</Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

export default function HomeScreen({ navigation }) {
  const t = useTheme();
  const [habits, setHabits] = useState([]);
  const [logs, setLogs] = useState({});
  const [appState, setAppState] = useState(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const allDoneRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const [h, l, a] = await Promise.all([loadHabits(), loadLogs(), loadAppState()]);
        setHabits(h || []);
        setLogs(l);
        setAppState(a);
      })();
    }, [])
  );

  const todayLog = logs[todayKey()] || {};
  const total = habits.length;
  const completed = habits.filter(h => {
    const e = todayLog[h.id] || { done: false, count: 0 };
    return h.type === 'volume' ? e.count >= h.target : e.done;
  }).length;
  const progress = total === 0 ? 0 : completed / total;
  const allDone = total > 0 && completed === total;

  const numChallengeDays = appState?.challengeDays ?? 7;
  const challengeProgress = appState
    ? calcChallengeProgress(logs, appState.challengeHabitIds || [], appState.challengeStartDate, numChallengeDays)
    : 0;

  const todayStr = new Date().toISOString().slice(0, 10);
  const challengeStartStr = appState?.challengeStartDate?.slice(0, 10);
  const challengeDayIndex = challengeStartStr
    ? Math.floor((new Date(todayStr) - new Date(challengeStartStr)) / 86400000)
    : -1;
  const challengeDay = (challengeDayIndex >= 0 && challengeDayIndex < numChallengeDays) ? challengeDayIndex + 1 : 0;

  useEffect(() => {
    if (allDone && !allDoneRef.current && total > 0) {
      allDoneRef.current = true;
      heavyCelebrate();
      setTimeout(() => setShowCelebration(true), 300);
    }
    if (!allDone) allDoneRef.current = false;
  }, [allDone]);

  async function updateLog(habitId, updater) {
    const key = todayKey();
    const dayLog = logs[key] || {};
    const current = dayLog[habitId] || { done: false, count: 0 };
    const next = updater(current);
    const newLogs = { ...logs, [key]: { ...dayLog, [habitId]: next } };
    setLogs(newLogs);
    await saveLogs(newLogs);
  }

  function handleToggle(id) {
    updateLog(id, e => ({ ...e, done: !e.done }));
  }

  function handleIncrement(id) {
    const habit = habits.find(h => h.id === id);
    updateLog(id, e => {
      const next = (e.count || 0) + 1;
      return { ...e, count: next, done: next >= habit.target };
    });
  }

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: t.header }]}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={[s.header, { backgroundColor: t.header }]}>
        <View style={s.headerTop}>
          <View>
            <Text style={[s.dateText, { color: t.headerSubText }]}>{TODAY_LABEL}</Text>
            <Text style={[s.titleText, { color: t.headerText }]}>Today's Habits</Text>
          </View>
          {challengeDay > 0 && (
            <View style={[s.challengeTag, { backgroundColor: t.challengeTag }]}>
              <Text style={s.challengeTagText}>⚡ Day {challengeDay}/{numChallengeDays}</Text>
            </View>
          )}
        </View>

        {/* Progress bar */}
        <View style={s.progressRow}>
          <View style={[s.progressTrack, { backgroundColor: t.progressTrack }]}>
            <Animated.View style={[s.progressFill, { width: `${progress * 100}%` }]} />
          </View>
          <Text style={s.progressLabel}>{completed}/{total}</Text>
        </View>

        {challengeDay > 0 && (
          <View style={s.challengeDots}>
            {Array.from({ length: numChallengeDays }, (_, i) => i + 1).map(d => (
              <View key={d} style={[s.dot, d <= challengeProgress && s.dotDone, d === challengeDay && s.dotToday]} />
            ))}
            <Text style={s.challengeHint}>{numChallengeDays}-day challenge</Text>
          </View>
        )}
      </View>

      {/* Habit list */}
      <ScrollView style={[s.list, { backgroundColor: t.bg }]} contentContainerStyle={s.listContent} keyboardShouldPersistTaps="handled">
        {habits.length === 0 ? (
          <View style={s.emptyState}>
            <Text style={s.emptyEmoji}>🌱</Text>
            <Text style={[s.emptyTitle, { color: t.text }]}>No habits yet</Text>
            <Text style={[s.emptySub, { color: t.textMuted }]}>Tap the + button to add your first habit.</Text>
          </View>
        ) : (
          habits.map(habit => {
            const entry = todayLog[habit.id] || { done: false, count: 0 };
            const isChallenge = appState?.challengeHabitIds?.includes(habit.id);
            return (
              <HabitRow
                key={habit.id}
                habit={habit}
                entry={entry}
                onToggle={handleToggle}
                onIncrement={handleIncrement}
                isChallenge={isChallenge && challengeDay > 0}
                cardBg={t.card}
                textColor={t.text}
                mutedColor={t.textMuted}
              />
            );
          })
        )}
        <View style={{ height: 80 }} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={s.fab} onPress={() => { tapHaptic(); navigation.navigate('AddHabit'); }}>
        <Text style={s.fabText}>+</Text>
      </TouchableOpacity>

      <CelebrationOverlay
        visible={showCelebration}
        challengeDay={challengeDay > 0 ? challengeProgress : 0}
        onClose={() => setShowCelebration(false)}
        cardBg={t.card}
        textColor={t.text}
        mutedColor={t.textMuted}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.PURPLE },
  header: { backgroundColor: theme.PURPLE, paddingHorizontal: 22, paddingTop: 12, paddingBottom: 24 },
  headerTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 },
  dateText: { color: 'rgba(255,255,255,0.65)', fontSize: 13, marginBottom: 2 },
  titleText: { color: '#fff', fontSize: 26, fontWeight: '800' },
  challengeTag: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, marginTop: 4 },
  challengeTagText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressTrack: { flex: 1, height: 10, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 5, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#fff', borderRadius: 5 },
  progressLabel: { color: '#fff', fontSize: 14, fontWeight: '700', minWidth: 36 },
  challengeDots: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.3)' },
  dotDone: { backgroundColor: '#fff' },
  dotToday: { backgroundColor: '#FFD700', width: 12, height: 12, borderRadius: 6 },
  challengeHint: { color: 'rgba(255,255,255,0.6)', fontSize: 12, marginLeft: 4 },
  list: { flex: 1, backgroundColor: theme.BG },
  listContent: { padding: 16, gap: 10 },
  rowWrap: { position: 'relative' },
  row: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: theme.WHITE,
    borderRadius: 18, padding: 14, gap: 12, ...theme.shadow,
  },
  challengeBadge: { position: 'absolute', top: -4, left: -4, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  challengeBadgeText: { fontSize: 10 },
  iconBox: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  iconEmoji: { fontSize: 22 },
  habitLabel: { fontSize: 16, color: theme.TEXT, fontWeight: '600', marginBottom: 2 },
  volumeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  volumeTrack: { flex: 1, height: 5, backgroundColor: '#eee', borderRadius: 3, overflow: 'hidden' },
  volumeFill: { height: '100%', borderRadius: 3 },
  volumeCount: { fontSize: 12, fontWeight: '700', minWidth: 28 },
  checkbox: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: '#ddd', alignItems: 'center', justifyContent: 'center' },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: '800' },
  emptyState: { alignItems: 'center', paddingTop: 80 },
  emptyEmoji: { fontSize: 52, marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: theme.TEXT, marginBottom: 6 },
  emptySub: { fontSize: 15, color: theme.TEXT_MUTED, textAlign: 'center' },
  fab: {
    position: 'absolute', bottom: 24, right: 24, width: 60, height: 60,
    borderRadius: 30, backgroundColor: theme.PURPLE, alignItems: 'center', justifyContent: 'center',
    shadowColor: theme.PURPLE, shadowOpacity: 0.5, shadowOffset: { width: 0, height: 6 }, shadowRadius: 12, elevation: 8,
  },
  fabText: { color: '#fff', fontSize: 32, lineHeight: 36 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  celebCard: { backgroundColor: '#fff', borderRadius: 28, padding: 36, alignItems: 'center', width: width - 64, ...theme.shadow },
  celebEmoji: { fontSize: 64, marginBottom: 12 },
  celebTitle: { fontSize: 30, fontWeight: '800', color: theme.TEXT, marginBottom: 6 },
  celebSub: { fontSize: 16, color: theme.TEXT_MUTED, textAlign: 'center', marginBottom: 24 },
  celebBtn: { backgroundColor: theme.PURPLE, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 32 },
  celebBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
