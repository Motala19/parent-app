import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AnnouncementCard } from '@/components/AnnouncementCard';
import { ChildCard } from '@/components/ChildCard';
import { Badge, Card, Empty, ErrorBox, Hero, Loading } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { colors, shadow } from '@/lib/theme';
import type { Person } from '@/lib/types';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Home() {
  const router = useRouter();
  const { home, error, refresh } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  async function pull() {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }

  const chat = (p: Person) => router.push({ pathname: '/chat/[id]', params: { id: String(p.id) } });

  if (!home) return error ? <ErrorBox message={error} onRetry={refresh} /> : <Loading />;

  const due = home.pending_total;

  return (
    <View style={{ flex: 1, backgroundColor: colors.navy50 }}>
      <Hero
        title={`${greeting()}, ${home.user.name.split(' ')[0]}`}
        subtitle="Here's what's happening at school."
        right={
          <Pressable onPress={() => router.push('/notifications')} hitSlop={10} style={s.bell}>
            <Ionicons name="notifications-outline" size={22} color="#fff" />
            {home.unread.notifications > 0 ? (
              <View style={s.bellBadge}><Badge count={home.unread.notifications} /></View>
            ) : null}
          </Pressable>
        }
      />

      <ScrollView contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} tintColor={colors.rose} colors={[colors.rose]} />}>

        {due > 0 ? (
          <Pressable onPress={() => router.push('/notices')} style={({ pressed }) => [s.banner, pressed && { opacity: 0.85 }]}>
            <View style={s.bannerIcon}><Ionicons name="time" size={20} color="#fff" /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.bannerTitle}>{due} {due === 1 ? 'thing' : 'things'} due soon</Text>
              <Text style={s.bannerSub}>Homework, projects and tests</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.navy700} />
          </Pressable>
        ) : null}

        <View style={s.row}>
          <Text style={s.section}>My children</Text>
          {home.children.length > 0 ? <Text style={s.hint}>Tap a name to open</Text> : null}
        </View>

        {home.children.length === 0 ? (
          <Card><Empty icon="people-outline" title="No children linked yet" text="Please contact your school so they can link your children to your account." /></Card>
        ) : null}

        {home.children.map((c) => <ChildCard key={c.id} c={c} onChat={chat} />)}

        {home.announcements.length > 0 ? (
          <>
            <View style={[s.row, { justifyContent: 'space-between' }]}>
              <Text style={s.section}>Latest notices</Text>
              <Pressable onPress={() => router.push({ pathname: '/notices', params: { type: '', k: String(Date.now()) } })} hitSlop={8}>
                <Text style={s.link}>View all</Text>
              </Pressable>
            </View>

            {home.announcements.map((a) => <AnnouncementCard key={a.id} a={a} />)}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  section: { color: colors.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  hint: { color: colors.muted, fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.navy200, ...shadow },
  bannerIcon: { height: 38, width: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.rose },
  bannerTitle: { color: colors.ink, fontWeight: '800', fontSize: 15 },
  bannerSub: { color: colors.muted, fontSize: 12, marginTop: 1 },
  bell: { height: 42, width: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.15)' },
  bellBadge: { position: 'absolute', top: -4, right: -4 },
  link: { color: colors.rose, fontWeight: '700' },
});