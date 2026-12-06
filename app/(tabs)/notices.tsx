import { AnnouncementCard } from '@/components/AnnouncementCard';
import { DueRow } from '@/components/DueRow';
import { Chip, Empty, Hero } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { clearAllNotices, clearNotice, setDone } from '@/lib/notices';
import { colors, shadow } from '@/lib/theme';
import type { Announcement } from '@/lib/types';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

const TYPES: [string, string][] = [
  ['', 'All'], ['newsletter', 'Newsletters'], ['homework', 'Homework'], ['assignment', 'Assignments'],
  ['project', 'Projects'], ['test', 'Tests'], ['question_paper', 'Question papers'], ['reminder', 'Reminders'],
  ['event', 'Events'], ['urgent', 'Urgent'], ['general', 'General'],
];

type Pending = { pending: Announcement[]; done: Announcement[] };
const byDue = (x: Announcement, y: Announcement) => (x.due_date ?? '').localeCompare(y.due_date ?? '');

export default function Notices() {
  // Tapping "View all" on Home opens this tab with ?type= (and a changing k so it always reacts)
  const params = useLocalSearchParams<{ type?: string; k?: string }>();
  const { refresh } = useAuth();

  const [mode, setMode] = useState<'all' | 'todo'>('all');
  const [type, setType] = useState('');

  const [items, setItems] = useState<Announcement[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [todo, setTodo] = useState<Pending | null>(null);

  const request = useRef(0); // ignore answers from an older filter
  const loadingMore = useRef(false);

  async function fetchPage(page: number, replace: boolean) {
    const id = ++request.current;

    try {
      const res = await api<{ data: Announcement[]; next_page: number | null }>(
        `/announcements?page=${page}${type ? `&type=${type}` : ''}`
      );

      if (id !== request.current) return;

      setItems((prev) => (replace ? res.data : [...prev, ...res.data]));
      setNext(res.next_page);
      setError('');
    } catch (e: any) {
      if (id === request.current) setError(e.message);
    } finally {
      if (id === request.current) {
        setLoading(false);
        setRefreshing(false);
        loadingMore.current = false;
      }
    }
  }

  async function loadTodo() {
    try {
      setTodo(await api<Pending>('/pending'));
      setError('');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setRefreshing(false);
    }
  }

  function pick(value: string) {
    setType(value);
    setItems([]);
    setLoading(true);
  }

  // View all on Home, or a Home tile: always start from the full list
  useEffect(() => {
    if (params.k !== undefined) {
      setMode('all');
      pick(params.type ?? '');
    }
  }, [params.k]);

  // Runs whenever this tab comes into view, and again if the filter or mode changes
  useFocusEffect(useCallback(() => {
    if (mode === 'todo') loadTodo();
    else fetchPage(1, true);
  }, [type, mode]));

  function more() {
    if (mode === 'all' && next && !loadingMore.current && !loading) {
      loadingMore.current = true;
      fetchPage(next, false);
    }
  }

  // Tick or untick a due item
  async function toggleDone(a: Announcement) {
    const nowDone = !a.done;

    setTodo((d) => d && {
      pending: nowDone ? d.pending.filter((x) => x.id !== a.id) : [...d.pending, { ...a, done: false }].sort(byDue),
      done: nowDone ? [{ ...a, done: true }, ...d.done] : d.done.filter((x) => x.id !== a.id),
    });

    try {
      await setDone(a.id, nowDone);
      refresh();
    } catch (e: any) {
      Alert.alert('Could not save', e.message);
      loadTodo();
    }
  }

  // Long-press a notice to clear it from this list
  function clearOne(a: Announcement) {
    Alert.alert('Clear this notice?', 'It will be removed from your list. The school keeps its records.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear', style: 'destructive',
        onPress: async () => {
          setItems((list) => list.filter((x) => x.id !== a.id));

          try {
            await clearNotice(a.id);
            refresh();
          } catch (e: any) {
            Alert.alert('Could not clear', e.message);
            fetchPage(1, true);
          }
        },
      },
    ]);
  }

  function clearAll() {
    const label = type ? TYPES.find(([v]) => v === type)?.[1]?.toLowerCase() : 'notices';

    Alert.alert(`Clear all ${label}?`, 'They will be removed from your list. New notices will still arrive and the school keeps its records.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear all', style: 'destructive',
        onPress: async () => {
          try {
            await clearAllNotices(type);
            setItems([]);
            setNext(null);
            refresh();
          } catch (e: any) {
            Alert.alert('Could not clear', e.message);
          }
        },
      },
    ]);
  }

  const dueCount = todo?.pending.length ?? 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.navy50 }}>
      <Hero
        title="Notices"
        subtitle="Newsletters, homework, tests and more."
        right={mode === 'all' && items.length > 0 ? (
          <Pressable onPress={clearAll} hitSlop={10} style={s.clearBtn}>
            <Ionicons name="trash-outline" size={16} color="#fff" />
            <Text style={s.clearText}>Clear all</Text>
          </Pressable>
        ) : null}
      />

      {/* To do / All */}
      <View style={s.switchWrap}>
        <View style={s.switch}>
          {([['all', 'All notices'], ['todo', 'To do']] as const).map(([value, label]) => (
            <Pressable key={value} onPress={() => { setMode(value); setError(''); }}
              style={[s.switchBtn, mode === value && s.switchOn]}>
              <Text style={[s.switchText, mode === value && { color: '#fff' }]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {mode === 'all' ? (
        <>
          <View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={s.chips}>
              {TYPES.map(([value, label]) => (
                <Chip key={value} label={label} active={type === value} onPress={() => pick(value)} />
              ))}
            </ScrollView>
          </View>

          <FlatList
            style={{ flex: 1 }}
            data={items}
            keyExtractor={(a) => String(a.id)}
            renderItem={({ item }) => (
              <Pressable onLongPress={() => clearOne(item)} delayLongPress={350}>
                <AnnouncementCard a={item} />
              </Pressable>
            )}
            contentContainerStyle={s.list}
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); fetchPage(1, true); }}
            onEndReached={more}
            onEndReachedThreshold={0.4}
            ListHeaderComponent={items.length > 0 ? <Text style={s.hint}>Tap to read · hold to clear</Text> : null}
            ListEmptyComponent={
              loading ? <ActivityIndicator style={{ marginTop: 40 }} color={colors.rose} /> : (
                <Empty icon="megaphone-outline" title={error ? 'Could not load notices' : 'Nothing here'}
                  text={error || 'New notices from the school will appear here.'} />
              )
            }
            ListFooterComponent={next ? <ActivityIndicator style={{ margin: 16 }} color={colors.rose} /> : null}
          />
        </>
      ) : (
        <ScrollView contentContainerStyle={s.todo}>
          {!todo ? <ActivityIndicator style={{ marginTop: 40 }} color={colors.rose} /> : (
            <>
              <Text style={s.group}>Due soon ({dueCount})</Text>

              {todo.pending.length === 0 ? (
                <View style={s.card}><Empty icon="checkmark-done-outline" title="You're all caught up" text="Nothing is due right now." /></View>
              ) : (
                <View style={s.card}>
                  {todo.pending.map((a, i) => (
                    <View key={a.id} style={i === 0 ? { marginTop: -1 } : undefined}>
                      <DueRow a={a} onToggle={toggleDone} />
                    </View>
                  ))}
                </View>
              )}

              {todo.done.length > 0 ? (
                <>
                  <Text style={s.group}>Completed ({todo.done.length})</Text>
                  <View style={s.card}>
                    {todo.done.map((a, i) => (
                      <View key={a.id} style={i === 0 ? { marginTop: -1 } : undefined}>
                        <DueRow a={a} onToggle={toggleDone} />
                      </View>
                    ))}
                  </View>
                </>
              ) : null}

              {error ? <Text style={s.err}>{error}</Text> : null}
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  switchWrap: { paddingHorizontal: 16, paddingTop: 14 },
  switch: { flexDirection: 'row', padding: 4, borderRadius: 16, backgroundColor: colors.navy100 },
  switchBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  switchOn: { backgroundColor: colors.navy700 },
  switchText: { color: colors.navy700, fontWeight: '800', fontSize: 14 },
  chips: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  hint: { textAlign: 'center', color: colors.muted, fontSize: 12, marginBottom: 4 },
  clearBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.18)' },
  clearText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  todo: { padding: 16, paddingBottom: 32, gap: 8 },
  group: { color: colors.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', marginTop: 8 },
  card: { backgroundColor: '#fff', borderRadius: 20, overflow: 'hidden', ...shadow },
  err: { color: colors.rose, textAlign: 'center', marginTop: 12 },
});