import { Tabs } from 'expo-router';
import { Flame, ListChecks } from 'lucide-react-native';
import { colors } from '../../theme';

export default function TabLayout() {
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
                    tabBarIcon: ({ color, size }) => <Flame color={color} size={size} />
                }}
            />
        </Tabs>
    );
}
