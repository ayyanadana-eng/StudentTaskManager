import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Task } from "../db/db";

export default function TaskItem({ task, onPress }: { task: Task; onPress: () => void }) {
  const isDone = task.status === "completed";
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}>
      <View style={styles.row}>
        <Text style={[styles.title, isDone && styles.done]} numberOfLines={1}>
          {task.title}
        </Text>
        <Text style={[styles.badge, styles[`p_${task.priority}` as const]]}>{task.priority.toUpperCase()}</Text>
      </View>

      {!!task.description && (
        <Text style={[styles.desc, isDone && styles.done]} numberOfLines={2}>
          {task.description}
        </Text>
      )}

      <View style={styles.metaRow}>
        <Text style={styles.meta}>Status: {task.status}</Text>
        <Text style={styles.meta}>
          Due: {task.dueDate ? new Date(task.dueDate).toLocaleString() : "—"}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: "#ddd", padding: 12, borderRadius: 14, backgroundColor: "white", marginBottom: 10 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  title: { fontSize: 16, fontWeight: "700", flex: 1 },
  desc: { marginTop: 6, color: "#333" },
  done: { textDecorationLine: "line-through", color: "#777" },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, fontSize: 12, fontWeight: "700", color: "white" },
  p_low: { backgroundColor: "#2e7d32" },
  p_medium: { backgroundColor: "#ed6c02" },
  p_high: { backgroundColor: "#d32f2f" },
  metaRow: { marginTop: 10, gap: 4 },
  meta: { color: "#555", fontSize: 12 },
});
