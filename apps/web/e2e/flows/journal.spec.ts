import type { Page } from '@playwright/test';

import { authHeaders } from '../fixtures/api';
import { dayFrom } from '../fixtures/clock';
import { expect, gotoAppRoute, test } from '../fixtures/test';

/** Locks how a journal day is saved: nothing already written is lost. */

const body = (page: Page) => page.locator('#journal-body');

test.beforeEach(async ({ api, account, goldenProfileId, authedPage: page }) => {
    const response = await api.patch(`/profiles/${goldenProfileId}`, {
        headers: authHeaders(account),
        data: { journal_enabled: true }
    });
    expect(response.ok(), `enable journal failed: ${response.status()}`).toBeTruthy();
    await gotoAppRoute(page, '/journal');
    await expect(body(page)).toBeEnabled();
});

test('keeps what another device wrote to the same day', async ({
    authedPage: page,
    api,
    account,
    anchor,
    goldenProfileId
}) => {
    const day = `/journal/${dayFrom(anchor, 0)}`;
    const headers = authHeaders(account);
    // The page is already open, so its copy of the day is older than this.
    const response = await api.put(day, {
        headers,
        data: {
            profile_id: goldenProfileId,
            body: 'From the phone',
            gratitude: 'Tea',
            day_quality: null
        }
    });
    expect(response.ok()).toBeTruthy();

    await page.getByText('good', { exact: true }).click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await expect(body(page)).toHaveValue('From the phone');
    const saved = await api.get(`${day}?profile_id=${goldenProfileId}`, { headers });
    expect(await saved.json()).toMatchObject({
        body: 'From the phone',
        gratitude: 'Tea',
        day_quality: 'good'
    });
});

test('keeps the text when a save fails', async ({ authedPage: page }) => {
    await page.route('**/journal/2*', (route) =>
        route.request().method() === 'PUT' ? route.abort() : route.continue()
    );
    await page.keyboard.press('e');
    await page.keyboard.type('Still here');
    await page.keyboard.press('Shift+Enter');
    await expect(page.getByText('Unsaved changes')).toBeVisible();
    // Leaving the box tries again, and that has to fail too before moving on.
    const failedAgain = page.waitForEvent('requestfailed');
    await page.keyboard.press('Escape');
    await failedAgain;
    await page.keyboard.press('ArrowLeft');
    await expect(body(page)).toHaveValue('');
    await page.keyboard.press('t');
    await expect(body(page)).toHaveValue('Still here');

    await page.unroute('**/journal/2*');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
});
