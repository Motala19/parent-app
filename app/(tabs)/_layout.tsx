import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

type Name = keyof typeof Ionicons.glyphMap;

const icon = (on: Name, off: Name) =>
  ({ color, size, focused }: { color: string; size: number; focused: boolean }) =>
    <Ionicons name={focused ? on : off} size={size} color={color} />;

export default function TabsLayout() {
  const { home } = useAuth();
  const unread = home?.unread.messages ?? 0;
  const due = home?.pending_total ?? 0;

  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.navy800,
      tabBarInactiveTintColor: colors.muted,
      tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      tabBarStyle: { backgroundColor: '#fff', borderTopColor: colors.navy100 },
      tabBarBadgeStyle: { backgroundColor: colors.rose, color: '#fff' },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home', 'home-outline') }} />
      <Tabs.Screen name="notices" options={{
        title: 'Notices',
        tabBarIcon: icon('megaphone', 'megaphone-outline'),
        tabBarBadge: due > 0 ? due : undefined,
      }} />
      <Tabs.Screen name="school" options={{ title: 'School', tabBarIcon: icon('school', 'school-outline') }} />
      <Tabs.Screen name="messages" options={{
        title: 'Messages',
        tabBarIcon: icon('chatbubble-ellipses', 'chatbubble-ellipses-outline'),
        tabBarBadge: unread > 0 ? unread : undefined,
      }} />
      <Tabs.Screen name="me" options={{ title: 'Me', tabBarIcon: icon('person', 'person-outline') }} />
    </Tabs>
  );
}