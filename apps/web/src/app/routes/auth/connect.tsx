import { ConnectPage } from '@/components/layouts/connect-page';
import { ProtectedRoute } from '@/features/auth/components/protected-route';
import type { Route } from './+types/connect';

export function meta({}: Route.MetaArgs) {
    return [
        { title: 'Connect an app' },
        { name: 'description', content: 'Let an app use your tasks and calendar' },
        // Only ever opened by an app that is connecting.
        { name: 'robots', content: 'noindex' }
    ];
}

export default function Connect() {
    return (
        <ProtectedRoute returnAfterLogin>
            <ConnectPage />
        </ProtectedRoute>
    );
}
