import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import OnboardingScreen from './screens/OnboardingScreen';
import HomeScreen from './screens/HomeScreen';
import AddHabitScreen from './screens/AddHabitScreen';
import HistoryScreen from './screens/HistoryScreen';
import StatsScreen from './screens/StatsScreen';

import { loadAppState, saveAppState, loadHabits, saveHabits } from './utils/storage';
import { PURPLE } from './utils/theme';
import { ThemeProvider, useTheme } from './utils/ThemeContext';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function TabIcon({ label, focused }) {
  const t = useTheme();
  const icons = { Today: '✦', History: '📋', Manage: '⚙️' };
  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <Text style={{ fontSize: 18, opacity: focused ? 1 : 0.45 }}>{icons[label]}</Text>
      <Text style={{ fontSize: 10, color: focused ? PURPLE : t.textMuted, fontWeight: focused ? '700' : '500' }}>
        {label}
      </Text>
    </View>
  );
}

function MainTabs() {
  const t = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: t.tabBar,
          borderTopWidth: 1,
          borderTopColor: t.tabBarBorder,
          height: 72,
          paddingBottom: 12,
        },
        tabBarIcon: ({ focused }) => <TabIcon label={route.name} focused={focused} />,
      })}
    >
      <Tab.Screen name="Today" component={HomeScreen} />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Manage" component={StatsScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(false);

  useEffect(() => {
    loadAppState().then(state => {
      setOnboarded(!!state?.onboardingComplete);
      setReady(true);
    });
  }, []);

  async function handleOnboardingComplete(challengeHabits, selectedIds, challengeDays = 7) {
    // Save challenge habits to habit list
    const existing = await loadHabits() || [];
    const newHabits = challengeHabits.map((h, i) => ({
      id: h.id,
      label: h.label,
      emoji: h.emoji,
      color: h.color,
      type: 'binary',
      target: 1,
      createdAt: new Date().toISOString(),
    }));
    const merged = [...existing, ...newHabits.filter(n => !existing.find(e => e.id === n.id))];
    await saveHabits(merged);

    // Save app state
    await saveAppState({
      onboardingComplete: true,
      challengeStartDate: new Date().toISOString(),
      challengeHabitIds: selectedIds,
      challengeDays,
    });

    setOnboarded(true);
  }

  if (!ready) {
    return (
      <ThemeProvider>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: PURPLE }}>
          <ActivityIndicator color="#fff" size="large" />
        </View>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
    <NavigationContainer>
      {!onboarded ? (
        <OnboardingScreen onComplete={handleOnboardingComplete} />
      ) : (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen
            name="AddHabit"
            component={AddHabitScreen}
            options={{ presentation: 'modal' }}
          />
        </Stack.Navigator>
      )}
    </NavigationContainer>
    </ThemeProvider>
  );
}
