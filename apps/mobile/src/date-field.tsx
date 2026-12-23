import {
    parseLocalDate,
    toLocalDateString
} from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from './theme';

type DateFieldProps = {
    label: string;
    mode: 'date' | 'time';
    /** `YYYY-MM-DD` or `HH:MM[:SS]`; empty when unset. */
    value: string;
    onChange: (value: string) => void;
    maximumDate?: Date;
    /** Hides the clear button. */
    required?: boolean;
};

const toDate = (mode: 'date' | 'time', value: string): Date => {
    if (!value) return new Date();
    if (mode === 'date') return parseLocalDate(value);
    const [hours = 0, minutes = 0] = value.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date;
};

const fromDate = (mode: 'date' | 'time', date: Date): string =>
    mode === 'date'
        ? toLocalDateString(date)
        : `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

const display = (mode: 'date' | 'time', value: string): string =>
    mode === 'date'
        ? toDate(mode, value).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric'
          })
        : toDate(mode, value).toLocaleTimeString(undefined, {
              hour: 'numeric',
              minute: '2-digit'
          });

/** A date or time that opens the system picker, with a button to clear it. */
export const DateField = ({
    label,
    mode,
    value,
    onChange,
    maximumDate,
    required
}: DateFieldProps) => {
    const [open, setOpen] = useState(false);
    const pick = (_event: unknown, date: Date) => onChange(fromDate(mode, date));

    const show = () => {
        if (Platform.OS === 'android') {
            DateTimePickerAndroid.open({
                value: toDate(mode, value),
                mode,
                maximumDate,
                onValueChange: pick
            });
        } else {
            setOpen(!open);
        }
    };

    return (
        <View style={styles.field}>
            <View style={styles.row}>
                <Pressable
                    accessibilityRole='button'
                    accessibilityLabel={`${label}: ${value ? display(mode, value) : 'not set'}`}
                    onPress={show}
                    style={styles.value}
                >
                    <Text style={value ? styles.text : styles.muted}>
                        {value ? display(mode, value) : label}
                    </Text>
                </Pressable>
                {value !== '' && !required && (
                    <Pressable
                        accessibilityRole='button'
                        accessibilityLabel={`Clear ${label.toLowerCase()}`}
                        onPress={() => onChange('')}
                        style={styles.clear}
                    >
                        <Text style={styles.muted}>✕</Text>
                    </Pressable>
                )}
            </View>
            {open && (
                <DateTimePicker
                    value={toDate(mode, value)}
                    mode={mode}
                    maximumDate={maximumDate}
                    display='spinner'
                    themeVariant='dark'
                    onValueChange={pick}
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    field: { flex: 1 },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: 8
    },
    value: { flex: 1, minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 },
    clear: { width: 44, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
    text: { color: colors.text, fontSize: 16 },
    muted: { color: colors.muted, fontSize: 16 }
});
