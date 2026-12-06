import { Button, Empty, Hero } from '@/components/ui';
import { api } from '@/lib/api';
import {
    addDays, CalData, CalEvent, CalType,
    dayCount,
    daysInMonth,
    longDay, monthOf, monthTitle, rangeLabel, shiftMonth, today, weeks,
} from '@/lib/calendar';
import { colors, shadow } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

const HEAD = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export default function CalendarScreen() {
  const todayStr = today();

  const [month, setMonth] = useState(monthOf(todayStr));
  const [cache, setCache] = useState<Record<string, CalData>>({});
  const [meta, setMeta] = useState<{ types: CalType[]; priority: string[] } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const wanted = useRef(month);

  async function fetchMonth(m: string) {
    setError('');

    try {
      const data = await api<CalData>(`/calendar?month=${m}`);

      setCache((c) => ({ ...c, [m]: data }));
      setMeta({ types: data.types, priority: data.priority });
    } catch (e: any) {
      setError(e.message);
    } finally {
      if (wanted.current === m) setLoading(false);
      setRefreshing(false);
    }
  }

  // Months already opened are kept, so going back and forth is instant
  useEffect(() => {
    wanted.current = month;

    if (cache[month]) {
      setLoading(false);
    } else {
      setLoading(true);
      fetchMonth(month);
    }
  }, [month]);

  function go(delta: number) {
    setSelected(null);
    setMonth((m) => shiftMonth(m, delta));
  }

  const data = cache[month];
  const priority = meta?.priority ?? [];
  const typeMap = useMemo(() => Object.fromEntries((meta?.types ?? []).map((t) => [t.key, t])), [meta]);
  const grid = useMemo(() => weeks(month), [month]);

  // date -> everything happening that day
  const byDay = useMemo(() => {
    const map: Record<string, CalEvent[]> = {};
    const first = grid[0][0];
    const last = grid[grid.length - 1][6];

    for (const e of data?.events ?? []) {
      let d = e.start < first ? first : e.start;
      const stop = e.end > last ? last : e.end;

      while (d <= stop) {
        (map[d] ??= []).push(e);
        d = addDays(d, 1);
      }
    }

    return map;
  }, [data, grid]);

  const firstDay = `${month}-01`;
  const lastDay = `${month}-${String(daysInMonth(month)).padStart(2, '0')}`;
  const inMonth = (data?.events ?? []).filter((e) => e.start <= lastDay && e.end >= firstDay);
  const shown = selected ? byDay[selected] ?? [] : inMonth;

  const onCurrent = month === monthOf(todayStr);

  return (
    <View style={{ flex: 1, backgroundColor: colors.navy50 }}>
      <Hero back title="School calendar" subtitle="Holidays, term dates, tests and events." />

      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchMonth(month); }} tintColor={colors.rose} colors={[colors.rose]} />}>

        {/* Month */}
        <View style={s.card}>
          <View style={s.monthRow}>
            <Pressable onPress={() => go(-1)} hitSlop={10} style={s.nav}>
              <Ionicons name="chevron-back" size={20} color={colors.navy700} />
            </Pressable>

            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={s.month}>{monthTitle(month)}</Text>
              {!onCurrent || selected !== todayStr ? (
                <Pressable onPress={() => { setMonth(monthOf(todayStr)); setSelected(todayStr); }} hitSlop={8}>
                  <Text style={s.todayLink}>Go to today</Text>
                </Pressable>
              ) : null}
            </View>

            <Pressable onPress={() => go(1)} hitSlop={10} style={s.nav}>
              <Ionicons name="chevron-forward" size={20} color={colors.navy700} />
            </Pressable>
          </View>

          <View style={s.week}>
            {HEAD.map((h, i) => <Text key={h} style={[s.head, i > 4 && { color: colors.rose }]}>{h}</Text>)}
          </View>

          {!data && loading ? <ActivityIndicator style={{ marginVertical: 60 }} color={colors.rose} /> : null}

          {!data && !loading && error ? (
            <View style={{ alignItems: 'center', paddingVertical: 24 }}>
              <Empty icon="cloud-offline-outline" title="Could not load the calendar" text={error} />
              <Button title="Try again" onPress={() => { setLoading(true); fetchMonth(month); }} />
            </View>
          ) : null}

          {data ? grid.map((week, wi) => (
            <View key={wi} style={s.week}>
              {week.map((date) => {
                const inThisMonth = date.startsWith(month);
                const kinds = Array.from(new Set((byDay[date] ?? []).map((e) => e.type)));
                const top = priority.find((k) => kinds.includes(k)) ?? kinds[0];
                const t = top ? typeMap[top] : undefined;
                const light = top === 'school_holiday';        // holidays are a soft band, everything else is solid
                const others = kinds.filter((k) => k !== top).slice(0, 3);
                const isToday = date === todayStr;
                const isSel = date === selected;

                return (
                  <Pressable key={date} onPress={() => setSelected(isSel ? null : date)} style={s.cellWrap}>
                    <View style={[
                      s.cell,
                      t && { backgroundColor: light ? t.bg : t.color },
                      isToday && s.today,
                      isSel && s.sel,
                      !inThisMonth && { opacity: 0.4 },
                    ]}>
                      <Text style={[s.num, t && { color: light ? t.color : '#fff' }, isToday && { fontWeight: '900' }]}>
                        {Number(date.slice(8))}
                      </Text>

                      {others.length ? (
                        <View style={s.dots}>
                          {others.map((k) => <View key={k} style={[s.dot, { backgroundColor: typeMap[k]?.color ?? colors.muted }]} />)}
                        </View>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )) : null}
        </View>

        {/* What the colours mean */}
        {meta ? (
          <View style={s.card}>
            <Text style={s.label}>WHAT THE COLOURS MEAN</Text>
            {meta.types.map((t) => (
              <View key={t.key} style={s.legendRow}>
                <View style={[s.swatch, { backgroundColor: t.key === 'school_holiday' ? t.bg : t.color, borderColor: t.color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={s.legendTitle}>{t.label}</Text>
                  <Text style={s.legendHint}>{t.hint}</Text>
                </View>
              </View>
            ))}
            <Text style={s.legendNote}>A small dot under a date means something else is happening that day too. Tap a date to see everything.</Text>
          </View>
        ) : null}

        {/* Details */}
        {data ? (
          <View style={{ gap: 10 }}>
            <View style={s.detailHead}>
              <Text style={s.label}>{selected ? longDay(selected).toUpperCase() : `IN ${monthTitle(month).toUpperCase()}`}</Text>
              {selected ? (
                <Pressable onPress={() => setSelected(null)} hitSlop={8}><Text style={s.todayLink}>Show the whole month</Text></Pressable>
              ) : null}
            </View>

            {shown.length === 0 ? (
              <View style={s.card}>
                <Text style={s.none}>{selected ? 'Nothing on this day.' : 'Nothing on the calendar this month.'}</Text>
              </View>
            ) : shown.map((e) => {
              const t = typeMap[e.type];

              return (
                <View key={String(e.id)} style={[s.event, { borderLeftColor: t?.color ?? colors.muted }]}>
                  {t ? (
                    <View style={[s.tag, { backgroundColor: t.bg }]}>
                      <Text style={[s.tagText, { color: t.color }]}>{t.label}</Text>
                    </View>
                  ) : null}
                  <Text style={s.eTitle}>{e.title}</Text>
                  <Text style={s.eWhen}>
                    {rangeLabel(e.start, e.end)}{e.start !== e.end ? ` · ${dayCount(e.start, e.end)} days` : ''}
                  </Text>
                  {e.description ? <Text style={s.eDesc}>{e.description}</Text> : null}
                </View>
              );
            })}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 14, ...shadow },
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  nav: { height: 40, width: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.navy50 },
  month: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  todayLink: { color: colors.rose, fontWeight: '700', fontSize: 12, marginTop: 2 },
  week: { flexDirection: 'row' },
  head: { flex: 1, textAlign: 'center', color: colors.muted, fontSize: 12, fontWeight: '800', paddingVertical: 6 },
  cellWrap: { flex: 1, padding: 2 },
  cell: { height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  today: { borderColor: colors.navy800 },
  sel: { borderColor: colors.rose, borderWidth: 3 },
  num: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  dots: { position: 'absolute', bottom: 3, flexDirection: 'row', gap: 2 },
  dot: { height: 6, width: 6, borderRadius: 3, borderWidth: 1, borderColor: '#fff' },
  label: { color: colors.muted, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7 },
  swatch: { height: 22, width: 22, borderRadius: 8, borderWidth: 1.5 },
  legendTitle: { color: colors.ink, fontWeight: '700', fontSize: 14 },
  legendHint: { color: colors.muted, fontSize: 12, marginTop: 1 },
  legendNote: { color: colors.muted, fontSize: 12, marginTop: 8, lineHeight: 17 },
  detailHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  none: { color: colors.muted, textAlign: 'center', paddingVertical: 6 },
  event: { backgroundColor: '#fff', borderRadius: 16, padding: 14, borderLeftWidth: 5, gap: 4, ...shadow },
  tag: { alignSelf: 'flex-start', paddingVertical: 3, paddingHorizontal: 10, borderRadius: 12 },
  tagText: { fontSize: 12, fontWeight: '800' },
  eTitle: { color: colors.ink, fontSize: 16, fontWeight: '800', marginTop: 2 },
  eWhen: { color: colors.muted, fontSize: 13 },
  eDesc: { color: colors.inkSoft, lineHeight: 20, marginTop: 2 },
});