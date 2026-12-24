import { Pressable, StyleSheet, Text } from 'react-native';
import { colors } from './theme';

type ActionProps = {
    label: string;
    accessibilityLabel?: string;
    selected?: boolean;
    disabled?: boolean;
    onPress: () => void;
};

/** Small button for a row of controls. Pass `selected` to make it a toggle. */
export const Action = ({ label, accessibilityLabel, selected, disabled, onPress }: ActionProps) => (
    <Pressable
        accessibilityRole='button'
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ selected, disabled }}
        disabled={disabled}
        onPress={onPress}
        style={[
            styles.action,
            selected && { borderColor: colors.accent },
            disabled && { opacity: 0.4 }
        ]}
    >
        <Text style={{ color: selected ? colors.accent : colors.text }}>{label}</Text>
    </Pressable>
);

const styles = StyleSheet.create({
    action: {
        minHeight: 44,
        minWidth: 44,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface
    }
});
