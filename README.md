# Habit Tracker

A React Native habit tracking app built with Expo. Track daily habits, complete challenges, and build streaks — all in under 60 seconds a day.

## Features

- **Daily habit tracking** — Binary (once/day) and volume-based (N×/day) habit types
- **Core reward loop** — Haptic feedback + burst animation on every check-off; full celebration when all habits are done
- **Challenges** — Choose a 3, 7, or 30-day challenge at onboarding; progress tracked with a dot indicator
- **Per-habit reminders** — Each habit can have its own daily notification at a custom time
- **History** — 14-day rolling log showing completion rates and which habits were done each day
- **Manage tab** — Streak counter, 7-day bar chart, habit list with reminder times, delete habits
- **Dark mode** — Follows the OS appearance setting automatically

## Stack

- **React Native** 0.81.5 / **Expo SDK** 54
- **Navigation** — `@react-navigation/native` (bottom tabs + native stack)
- **Storage** — `@react-native-async-storage/async-storage`
- **Notifications** — `expo-notifications`
- **Haptics** — `expo-haptics`
- **Time picker** — `@react-native-community/datetimepicker`

## Running the App

Requires [Expo Go](https://expo.dev/go) on your phone.

```bash
npm install
npx expo start --lan
```

Scan the QR code with Expo Go (iOS) or the Camera app (Android). Your phone and computer must be on the same WiFi network.

## Project Structure

```
App.js                       Root navigation + onboarding gate
screens/
  OnboardingScreen.js        Welcome + challenge setup (duration & habit picker)
  HomeScreen.js              Today tab — habit list and reward loop
  AddHabitScreen.js          Create habit modal (type, emoji, color, reminder)
  HistoryScreen.js           14-day completion history
  StatsScreen.js             Manage tab — stats, chart, habit management
utils/
  ThemeContext.js            Dark/light theme context and useTheme() hook
  theme.js                   Color constants, emoji/color palettes
  storage.js                 AsyncStorage helpers and data utilities
  haptics.js                 Haptic feedback wrappers
  notifications.js           Notification scheduling and cancellation
```

## Screens

| Tab | Screen | Description |
|---|---|---|
| Today | HomeScreen | Habit checklist, challenge progress, celebration modal |
| History | HistoryScreen | 14-day log with completion % and habit pills |
| Manage | StatsScreen | Streak, weekly bar chart, habit list with reminders |
| — | OnboardingScreen | First-run only: pick challenge duration + habits |
| — | AddHabitScreen | Modal to create a new habit |

## Data Model

```js
// Habit
{ id, label, emoji, color, type: 'binary'|'volume', target, createdAt, reminderTime, notificationId }

// Daily log (AsyncStorage key: logs_v1)
{ 'YYYY-MM-DD': { [habitId]: { done: bool, count: number } } }

// App state (AsyncStorage key: app_state_v1)
{ onboardingComplete, challengeStartDate, challengeHabitIds, challengeDays: 3|7|30 }
```

## Development Notes

- Always use `npx expo install` for Expo packages to get SDK-54-compatible versions
- Use `npm install --legacy-peer-deps` for non-Expo packages
- Dark mode requires `"userInterfaceStyle": "automatic"` in `app.json` — do not change this to `"light"`
- All notification scheduling is wrapped in try/catch — notification failures must never block user flows
- The `challengeDays` value always comes from `appState` — never hardcode 3, 7, or 30 in UI logic
