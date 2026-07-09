import React from "react";
import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: "首页" }} />
      <Stack.Screen name="auth/login" options={{ title: "登录" }} />
    </Stack>
  );
}
