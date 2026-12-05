import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { colors } from "@/constants/theme";
import { StartupGate } from "@/components/StartupGate";
import { AppProviders } from "@/state/AppProviders";

export default function RootLayout() {
  return (
    <AppProviders>
      <StartupGate>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerTintColor: colors.primary,
            headerStyle: { backgroundColor: colors.background },
            headerShadowVisible: false,
            headerTitleStyle: { color: colors.text },
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="spot/[id]"
            options={{ title: "", headerBackTitle: "Back" }}
          />
          <Stack.Screen
            name="select/[id]"
            options={{ title: "Select spot", presentation: "modal" }}
          />
          <Stack.Screen
            name="filters"
            options={{ title: "Filters", presentation: "modal" }}
          />
        </Stack>
      </StartupGate>
    </AppProviders>
  );
}
