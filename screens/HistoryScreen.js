import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import * as theme from '../utils/theme';
import { useTheme } from '../utils/ThemeContext';
import { loadHabits, loadLogs } from '../utils/storage';

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (dateStr === today.toISOString().slice(0, 10)) return 'Today';
  if (dateStr === yesterday.toISOString().slice(0, 10)) return 'Yesterday';
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
}

export default function HistoryScreen() {
  const t = useTheme();
  const [habits, setHabits] = useState([]);
  const [logs, setLogs] = useState({});

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const [h, l] = await Promise.all([loadHabits(), loadLogs()]);
        setHabits(h || []);
        setLogs(l);
      })();
    }, [])
  );

  // All 14 days, newest first
  const days = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: t.bg }]}>
      <StatusBar style={t.isDark ? 'light' : 'dark'} />

      <View style={[s.header, { backgroundColor: t.card, borderBottomColor: t.border }]}>
        <Text style={[s.title, { color: t.text }]}>History</Text>
        <Text style={[s.sub, { color: t.textMuted }]}>Last 14 days</Text>
      </View>

      {habits.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyEmoji}>📋</Text>
          <Text style={[s.emptyTitle, { color: t.text }]}>No habits yet</Text>
          <Text style={[s.emptySub, { color: t.textMuted }]}>Add habits on the Today tab to start tracking.</Text>
        </View>
      ) : (
        <ScrollView style={[s.scroll, { backgroundColor: t.bg }]} contentContainerStyle={s.content}>
          {days.map(dateStr => {
            const dayLog = logs[dateStr] || {};
            const hasAnyLog = Object.keys(dayLog).length > 0;

            const completedHabits = habits.filter(h => {
              const e = dayLog[h.id];
              if (!e) return false;
              return h.type === 'volume' ? e.count >= h.target : e.done;
            });

            const total = habits.length;
            const pct = total === 0 ? 0 : Math.round((completedHabits.length / total) * 100);
            const allDone = completedHabits.length === total && total > 0;
            const isToday = dateStr === new Date().toISOString().slice(0, 10);

            return (
              <View key={dateStr} style={[s.dayCard, { backgroundColor: t.card }, !hasAnyLog && !isToday && s.dayCardMuted]}>
                <View style={s.dayHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.dayDate, { color: t.text }, !hasAnyLog && !isToday && { opacity: 0.45 }]}>
                      {formatDate(dateStr)}
                    </Text>
                    <Text style={[s.dayStat, { color: t.textMuted }]}>
                      {hasAnyLog || isToday
                        ? `${completedHabits.length} of ${total} completed`
                        : 'No activity'}
                    </Text>
                  </View>
                  <View style={[
                    s.pctBadge,
                    { backgroundColor: t.bg },
                    allDone && s.pctBadgeDone,
                    !hasAnyLog && !isToday && { opacity: 0.35 },
                  ]}>
                    <Text style={[s.pctText, { color: t.textMuted }, allDone && s.pctTextDone]}>
                      {pct}%
                    </Text>
                  </View>
                </View>

                {/* Progress bar — always show */}
                <View style={[s.dayTrack, { backgroundColor: t.border }]}>
                  <View style={[
                    s.dayFill,
                    { width: `${pct}%`, backgroundColor: allDone ? theme.SUCCESS : theme.PURPLE },
                  ]} />
                </View>

                {/* Completed habit pills */}
                {completedHabits.length > 0 && (
                  <View style={s.pillRow}>
                    {completedHabits.map(h => (
                      <View key={h.id} style={[s.pill, { backgroundColor: h.color + '20', borderColor: h.color + '60' }]}>
                        <Text style={s.pillEmoji}>{h.emoji}</Text>
                        <Text style={[s.pillLabel, { color: h.color }]} numberOfLines={1}>{h.label}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
          <View style={{ height: 32 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: 22, paddingTop: 16, paddingBottom: 12,
    borderBottomWidth: 1,
  },
  title: { fontSize: 26, fontWeight: '800' },
  sub: { fontSize: 14, marginTop: 2 },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 10 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 60 },
  emptyEmoji: { fontSize: 52, marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontWeight: '700', marginBottom: 6 },
  emptySub: { fontSize: 15, textAlign: 'center', paddingHorizontal: 32 },
  dayCard: {
    borderRadius: 18, padding: 16,
    shadowColor: '#000', shadowOpacity: 0.05, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6, elevation: 2,
  },
  dayCardMuted: { opacity: 0.6 },
  dayHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  dayDate: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  dayStat: { fontSize: 13 },
  pctBadge: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, marginLeft: 8 },
  pctBadgeDone: { backgroundColor: theme.SUCCESS + '20' },
  pctText: { fontSize: 13, fontWeight: '700' },
  pctTextDone: { color: theme.SUCCESS },
  dayTrack: { height: 6, borderRadius: 3, overflow: 'hidden', marginBottom: 10 },
  dayFill: { height: '100%', borderRadius: 3 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5,
    borderWidth: 1, maxWidth: 180,
  },
  pillEmoji: { fontSize: 13 },
  pillLabel: { fontSize: 12, fontWeight: '600', flexShrink: 1 },
});
