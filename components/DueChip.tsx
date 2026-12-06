import { dueTone } from '@/lib/format';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

export function DueChip({ label, state, done }: { label: string | null; state: string | null; done?: boolean }) {
  if (!label) return null;

  const tone = dueTone(done ? 'done' : state);

  return (
    <View style={[s.chip, { backgroundColor: tone.bg }]}>
      <Ionicons name={done ? 'checkmark-circle' : 'time-outline'} size={13} color={tone.fg} />
      <Text style={[s.text, { color: tone.fg }]} numberOfLines={1}>{done ? 'Done' : label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 3, paddingHorizontal: 9, borderRadius: 12, alignSelf: 'flex-start' },
  text: { fontSize: 12, fontWeight: '700' },
});