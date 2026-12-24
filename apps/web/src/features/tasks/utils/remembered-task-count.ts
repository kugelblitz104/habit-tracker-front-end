import { rememberedCount } from '@/lib/remembered-count';

/** Open top-level tasks this profile had last time its list loaded. */
export const { read: readRememberedTaskCount, remember: rememberTaskCount } =
    rememberedCount('tasks_count');
