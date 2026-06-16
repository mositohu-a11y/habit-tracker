import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function dailyTrigger(hour, minute) {
  const type = Notifications.SchedulableTriggerInputTypes?.DAILY ?? 'daily';
  return { type, hour, minute };
}

export async function requestPermission() {
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function scheduleDailyNotifications() {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Good morning! 🌅', body: "Your habits are waiting. Let's build something great today." },
      trigger: dailyTrigger(8, 0),
    });
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Evening check-in 🌙', body: "Don't forget your habits today — the streak is on the line!" },
      trigger: dailyTrigger(19, 0),
    });
  } catch (e) {
    console.warn('Could not schedule daily notifications:', e);
  }
}

export async function scheduleHabitNotification(habit) {
  if (!habit.reminderTime) return null;
  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `${habit.emoji} Time for your habit`,
        body: habit.label,
      },
      trigger: dailyTrigger(habit.reminderTime.hour, habit.reminderTime.minute),
    });
    return id;
  } catch (e) {
    console.warn('Could not schedule habit notification:', e);
    return null;
  }
}

export async function cancelHabitNotification(notificationId) {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (e) {
    console.warn('Could not cancel notification:', e);
  }
}
