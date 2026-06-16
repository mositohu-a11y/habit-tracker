import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import * as theme from '../utils/theme';
import { useTheme } from '../utils/ThemeContext';
import { tapHaptic } from '../utils/haptics';
import { loadHabits, loadLogs, saveHabits, saveLogs, loadAppState, dateKey, calcChallengeProgress } from '../utils/storage';
import { cancelHabitNotification } from '../utils/notifications';

function calcStreak(logs, habitIds) {
  if (!habitIds || habitIds.length === 0) return 0;
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = dateKey(d);
    const dayLog = logs[key] || {};
    const allDone = habitIds.every(id => {
      const e = dayLog[id];
      return e && (e.done || false);
    });
    if (allDone) streak++;
    else if (i > 0) break;
  }
  return streak;
}

function calcWeeklyRate(logs, habitIds) {
  if (!habitIds || habitIds.length === 0) return [];
  const today = new Date();
  const rates = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = dateKey(d);
    const dayLog = logs[key] || {};
    const done = habitIds.filter(id => {
      const e = dayLog[id];
      return e && (e.done || false);
    }).length;
    const pct = habitIds.length === 0 ? 0 : done / habitIds.length;
    rates.push({ key, pct, label: d.toLocaleDateString('en-US', { weekday: 'narrow' }) });
  }
  return rates;
}

