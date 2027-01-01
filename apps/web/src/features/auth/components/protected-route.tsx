import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useAuth } from '@/lib/auth-context';
import type { LoginReturnState } from '@/lib/login-return';
import { LoadingPage } from '@/components/layouts/loading-page';
interface ProtectedRouteProps {
    children: React.ReactNode;
    /** Come back to this page after signing in, instead of going to Today. */
    returnAfterLogin?: boolean;
}

export const ProtectedRoute = ({ children, returnAfterLogin = false }: ProtectedRouteProps) => {
    const { isAuthenticated, isLoading } = useAuth();
    const navigate = useNavigate();
    const { pathname, search } = useLocation();

    useEffect(() => {
        if (!isLoading && !isAuthenticated) {
            // Redirect to login page if not authenticated
            const state: LoginReturnState | null = returnAfterLogin
                ? { returnTo: pathname + search }
                : null;
            navigate('/login', { replace: true, state });
        }
    }, [isAuthenticated, isLoading, navigate, pathname, returnAfterLogin, search]);

    // Show loading state while checking authentication
    if (isLoading) {
        return <LoadingPage />;
    }

    // Don't render children if not authenticated
    if (!isAuthenticated) {
        return <LoadingPage />;
    }

    return <>{children}</>;
};
