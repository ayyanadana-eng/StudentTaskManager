import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";
import TaskItem from "../../src/components/TaskItem";
import { getTasks, Task } from "../../src/db/db";

export default function TasksTab() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "completed">("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | "low" | "medium" | "high">("all");
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    const rows = await getTasks();
    setTasks(rows);
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return tasks.filter((t) => {
      const matchesQuery =
        !query ||
        (t.title ?? "").toLowerCase().includes(query) ||
        (t.description ?? "").toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" ? true : statusFilter === "completed" ? t.status === "completed" : t.status !== "completed";

      const matchesPriority = priorityFilter === "all" ? true : t.priority === priorityFilter;

      return matchesQuery && matchesStatus && matchesPriority;
    });
  }, [tasks, q, statusFilter, priorityFilter]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <View style={styles.container}>
      <TextInput placeholder="Search tasks..." value={q} onChangeText={setQ} style={styles.input} />

      <View style={styles.filters}>
        <FilterButton label="All" active={statusFilter === "all"} onPress={() => setStatusFilter("all")} />
        <FilterButton label="Pending" active={statusFilter === "pending"} onPress={() => setStatusFilter("pending")} />
        <FilterButton label="Done" active={statusFilter === "completed"} onPress={() => setStatusFilter("completed")} />
      </View>

      <View style={styles.filters}>
        <FilterButton label="Any" active={priorityFilter === "all"} onPress={() => setPriorityFilter("all")} />
        <FilterButton label="Low" active={priorityFilter === "low"} onPress={() => setPriorityFilter("low")} />
        <FilterButton label="Med" active={priorityFilter === "medium"} onPress={() => setPriorityFilter("medium")} />
        <FilterButton label="High" active={priorityFilter === "high"} onPress={() => setPriorityFilter("high")} />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <TaskItem task={item} onPress={() => router.push(`/task/${item.id}`)} />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No tasks found.</Text>
            <Text style={styles.emptySub}>Go to the Add tab to create one.</Text>
          </View>
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </View>
  );
}

function FilterButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.filterBtn, active && styles.filterBtnActive]}>
      <Text style={[styles.filterText, active && styles.filterTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12, backgroundColor: "#f6f6f6" },
  input: { backgroundColor: "white", borderWidth: 1, borderColor: "#ddd", padding: 10, borderRadius: 12, marginBottom: 10 },
  filters: { flexDirection: "row", gap: 8, marginBottom: 10, flexWrap: "wrap" },
  filterBtn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: "#ddd", backgroundColor: "white" },
  filterBtnActive: { backgroundColor: "#111", borderColor: "#111" },
  filterText: { fontWeight: "700" },
  filterTextActive: { color: "white" },
  empty: { marginTop: 40, alignItems: "center", gap: 6 },
  emptyText: { fontSize: 16, fontWeight: "800" },
  emptySub: { color: "#666" },
});
