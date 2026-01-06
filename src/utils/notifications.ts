import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async (): Promise<Notifications.NotificationBehavior> => {
    return {
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    };
  },
});

export async function configureNotifications() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("tasks", {
      name: "Task Reminders",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  if (status === "granted") return true;

  const req = await Notifications.requestPermissionsAsync();
  return req.status === "granted";
}

export async function scheduleTaskReminder(opts: {
  title: string;
  dueDateISO: string;
  minutesBefore?: number;
}): Promise<string | null> {
  const minutesBefore = opts.minutesBefore ?? 60;
  const due = new Date(opts.dueDateISO).getTime();
  const triggerTime = due - minutesBefore * 60 * 1000;

  if (Number.isNaN(due) || triggerTime <= Date.now() + 10 * 1000) {
    return null;
  }

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: "Task Reminder",
      body: `Upcoming: ${opts.title}`,
      sound: true,
    },
    trigger: {
      date: new Date(triggerTime),
      channelId: "tasks",
    },
  });

  return id;
}

export async function cancelReminder(notificationId: string | null) {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {}
}

export async function cancelAllReminders() {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {}
}
