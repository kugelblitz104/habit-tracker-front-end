import { rememberedCount } from '@/lib/remembered-count';

/** Habits this profile had last time its dashboard loaded. */
export const { read: readRememberedHabitCount, remember: rememberHabitCount } =
    rememberedCount('habits_count');
