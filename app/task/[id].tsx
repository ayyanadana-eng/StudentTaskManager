import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { deleteTask, getTaskById, Priority, Status, Task, updateTask } from "../../src/db/db";
import { cancelReminder, requestNotificationPermission, scheduleTaskReminder } from "../../src/utils/notifications";
import { getNotificationsEnabled } from "../../src/utils/storage";

export default function TaskDetail() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);

  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [status, setStatus] = useState<Status>("pending");

  const load = async () => {
    setLoading(true);
    const t = await getTaskById(id);
    setTask(t);
    if (t) {
      setTitle(t.title ?? "");
      setDescription(t.description ?? "");
      setDueDate(t.dueDate ? t.dueDate.replace("T", " ").slice(0, 16) : "");
      setPriority(t.priority);
      setStatus(t.status);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!Number.isFinite(id)) return;
    load();
  }, [id]);

  const parseDueISO = () => {
    if (!dueDate.trim()) return null;
    const txt = dueDate.trim().replace(" ", "T");
    const d = new Date(txt);
    if (Number.isNaN(d.getTime())) return "invalid" as const;
    return d.toISOString();
  };

  const onSave = async () => {
    if (!task) return;
    if (!title.trim()) return Alert.alert("Validation", "Title is required.");

    const dueISO = parseDueISO();
    if (dueISO === "invalid") {
      return Alert.alert("Invalid date", "Enter like: 2026-01-10 18:30 (or leave empty).");
    }

    try {
      const enabled = await getNotificationsEnabled();

      // cancel old reminder if exists
      if (task.notificationId) await cancelReminder(task.notificationId);

      let newNotificationId: string | null = null;
      if (enabled && status !== "completed" && dueISO) {
        const ok = await requestNotificationPermission();
        if (ok) {
          newNotificationId = await scheduleTaskReminder({ title: title.trim(), dueDateISO: dueISO, minutesBefore: 60 });
        }
      }

      await updateTask(id, {
        title,
        description,
        dueDate: dueISO,
        priority,
        status,
        notificationId: newNotificationId,
      });

      Alert.alert("Updated", "Task updated successfully.");
      router.back();
    } catch (e: any) {
      Alert.alert("Error", String(e?.message ?? e));
    }
  };

  const onDelete = async () => {
    if (!task) return;
    Alert.alert("Delete task?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            if (task.notificationId) await cancelReminder(task.notificationId);
            await deleteTask(id);
            router.back();
          } catch (e: any) {
            Alert.alert("Error", String(e?.message ?? e));
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <Text style={{ fontWeight: "800" }}>Loading...</Text>
      </View>
    );
  }

  if (!task) {
    return (
      <View style={styles.center}>
        <Text style={{ fontWeight: "800" }}>Task not found.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 30 }}>
      <Label text="Title *" />
      <TextInput style={styles.input} value={title} onChangeText={setTitle} />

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

      <Pressable onPress={onSave} style={styles.btn}>
        <Text style={styles.btnText}>Save Changes</Text>
      </Pressable>

      <Pressable onPress={onDelete} style={[styles.btn, styles.btnDanger]}>
        <Text style={styles.btnText}>Delete Task</Text>
      </Pressable>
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
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  label: { fontWeight: "800", marginTop: 12, marginBottom: 6 },
  input: { backgroundColor: "white", borderWidth: 1, borderColor: "#ddd", padding: 10, borderRadius: 12 },
  row: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  chip: { borderWidth: 1, borderColor: "#ddd", paddingVertical: 10, paddingHorizontal: 12, borderRadius: 999, backgroundColor: "white" },
  chipActive: { backgroundColor: "#111", borderColor: "#111" },
  chipText: { fontWeight: "800" },
  chipTextActive: { color: "white" },
  btn: { marginTop: 18, backgroundColor: "#111", padding: 14, borderRadius: 14, alignItems: "center" },
  btnDanger: { backgroundColor: "#b71c1c" },
  btnText: { color: "white", fontWeight: "900" },
});
