import { Hero } from '@/components/ui';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { colors, gradients, shadow } from '@/lib/theme';
import type { Announcement } from '@/lib/types';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, LayoutAnimation, Platform, Pressable, ScrollView, StyleSheet, Text, UIManager, View } from 'react-native';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const SECTIONS = [
  { type: 'timetable', title: 'Timetables', hint: 'Tests, exams and classes', icon: 'time-outline' },
  { type: 'stationery', title: 'Stationery lists', hint: 'What to buy for your child', icon: 'pencil-outline' },
  { type: 'year_plan', title: 'Year plans', hint: 'Terms and key dates', icon: 'calendar-outline' },
  { type: 'newsletter', title: 'Newsletters', hint: 'News from the school', icon: 'newspaper-outline' },
] as const;

export default function School() {
  const router = useRouter();
  const [docs, setDocs] = useState<Record<string, Announcement[]> | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});   // everything starts closed
  const [error, setError] = useState('');

  // Latest few of each type
  const load = useCallback(async () => {
    try {
      const results = await Promise.all(
        SECTIONS.map((sec) => api<{ data: Announcement[] }>(`/announcements?type=${sec.type}`).then((r) => [sec.type, r.data.slice(0, 3)] as const))
      );

      setDocs(Object.fromEntries(results));
      setError('');
    } catch (e: any) {
      setError(e.message);
      setDocs((d) => d ?? {});
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  function toggle(type: string) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((o) => ({ ...o, [type]: !o[type] }));
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.navy50 }}>
      <Hero title="School" subtitle="Calendar, timetables, stationery lists, year plans and newsletters." />

      <ScrollView contentContainerStyle={s.content}>
        {/* Calendar */}
        <Pressable onPress={() => router.push('/calendar')} style={({ pressed }) => [s.calendar, pressed && { opacity: 0.88, transform: [{ scale: 0.99 }] }]}>
          <LinearGradient colors={gradients.button} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.calIcon}>
            <Ionicons name="calendar" size={24} color="#fff" />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={s.title}>School calendar</Text>
            <Text style={s.hint}>Holidays, term dates, tests and events</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        </Pressable>

        {!docs ? <ActivityIndicator style={{ marginTop: 24 }} color={colors.rose} /> : null}
        {error ? <Text style={s.err}>{error}</Text> : null}

        {docs ? <Text style={s.section}>Documents</Text> : null}

        {docs ? SECTIONS.map((sec) => {
          const items = docs[sec.type] ?? [];
          const isOpen = !!open[sec.type];

          return (
            <View key={sec.type} style={s.block}>
              <Pressable
                onPress={() => toggle(sec.type)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                style={({ pressed }) => [s.head, pressed && { backgroundColor: colors.navy50 }]}>
                <View style={s.icon}><Ionicons name={sec.icon} size={20} color="#fff" /></View>
                <View style={{ flex: 1 }}>
                  <Text style={s.title}>{sec.title}</Text>
                  <Text style={s.hint}>{sec.hint}</Text>
                </View>
                <View style={s.chev}>
                  <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={colors.navy600} />
                </View>
              </Pressable>

              {isOpen ? (
                <View>
                  {items.length === 0 ? (
                    <Text style={s.none}>Nothing posted yet</Text>
                  ) : items.map((a) => (
                    <Pressable key={a.id}
                      onPress={() => router.push({ pathname: '/notice/[id]', params: { id: String(a.id) } })}
                      style={({ pressed }) => [s.item, pressed && { backgroundColor: colors.navy50 }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.itemTitle} numberOfLines={2}>{a.title}</Text>
                        <Text style={s.itemMeta} numberOfLines={1}>{a.audience} · {timeAgo(a.published_at)}</Text>
                      </View>
                      {a.attachments_count > 0 ? <Ionicons name="attach" size={20} color={colors.rose} /> : null}
                      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                    </Pressable>
                  ))}

                  {items.length > 0 ? (
                    <Pressable
                      onPress={() => router.push({ pathname: '/notices', params: { type: sec.type, k: String(Date.now()) } })}
                      style={({ pressed }) => [s.all, pressed && { backgroundColor: colors.navy50 }]}>
                      <Text style={s.allText}>See all {sec.title.toLowerCase()}</Text>
                      <Ionicons name="arrow-forward" size={16} color={colors.rose} />
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        }) : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  section: { color: colors.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', marginTop: 4 },
  calendar: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20, backgroundColor: '#fff', ...shadow },
  calIcon: { height: 48, width: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  block: { backgroundColor: '#fff', borderRadius: 20, overflow: 'hidden', ...shadow },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  icon: { height: 40, width: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.navy600 },
  title: { color: colors.ink, fontWeight: '800', fontSize: 16 },
  hint: { color: colors.muted, fontSize: 12, marginTop: 1 },
  chev: { height: 34, width: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.navy50 },
  none: { color: colors.muted, paddingHorizontal: 16, paddingBottom: 16, borderTopWidth: 1, borderTopColor: colors.navy100, paddingTop: 14 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.navy100 },
  itemTitle: { color: colors.ink, fontWeight: '700', fontSize: 15 },
  itemMeta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  all: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 13, borderTopWidth: 1, borderTopColor: colors.navy100 },
  allText: { color: colors.rose, fontWeight: '800' },
  err: { color: colors.rose, textAlign: 'center' },
});