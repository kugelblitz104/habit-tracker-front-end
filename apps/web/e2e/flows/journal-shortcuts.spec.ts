import type { Page } from '@playwright/test';

import { authHeaders } from '../fixtures/api';
import { dayFrom } from '../fixtures/clock';
import { expect, gotoAppRoute, test } from '../fixtures/test';

/** Locks the journal's keyboard shortcuts: the whole page works without a mouse. */

const body = (page: Page) => page.locator('#journal-body');
const dateField = (page: Page) => page.getByLabel('Jump to a day');

test.beforeEach(async ({ api, account, goldenProfileId, authedPage: page }) => {
    const response = await api.patch(`/profiles/${goldenProfileId}`, {
        headers: authHeaders(account),
        data: { journal_enabled: true }
    });
    expect(response.ok(), `enable journal failed: ${response.status()}`).toBeTruthy();
    await gotoAppRoute(page, '/journal');
    await expect(body(page)).toBeEnabled();
});

test('moves between days', async ({ authedPage: page, anchor }) => {
    await page.keyboard.press('ArrowLeft');
    await expect(dateField(page)).toHaveValue(dayFrom(anchor, -1));
    await page.keyboard.press('ArrowLeft');
    await expect(dateField(page)).toHaveValue(dayFrom(anchor, -2));
    await page.keyboard.press('ArrowRight');
    await expect(dateField(page)).toHaveValue(dayFrom(anchor, -1));
    await page.keyboard.press('t');
    await expect(dateField(page)).toHaveValue(dayFrom(anchor, 0));

    await page.keyboard.press('d');
    await expect(dateField(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await page.keyboard.press('ArrowLeft');
    await expect(dateField(page)).toHaveValue(dayFrom(anchor, -1));
});

test('jumps to the first unwritten day', async ({
    authedPage: page,
    api,
    account,
    anchor,
    goldenProfileId
}) => {
    const response = await api.put(`/journal/${dayFrom(anchor, -3)}`, {
        headers: authHeaders(account),
        data: { profile_id: goldenProfileId, body: 'Written', gratitude: null, day_quality: null }
    });
    expect(response.ok()).toBeTruthy();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Catch up' })).toBeVisible();

    await page.keyboard.press('c');
    await expect(dateField(page)).toHaveValue(dayFrom(anchor, -2));
});

test('writes, saves and leaves the editors', async ({ authedPage: page, anchor }) => {
    await page.keyboard.press('e');
    await expect(body(page)).toBeFocused();
    // Letters that are shortcuts elsewhere, and a plain Enter, are only text here.
    await page.keyboard.type('get cake');
    await page.keyboard.press('Enter');
    await page.keyboard.type('to jet?');
    await page.keyboard.press('Shift+Enter');
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await expect(body(page)).toBeFocused();
    await expect(body(page)).toHaveValue('get cake\nto jet?');

    await page.keyboard.press('Escape');
    await expect(body(page)).not.toBeFocused();
    await page.keyboard.press('g');
    await expect(page.locator('#journal-gratitude')).toBeFocused();
    await page.keyboard.type('tea');
    await page.keyboard.press('Escape');

    await page.keyboard.press('ArrowLeft');
    await expect(dateField(page)).toHaveValue(dayFrom(anchor, -1));
    await expect(body(page)).toHaveValue('');
    await page.reload();
    await expect(body(page)).toBeEnabled();
    await page.keyboard.press('t');
    await expect(body(page)).toHaveValue('get cake\nto jet?');
    await expect(page.locator('#journal-gratitude')).toHaveValue('tea');
});

test('picks a day quality', async ({ authedPage: page }) => {
    await page.keyboard.press('q');
    await expect(page.getByRole('radio', { name: 'great' })).toBeFocused();
    await expect(page.getByRole('radio', { name: 'great' })).not.toBeChecked();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'good' })).toBeChecked();
    // Letters still work from a chip.
    await page.keyboard.press('e');
    await expect(body(page)).toBeFocused();
});

test('walks the tasks, opens one and closes it', async ({
    authedPage: page,
    api,
    account,
    goldenProfileId
}) => {
    for (const title of ['First new task', 'Second new task']) {
        const response = await api.post('/tasks/', {
            headers: authHeaders(account),
            data: { profile_id: goldenProfileId, title }
        });
        expect(response.ok()).toBeTruthy();
    }
    await page.reload();
    const rows = page.locator('#journal-record button');
    await expect(rows.nth(1)).toBeVisible();

    await page.keyboard.press('j');
    await expect(rows.nth(0)).toBeFocused();
    await page.keyboard.press('j');
    await expect(rows.nth(1)).toBeFocused();
    await page.keyboard.press('k');
    await expect(rows.nth(0)).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(rows.nth(0)).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await expect(rows.nth(0)).toHaveAttribute('aria-pressed', 'false');
    await expect(rows.nth(0)).toBeFocused();
});

test('lists the shortcuts, and stays out of the search palette', async ({
    authedPage: page,
    anchor
}) => {
    await page.keyboard.press('?');
    await expect(page.getByText('Previous or next day')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByText('Previous or next day')).toBeHidden();

    const palette = page.getByRole('dialog').getByRole('combobox');
    await page.keyboard.press('Control+k');
    await expect(palette).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.type('ejq');
    await expect(palette).toHaveValue('ejq');
    await expect(dateField(page)).toHaveValue(dayFrom(anchor, 0));
});
