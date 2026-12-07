import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { colors } from "@/constants/theme";
import { HeaderBackButton } from "@/components/HeaderBackButton";
import { StartupGate } from "@/components/StartupGate";
import { AppProviders } from "@/state/AppProviders";

export default function RootLayout() {
  return (
    // Gesture handler needs a root view above every GestureDetector (the photo viewer).
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppProviders>
        <StartupGate>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerTintColor: colors.text, // white back button and header icons
              headerStyle: { backgroundColor: colors.background },
              headerShadowVisible: false,
              headerTitleStyle: { color: colors.text },
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="spot/[id]"
              options={{ title: "", headerBackVisible: false, headerLeft: () => <HeaderBackButton /> }}
            />
            <Stack.Screen
              name="select/[id]"
              options={{ title: "Select Spot", presentation: "modal" }}
            />
            <Stack.Screen
              name="filters"
              options={{ title: "Filters", presentation: "modal" }}
            />
          </Stack>
        </StartupGate>
      </AppProviders>
    </GestureHandlerRootView>
  );
}
