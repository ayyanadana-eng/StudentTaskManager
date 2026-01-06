import { Stack } from "expo-router";
import { useEffect } from "react";
import { initDb } from "../src/db/db";
import { configureNotifications } from "../src/utils/notifications";

export default function RootLayout() {
  useEffect(() => {
    (async () => {
      await initDb();
      await configureNotifications();
    })();
  }, []);

  return (
    <Stack screenOptions={{ headerTitleAlign: "center" }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="task/[id]" options={{ title: "Task Details" }} />
    </Stack>
  );
}
