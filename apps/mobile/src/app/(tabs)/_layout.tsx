import { Tabs } from 'expo-router';
import { BookOpen, CalendarClock, Flame, ListChecks } from 'lucide-react-native';
import { useApp } from '../../app-context';
import { colors } from '../../theme';

export default function TabLayout() {
    const { profile } = useApp();
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: colors.text,
                tabBarInactiveTintColor: colors.muted,
                tabBarHideOnKeyboard: true,
                tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
                sceneStyle: { backgroundColor: colors.background }
            }}
        >
            <Tabs.Screen
                name='index'
                options={{
                    title: 'Tasks',
                    tabBarIcon: ({ color, size }) => <ListChecks color={color} size={size} />
                }}
            />
            <Tabs.Screen
                name='habits'
                options={{
                    title: 'Habits',
                    // A null href hides the tab: each profile turns these on in web settings.
                    href: profile?.habits_enabled === false ? null : undefined,
                    tabBarIcon: ({ color, size }) => <Flame color={color} size={size} />
                }}
            />
            <Tabs.Screen
                name='journal'
                options={{
                    title: 'Journal',
                    href: profile?.journal_enabled ? undefined : null,
                    tabBarIcon: ({ color, size }) => <BookOpen color={color} size={size} />
                }}
            />
            <Tabs.Screen
                name='countdowns'
                options={{
                    title: 'Countdowns',
                    href: profile?.countdowns_enabled === false ? null : undefined,
                    tabBarIcon: ({ color, size }) => <CalendarClock color={color} size={size} />
                }}
            />
        </Tabs>
    );
}
