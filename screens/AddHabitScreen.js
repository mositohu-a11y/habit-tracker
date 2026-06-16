import { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, SafeAreaView, KeyboardAvoidingView, Platform, Switch,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { StatusBar } from 'expo-status-bar';
import * as theme from '../utils/theme';
import { useTheme } from '../utils/ThemeContext';
import { tapHaptic, celebrateHaptic } from '../utils/haptics';
import { loadHabits, saveHabits } from '../utils/storage';
import { scheduleHabitNotification, requestPermission } from '../utils/notifications';

const TYPES = [
  { id: 'binary', label: 'Once a day', desc: 'Mark it done once', emoji: '✅' },
  { id: 'volume', label: 'Multiple times', desc: 'Count repetitions', emoji: '🔁' },
];

function formatTime(date) {
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

export default function AddHabitScreen({ navigation }) {
  const t = useTheme();
  const [label, setLabel] = useState('');
  const [type, setType] = useState('binary');
  const [target, setTarget] = useState(3);
  const [emoji, setEmoji] = useState('🎯');
  const [color, setColor] = useState(theme.PURPLE);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderDate, setReminderDate] = useState(() => {
    const d = new Date();
    d.setHours(9, 0, 0, 0);
    return d;
  });
  const [showAndroidPicker, setShowAndroidPicker] = useState(false);

  async function save() {
    const trimmed = label.trim();
    if (!trimmed) return;
    celebrateHaptic();

    const existing = await loadHabits() || [];
    const newHabit = {
      id: Date.now().toString(),
      label: trimmed,
      type,
      target: type === 'binary' ? 1 : target,
      emoji,
      color,
      createdAt: new Date().toISOString(),
      reminderTime: reminderEnabled
        ? { hour: reminderDate.getHours(), minute: reminderDate.getMinutes() }
        : null,
      notificationId: null,
    };

    if (reminderEnabled) {
      await requestPermission();
      newHabit.notificationId = await scheduleHabitNotification(newHabit);
    }

    await saveHabits([...existing, newHabit]);
    navigation.goBack();
  }

  function toggleReminder(val) {
    tapHaptic();
    setReminderEnabled(val);
  }

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: t.card }]}>
      <StatusBar style={t.isDark ? 'light' : 'dark'} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* Nav */}
        <View style={[s.nav, { backgroundColor: t.card, borderBottomColor: t.border }]}>
          <TouchableOpacity onPress={() => { tapHaptic(); navigation.goBack(); }}>
            <Text style={[s.cancel, { color: t.textMuted }]}>Cancel</Text>
          </TouchableOpacity>
          <Text style={[s.navTitle, { color: t.text }]}>New Habit</Text>
          <TouchableOpacity onPress={save} disabled={!label.trim()}>
            <Text style={[s.save, !label.trim() && { opacity: 0.35 }]}>Save</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={[s.scroll, { backgroundColor: t.bg }]} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          {/* Emoji preview */}
          <View style={[s.emojiPreview, { backgroundColor: color + '20' }]}>
            <Text style={s.emojiBig}>{emoji}</Text>
          </View>

          {/* Name input */}
          <Text style={[s.sectionLabel, { color: t.textMuted }]}>Habit name</Text>
          <TextInput
            style={[s.input, { backgroundColor: t.inputBg, color: t.text, borderColor: t.border }]}
            value={label}
            onChangeText={setLabel}
            placeholder="e.g. Drink water, Run 5km…"
            placeholderTextColor={t.textMuted}
            autoFocus
            returnKeyType="done"
          />

          {/* Emoji picker */}
          <Text style={[s.sectionLabel, { color: t.textMuted }]}>Icon</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.emojiRow}>
            {theme.HABIT_EMOJIS.map(e => (
              <TouchableOpacity
                key={e}
                style={[s.emojiBtn, { backgroundColor: t.inputBg }, emoji === e && { backgroundColor: color + '30', borderColor: color }]}
                onPress={() => { tapHaptic(); setEmoji(e); }}
              >
                <Text style={s.emojiBtnText}>{e}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Color picker */}
          <Text style={[s.sectionLabel, { color: t.textMuted }]}>Color</Text>
          <View style={s.colorRow}>
            {theme.HABIT_COLORS.map(c => (
              <TouchableOpacity
                key={c}
                style={[s.colorDot, { backgroundColor: c }, color === c && s.colorDotSelected]}
                onPress={() => { tapHaptic(); setColor(c); }}
              />
            ))}
          </View>

          {/* Type picker */}
          <Text style={[s.sectionLabel, { color: t.textMuted }]}>Habit type</Text>
          <View style={s.typeRow}>
            {TYPES.map(tp => (
              <TouchableOpacity
                key={tp.id}
                style={[s.typeCard, { backgroundColor: t.card, borderColor: t.border }, type === tp.id && { borderColor: color, backgroundColor: color + '12' }]}
                onPress={() => { tapHaptic(); setType(tp.id); }}
              >
                <Text style={s.typeEmoji}>{tp.emoji}</Text>
                <Text style={[s.typeLabel, { color: t.text }, type === tp.id && { color }]}>{tp.label}</Text>
                <Text style={[s.typeDesc, { color: t.textMuted }]}>{tp.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Volume target */}
          {type === 'volume' && (
            <View style={s.targetRow}>
              <Text style={[s.sectionLabel, { color: t.textMuted }]}>Daily target</Text>
              <View style={s.counter}>
                <TouchableOpacity
                  style={[s.counterBtn, { borderColor: color }]}
                  onPress={() => { tapHaptic(); setTarget(v => Math.max(2, v - 1)); }}
                >
                  <Text style={[s.counterBtnText, { color }]}>−</Text>
                </TouchableOpacity>
                <Text style={[s.counterVal, { color: t.text }]}>{target}x</Text>
                <TouchableOpacity
                  style={[s.counterBtn, { borderColor: color }]}
                  onPress={() => { tapHaptic(); setTarget(v => Math.min(20, v + 1)); }}
                >
                  <Text style={[s.counterBtnText, { color }]}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Reminder */}
          <Text style={[s.sectionLabel, { color: t.textMuted }]}>Daily reminder</Text>
          <View style={[s.reminderCard, { backgroundColor: t.card, borderColor: t.border }]}>
            <View style={s.reminderToggleRow}>
              <View style={s.reminderToggleLeft}>
                <Text style={s.reminderBell}>🔔</Text>
                <View>
                  <Text style={[s.reminderTitle, { color: t.text }]}>
                    {reminderEnabled ? `Remind me at ${formatTime(reminderDate)}` : 'Set a reminder'}
                  </Text>
                  <Text style={[s.reminderSub, { color: t.textMuted }]}>
                    {reminderEnabled ? 'Daily notification' : 'No reminder set'}
                  </Text>
                </View>
              </View>
              <Switch
                value={reminderEnabled}
                onValueChange={toggleReminder}
                trackColor={{ false: t.border, true: color }}
                thumbColor="#fff"
              />
            </View>

            {reminderEnabled && Platform.OS === 'ios' && (
              <DateTimePicker
                value={reminderDate}
                mode="time"
                display="spinner"
                onChange={(_, date) => date && setReminderDate(date)}
                style={s.iosPicker}
                textColor={t.text}
              />
            )}

            {reminderEnabled && Platform.OS === 'android' && (
              <>
                <TouchableOpacity
                  style={[s.androidTimeBtn, { borderColor: color, backgroundColor: color + '12' }]}
                  onPress={() => setShowAndroidPicker(true)}
                >
                  <Text style={[s.androidTimeBtnText, { color }]}>{formatTime(reminderDate)}</Text>
                </TouchableOpacity>
                {showAndroidPicker && (
                  <DateTimePicker
                    value={reminderDate}
                    mode="time"
                    display="default"
                    onChange={(_, date) => {
                      setShowAndroidPicker(false);
                      if (date) setReminderDate(date);
                    }}
                  />
                )}
              </>
            )}
          </View>

          <View style={{ height: 32 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  nav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1,
  },
  cancel: { fontSize: 16 },
  navTitle: { fontSize: 17, fontWeight: '700' },
  save: { fontSize: 16, color: theme.PURPLE, fontWeight: '700' },
  scroll: { flex: 1 },
  content: { padding: 22, gap: 8 },
  emojiPreview: {
    width: 80, height: 80, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 16,
  },
  emojiBig: { fontSize: 40 },
  sectionLabel: {
    fontSize: 13, fontWeight: '700', textTransform: 'uppercase',
    letterSpacing: 0.8, marginTop: 12, marginBottom: 6,
  },
  input: { borderRadius: 14, padding: 16, fontSize: 16, borderWidth: 1.5 },
  emojiRow: { marginBottom: 4 },
  emojiBtn: {
    width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
    marginRight: 8, borderWidth: 2, borderColor: 'transparent',
  },
  emojiBtnText: { fontSize: 22 },
  colorRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginBottom: 4 },
  colorDot: { width: 32, height: 32, borderRadius: 16 },
  colorDotSelected: {
    borderWidth: 3, borderColor: '#fff',
    shadowColor: '#000', shadowOpacity: 0.3, shadowOffset: { width: 0, height: 2 }, shadowRadius: 4, elevation: 4,
  },
  typeRow: { flexDirection: 'row', gap: 12 },
  typeCard: { flex: 1, borderRadius: 16, padding: 16, alignItems: 'center', borderWidth: 2 },
  typeEmoji: { fontSize: 26, marginBottom: 6 },
  typeLabel: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  typeDesc: { fontSize: 12, textAlign: 'center' },
  targetRow: { marginTop: 4 },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 4 },
  counterBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  counterBtnText: { fontSize: 22, fontWeight: '700' },
  counterVal: { fontSize: 26, fontWeight: '800', minWidth: 52, textAlign: 'center' },
  reminderCard: { borderRadius: 16, borderWidth: 1.5, overflow: 'hidden' },
  reminderToggleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 16,
  },
  reminderToggleLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  reminderBell: { fontSize: 24 },
  reminderTitle: { fontSize: 15, fontWeight: '600', marginBottom: 2 },
  reminderSub: { fontSize: 12 },
  iosPicker: { height: 140 },
  androidTimeBtn: {
    marginHorizontal: 16, marginBottom: 14, borderRadius: 12,
    borderWidth: 1.5, paddingVertical: 12, alignItems: 'center',
  },
  androidTimeBtnText: { fontSize: 20, fontWeight: '700' },
});
