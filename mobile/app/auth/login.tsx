import React from "react";
import { View, Text, Button } from "react-native";

export default function LoginScreen() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text style={{ fontSize: 24, marginBottom: 20 }}>登录页面</Text>
      <Button title="登录" onPress={() => {}} />
    </View>
  );
}
