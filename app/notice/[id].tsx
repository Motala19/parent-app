import { LearnerTag } from '@/components/LearnerTag';
import { Avatar, Button, ErrorBox, Hero, Loading } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { openAttachment } from '@/lib/files';
import { dueTone, longDate, timeAgo, toneFor } from '@/lib/format';
import { clearNotice, setDone } from '@/lib/notices';
import { colors, shadow } from '@/lib/theme';
import type { AnnouncementFull } from '@/lib/types';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';



const fileIcon: Record<string, keyof typeof Ionicons.glyphMap> = {
  pdf: 'document-text', doc: 'document', xls: 'grid', ppt: 'easel', img: 'image',
};

export default function NoticeScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { refresh } = useAuth();
  

  const [a, setA] = useState<AnnouncementFull | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError('');
    api<AnnouncementFull>(`/announcements/${id}`).then(setA).catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => { load(); }, [load]);

  function clear() {
    Alert.alert('Clear this notice?', 'It will be removed from your list. The school keeps its records.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear', style: 'destructive',
        onPress: async () => {
          try {
            await clearNotice(Number(id));
            refresh();
            router.back();
          } catch (e: any) {
            Alert.alert('Could not clear', e.message);
          }
        },
      },
    ]);
  }

  async function toggle() {
    if (!a) return;

    const nowDone = !a.done;
    setBusy(true);

    try {
      await setDone(a.id, nowDone);
      setA({ ...a, done: nowDone });
      refresh(); // updates Home's "Due soon"
    } catch (e: any) {
      Alert.alert('Could not save', e.message);
    } finally {
      setBusy(false);
    }
  }

  if (!a) return error ? <ErrorBox message={error} onRetry={load} /> : <Loading />;

  const tone = toneFor(a.type);
  const dt = dueTone(a.done ? 'done' : a.due_state);

  return (
    <View style={{ flex: 1, backgroundColor: colors.navy50 }}>
      <Hero back title={a.type_label} subtitle={a.audience} />

      <ScrollView contentContainerStyle={s.content}>
        <View style={[s.card, { borderLeftColor: tone.bar }]}>
          <Text style={s.title} selectable>{a.title}</Text>

          <View style={{ marginTop: 8 }}><LearnerTag names={a.learners} /></View>

          {a.due_date ? (
            <View style={[s.dueBox, { backgroundColor: dt.bg }]}>
              <Ionicons name={a.done ? 'checkmark-circle' : 'calendar'} size={24} color={dt.fg} />
              <View style={{ flex: 1 }}>
                <Text style={[s.dueLabel, { color: dt.fg }]}>{a.done ? 'Done' : a.due_label}</Text>
                <Text style={[s.dueDate, { color: dt.fg }]}>{longDate(a.due_date)}</Text>
              </View>
            </View>
          ) : null}

          <Text style={s.body} selectable>{a.body}</Text>

          {a.attachments.length > 0 ? (
            <View style={{ marginTop: 16, gap: 8 }}>
              <Text style={s.label}>FILES</Text>
              {a.attachments.map((f) => (
                <Pressable key={f.id} onPress={() => openAttachment(f.id)}
                  style={({ pressed }) => [s.file, pressed && { opacity: 0.7 }]}>
                  <Ionicons name={fileIcon[f.kind] ?? 'attach'} size={24} color={colors.navy600} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.fileName} numberOfLines={2}>{f.name}</Text>
                    <Text style={s.fileMeta}>{f.size} · tap to open</Text>
                  </View>
                  <Ionicons name="download-outline" size={22} color={colors.rose} />
                </Pressable>
              ))}
            </View>
          ) : null}

          <View style={s.author}>
            <Avatar name={a.author ?? 'School'} size={28} />
            <Text style={s.meta}>{a.author ?? 'School'} · {timeAgo(a.published_at)} ago</Text>
          </View>
        </View>

        {a.due_date ? (
          <Button
            title={a.done ? 'Marked as done. Tap to undo' : 'Mark as done'}
            icon={a.done ? 'checkmark-circle' : 'checkmark-circle-outline'}
            variant={a.done ? 'ghost' : 'primary'}
            onPress={toggle}
            loading={busy}
          />
        ) : null}

            <Pressable onPress={clear} style={{ alignItems: 'center', padding: 10 }}>
          <Text style={{ color: colors.rose, fontWeight: '700' }}>Clear this notice</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 18, borderLeftWidth: 5, ...shadow },
  title: { color: colors.ink, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  dueBox: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, padding: 14, borderRadius: 16 },
  dueLabel: { fontSize: 17, fontWeight: '800' },
  dueDate: { fontSize: 13, marginTop: 1, opacity: 0.85 },
  body: { color: colors.inkSoft, fontSize: 16, lineHeight: 25, marginTop: 14 },
  label: { color: colors.muted, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  file: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, backgroundColor: colors.navy50 },
  fileName: { color: colors.ink, fontWeight: '700', fontSize: 14 },
  fileMeta: { color: colors.muted, fontSize: 12, marginTop: 1 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18 },
  meta: { color: colors.muted, fontSize: 12 },
});