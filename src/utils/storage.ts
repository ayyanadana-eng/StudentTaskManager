import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "notifications_enabled_v1";

export async function getNotificationsEnabled() {
  const v = await AsyncStorage.getItem(KEY);
  if (v === null) return true; // default ON
  return v === "true";
}

export async function setNotificationsEnabled(enabled: boolean) {
  await AsyncStorage.setItem(KEY, enabled ? "true" : "false");
}
