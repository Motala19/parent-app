import { learnerTone } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

export function LearnerTag({ names }: { names?: string[] }) {
  if (!names || names.length === 0) return null;

  return (
    <View style={s.tag}>
      <Ionicons name="person" size={12} color={learnerTone.fg} />
      <Text style={s.text} numberOfLines={1}>For {names.join(', ')}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingVertical: 3, paddingHorizontal: 9, borderRadius: 12, backgroundColor: learnerTone.bg },
  text: { color: learnerTone.fg, fontWeight: '800', fontSize: 12 },
});