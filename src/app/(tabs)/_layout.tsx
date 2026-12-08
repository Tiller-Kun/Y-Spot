import { useTheme } from '@/state/ThemeProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';


type IconName = keyof typeof Ionicons.glyphMap;

function tabIcon(name: IconName) {
  // Tab colors come from our theme strings, so narrowing ColorValue to string is safe.
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} size={size} color={color as string} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        headerTitleStyle: { color: colors.text },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Discover', headerShown: false, tabBarIcon: tabIcon('compass-outline') }} />
      <Tabs.Screen name="map" options={{ title: 'Campus Map', tabBarLabel: 'Map', tabBarIcon: tabIcon('map-outline') }} />
      {/* The route stays /saved so existing links keep working; the tab shows recent activity and saved spots. */}
      <Tabs.Screen name="saved" options={{ title: 'Activity', tabBarIcon: tabIcon('time-outline') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('person-outline') }} />
    </Tabs>
  );
}
