import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { createTask, Priority, Status } from "../../src/db/db";
import { requestNotificationPermission, scheduleTaskReminder } from "../../src/utils/notifications";
import { getNotificationsEnabled } from "../../src/utils/storage";

export default function AddTab() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState(""); // "YYYY-MM-DD HH:mm"
  const [priority, setPriority] = useState<Priority>("medium");
  const [status, setStatus] = useState<Status>("pending");
  const [saving, setSaving] = useState(false);
  const [notificationsEnabled, setNotificationsEnabledState] = useState(true);

  useEffect(() => {
    (async () => setNotificationsEnabledState(await getNotificationsEnabled()))();
  }, []);

  const parseDueISO = () => {
    if (!dueDate.trim()) return null;
    const txt = dueDate.trim().replace(" ", "T");
    const d = new Date(txt);
    if (Number.isNaN(d.getTime())) return "invalid" as const;
    return d.toISOString();
  };

  const reset = () => {
    setTitle("");
    setDescription("");
    setDueDate("");
    setPriority("medium");
    setStatus("pending");
  };

  const onSave = async () => {
    if (!title.trim()) return Alert.alert("Validation", "Title is required.");

    const dueISO = parseDueISO();
    if (dueISO === "invalid") {
      return Alert.alert("Invalid date", "Enter like: 2026-01-10 18:30 (or leave empty).");
    }

    setSaving(true);
    try {
      let notificationId: string | null = null;

      if (notificationsEnabled && status !== "completed" && dueISO) {
        const ok = await requestNotificationPermission();
        if (ok) {
          notificationId = await scheduleTaskReminder({ title: title.trim(), dueDateISO: dueISO, minutesBefore: 60 });
        } else {
          Alert.alert("Notifications", "Permission not granted. Saving without reminder.");
        }
      }

      await createTask({
        title,
        description,
        dueDate: dueISO,
        priority,
        status,
        notificationId,
      });

      Alert.alert("Saved", "Task created successfully.");
      reset();
      router.replace("/(tabs)"); // go back to tasks list
    } catch (e: any) {
      Alert.alert("Error", String(e?.message ?? e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 30 }}>
      <Text style={styles.hint}>
        Due date example: <Text style={{ fontWeight: "900" }}>2026-01-10 18:30</Text>
      </Text>

      <Label text="Title *" />
      <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="e.g. Submit assignment" />

      <Label text="Description" />
      <TextInput style={[styles.input, { height: 90 }]} value={description} onChangeText={setDescription} multiline />

      <Label text="Due Date (optional)" />
      <TextInput style={styles.input} value={dueDate} onChangeText={setDueDate} placeholder="YYYY-MM-DD HH:mm" autoCapitalize="none" />

      <Label text="Priority" />
      <View style={styles.row}>
        <Chip text="low" active={priority === "low"} onPress={() => setPriority("low")} />
        <Chip text="medium" active={priority === "medium"} onPress={() => setPriority("medium")} />
        <Chip text="high" active={priority === "high"} onPress={() => setPriority("high")} />
      </View>

      <Label text="Status" />
      <View style={styles.row}>
        <Chip text="pending" active={status === "pending"} onPress={() => setStatus("pending")} />
        <Chip text="completed" active={status === "completed"} onPress={() => setStatus("completed")} />
      </View>

      <Pressable onPress={onSave} disabled={saving} style={[styles.btn, saving && { opacity: 0.6 }]}>
        <Text style={styles.btnText}>{saving ? "Saving..." : "Create Task"}</Text>
      </Pressable>

      <Text style={styles.note}>Reminders are {notificationsEnabled ? "ON" : "OFF"} (change in Stats tab).</Text>
    </ScrollView>
  );
}

function Label({ text }: { text: string }) {
  return <Text style={styles.label}>{text}</Text>;
}

function Chip({ text, active, onPress }: { text: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{text.toUpperCase()}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f6f6f6", padding: 12 },
  hint: { color: "#444", marginBottom: 10 },
  label: { fontWeight: "800", marginTop: 12, marginBottom: 6 },
  input: { backgroundColor: "white", borderWidth: 1, borderColor: "#ddd", padding: 10, borderRadius: 12 },
  row: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  chip: { borderWidth: 1, borderColor: "#ddd", paddingVertical: 10, paddingHorizontal: 12, borderRadius: 999, backgroundColor: "white" },
  chipActive: { backgroundColor: "#111", borderColor: "#111" },
  chipText: { fontWeight: "800" },
  chipTextActive: { color: "white" },
  btn: { marginTop: 18, backgroundColor: "#111", padding: 14, borderRadius: 14, alignItems: "center" },
  btnText: { color: "white", fontWeight: "900" },
  note: { marginTop: 10, color: "#666" },
});
