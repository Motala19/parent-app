import { colors } from '@/lib/theme';
import type { Announcement } from '@/lib/types';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DueChip } from './DueChip';
import { LearnerTag } from './LearnerTag';

export function DueRow({ a, onToggle }: { a: Announcement; onToggle: (a: Announcement) => void }) {
  const router = useRouter();

  return (
    <View style={s.row}>
      <Pressable onPress={() => onToggle(a)} hitSlop={12} style={[s.check, a.done && s.checkOn]}>
        {a.done ? <Ionicons name="checkmark" size={16} color="#fff" /> : null}
      </Pressable>

      <Pressable style={{ flex: 1, gap: 4 }} onPress={() => router.push({ pathname: '/notice/[id]', params: { id: String(a.id) } })}>
        <LearnerTag names={a.learners} />
        <Text style={[s.title, a.done && s.titleDone]} numberOfLines={2}>{a.title}</Text>
        <Text style={s.sub} numberOfLines={1}>{a.type_label} · {a.audience}</Text>
      </Pressable>

      <DueChip label={a.due_label} state={a.due_state} done={a.done} />
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.navy100 },
  check: { height: 26, width: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.navy200, backgroundColor: '#fff' },
  checkOn: { borderColor: colors.rose, backgroundColor: colors.rose },
  title: { color: colors.ink, fontWeight: '700', fontSize: 15 },
  titleDone: { color: colors.muted, textDecorationLine: 'line-through' },
  sub: { color: colors.muted, fontSize: 12 },
});