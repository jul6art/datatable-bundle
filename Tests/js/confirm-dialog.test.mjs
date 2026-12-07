// The bulk confirmation dialog: its icon follows the variant, and its picker is a Select2.
//
// Run with Node alone, no dependency: `node --test Tests/js/*.mjs`.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { bulkInputMarkup, confirmDialogIcon } from '../../assets/services/confirm-dialog.js';

test('a destructive bulk action keeps the warning triangle', () => {
    assert.match(confirmDialogIcon('danger'), /fa-triangle-exclamation[^"]*text-red-600/);
    assert.match(confirmDialogIcon('warning'), /fa-triangle-exclamation[^"]*text-amber-600/);
});

test('a primary bulk action shows its own icon, never the triangle', () => {
    const icon = confirmDialogIcon('primary', '<i class="fa-solid fa-folder-open"></i>');

    assert.match(icon, /fa-folder-open/);
    assert.match(icon, /text-accent-600/);
    assert.doesNotMatch(icon, /triangle/);
});

test('a primary bulk action without an icon shows a question mark', () => {
    assert.match(confirmDialogIcon('primary'), /fa-circle-question/);
    assert.match(confirmDialogIcon('primary', '<i class="fa-solid fa-circle-question"></i>'), /fa-circle-question/);
});

test('the picker of a bulk dialog is a Select2 with a placeholder and no clear button', () => {
    const html = bulkInputMarkup({ label: 'Place', options: [{ value: 3, label: 'Attic' }] }, 'Choose…');

    assert.match(html, /data-controller="ui--select2"/);
    assert.match(html, /data-ui--select2-placeholder-value="Choose…"/);
    assert.match(html, /data-ui--select2-allow-clear-value="false"/);
    assert.match(html, /<option value=""><\/option>/);
    assert.match(html, /<option value="3">Attic<\/option>/);
});

test('the picker escapes what the application wrote', () => {
    const html = bulkInputMarkup({ label: '<b>', options: [{ value: '"x', label: '<img src=x onerror=alert(1)>' }] }, '');

    assert.ok(!html.includes('<img'));
    assert.ok(!html.includes('<b>'));
    assert.match(html, /value="&quot;x"/);
});
