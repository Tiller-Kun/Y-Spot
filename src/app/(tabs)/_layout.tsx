import { useTheme } from '@/state/ThemeProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs, useSegments } from 'expo-router';
import { StyleSheet, View, type ColorValue } from 'react-native';

import { HeaderTitle } from '@/components/HeaderBackButton';
import { RibbonBackground } from '@/components/RibbonBackground';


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
  // The decorative ribbons sit once behind the whole tab area, status bar and headers
  // included. Headers and screens are transparent so they show through; the tab bar stays
  // solid, and the Map tab paints its own solid header and screen so it stays plain.
  const solid = { backgroundColor: colors.background };
  // The active tab, from the URL. (Navigation's own isFocused() lags one switch behind here.)
  const segments = useSegments() as string[];
  const activeTab = segments[1] ?? 'index';
  // Tabs you've left stay mounted underneath (always on web), and used to be hidden only by
  // their solid background. With transparent scenes, hide them outright.
  const sceneStyle = (name: string, base: object) => (name === activeTab ? base : [base, styles.hidden]);
  return (
    <View style={[{ flex: 1 }, solid]}>
      <RibbonBackground />
      <Tabs
        screenOptions={({ route }) => ({
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
          headerStyle: { backgroundColor: 'transparent' },
          headerShadowVisible: false,
          headerTitleStyle: { color: colors.text },
          headerTitle: ({ children }) => <HeaderTitle large>{children}</HeaderTitle>,
          sceneStyle: sceneStyle(route.name, styles.scene),
        })}
      >
        <Tabs.Screen name="index" options={{ title: 'Discover', headerShown: false, tabBarIcon: tabIcon('compass-outline') }} />
        <Tabs.Screen
          name="map"
          options={{
            title: 'Campus Map',
            tabBarLabel: 'Map',
            tabBarIcon: tabIcon('map-outline'),
            headerStyle: solid,
            sceneStyle: sceneStyle('map', solid),
          }}
        />
        {/* The route stays /saved so existing links keep working; the tab shows recent activity and saved spots. */}
        <Tabs.Screen name="saved" options={{ title: 'Activity', tabBarIcon: tabIcon('time-outline') }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('person-outline') }} />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { backgroundColor: 'transparent' },
  hidden: { opacity: 0, pointerEvents: 'none' },
});
