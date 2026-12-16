// What the focus box of a Select2 is called, and what it carries from the field it replaces.
//
// Run with Node alone, no dependency: `node --test Tests/js/*.mjs`.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { selectionAria, selectionLabelSource } from '../../assets/select2-config.js';

/** A stand-in for a `<label>`: `contains()` is all the decision reads. */
const label = (...children) => ({ contains: (other) => children.includes(other) });

/** A stand-in for a `<select>`: its `labels`, and the attributes the decision reads. */
const select = (labels = [], attributes = {}) => ({ labels, getAttribute: (name) => attributes[name] ?? null });

test('a form field is named by its <label for>, which sits outside the <select>', () => {
    const field = select();
    const caption = label();
    field.labels.push(caption);

    assert.deepEqual(selectionLabelSource(field), { kind: 'label', label: caption });
});

test('a filter of a table is named by the aria-label the table gives its <select>', () => {
    assert.deepEqual(selectionLabelSource(select([], { 'aria-label': ' Status ' })), { kind: 'text', text: 'Status' });
});

test('a <label> that wraps the <select> frames its value: DataTables\' « Show [25] entries »', () => {
    const length = select();
    const wrapping = label(length);
    length.labels.push(wrapping);

    assert.deepEqual(selectionLabelSource(length), { kind: 'wrap', label: wrapping });
});

test('a label of its own wins over an aria-label, which wins over a wrapping label', () => {
    const field = select([], { 'aria-label': 'Status' });
    const caption = label();
    field.labels.push(label(field), caption);

    assert.deepEqual(selectionLabelSource(field), { kind: 'label', label: caption });

    const wrapped = select([], { 'aria-label': 'Status' });
    wrapped.labels.push(label(wrapped));
    assert.deepEqual(selectionLabelSource(wrapped), { kind: 'text', text: 'Status' });
});

test('a <select> with nothing to be called by keeps what Select2 gives it', () => {
    assert.equal(selectionLabelSource(select()), null);
    assert.equal(selectionLabelSource(select([], { 'aria-label': '  ' })), null);
});

test('the box is named by the label, then the value — « Type Contract », not « Contract »', () => {
    const aria = selectionAria({ before: ['review_type_label'], renderedId: 'select2-review_type-container' });

    assert.equal(aria['aria-labelledby'], 'review_type_label select2-review_type-container');
});

test('the page length reads its sentence around the value: « Show 25 entries »', () => {
    const aria = selectionAria({ before: ['len-show'], after: ['len-entries'], renderedId: 'select2-dt-length-0-container' });

    assert.equal(aria['aria-labelledby'], 'len-show select2-dt-length-0-container len-entries');
});

test('the help and the error tied to the <select> reach the box, with its state', () => {
    const aria = selectionAria({
        before: ['type_label'],
        renderedId: 'rendered',
        describedBy: 'review_type_errors review_type_provenance',
        invalid: 'true',
        required: true,
    });

    assert.equal(aria['aria-describedby'], 'review_type_errors review_type_provenance');
    assert.equal(aria['aria-invalid'], 'true');
    assert.equal(aria['aria-required'], 'true');
});

test('a valid, optional field without help carries none of them', () => {
    const aria = selectionAria({ before: ['type_label'], renderedId: 'rendered', describedBy: '', invalid: 'false', required: false });

    assert.equal(aria['aria-describedby'], null);
    assert.equal(aria['aria-invalid'], null);
    assert.equal(aria['aria-required'], null);
});

test('a multiple select keeps the description Select2 gives its search field — the chosen items — ahead of its own', () => {
    const aria = selectionAria({ before: ['tags_label'], renderedId: null, ownDescribedBy: 'select2-tags-container', describedBy: 'tags_help' });

    assert.equal(aria['aria-labelledby'], 'tags_label', 'Its value is the list of chosen items, already its description.');
    assert.equal(aria['aria-describedby'], 'select2-tags-container tags_help');
});

test('wiring the same field twice does not repeat a description', () => {
    const aria = selectionAria({ before: ['tags_label'], ownDescribedBy: 'select2-tags-container tags_help', describedBy: 'tags_help' });

    assert.equal(aria['aria-describedby'], 'select2-tags-container tags_help');
});
