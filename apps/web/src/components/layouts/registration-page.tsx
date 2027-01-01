import type { UserCreate } from 'habit-tracker-data/api';
import { AuthSubmitButton } from '@/components/ui/buttons/auth-submit-button';
import { Register } from 'habit-tracker-data/features/auth/api/register';
import { apiErrorMessage } from 'habit-tracker-data/lib/api-error-message';
import { useAuth } from '@/lib/auth-context';
import { returnPath } from '@/lib/login-return';
import {
    sanitizeEmail,
    sanitizeFormData,
    sanitizeUsername,
    validationPatterns
} from '@/lib/input-sanitization';
import { Fieldset } from '@headlessui/react';
import { useEffect, useState } from 'react';
import { FormProvider, useForm, type SubmitHandler } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router';
import { TextField } from '../ui/forms/text-field';
import { AuthCardLayout } from './auth-card-layout';

interface IRegistrationFormInput {
    username: string;
    first_name: string;
    last_name: string;
    email: string;
    plaintext_password: string;
}

export const RegistrationPage = () => {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [registrationError, setRegistrationError] = useState<string | null>(null);
    const { authorize, isAuthenticated } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const methods = useForm<IRegistrationFormInput>();
    const errors = methods.formState.errors;
    const onSubmit: SubmitHandler<IRegistrationFormInput> = async (data) => {
        setIsSubmitting(true);
        setRegistrationError(null);

        // Sanitize form inputs
        const registrationRequest: UserCreate = sanitizeFormData(data, {
            username: sanitizeUsername,
            first_name: (fname: string) => fname.trim(),
            last_name: (lname: string) => lname.trim(),
            email: sanitizeEmail,
            plaintext_password: (pwd: string) => pwd.trim() // Don't modify password too much
        });

        try {
            const response = await Register(registrationRequest);

            authorize(response.access_token, response.refresh_token);
        } catch (error) {
            console.error('Registration Error:', error);

            setRegistrationError(apiErrorMessage(error, 'Registration failed'));
        } finally {
            setIsSubmitting(false);
        }
    };

    useEffect(() => {
        if (isAuthenticated) {
            navigate(returnPath(location.state), { replace: true });
        }
    }, [isAuthenticated, location.state, navigate]);

    return (
        <AuthCardLayout subtitle='Create your account'>
            <FormProvider {...methods}>
                <form onSubmit={methods.handleSubmit(onSubmit)} className='space-y-4'>
                    <Fieldset className='space-y-4'>
                        <TextField
                            isRequired
                            label='Username'
                            name='username'
                            isValid={!errors.username}
                            validation={validationPatterns.username}
                        />
                        <TextField
                            isRequired
                            label='First Name'
                            name='first_name'
                            isValid={!errors.first_name}
                        />
                        <TextField
                            isRequired
                            label='Last Name'
                            name='last_name'
                            isValid={!errors.last_name}
                        />
                        <TextField
                            isRequired
                            label='Email'
                            name='email'
                            isValid={!errors.email}
                            validation={validationPatterns.email}
                        />
                        <TextField
                            isRequired
                            label='Password'
                            name='plaintext_password'
                            type='password'
                            isValid={!errors.plaintext_password}
                            validation={validationPatterns.password}
                        />
                    </Fieldset>
                    <div className='flex flex-col gap-3'>
                        <AuthSubmitButton
                            isSubmitting={isSubmitting}
                            submittingLabel='Creating account...'
                            label='Create account'
                        />
                        {registrationError && (
                            <div className='font-mono text-label text-danger'>
                                {registrationError}
                            </div>
                        )}
                        <div className='text-center text-body text-text-muted'>
                            Already have an account?{' '}
                            <Link
                                to='/login'
                                state={location.state}
                                className='text-text-secondary-soft transition-colors hover:text-now-accent'
                            >
                                Sign in
                            </Link>
                        </div>
                    </div>
                </form>
            </FormProvider>
        </AuthCardLayout>
    );
};
