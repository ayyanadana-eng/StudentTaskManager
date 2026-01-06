import { useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import StatCard from "../../src/components/StatCard";
import { deleteAllTasks, getStats, getTasks, updateTask } from "../../src/db/db";
import { cancelAllReminders, cancelReminder, requestNotificationPermission, scheduleTaskReminder } from "../../src/utils/notifications";
import { getNotificationsEnabled, setNotificationsEnabled } from "../../src/utils/storage";

export default function StatsTab() {
  const [stats, setStats] = useState({ total: 0, completed: 0, pending: 0 });
  const [enabled, setEnabled] = useState(true);

  const load = async () => {
    setStats(await getStats());
    setEnabled(await getNotificationsEnabled());
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  useEffect(() => {
    load();
  }, []);

  const onToggle = async (value: boolean) => {
    if (value) {
      const ok = await requestNotificationPermission();
      if (!ok) {
        Alert.alert("Permission denied", "Notifications permission is required to enable reminders.");
        return;
      }
    }

    setEnabled(value);
    await setNotificationsEnabled(value);

    if (!value) {
      await cancelAllReminders();
      Alert.alert("Reminders off", "All scheduled reminders were cancelled.");
    } else {
      const tasks = await getTasks();
      for (const t of tasks) {
        if (t.status === "completed") continue;
        if (!t.dueDate) continue;

        if (t.notificationId) await cancelReminder(t.notificationId);

        const newId = await scheduleTaskReminder({ title: t.title, dueDateISO: t.dueDate, minutesBefore: 60 });
        await updateTask(t.id, { ...t, notificationId: newId });
      }
      Alert.alert("Reminders on", "Reminders enabled. Some tasks may not schedule if due date is too soon/past.");
    }
  };

  const onDeleteAll = async () => {
    Alert.alert("Delete ALL tasks?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete All",
        style: "destructive",
        onPress: async () => {
          await cancelAllReminders();
          await deleteAllTasks();
          await load();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.statsRow}>
        <StatCard label="Total" value={stats.total} />
        <StatCard label="Pending" value={stats.pending} />
        <StatCard label="Completed" value={stats.completed} />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Notifications</Text>
        <View style={styles.switchRow}>
          <Text style={{ fontWeight: "700" }}>{enabled ? "Enabled" : "Disabled"}</Text>
          <Switch value={enabled} onValueChange={onToggle} />
        </View>
        <Text style={styles.small}>Schedules a reminder ~1 hour before the due date.</Text>
      </View>

      <Pressable onPress={onDeleteAll} style={[styles.btn, styles.btnDanger]}>
        <Text style={styles.btnText}>Delete All Tasks</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12, backgroundColor: "#f6f6f6" },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 12 },
  card: { borderWidth: 1, borderColor: "#ddd", backgroundColor: "white", padding: 14, borderRadius: 14 },
  cardTitle: { fontSize: 16, fontWeight: "900", marginBottom: 10 },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  small: { marginTop: 8, color: "#666" },
  btn: { marginTop: 16, backgroundColor: "#111", padding: 14, borderRadius: 14, alignItems: "center" },
  btnDanger: { backgroundColor: "#b71c1c" },
  btnText: { color: "white", fontWeight: "900" },
});
