// The bulk confirmation dialog: its icon follows the variant, and its picker is a Select2.
//
// Run with Node alone, no dependency: `node --test Tests/js/*.mjs`.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { bulkInputMarkup, confirmDialogIcon, markBulkInputInvalid } from '../../assets/services/confirm-dialog.js';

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

test('the picker carries the place of its message, named by the list, and hidden until needed', () => {
    const html = bulkInputMarkup({ label: 'Place', placeholder: 'Choose a place', options: [] }, 'Choose…');

    assert.match(html, /<label for="dt-bulk-input"[^>]*>Place<\/label>/);
    assert.match(html, /<select id="dt-bulk-input" data-bulk-input[^>]*aria-describedby="dt-bulk-input-error"/);
    assert.match(html, /<p id="dt-bulk-input-error" class="form-error" data-bulk-input-error hidden>Choose a place<\/p>/);
});

test('a picker without a label is named by its prompt, never by its value alone (3.9.5)', () => {
    const unlabelled = bulkInputMarkup({ placeholder: 'Choose a <place>', options: [] }, 'Choose…');
    const labelled = bulkInputMarkup({ label: 'Place', placeholder: 'Choose a place', options: [] }, 'Choose…');

    assert.match(unlabelled, /<select id="dt-bulk-input" data-bulk-input aria-label="Choose a &lt;place&gt;"/);
    assert.doesNotMatch(labelled, /aria-label=/, 'Its <label> names it already.');
});

test('the application may say what is missing in its own words, escaped like the rest', () => {
    const html = bulkInputMarkup({ placeholder: 'Choose a place', requiredMessage: 'Pick <b>one</b> place.', options: [] }, 'Choose…');

    assert.match(html, /data-bulk-input-error hidden>Pick &lt;b&gt;one&lt;\/b&gt; place\.<\/p>/);
});

/** A field as the dialog renders it: the select, Select2's visible box, the message. */
function fakeField() {
    const classes = (initial = []) => {
        const set = new Set(initial);

        return { add: (...names) => names.forEach((name) => set.add(name)), remove: (...names) => names.forEach((name) => set.delete(name)), contains: (name) => set.has(name) };
    };
    const attributes = new Map();
    const selection = { classList: classes(), focused: false, focus() { this.focused = true; } };
    const message = { hidden: true };
    const container = { querySelector: (selector) => ({ '.select2-selection': selection, '[data-bulk-input-error]': message }[selector] ?? null) };
    const field = {
        classList: classes(),
        parentElement: container,
        closest: () => container,
        setAttribute: (name, value) => attributes.set(name, value),
        removeAttribute: (name) => attributes.delete(name),
        getAttribute: (name) => attributes.get(name) ?? null,
    };

    return { field, selection, message };
}

test('an empty choice says what is missing, is announced as invalid, and takes the focus', () => {
    const { field, selection, message } = fakeField();

    markBulkInputInvalid(field, true);

    assert.equal(message.hidden, false);
    assert.equal(field.getAttribute('aria-invalid'), 'true');
    assert.ok(selection.classList.contains('ring-red-400'));
    assert.ok(selection.focused);
});

test('a choice made clears the message, the ring and the invalid state', () => {
    const { field, selection, message } = fakeField();

    markBulkInputInvalid(field, true);
    markBulkInputInvalid(field, false);

    assert.equal(message.hidden, true);
    assert.equal(field.getAttribute('aria-invalid'), null);
    assert.ok(!selection.classList.contains('ring-red-400'));
});

// The keyboard of a confirmation dialog (`dialogKey`): Escape cancels — never confirms — and Tab goes round the
// dialog's own targets instead of leaving for the page behind it.
import { dialogKey } from '../../assets/services/confirm-dialog.js';

test('Escape cancels the dialog, whatever has the focus', () => {
    assert.deepEqual(dialogKey('Escape', false, 2, 0), { cancel: true });
    assert.deepEqual(dialogKey('Escape', false, 2, 1), { cancel: true }, 'Même depuis « Confirmer ».');
    assert.deepEqual(dialogKey('Esc', false, 2, -1), { cancel: true });
});

test('Tab goes round the dialog, forwards and backwards', () => {
    assert.deepEqual(dialogKey('Tab', false, 2, 0), { focus: 1 });
    assert.deepEqual(dialogKey('Tab', false, 2, 1), { focus: 0 }, 'Après le dernier, le premier.');
    assert.deepEqual(dialogKey('Tab', true, 2, 0), { focus: 1 }, 'Avant le premier, le dernier.');
    assert.deepEqual(dialogKey('Tab', true, 3, 2), { focus: 1 });
    assert.deepEqual(dialogKey('Tab', false, 2, -1), { focus: 0 }, 'Le focus revient dans la boîte.');
});

test('the other keys are left alone, Enter included', () => {
    assert.equal(dialogKey('Enter', false, 2, 1), null);
    assert.equal(dialogKey('a', false, 2, 0), null);
    assert.equal(dialogKey('Tab', false, 0, -1), null, 'Rien à atteindre : rien à faire.');
});
