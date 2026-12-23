import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from './theme';

type Option<T> = { value: T; label: string; icon?: ReactNode };

type OptionSheetProps<T> = {
    title: string;
    options: Option<T>[];
    selected: T;
    onSelect: (value: T) => void;
    onClose: () => void;
};

/** Bottom sheet that picks one option. Render it only while it is open. */
export const OptionSheet = <T extends string | number | null>({
    title,
    options,
    selected,
    onSelect,
    onClose
}: OptionSheetProps<T>) => (
    <Modal transparent animationType='slide' onRequestClose={onClose}>
        <Pressable accessibilityLabel='Close' style={styles.backdrop} onPress={onClose} />
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
            <Text style={styles.title}>{title}</Text>
            <ScrollView>
                {options.map(({ value, label, icon }) => (
                    <Pressable
                        key={String(value)}
                        accessibilityRole='radio'
                        accessibilityState={{ checked: value === selected }}
                        onPress={() => {
                            onClose();
                            onSelect(value);
                        }}
                        style={[styles.option, value === selected && styles.selected]}
                    >
                        {icon}
                        <Text style={styles.label}>{label}</Text>
                    </Pressable>
                ))}
            </ScrollView>
        </SafeAreaView>
    </Modal>
);

const styles = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
    sheet: {
        maxHeight: '70%',
        backgroundColor: colors.surface,
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        padding: 16
    },
    title: { color: colors.muted, marginBottom: 8 },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 48,
        paddingHorizontal: 12,
        borderRadius: 8
    },
    selected: { backgroundColor: colors.border },
    label: { color: colors.text, fontSize: 16 }
});
