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

/** In picker order. Labels, colours and glyphs match the web app. */
export const STATUSES: { value: TaskStatus; label: string; color: string }[] = [
    { value: TaskStatus.OPEN, label: 'Open', color: colors.muted },
    { value: TaskStatus.IN_PROGRESS, label: 'In progress', color: '#e6a552' },
    { value: TaskStatus.SCHEDULED, label: 'Scheduled', color: '#6fa8e5' },
    { value: TaskStatus.BLOCKED, label: 'Blocked', color: '#e0607a' },
    { value: TaskStatus.NEEDS_INFO, label: 'Needs info', color: '#b98fe6' },
    { value: TaskStatus.PENDING, label: 'Pending', color: '#4fb0a3' },
    { value: TaskStatus.DEFERRED, label: 'Deferred', color: colors.muted },
    { value: TaskStatus.DONE, label: 'Done', color: '#bfe6c9' },
    { value: TaskStatus.CANCELLED, label: 'Cancelled', color: colors.muted }
];

export const statusMeta = (status: number | undefined) =>
    STATUSES.find((s) => s.value === status) ?? STATUSES[0]!;

/** Indexed by priority value. */
export const PRIORITIES = [
    { label: 'None', color: colors.muted },
    { label: 'Low', color: colors.muted },
    { label: 'Medium', color: colors.soon },
    { label: 'High', color: colors.now }
];

export const BANDS: Record<Exclude<TaskBand, 'hidden'>, { label: string; color: string }> = {
    now: { label: 'Needs attention', color: colors.now },
    soon: { label: 'Soon', color: colors.soon },
    whenever: { label: 'Whenever', color: colors.muted }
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
