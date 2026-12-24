import type { ProfileRead } from '@kugelblitz104/habit-tracker-data/api';
import { getProfilesQueryOptions } from '@kugelblitz104/habit-tracker-data/features/profiles/api/get-profiles';
import { useQuery } from '@tanstack/react-query';
import { createContext, use, useState, type ReactNode } from 'react';

type AppContextValue = {
    profiles: ProfileRead[];
    profileId: number | null;
    profile: ProfileRead | undefined;
    setProfileId: (id: number) => void;
    profilesLoading: boolean;
    profilesError: Error | null;
    signOut: () => void;
};

const AppContext = createContext<AppContextValue | null>(null);

export const useApp = (): AppContextValue => {
    const value = use(AppContext);
    if (!value) throw new Error('useApp must be used inside AppProvider');
    return value;
};

/** The signed-in session's active profile, shared by every screen. */
export const AppProvider = ({
    signOut,
    children
}: {
    signOut: () => void;
    children: ReactNode;
}) => {
    const query = useQuery(getProfilesQueryOptions());
    const [chosenId, setProfileId] = useState<number | null>(null);
    const profiles = query.data?.profiles ?? [];
    const profileId = chosenId ?? profiles[0]?.id ?? null;

    return (
        <AppContext
            value={{
                profiles,
                profileId,
                profile: profiles.find((p) => p.id === profileId),
                setProfileId,
                profilesLoading: query.isLoading,
                profilesError: query.error,
                signOut
            }}
        >
            {children}
        </AppContext>
    );
};
