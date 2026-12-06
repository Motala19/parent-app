import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { LayoutAnimation, Platform, Pressable, StyleSheet, Text, UIManager, View } from 'react-native';
import { gradeLabel } from '@/lib/format';
import { colors, shadow } from '@/lib/theme';
import type { Child, Person } from '@/lib/types';
import { Avatar, Button } from './ui';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export function ChildCard({ c, onChat }: { c: Child; onChat: (p: Person) => void }) {
  const [open, setOpen] = useState(false);   // closed first: a learner can have 7 or more subjects

  function toggle() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((o) => !o);
  }

  return (
    <View style={s.card}>
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${c.name}. ${open ? 'Hide' : 'Show'} class teacher and subjects`}
        style={({ pressed }) => [s.header, pressed && { backgroundColor: colors.navy50 }]}>
        <Avatar name={c.name} size={48} />

        <View style={{ flex: 1 }}>
          <Text style={s.name} numberOfLines={1}>{c.name}</Text>
          <Text style={s.sub} numberOfLines={1}>
            {c.class ?? 'Not in a class yet'}{c.grade ? ` · ${gradeLabel(c.grade)}` : ''}
          </Text>
        </View>

        <View style={s.chev}>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.navy600} />
        </View>
      </Pressable>

      {open ? (
        <View style={s.body}>
          {c.class_teacher ? (
            <View style={s.teacherBox}>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>CLASS TEACHER</Text>
                <Text style={s.value}>{c.class_teacher.name}</Text>
              </View>
              {c.class_teacher.can_message ? (
                <Button small title="Message" icon="chatbubble-ellipses" onPress={() => onChat(c.class_teacher!)} />
              ) : null}
            </View>
          ) : null}

          <View>
            <Text style={[s.label, { marginBottom: 4 }]}>SUBJECTS AND TEACHERS</Text>

            {c.subjects.length === 0 ? (
              <Text style={s.none}>No subjects yet.</Text>
            ) : c.subjects.map((sub) => (
              <View key={sub.id} style={s.subRow}>
                <Text style={s.subName}>{sub.name}</Text>
                <Text style={s.subTeacher} numberOfLines={1}>{sub.teacher?.name ?? 'No teacher yet'}</Text>
                {sub.teacher?.can_message ? (
                  <Pressable onPress={() => onChat(sub.teacher!)} hitSlop={8} style={s.iconBtn}>
                    <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.navy600} />
                  </Pressable>
                ) : <View style={{ width: 34 }} />}
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 20, ...shadow },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20 },
  name: { color: colors.ink, fontSize: 18, fontWeight: '800' },
  sub: { color: colors.muted, marginTop: 2 },
  chev: { height: 36, width: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.navy50 },
  body: { gap: 12, paddingHorizontal: 14, paddingBottom: 14, borderTopWidth: 1, borderTopColor: colors.navy100, paddingTop: 12 },
  teacherBox: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: colors.navy50 },
  label: { color: colors.muted, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  value: { color: colors.ink, fontWeight: '700', fontSize: 15, marginTop: 2 },
  none: { color: colors.muted },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.navy100 },
  subName: { flex: 1, color: colors.ink, fontWeight: '700' },
  subTeacher: { flex: 1, color: colors.muted, textAlign: 'right' },
  iconBtn: { height: 34, width: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.navy50 },
});