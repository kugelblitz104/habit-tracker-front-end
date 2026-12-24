import type { CountdownRead } from '@kugelblitz104/habit-tracker-data/api';
import { useCreateCountdown } from '@kugelblitz104/habit-tracker-data/features/countdowns/api/create-countdowns';
import { useCountdownCategories } from '@kugelblitz104/habit-tracker-data/features/countdowns/api/get-countdown-categories';
import { useCountdowns } from '@kugelblitz104/habit-tracker-data/features/countdowns/api/get-countdowns';
import {
    buildCategoryColorMap,
    buildCategoryNameMap,
    colorOf,
    nameOf
} from '@kugelblitz104/habit-tracker-data/features/countdowns/utils/category-colors';
import {
    applyPastRule,
    COUNTDOWN_GROUPS,
    countdownHero,
    getCountdown,
    occurrenceLabel,
    repeatLabel,
    type Countdown,
    type CountdownGroup,
    type CountdownRepeat
} from '@kugelblitz104/habit-tracker-data/features/countdowns/utils/countdown';
import { parseCountdownInput } from '@kugelblitz104/habit-tracker-data/features/countdowns/utils/parse-countdown-input';
import {
    formatCompactTime,
    formatShortDate
} from '@kugelblitz104/habit-tracker-data/features/tasks/utils/task-format';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { parseLocalDate, parseServerDate } from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { matchByName } from '@kugelblitz104/habit-tracker-data/lib/match-by-name';
import { router } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Pressable,
    RefreshControl,
    SectionList,
    StyleSheet,
    Text,
    TextInput,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Action } from './action';
import { useApp } from './app-context';
import { Dot, formStyles } from './form-ui';
import { ScreenHeader } from './screen-header';
import { colors } from './theme';
import { useNow } from './use-now';

const GROUP_COLORS: Record<CountdownGroup, string> = {
    overdue: colors.danger,
    today: colors.now,
    week: colors.soon,
    later: colors.muted,
    past: colors.muted
};

type Item = { countdown: CountdownRead; calc: Countdown };
type Section = { key: string; label: string; color: string; items: Item[] };

export const CountdownList = () => {
    const now = useNow();
    const { profileId, profilesLoading, profilesError } = useApp();
    const [showArchived, setShowArchived] = useState(false);
    const [byGroup, setByGroup] = useState(false);
    const [pastOpen, setPastOpen] = useState(false);
    const query = useCountdowns({ profileId, archived: showArchived });
    const categoriesQuery = useCountdownCategories({ profileId });
    const categories = categoriesQuery.data?.categories ?? [];
    const categoryColors = buildCategoryColorMap(categories);
    const categoryNames = buildCategoryNameMap(categories);

    const items: Item[] = (query.data?.countdowns ?? [])
        .map((countdown) => ({
            countdown,
            calc: applyPastRule(
                getCountdown(
                    countdown.target_date,
                    countdown.target_time,
                    now,
                    countdown.repeat as CountdownRepeat
                )!,
                countdown.task_id
            )
        }))
        .sort((a, b) => a.calc.dueMs - b.calc.dueMs);

    const timeSections: Section[] = COUNTDOWN_GROUPS.map(({ key, label }) => ({
        key,
        label,
        color: GROUP_COLORS[key],
        items: items.filter((i) => i.calc.group === key)
    }));
    const upcoming = items.filter((i) => i.calc.group !== 'past');
    // Items are sorted by date, so the sections follow each group's soonest one.
    const groupIds = [...new Set(upcoming.map((i) => i.countdown.category_id ?? null))];

    const sections: Section[] = showArchived
        ? [
              {
                  key: 'archived',
                  label: 'Archived',
                  color: colors.muted,
                  items: [...items].sort((a, b) =>
                      (b.countdown.archived_date ?? '').localeCompare(
                          a.countdown.archived_date ?? ''
                      )
                  )
              }
          ]
        : byGroup
          ? [
                ...groupIds.map((id) => ({
                    key: `group-${id}`,
                    label: nameOf(categoryNames, id),
                    color: colorOf(categoryColors, id) ?? colors.muted,
                    items: upcoming.filter((i) => (i.countdown.category_id ?? null) === id)
                })),
                ...timeSections.filter((s) => s.key === 'past')
            ]
          : timeSections;

    const error = profilesError ?? query.error;

    return (
        <SafeAreaView edges={['top']} style={styles.container}>
            <ScreenHeader title='Countdowns' />
            <CountdownCapture profileId={profileId} categories={categoriesQuery.data?.categories} />
            <View style={styles.actions}>
                <Action
                    label='New'
                    accessibilityLabel='New countdown'
                    onPress={() => router.push('/countdown/new')}
                />
                <Action label='Group' selected={byGroup} onPress={() => setByGroup(!byGroup)} />
                <Action
                    label='Archived'
                    selected={showArchived}
                    onPress={() => setShowArchived(!showArchived)}
                />
            </View>
            {profilesLoading || query.isLoading ? (
                <ActivityIndicator color={colors.text} style={styles.loading} />
            ) : (
                <SectionList
                    sections={sections
                        .filter((s) => s.items.length > 0)
                        .map((s) => ({
                            ...s,
                            data: s.key === 'past' && !pastOpen ? [] : s.items
                        }))}
                    keyExtractor={({ countdown }) => String(countdown.id)}
                    keyboardShouldPersistTaps='handled'
                    stickySectionHeadersEnabled={false}
                    contentContainerStyle={styles.list}
                    refreshControl={
                        <RefreshControl
                            refreshing={false}
                            onRefresh={() => {
                                void query.refetch();
                                void categoriesQuery.refetch();
                            }}
                        />
                    }
                    renderSectionHeader={({ section }) =>
                        section.key === 'past' ? (
                            <Pressable
                                accessibilityRole='button'
                                accessibilityState={{ expanded: pastOpen }}
                                onPress={() => setPastOpen(!pastOpen)}
                                style={styles.pastHeader}
                            >
                                <Text style={styles.muted}>
                                    {pastOpen ? 'Hide past' : 'Show past'} ({section.items.length})
                                </Text>
                            </Pressable>
                        ) : (
                            <View accessible accessibilityRole='header' style={styles.section}>
                                <Dot color={section.color} />
                                <Text style={styles.sectionLabel}>
                                    {section.label} {section.items.length}
                                </Text>
                            </View>
                        )
                    }
                    renderItem={({ item }) => (
                        <CountdownCard
                            item={item}
                            now={now}
                            groupColor={colorOf(categoryColors, item.countdown.category_id)}
                            groupName={categoryNames.get(item.countdown.category_id ?? -1)}
                        />
                    )}
                    ListEmptyComponent={
                        <Text style={error ? styles.error : styles.muted}>
                            {error
                                ? apiErrorMessage(error, 'Could not load countdowns')
                                : showArchived
                                  ? 'Nothing archived yet.'
                                  : 'No countdowns yet. Add one above.'}
                        </Text>
                    }
                />
            )}
        </SafeAreaView>
    );
};

