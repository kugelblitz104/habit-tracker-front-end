import { createQueryClient } from '@kugelblitz104/habit-tracker-data/lib/react-query';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AppProvider } from '../app-context';
import { keepSessionFresh, restoreSession, signOut } from '../session';
import { SignIn } from '../sign-in';
import { colors } from '../theme';

const queryClient = createQueryClient();

export default function RootLayout() {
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
            <SafeAreaProvider style={styles.root}>
                {signedIn ? (
                    <AppProvider signOut={handleSignOut}>
                        <Stack
                            screenOptions={{
                                headerStyle: { backgroundColor: colors.surface },
                                headerTintColor: colors.text,
                                contentStyle: { backgroundColor: colors.background }
                            }}
                        >
                            <Stack.Screen name='(tabs)' options={{ headerShown: false }} />
                            <Stack.Screen name='task/[id]' options={{ title: 'Task' }} />
                            <Stack.Screen name='habit/[id]' options={{ title: 'Habit' }} />
                            <Stack.Screen name='habit/new' options={{ title: 'New habit' }} />
                            <Stack.Screen
                                name='habit/edit/[id]'
                                options={{ title: 'Edit habit' }}
                            />
                            <Stack.Screen
                                name='countdown/new'
                                options={{ title: 'New countdown' }}
                            />
                            <Stack.Screen name='countdown/[id]' options={{ title: 'Countdown' }} />
                        </Stack>
                    </AppProvider>
                ) : (
                    <SafeAreaView style={styles.root}>
                        {signedIn === null ? (
                            <ActivityIndicator color={colors.text} style={styles.root} />
                        ) : (
                            <SignIn onSignedIn={() => setSignedIn(true)} />
                        )}
                    </SafeAreaView>
                )}
                <StatusBar style='light' />
            </SafeAreaProvider>
        </QueryClientProvider>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background }
});
