import { PasswordRules } from '@/components/PasswordRules';
import { Button } from '@/components/ui';
import { api, getDeviceName } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { isStrong } from '@/lib/password';
import { colors, gradients, shadow } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Step = 'identify' | 'code' | 'password';

export default function Access() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signInWithToken } = useAuth();

  const [step, setStep] = useState<Step>('identify');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wait, setWait] = useState(0); // seconds until a new code can be requested

  const byEmail = identifier.includes('@');

  useEffect(() => {
    if (wait <= 0) return;

    const timer = setTimeout(() => setWait((w) => w - 1), 1000);

    return () => clearTimeout(timer);
  }, [wait]);

  async function sendCode() {
    const id = identifier.trim();

    if (!id) {
      setError('Enter your email address or cell number.');
      return;
    }

    setBusy(true);
    setError('');

    try {
      await api('/auth/code', { method: 'POST', body: { identifier: id } });
      setCode('');
      setStep('code');
      setWait(60);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (code.length !== 6) {
      setError('Enter the 6-digit code.');
      return;
    }

    setBusy(true);
    setError('');

    try {
      const res = await api<{ token: string }>('/auth/verify', {
        method: 'POST',
        body: { identifier: identifier.trim(), code },
      });

      setResetToken(res.token);
      setStep('password');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!isStrong(password)) {
      setError('Your password does not meet all the rules yet.');
      return;
    }

    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }

    setBusy(true);
    setError('');

    try {
      const res = await api<{ token: string }>('/auth/password', {
        method: 'POST',
        body: { token: resetToken, password, password_confirmation: confirm, device_name: await getDeviceName() },
      });

      await signInWithToken(res.token); // the app switches to Home by itself
    } catch (e: any) {
      setError(e.message);
      setBusy(false);
    }
  }

  function back() {
    setError('');

    if (step === 'identify') router.back();
    else setStep('identify');
  }

  const head = {
    identify: {
      icon: 'key-outline',
      title: 'Get started',
      sub: 'First time here, or forgot your password? Enter the email address or cell number your school has for you.',
    },
    code: {
      icon: byEmail ? 'mail-outline' : 'chatbubble-outline',
      title: 'Enter your code',
      sub: `If ${identifier.trim()} is registered with your school, we sent a 6-digit code ${byEmail ? 'to your email' : 'by SMS'}. It works for 10 minutes.`,
    },
    password: {
      icon: 'lock-closed-outline',
      title: 'Choose your password',
      sub: 'Your code is correct. Now choose a password that only you know.',
    },
  }[step] as { icon: keyof typeof Ionicons.glyphMap; title: string; sub: string };

  return (
    <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView keyboardShouldPersistTaps="handled"
          contentContainerStyle={[s.scroll, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>

          <Pressable onPress={back} hitSlop={12} style={s.back}>
            <Ionicons name="chevron-back" size={22} color="#fff" />
          </Pressable>

          <View style={s.head}>
            <View style={s.iconBox}><Ionicons name={head.icon} size={30} color="#fff" /></View>
            <Text style={s.title}>{head.title}</Text>
            <Text style={s.sub}>{head.sub}</Text>
          </View>

          <View style={s.card}>
            {step === 'identify' ? (
              <>
                <Text style={s.label}>Email address or cell number</Text>
                <TextInput value={identifier} onChangeText={setIdentifier} style={s.input}
                  placeholder="you@example.com or 082 123 4567" placeholderTextColor={colors.muted}
                  autoCapitalize="none" autoCorrect={false} autoComplete="username" onSubmitEditing={sendCode} />

                {error ? <Text style={s.error}>{error}</Text> : null}

                <Button title="Send me a code" onPress={sendCode} loading={busy} style={{ marginTop: 20 }} />
              </>
            ) : null}

            {step === 'code' ? (
              <>
                <Text style={s.label}>6-digit code</Text>
                <TextInput value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
                  style={[s.input, s.codeInput]} placeholder="000000" placeholderTextColor={colors.muted}
                  keyboardType="number-pad" maxLength={6} textContentType="oneTimeCode" autoComplete="sms-otp"
                  onSubmitEditing={verify} />

                {error ? <Text style={s.error}>{error}</Text> : null}

                <Button title="Continue" onPress={verify} loading={busy} style={{ marginTop: 20 }} />

                <Pressable onPress={sendCode} disabled={wait > 0 || busy} style={s.resend} hitSlop={8}>
                  <Text style={[s.linkText, wait > 0 && { color: colors.muted }]}>
                    {wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
                  </Text>
                </Pressable>

                <Text style={s.help}>Nothing arrived? Check your spam folder, and make sure you typed the email or number your school has for you.</Text>
              </>
            ) : null}

            {step === 'password' ? (
              <>
                <Text style={s.label}>New password</Text>
                <View>
                  <TextInput value={password} onChangeText={setPassword} style={[s.input, { paddingRight: 48 }]}
                    placeholder="Your new password" placeholderTextColor={colors.muted}
                    secureTextEntry={!show} autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
                  <Pressable onPress={() => setShow(!show)} hitSlop={10} style={s.eye}>
                    <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.muted} />
                  </Pressable>
                </View>

                <PasswordRules password={password} />

                <Text style={[s.label, { marginTop: 16 }]}>Confirm password</Text>
                <TextInput value={confirm} onChangeText={setConfirm} style={s.input}
                  placeholder="Type it again" placeholderTextColor={colors.muted}
                  secureTextEntry={!show} autoCapitalize="none" autoComplete="new-password" onSubmitEditing={save} />

                {error ? <Text style={s.error}>{error}</Text> : null}

                <Button title="Save password and log in" onPress={save} loading={busy} style={{ marginTop: 20 }} />
              </>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  scroll: { flexGrow: 1, paddingHorizontal: 22 },
  back: { height: 40, width: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.15)' },
  head: { alignItems: 'center', marginVertical: 24 },
  iconBox: { height: 68, width: 68, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 14, backgroundColor: 'rgba(255,255,255,0.16)' },
  title: { color: '#fff', fontSize: 26, fontWeight: '800', letterSpacing: -0.4 },
  sub: { color: 'rgba(255,255,255,0.78)', textAlign: 'center', marginTop: 8, lineHeight: 20, maxWidth: 320 },
  card: { backgroundColor: '#fff', borderRadius: 24, padding: 22, ...shadow },
  label: { color: colors.inkSoft, fontWeight: '700', fontSize: 13, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.navy200, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 13, fontSize: 16, color: colors.ink, backgroundColor: '#fbfcff' },
  codeInput: { textAlign: 'center', fontSize: 28, fontWeight: '800', letterSpacing: 10 },
  eye: { position: 'absolute', right: 14, top: 13 },
  error: { color: colors.rose, marginTop: 14, fontWeight: '600', lineHeight: 20 },
  resend: { alignItems: 'center', marginTop: 16 },
  linkText: { color: colors.rose, fontWeight: '700' },
  help: { color: colors.muted, textAlign: 'center', fontSize: 12, marginTop: 14, lineHeight: 18 },
});