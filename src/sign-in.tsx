import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { signIn } from './session';
import { colors } from './theme';

export const SignIn = ({ onSignedIn }: { onSignedIn: () => void }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const submit = async () => {
        setBusy(true);
        setError(null);
        try {
            await signIn(username.trim(), password);
            onSignedIn();
        } catch (err) {
            setError(apiErrorMessage(err, 'Sign-in failed'));
        } finally {
            setBusy(false);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Habit Tracker</Text>
            <TextInput
                style={styles.input}
                placeholder='Username'
                placeholderTextColor={colors.muted}
                autoCapitalize='none'
                autoComplete='username'
                value={username}
                onChangeText={setUsername}
            />
            <TextInput
                style={styles.input}
                placeholder='Password'
                placeholderTextColor={colors.muted}
                secureTextEntry
                autoComplete='current-password'
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={submit}
            />
            {error && <Text style={styles.error}>{error}</Text>}
            <Pressable
                accessibilityRole='button'
                style={styles.button}
                onPress={submit}
                disabled={busy || !username || !password}
            >
                {busy ? (
                    <ActivityIndicator color={colors.background} />
                ) : (
                    <Text style={styles.buttonText}>Sign in</Text>
                )}
            </Pressable>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: 'center', padding: 24, gap: 12 },
    title: { color: colors.text, fontSize: 28, fontWeight: '700', marginBottom: 12 },
    input: {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: 8,
        color: colors.text,
        padding: 12,
        fontSize: 16
    },
    error: { color: colors.danger },
    button: {
        backgroundColor: colors.text,
        borderRadius: 8,
        padding: 14,
        alignItems: 'center'
    },
    buttonText: { color: colors.background, fontWeight: '600', fontSize: 16 }
});