type CountdownCaptureProps = {
    profileId: number | null;
    /** Undefined until the groups have loaded. */
    categories: { id: number; name: string }[] | undefined;
};

/** One-line quick add: `Dentist >12-25 @group`. Opens the form when something is missing. */
const CountdownCapture = ({ profileId, categories }: CountdownCaptureProps) => {
    const [value, setValue] = useState('');
    const createCountdown = useCreateCountdown();
    const parsed = parseCountdownInput(value, new Date());
    const preview = [
        parsed.targetDate && formatShortDate(parseLocalDate(parsed.targetDate)),
        parsed.groupName && `@${parsed.groupName}`
    ].filter(Boolean);

    const submit = () => {
        if (!parsed.cleanTitle || createCountdown.isPending || profileId == null) return;
        if (parsed.groupName && !categories) {
            return Alert.alert('Groups are still loading. Please try again.');
        }
        const categoryId = parsed.groupName ? matchByName(categories!, parsed.groupName) : null;
        if (!parsed.targetDate || (parsed.groupName && categoryId == null)) {
            router.push({
                pathname: '/countdown/new',
                params: {
                    title: parsed.cleanTitle,
                    date: parsed.targetDate,
                    category: categoryId ?? undefined,
                    group: categoryId == null ? parsed.groupName : undefined
                }
            });
            setValue('');
            return;
        }
        createCountdown.mutate(
            {
                profile_id: profileId,
                title: parsed.cleanTitle,
                target_date: parsed.targetDate,
                category_id: categoryId
            },
            {
                onSuccess: () => setValue(''),
                onError: (error) => Alert.alert(apiErrorMessage(error, 'Failed to add countdown'))
            }
        );
    };

    return (
        <View style={styles.capture}>
            <TextInput
                accessibilityLabel='Add a countdown'
                style={formStyles.input}
                placeholder='Add a countdown…  >12-25 @group'
                placeholderTextColor={colors.muted}
                value={value}
                onChangeText={setValue}
                onSubmitEditing={submit}
                submitBehavior='submit'
                returnKeyType='done'
                editable={!createCountdown.isPending}
            />
            {preview.length > 0 && <Text style={styles.preview}>{preview.join(' · ')}</Text>}
        </View>
    );
};

type CountdownCardProps = {
    item: Item;
    now: Date;
    groupColor: string | undefined;
    groupName: string | undefined;
};

const CountdownCard = ({
    item: { countdown, calc },
    now,
    groupColor,
    groupName
}: CountdownCardProps) => {
    const hero = countdownHero(calc);
    const color = GROUP_COLORS[calc.group];
    const nth =
        countdown.show_occurrence && occurrenceLabel(countdown.target_date, countdown.repeat, now);
    const meta = [
        formatShortDate(parseLocalDate(countdown.target_date)),
        formatCompactTime(countdown.target_time),
        groupName,
        repeatLabel(countdown.repeat, countdown.target_date),
        countdown.archived_date &&
            `archived ${formatShortDate(parseServerDate(countdown.archived_date))}`
    ].filter(Boolean);

    return (
        <Pressable
            accessibilityRole='button'
            onPress={() => router.push(`/countdown/${countdown.id}`)}
            style={[styles.card, { borderLeftColor: groupColor ?? colors.border }]}
        >
            <View style={styles.hero}>
                <Text style={[styles.heroValue, { color }]}>{hero.value}</Text>
                {hero.unit && <Text style={styles.muted}>{hero.unit}</Text>}
            </View>
            <Text style={styles.title}>
                {countdown.title}
                {nth ? <Text style={{ color }}> {nth}</Text> : null}
            </Text>
            <Text style={styles.muted}>{meta.join(' · ')}</Text>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 16 },
    capture: { marginBottom: 8 },
    preview: { color: colors.accent, marginTop: 6, marginLeft: 4 },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    loading: { marginTop: 32 },
    list: { paddingTop: 8, paddingBottom: 80 },
    section: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, marginBottom: 8 },
    sectionLabel: { color: colors.muted, fontSize: 13, fontWeight: '600' },
    pastHeader: { minHeight: 48, justifyContent: 'center', marginTop: 8 },
    card: {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderLeftWidth: 3,
        borderRadius: 8,
        padding: 12,
        marginBottom: 8,
        gap: 4
    },
    hero: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
    heroValue: { fontSize: 28, fontWeight: '700' },
    title: { color: colors.text, fontSize: 16 },
    muted: { color: colors.muted },
    error: { color: colors.danger }
});
