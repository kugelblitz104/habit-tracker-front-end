import { Button } from '@/components/ui/buttons/button';
import { InlineConfirmAction } from '@/components/ui/inline-confirm-action';
import { useAuth } from '@/lib/auth-context';
import { OpenAPI } from 'habit-tracker-data/api';
import { useDisconnectApp } from 'habit-tracker-data/features/connected-apps/api/disconnect-app';
import { useConnectedApps } from 'habit-tracker-data/features/connected-apps/api/get-connected-apps';
import { apiErrorMessage } from 'habit-tracker-data/lib/api-error-message';
import { Copy } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'react-toastify';
import { CONNECTION_ROW_CLASS, CONNECTION_ROW_STYLE, ConnectionListState } from './connection-row';
import { SettingsCard } from './settings-card';

/**
 * CONNECTED APPS card: the apps, such as Claude, that can use this account, and
 * the address to give one. Account-wide, unlike the connection cards above it:
 * each app's profiles are picked when it connects.
 */
export const ConnectedAppsCard = () => {
    const { profiles } = useAuth();
    const appsQuery = useConnectedApps();
    const [confirmId, setConfirmId] = useState<string | null>(null);
    const connectorUrl = `${OpenAPI.BASE}/mcp`;

    const disconnect = useDisconnectApp({
        mutationConfig: {
            onSuccess: () => toast.success('App disconnected'),
            onError: (error) => toast.error(apiErrorMessage(error, 'Failed to disconnect app')),
            onSettled: () => setConfirmId(null)
        }
    });

    const copyUrl = async () => {
        try {
            await navigator.clipboard.writeText(connectorUrl);
            toast.success('Address copied');
        } catch {
            toast.error('Could not copy the address');
        }
    };

    const profileNames = (ids: number[]) =>
        profiles
            .filter((profile) => ids.includes(profile.id))
            .map((profile) => profile.name)
            .join(', ');

    return (
        <SettingsCard label='Connected apps' labelGapClass='mb-[6px]'>
            <p className='mb-2.5 text-meta text-settings-hint'>
                Apps that can use your tasks and see your calendar. To connect Claude, add a custom
                connector there with this address:
            </p>
            <div className='mb-4 flex items-center gap-2'>
                <code className='min-w-0 break-all font-mono text-label text-text-secondary'>
                    {connectorUrl}
                </code>
                <Button
                    variant='icon'
                    size='sm'
                    className='flex-none'
                    aria-label='Copy address'
                    title='Copy address'
                    onClick={copyUrl}
                >
                    <Copy size={13} />
                </Button>
            </div>

            <div className='flex flex-col gap-2'>
                <ConnectionListState
                    isLoading={appsQuery.isLoading}
                    isError={appsQuery.isError}
                    loadingMessage='Loading connected apps…'
                    errorMessage='Failed to load connected apps'
                />
                {appsQuery.data?.length === 0 && (
                    <p className='py-1 font-mono text-label text-text-faint'>No apps connected</p>
                )}
                {appsQuery.data?.map((app) => (
                    <div key={app.id} className={CONNECTION_ROW_CLASS} style={CONNECTION_ROW_STYLE}>
                        <div className='min-w-0 flex-1'>
                            <div className='truncate text-body text-text-secondary'>
                                {app.app_name}
                            </div>
                            <div className='font-mono text-label text-text-muted'>
                                {profileNames(app.profile_ids)} · since{' '}
                                {new Date(app.created_date).toLocaleDateString()}
                            </div>
                        </div>
                        <InlineConfirmAction
                            isConfirming={confirmId === app.id}
                            onConfirm={() => disconnect.mutate(app.id)}
                            onCancel={() => setConfirmId(null)}
                            pending={disconnect.isPending}
                            confirmPrompt=''
                            confirmLabel='Disconnect'
                        >
                            <Button
                                aria-label={`Disconnect ${app.app_name}`}
                                onClick={() => setConfirmId(app.id)}
                            >
                                Disconnect
                            </Button>
                        </InlineConfirmAction>
                    </div>
                ))}
            </div>
        </SettingsCard>
    );
};
