import { mixColors } from '@kugelblitz104/habit-tracker-data/lib/color';
import { DisplayStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { Check, ChevronsRight, Square } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from './theme';

/** The web app's habit palette (apps/web/src/app/app.css and the habit components). */
export const habitColors = {
    container: 'rgba(120,168,205,0.05)',
    containerBorder: 'rgba(120,168,205,0.15)',
    rowBorder: 'rgba(120,168,205,0.08)',
    label: '#8ab0cd',
    text: '#8ba3b5',
    textDim: '#7f93a5',
    textFaint: '#5f7688',
    onAccent: '#0f1418'
};

/** Shades of the detail screen's accent: the habit's own colour, or the default blue. */
export const detailAccent = (color: string | null) =>
    color
        ? {
              base: color,
              bright: mixColors(color, 0.7, '#ffffff'),
              soft: mixColors(color, 0.48, '#191d22'),
              ring: color,
              ringDim: mixColors(color, 0.76, '#14181d')
          }
        : {
              base: '#6f9dc0',
              bright: '#8fc0e0',
              soft: '#3f5a6b',
              ring: '#7fa8c9',
              ringDim: '#5f8aa8'
          };

export type DetailAccent = ReturnType<typeof detailAccent>;

/** A day's mark in the habit list: check, dashed skip, hollow auto-kept check or empty square. */
export const StatusMark = ({ status, color }: { status: DisplayStatus; color: string }) => {
    switch (status) {
        case DisplayStatus.COMPLETED:
            return <Check size={20} color={color} strokeWidth={3} />;
        case DisplayStatus.SKIPPED:
            return (
                <View style={styles.skipped}>
                    <ChevronsRight size={14} color={habitColors.label} strokeWidth={2.5} />
                </View>
            );
        case DisplayStatus.AUTO_SKIPPED:
            return (
                <Svg width={20} height={20} viewBox='0 0 24 24' fill='none'>
                    {[
                        { stroke: 'gray', strokeWidth: 6 },
                        { stroke: '#1d293d', strokeWidth: 1.5 }
                    ].map((line) => (
                        <Path
                            key={line.stroke}
                            d='M20 6 9 17l-5-5'
                            strokeLinecap='round'
                            strokeLinejoin='round'
                            {...line}
                        />
                    ))}
                </Svg>
            );
        default:
            return <Square size={20} color='white' strokeWidth={1} />;
    }
};

/** Dot on a day that has a note. The dark ring keeps it visible on a filled day. */
export const NotePip = ({ color, style }: { color: string; style: StyleProp<ViewStyle> }) => (
    <View style={[styles.pip, { backgroundColor: color }, style]} />
);

type PanelProps = { title: string; headerExtra?: ReactNode; children: ReactNode };

export const Panel = ({ title, headerExtra, children }: PanelProps) => (
    <View style={styles.panel}>
        <View style={styles.panelHeader}>
            <Text accessibilityRole='header' style={styles.panelTitle}>
                {title}
            </Text>
            {headerExtra}
        </View>
        {children}
    </View>
);

const styles = StyleSheet.create({
    skipped: {
        width: 20,
        height: 20,
        borderRadius: 5,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: habitColors.label,
        alignItems: 'center',
        justifyContent: 'center'
    },
    pip: {
        position: 'absolute',
        width: 9,
        height: 9,
        borderRadius: 5,
        borderWidth: 1.5,
        borderColor: colors.background
    },
    panel: {
        backgroundColor: habitColors.container,
        borderColor: habitColors.containerBorder,
        borderWidth: 1,
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 18,
        gap: 14
    },
    panelHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    panelTitle: {
        color: habitColors.label,
        fontSize: 13,
        fontWeight: '600',
        letterSpacing: 1.8,
        textTransform: 'uppercase'
    }
});
