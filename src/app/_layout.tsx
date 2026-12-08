import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { HeaderBackButton, HeaderTitle } from "@/components/HeaderBackButton";
import { StartupGate } from "@/components/StartupGate";
import { AppProviders } from "@/state/AppProviders";
import { ThemeProvider, useTheme } from "@/state/ThemeProvider";

export default function RootLayout() {
  return (
    // Gesture handler needs a root view above every GestureDetector (the photo viewer).
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <AppProviders>
          <StartupGate>
            <ThemedStack />
          </StartupGate>
        </AppProviders>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

function ThemedStack() {
  const { name, colors } = useTheme();
  return (
    <>
      <StatusBar style={name === "dark" ? "light" : "dark"} />
          <Stack
            screenOptions={{
              headerTintColor: colors.text, // back button and header icons match the text
              headerStyle: { backgroundColor: colors.background },
              headerShadowVisible: false,
              headerTitleStyle: { color: colors.text },
              headerTitle: ({ children }) => <HeaderTitle>{children}</HeaderTitle>,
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
              // Modals have no back button on the web (and no swipe-down), so add ours.
              options={{ title: "Select Spot", presentation: "modal", headerLeft: () => <HeaderBackButton /> }}
            />
            <Stack.Screen
              name="filters"
              options={{ title: "Filters", presentation: "modal" }}
            />
          </Stack>
    </>
  );
}
