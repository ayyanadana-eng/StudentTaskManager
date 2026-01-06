import React from "react";
import { StyleSheet, Text, View } from "react-native";

export default function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.card}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: "#ddd", padding: 14, borderRadius: 14, backgroundColor: "white", flex: 1 },
  value: { fontSize: 22, fontWeight: "800" },
  label: { marginTop: 6, color: "#555" },
});
