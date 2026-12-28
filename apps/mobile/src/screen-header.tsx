import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from './app-context';
import { colors } from './theme';

/** Tab title, sign-out, and the profile switcher when there is more than one profile. */
export const ScreenHeader = ({ title, subtitle }: { title: string; subtitle?: string }) => {
    const { profiles, profileId, setProfileId, signOut } = useApp();
    return (
        <>
            <View style={styles.header}>
                <View>
                    <Text accessibilityRole='header' style={styles.title}>
                        {title}
                    </Text>
                    {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
                </View>
                <Pressable accessibilityRole='button' onPress={signOut} hitSlop={8}>
                    <Text style={styles.muted}>Sign out</Text>
                </Pressable>
            </View>
            {profiles.length > 1 && (
                <View style={styles.chips}>
                    {profiles.map((p) => (
                        <Pressable
                            key={p.id}
                            accessibilityRole='button'
                            accessibilityState={{ selected: p.id === profileId }}
                            onPress={() => setProfileId(p.id)}
                            style={[styles.chip, p.id === profileId && styles.chipActive]}
                        >
                            <Text style={styles.chipText}>{p.name}</Text>
                        </Pressable>
                    ))}
                </View>
            )}
        </>
    );
};

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16
    },
    title: { color: colors.text, fontSize: 24, fontWeight: '700' },
    subtitle: { color: colors.muted, fontSize: 13 },
    muted: { color: colors.muted },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
    chip: {
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 6
    },
    chipActive: { backgroundColor: colors.surface, borderColor: colors.muted },
    chipText: { color: colors.text }
});