export default function StatsScreen({ navigation }) {
  const t = useTheme();
  const [habits, setHabits] = useState([]);
  const [logs, setLogs] = useState({});
  const [appState, setAppState] = useState(null);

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

  const habitIds = habits.map(h => h.id);
  const streak = calcStreak(logs, habitIds);
  const weekRates = calcWeeklyRate(logs, habitIds);
  const avgRate = weekRates.length ? Math.round(weekRates.reduce((s, r) => s + r.pct, 0) / weekRates.length * 100) : 0;

  const numChallengeDays = appState?.challengeDays ?? 7;
  const challengeProgress = appState
    ? calcChallengeProgress(logs, appState.challengeHabitIds || [], appState.challengeStartDate, numChallengeDays)
    : 0;
  const challengeComplete = challengeProgress >= numChallengeDays;

  async function deleteHabit(id) {
    tapHaptic();
    Alert.alert('Delete habit', 'Remove this habit and all its history?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          const habit = habits.find(h => h.id === id);
          if (habit?.notificationId) await cancelHabitNotification(habit.notificationId);
          const updated = habits.filter(h => h.id !== id);
          await saveHabits(updated);
          setHabits(updated);
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: t.bg }]}>
      <StatusBar style={t.isDark ? 'light' : 'dark'} />
      <View style={[s.header, { backgroundColor: t.card, borderBottomColor: t.border }]}>
        <Text style={[s.title, { color: t.text }]}>Manage</Text>
      </View>

      <ScrollView style={[s.scroll, { backgroundColor: t.bg }]} contentContainerStyle={s.content}>
        {/* Streak + avg */}
        <View style={s.statRow}>
          <View style={[s.statCard, { backgroundColor: theme.PURPLE }]}>
            <Text style={s.statNum}>{streak}</Text>
            <Text style={s.statLabel}>Day streak</Text>
            <Text style={s.statEmoji}>🔥</Text>
          </View>
          <View style={[s.statCard, { backgroundColor: theme.SUCCESS }]}>
            <Text style={s.statNum}>{avgRate}%</Text>
            <Text style={s.statLabel}>7-day avg</Text>
            <Text style={s.statEmoji}>📈</Text>
          </View>
        </View>

        {/* Challenge status */}
        {appState?.challengeStartDate && (
          <View style={[s.challengeCard, challengeComplete && s.challengeCardDone]}>
            <View style={{ flex: 1 }}>
              <Text style={[s.challengeCardTitle, { color: t.text }]}>
                {challengeComplete ? '🏆 Challenge Complete!' : `⚡ ${numChallengeDays}-Day Challenge`}
              </Text>
              <Text style={[s.challengeCardSub, { color: t.textMuted }]}>
                {challengeComplete
                  ? 'You did it! Amazing consistency.'
                  : `${challengeProgress}/${numChallengeDays} days completed`}
              </Text>
              <View style={s.challengeDots}>
                {Array.from({ length: numChallengeDays }, (_, i) => i).map(i => (
                  <View key={i} style={[s.dot, i < challengeProgress && s.dotDone]} />
                ))}
              </View>
            </View>
          </View>
        )}

        {/* Weekly bar chart */}
        <View style={[s.card, { backgroundColor: t.card }]}>
          <Text style={[s.cardTitle, { color: t.text, marginBottom: 14 }]}>This Week</Text>
          <View style={s.bars}>
            {weekRates.map(r => (
              <View key={r.key} style={s.barCol}>
                <View style={[s.barTrack, { backgroundColor: t.bg }]}>
                  <View style={[s.barFill, { height: `${Math.max(r.pct * 100, 4)}%`, backgroundColor: r.pct === 1 ? theme.SUCCESS : theme.PURPLE }]} />
                </View>
                <Text style={[s.barLabel, { color: t.textMuted }]}>{r.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Habit list with management */}
        <View style={[s.card, { backgroundColor: t.card }]}>
          <View style={s.cardHeaderRow}>
            <Text style={[s.cardTitle, { color: t.text }]}>My Habits</Text>
            <TouchableOpacity onPress={() => { tapHaptic(); navigation.navigate('AddHabit'); }}>
              <Text style={s.addLink}>+ Add</Text>
            </TouchableOpacity>
          </View>
          {habits.length === 0 ? (
            <Text style={[s.noHabits, { color: t.textMuted }]}>No habits yet. Add one!</Text>
          ) : (
            habits.map(h => {
              const reminderLabel = h.reminderTime
                ? `🔔 ${new Date(0, 0, 0, h.reminderTime.hour, h.reminderTime.minute).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`
                : null;
              return (
                <View key={h.id} style={[s.habitManageRow, { borderTopColor: t.border }]}>
                  <View style={[s.manageIcon, { backgroundColor: h.color + '25' }]}>
                    <Text style={{ fontSize: 18 }}>{h.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.manageLabel, { color: t.text }]}>{h.label}</Text>
                    <Text style={[s.manageType, { color: t.textMuted }]}>
                      {h.type === 'volume' ? `${h.target}x per day` : 'Once per day'}
                      {reminderLabel ? `  ·  ${reminderLabel}` : ''}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => deleteHabit(h.id)} style={s.deleteBtn}>
                    <Text style={s.deleteBtnText}>✕</Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.BG },
  header: { paddingHorizontal: 22, paddingTop: 16, paddingBottom: 12, backgroundColor: theme.WHITE, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  title: { fontSize: 26, fontWeight: '800', color: theme.TEXT },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 12 },
  statRow: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, borderRadius: 20, padding: 20, position: 'relative', overflow: 'hidden', ...theme.shadow },
  statNum: { fontSize: 38, fontWeight: '900', color: '#fff', lineHeight: 44 },
  statLabel: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontWeight: '600', marginTop: 2 },
  statEmoji: { position: 'absolute', right: 14, top: 14, fontSize: 26 },
  challengeCard: { backgroundColor: theme.PURPLE + '15', borderRadius: 18, padding: 18, borderWidth: 2, borderColor: theme.PURPLE + '40' },
  challengeCardDone: { backgroundColor: '#FFD70020', borderColor: '#FFD700' },
  challengeCardTitle: { fontSize: 17, fontWeight: '800', color: theme.TEXT, marginBottom: 4 },
  challengeCardSub: { fontSize: 14, color: theme.TEXT_MUTED, marginBottom: 10 },
  challengeDots: { flexDirection: 'row', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#ddd' },
  dotDone: { backgroundColor: theme.PURPLE },
  card: { backgroundColor: theme.WHITE, borderRadius: 20, padding: 18, ...theme.shadow },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  cardTitle: { fontSize: 17, fontWeight: '800', color: theme.TEXT },
  addLink: { fontSize: 15, color: theme.PURPLE, fontWeight: '700' },
  bars: { flexDirection: 'row', height: 120, gap: 6, alignItems: 'flex-end' },
  barCol: { flex: 1, alignItems: 'center', gap: 6 },
  barTrack: { flex: 1, width: '100%', backgroundColor: theme.BG, borderRadius: 6, overflow: 'hidden', justifyContent: 'flex-end' },
  barFill: { width: '100%', borderRadius: 6 },
  barLabel: { fontSize: 11, color: theme.TEXT_MUTED, fontWeight: '600' },
  noHabits: { color: theme.TEXT_MUTED, fontSize: 15 },
  habitManageRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  manageIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  manageLabel: { fontSize: 15, fontWeight: '600', color: theme.TEXT },
  manageType: { fontSize: 12, color: theme.TEXT_MUTED, marginTop: 1 },
  deleteBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: theme.DANGER + '15', alignItems: 'center', justifyContent: 'center' },
  deleteBtnText: { color: theme.DANGER, fontSize: 12, fontWeight: '700' },
});
