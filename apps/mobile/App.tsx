import { createQueryClient } from '@kugelblitz104/habit-tracker-data/lib/react-query';
import { QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { HabitGrid } from './src/habit-grid';
import { keepSessionFresh, restoreSession, signOut } from './src/session';
import { SignIn } from './src/sign-in';
import { colors } from './src/theme';

const queryClient = createQueryClient();

export default function App() {
    const [signedIn, setSignedIn] = useState<boolean | null>(null);

    const handleSignOut = async () => {
        await signOut();
        queryClient.clear();
        setSignedIn(false);
    };

    useEffect(() => {
        restoreSession().then(setSignedIn);
        return keepSessionFresh(handleSignOut);
    }, []);

    return (
        <QueryClientProvider client={queryClient}>
            <SafeAreaProvider>
                <SafeAreaView style={styles.root}>
                    {signedIn === null ? (
                        <ActivityIndicator color={colors.text} style={styles.root} />
                    ) : signedIn ? (
                        <HabitGrid onSignOut={handleSignOut} />
                    ) : (
                        <SignIn onSignedIn={() => setSignedIn(true)} />
                    )}
                </SafeAreaView>
                <StatusBar style='light' />
            </SafeAreaProvider>
        </QueryClientProvider>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background }
});
