import { timeAgo, toneFor } from '@/lib/format';
import { colors, shadow } from '@/lib/theme';
import type { Announcement } from '@/lib/types';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DueChip } from './DueChip';
import { LearnerTag } from './LearnerTag';

export function AnnouncementCard({ a }: { a: Announcement }) {
  const router = useRouter();
  const tone = toneFor(a.type);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/notice/[id]', params: { id: String(a.id) } })}
      style={({ pressed }) => [s.card, { borderLeftColor: tone.bar }, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}>
      <View style={s.tags}>
                {a.pinned ? (
          <View style={[s.tag, { backgroundColor: '#fff1d6', flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
            <Ionicons name="pin" size={12} color="#8a5d05" />
            <Text style={[s.tagText, { color: '#8a5d05' }]}>Pinned</Text>
          </View>
        ) : null}
        <LearnerTag names={a.learners} />
        <View style={[s.tag, { backgroundColor: tone.bg }]}>
          <Text style={[s.tagText, { color: tone.fg }]}>{a.type_label}</Text>
        </View>
        <View style={[s.tag, { backgroundColor: colors.navy50, maxWidth: 160 }]}>
          <Text style={[s.tagText, { color: colors.navy700 }]} numberOfLines={1}>{a.audience}</Text>
        </View>
        <DueChip label={a.due_label} state={a.due_state} done={a.done} />
      </View>

      <Text style={s.title} numberOfLines={2}>{a.title}</Text>
      {a.excerpt ? <Text style={s.body} numberOfLines={2}>{a.excerpt}</Text> : null}

      <View style={s.footer}>
        <Text style={s.meta} numberOfLines={1}>{a.author ?? 'School'} · {timeAgo(a.published_at)}</Text>

        {a.attachments_count > 0 ? (
          <View style={s.files}>
            <Ionicons name="attach" size={15} color={colors.navy600} />
            <Text style={s.filesText}>{a.attachments_count}</Text>
          </View>
        ) : null}

        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 18, padding: 14, borderLeftWidth: 5, ...shadow },
  tags: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 8 },
  tag: { paddingVertical: 3, paddingHorizontal: 10, borderRadius: 12 },
  tagText: { fontSize: 12, fontWeight: '700' },
  title: { color: colors.ink, fontSize: 16, fontWeight: '800' },
  body: { color: colors.inkSoft, marginTop: 4, lineHeight: 20 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  meta: { flex: 1, color: colors.muted, fontSize: 12 },
  files: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  filesText: { color: colors.navy600, fontWeight: '700', fontSize: 12 },
});