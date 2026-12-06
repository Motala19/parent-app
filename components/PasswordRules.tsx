import { RULES } from '@/lib/password';
import { colors } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

export function PasswordRules({ password }: { password: string }) {
  return (
    <View style={s.box}>
      {RULES.map((r) => {
        const ok = r.test(password);

        return (
          <View key={r.key} style={s.row}>
            <Ionicons name={ok ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={ok ? '#15683f' : colors.muted} />
            <Text style={[s.text, ok && { color: '#15683f', fontWeight: '700' }]}>{r.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  box: { gap: 6, marginTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { color: colors.muted, fontSize: 13 },
});