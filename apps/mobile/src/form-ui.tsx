import { router, Stack, usePreventRemove } from 'expo-router';
import type { ReactNode } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { colors } from './theme';

/** Asks before leaving a screen with unsaved changes. Returns a way to leave without asking. */
export const useUnsavedGuard = (dirty: boolean, discard: () => void) => {
    const allowLeaving = usePreventRemove(dirty, ({ repeat }) =>
        Alert.alert('Discard changes?', 'You have unsaved changes.', [
            { text: 'Keep editing', style: 'cancel' },
            {
                text: 'Discard',
                style: 'destructive',
                onPress: () => {
                    discard();
                    repeat();
                }
            }
        ])
    );
    return () => {
        allowLeaving();
        router.back();
    };
};

type FormScreenProps = {
    title: string;
    canSave: boolean;
    onSave: () => void;
    /** Drawn over the scrolling fields, such as an undo bar. */
    overlay?: ReactNode;
    children: ReactNode;
};

/** Scrolling fields that stay above the keyboard, with Save in the header. */
export const FormScreen = ({ title, canSave, onSave, overlay, children }: FormScreenProps) => {
    const insets = useSafeAreaInsets();
    return (
        <KeyboardAvoidingView
            behavior='padding'
            keyboardVerticalOffset={insets.top + 56}
            style={{ flex: 1 }}
        >
            <Stack.Screen
                options={{
                    title,
                    headerRight: () => (
                        <Pressable
                            accessibilityRole='button'
                            accessibilityState={{ disabled: !canSave }}
                            disabled={!canSave}
                            onPress={onSave}
                            hitSlop={12}
                        >
                            <Text style={[styles.save, !canSave && styles.disabled]}>Save</Text>
                        </Pressable>
                    )
                }}
            />
            <ScrollView
                keyboardShouldPersistTaps='handled'
                contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
            >
                {children}
            </ScrollView>
            {overlay}
        </KeyboardAvoidingView>
    );
};

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
    <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        {children}
    </View>
);

type SwitchRowProps = { label: string; value: boolean; onChange: (value: boolean) => void };

export const SwitchRow = ({ label, value, onChange }: SwitchRowProps) => (
    <View style={styles.switchRow}>
        <Text style={formStyles.text}>{label}</Text>
        <Switch
            accessibilityLabel={label}
            value={value}
            onValueChange={onChange}
            trackColor={{ true: colors.accent, false: colors.border }}
            thumbColor={colors.text}
        />
    </View>
);

/** Fills a screen whose record has not loaded: a spinner, or why it failed. */
export const LoadState = ({ error, fallback }: { error: unknown; fallback: string }) => (
    <View style={formStyles.placeholder}>
        {error ? (
            <Text style={formStyles.error}>{apiErrorMessage(error, fallback)}</Text>
        ) : (
            <ActivityIndicator color={colors.text} />
        )}
    </View>
);

export const Dot = ({ color }: { color: string }) => (
    <View style={[styles.dot, { backgroundColor: color }]} />
);

type SegmentsProps<T> = {
    options: { value: T; label: string; color?: string }[];
    selected: T;
    onSelect: (value: T) => void;
};

/** A row of buttons that picks one option. */
export const Segments = <T extends string | number>({
    options,
    selected,
    onSelect
}: SegmentsProps<T>) => (
    <View style={formStyles.pair}>
        {options.map(({ value, label, color = colors.accent }) => (
            <Pressable
                key={value}
                accessibilityRole='radio'
                accessibilityState={{ checked: value === selected }}
                onPress={() => onSelect(value)}
                style={[formStyles.segment, value === selected && { borderColor: color }]}
            >
                <Text style={{ color: value === selected ? color : colors.muted }}>{label}</Text>
            </Pressable>
        ))}
    </View>
);

const box = {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8
};

export const formStyles = StyleSheet.create({
    input: { ...box, color: colors.text, fontSize: 16, padding: 12 },
    titleInput: { fontSize: 18, fontWeight: '600' },
    notes: { minHeight: 96, textAlignVertical: 'top' },
    picker: {
        ...box,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight: 48,
        paddingHorizontal: 12
    },
    pair: { flexDirection: 'row', gap: 8 },
    segment: { ...box, flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    text: { color: colors.text, fontSize: 16 },
    muted: { color: colors.muted, fontSize: 16 },
    placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    delete: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
    error: { color: colors.danger, fontSize: 16 }
});

const styles = StyleSheet.create({
    content: { padding: 16, gap: 16 },
    field: { gap: 6 },
    label: { color: colors.muted, fontSize: 13 },
    switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    dot: { width: 10, height: 10, borderRadius: 5 },
    save: { color: colors.accent, fontSize: 16, fontWeight: '700' },
    disabled: { opacity: 0.4 }
});
