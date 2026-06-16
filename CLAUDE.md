# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npx expo start --lan       # run with Expo Go on phone (same WiFi required)
npx expo start --tunnel    # run via tunnel (requires @expo/ngrok, slower)
npx expo start --ios       # open in iOS Simulator (requires Xcode)
npx expo start --android   # open in Android Emulator (requires Android Studio)
```

Installing packages:
```bash
npx expo install <package>          # Expo packages — resolves correct version for SDK 54
npm install <package> --legacy-peer-deps  # non-Expo packages
```

## SDK Version Pinning

**Do not change these versions.** Pinned to match Expo Go SDK 54 exactly:

| Package | Version |
|---|---|
| expo | ~54.0.0 |
| react | 19.1.0 |
| react-native | 0.81.5 |
| expo-status-bar | ~2.2.0 |

Mismatched `react-native` causes a `disableEventLoopOnBridgeless` runtime crash. SDK 53 and 55+ are both incompatible with the App Store Expo Go client.

## Architecture

`App.js` is the root: it wraps everything in `ThemeProvider`, checks `onboardingComplete` from AsyncStorage, and renders either `OnboardingScreen` or the main tab navigator. `AddHabitScreen` is a native stack modal on top of the tabs.

```
App.js                       Root: ThemeProvider → onboarding gate → tab nav
screens/OnboardingScreen.js  Two-step first-run: welcome → challenge setup (duration + habit picker)
screens/HomeScreen.js        Today tab: habit checklist, core reward loop, challenge progress
screens/AddHabitScreen.js    Modal: create habit with type, emoji, color, daily reminder time
screens/HistoryScreen.js     History tab: 14-day rolling log, all days shown
screens/StatsScreen.js       Manage tab: streak, 7-day chart, challenge status, habit list + delete
utils/ThemeContext.js        React context + useTheme() hook, light/dark themes via useColorScheme
utils/theme.js               Static color constants, HABIT_COLORS[], HABIT_EMOJIS[], shadow object
utils/storage.js             AsyncStorage wrappers; calcChallengeProgress(logs, ids, startDate, days)
utils/haptics.js             tapHaptic / completeHaptic / celebrateHaptic / heavyCelebrate
utils/notifications.js       requestPermission, scheduleDailyNotifications, scheduleHabitNotification, cancelHabitNotification
```

## Data Model

All data lives in AsyncStorage under three keys:

**Habits** (`habits_v1`) — array of:
```js
{
  id, label, emoji, color,
  type: 'binary' | 'volume',
  target: number,          // 1 for binary, N for volume
  createdAt: ISO string,
  reminderTime: { hour, minute } | null,
  notificationId: string | null,
}
```

**Logs** (`logs_v1`) — nested by date then habit:
```js
{ 'YYYY-MM-DD': { [habitId]: { done: bool, count: number } } }
```

**AppState** (`app_state_v1`):
```js
{
  onboardingComplete: bool,
  challengeStartDate: ISO string,
  challengeHabitIds: string[],
  challengeDays: 3 | 7 | 30,   // chosen at onboarding, defaults to 7
}
```

## Theming

Every screen calls `const t = useTheme()` and applies `t.bg`, `t.card`, `t.text`, `t.textMuted`, `t.border`, etc. as inline styles on top of static `StyleSheet` values. `app.json` sets `"userInterfaceStyle": "automatic"` so the OS appearance is respected. The Home screen header uses `t.header` (purple in light, black in dark).

## Notification Trigger Format

`expo-notifications` ~0.32 changed the trigger API. Always use:
```js
const type = Notifications.SchedulableTriggerInputTypes?.DAILY ?? 'daily';
trigger: { type, hour, minute }
```
All notification calls are wrapped in try/catch — a notification failure must never block user-facing flows.

## Core Reward Loop (HomeScreen)

When a habit is checked off: medium haptic → checkbox scale-bounce + 8-dot burst animation. When all habits are done: `heavyCelebrate()` (notification haptic + two delayed impacts) → `CelebrationOverlay` modal. The burst uses `Animated` with `BurstDot` components at 8 angles; no external animation library.

## Challenge System

`calcChallengeProgress(logs, challengeHabitIds, startDate, challengeDays)` in `storage.js` counts how many days from `startDate` had all challenge habits completed. The dot tracker and header badge in `HomeScreen` derive from this. Duration (3/7/30) is stored in `appState.challengeDays` and passed through everywhere — never hardcode the number.

## Expo Docs

Read the versioned docs for SDK 54 before adding any Expo APIs: https://docs.expo.dev/versions/v54.0.0/
