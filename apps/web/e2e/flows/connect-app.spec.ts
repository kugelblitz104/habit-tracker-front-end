import type { APIRequestContext, Page } from '@playwright/test';

import { authHeaders } from '../fixtures/api';
import { expect, gotoAppRoute, test } from '../fixtures/test';

/**
 * Connecting an app such as Claude: the approval page that the API's /authorize
 * sends the browser to, and the Connected apps card in Settings. The app's own
 * address is stubbed, so nothing leaves the machine.
 */

const CALLBACK = 'https://claude.ai/api/mcp/auth_callback';

/** The PKCE pair from RFC 7636, appendix B. */
const VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';

/** Ask to connect the way Claude does. */
const startRequest = async (
    api: APIRequestContext
): Promise<{ clientId: string; path: string }> => {
    const registration = await api.post('/register', {
        data: {
            client_name: 'Claude',
            redirect_uris: [CALLBACK],
            token_endpoint_auth_method: 'none'
        }
    });
    expect(registration.ok(), await registration.text()).toBeTruthy();
    const { client_id } = await registration.json();
    const response = await api.get('/authorize', {
        maxRedirects: 0,
        params: {
            client_id,
            redirect_uri: CALLBACK,
            response_type: 'code',
            code_challenge: CHALLENGE,
            code_challenge_method: 'S256',
            state: 'e2e-state'
        }
    });
    const { pathname, search } = new URL(response.headers().location!);
    return { clientId: client_id, path: pathname + search };
};

/** Stand in for the app, and report the query string it was called back with. */
const stubCallback = async (page: Page) => {
    await page.route(`${CALLBACK}*`, (route) => route.fulfill({ body: 'Back in the app' }));
    return async () => {
        await expect(page.getByText('Back in the app')).toBeVisible();
        return new URL(page.url()).searchParams;
    };
};

test('approving sends the browser back with a code', async ({ api, authedPage }) => {
    const returned = await stubCallback(authedPage);
    await authedPage.goto((await startRequest(api)).path);

    await expect(
        authedPage.getByRole('heading', { name: 'Claude wants to use your account' })
    ).toBeVisible();
    await expect(authedPage.getByText('claude.ai', { exact: true })).toBeVisible();

    // The active profile is picked already; with none picked there is nothing to approve.
    const golden = authedPage.getByRole('checkbox', { checked: true });
    await expect(golden).toHaveCount(1);
    await golden.click();
    await expect(authedPage.getByRole('button', { name: 'Approve' })).toBeDisabled();
    await authedPage.getByRole('checkbox', { name: 'Personal' }).check();
    await authedPage.getByRole('button', { name: 'Approve' }).click();

    const query = await returned();
    expect(query.get('code')).toBeTruthy();
    expect(query.get('state')).toBe('e2e-state');
});

test('declining tells the app', async ({ api, authedPage }) => {
    const returned = await stubCallback(authedPage);
    await authedPage.goto((await startRequest(api)).path);
    await authedPage.getByRole('button', { name: 'Decline' }).click();

    const query = await returned();
    expect(query.get('error')).toBe('access_denied');
    expect(query.get('code')).toBeNull();
});

test('signing in first comes back to the request', async ({ api, page, account }) => {
    const { path } = await startRequest(api);
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
    await page.getByLabel('Username').fill(account.username);
    await page.getByLabel('Password').fill(account.password);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(
        page.getByRole('heading', { name: 'Claude wants to use your account' })
    ).toBeVisible();
    expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe(path);
});

test('an unknown request says to start again', async ({ authedPage }) => {
    await authedPage.goto('/connect?request=nope');
    await expect(
        authedPage.getByText('This request has expired. Start again from the app.')
    ).toBeVisible();
});

test('Settings lists a connected app and disconnects it', async ({ api, account, authedPage }) => {
    const { clientId, path } = await startRequest(api);
    const requestId = new URLSearchParams(path.split('?')[1]).get('request');
    const approval = await api.post(`/connected-apps/requests/${requestId}/approve`, {
        headers: authHeaders(account),
        data: { profile_ids: [account.personalProfileId] }
    });
    const code = new URL((await approval.json()).redirect_url).searchParams.get('code')!;
    const token = await api.post('/token', {
        form: {
            grant_type: 'authorization_code',
            client_id: clientId,
            code,
            redirect_uri: CALLBACK,
            code_verifier: VERIFIER
        }
    });
    expect(token.ok(), await token.text()).toBeTruthy();

    await gotoAppRoute(authedPage, '/settings');
    const card = authedPage.locator('section').filter({ hasText: 'To connect Claude' });
    await expect(card.getByText(/^Personal · since /)).toBeVisible();
    await card.getByRole('button', { name: 'Disconnect Claude' }).click();
    await card.getByRole('button', { name: 'Disconnect', exact: true }).click();
    await expect(card.getByText('No apps connected')).toBeVisible();
});
