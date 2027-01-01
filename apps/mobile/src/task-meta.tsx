import {
    BAND_LABELS,
    PRIORITY_LABELS,
    STATUS_LABELS,
    STATUS_ORDER
} from '@kugelblitz104/habit-tracker-data/features/tasks/utils/task-labels';
import { TaskStatus, type TaskBand } from '@kugelblitz104/habit-tracker-data/types/types';
import {
    Circle,
    CircleDashed,
    CircleDot,
    CircleEllipsis,
    CircleMinus,
    CircleX
} from 'lucide-react-native';
import Svg, { Circle as SvgCircle, Path } from 'react-native-svg';
import { colors } from './theme';

const STATUS_COLORS: Record<TaskStatus, string> = {
    [TaskStatus.OPEN]: colors.muted,
    [TaskStatus.IN_PROGRESS]: '#e6a552',
    [TaskStatus.SCHEDULED]: '#6fa8e5',
    [TaskStatus.BLOCKED]: '#e0607a',
    [TaskStatus.NEEDS_INFO]: '#b98fe6',
    [TaskStatus.PENDING]: '#4fb0a3',
    [TaskStatus.DEFERRED]: colors.muted,
    [TaskStatus.DONE]: '#bfe6c9',
    [TaskStatus.CANCELLED]: colors.muted
};

/** In picker order. Colours and glyphs match the web app. */
export const STATUSES = STATUS_ORDER.map((value) => ({
    value,
    label: STATUS_LABELS[value],
    color: STATUS_COLORS[value]
}));

export const statusMeta = (status: number | undefined) =>
    STATUSES.find((s) => s.value === status) ?? STATUSES[0]!;

/** Indexed by priority value. */
export const PRIORITIES = [
    { label: PRIORITY_LABELS[0], color: colors.muted },
    { label: PRIORITY_LABELS[1], color: colors.muted },
    { label: PRIORITY_LABELS[2], color: colors.soon },
    { label: PRIORITY_LABELS[3], color: colors.now }
];

export const BANDS: Record<Exclude<TaskBand, 'hidden'>, { label: string; color: string }> = {
    now: { label: BAND_LABELS.now, color: colors.now },
    soon: { label: BAND_LABELS.soon, color: colors.soon },
    whenever: { label: BAND_LABELS.whenever, color: colors.muted }
};

const LUCIDE_GLYPHS = {
    [TaskStatus.OPEN]: Circle,
    [TaskStatus.SCHEDULED]: CircleDot,
    [TaskStatus.BLOCKED]: CircleMinus,
    [TaskStatus.NEEDS_INFO]: CircleDashed,
    [TaskStatus.PENDING]: CircleEllipsis,
    [TaskStatus.CANCELLED]: CircleX
};

export const StatusGlyph = ({ status, size = 22 }: { status: number; size?: number }) => {
    const { value, color } = statusMeta(status);
    if (value === TaskStatus.IN_PROGRESS) {
        return (
            <Svg width={size} height={size} viewBox='0 0 24 24' fill='none'>
                <SvgCircle cx={12} cy={12} r={9} stroke={color} strokeWidth={2} />
                <Path d='M12 3 A9 9 0 0 0 12 21 Z' fill={color} />
            </Svg>
        );
    }
    if (value === TaskStatus.DEFERRED) {
        return (
            <Svg width={size} height={size} viewBox='0 0 24 24' fill='none'>
                <SvgCircle cx={12} cy={12} r={9} stroke={color} strokeWidth={2} />
                <Path d='M8.5 9.5 11 12l-2.5 2.5' stroke={color} strokeWidth={2} />
                <Path d='M12.5 9.5 15 12l-2.5 2.5' stroke={color} strokeWidth={2} />
            </Svg>
        );
    }
    if (value === TaskStatus.DONE) {
        return (
            <Svg width={size} height={size} viewBox='0 0 24 24' fill='none'>
                <SvgCircle cx={12} cy={12} r={9} fill='#3f6b4a' />
                <Path d='M8.5 12.5 11 15l4.5-5' stroke={color} strokeWidth={2} />
            </Svg>
        );
    }
    const Glyph = LUCIDE_GLYPHS[value];
    return <Glyph size={size} color={color} />;
};
