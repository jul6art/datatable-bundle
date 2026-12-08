/**
 * The pieces of the BULK confirmation dialog that do not need a DOM: its icon, and its optional picker.
 *
 * Kept out of the controller so they can be tested with Node alone (`node --test Tests/js/*.mjs`).
 */
import { escapeAttr, escapeHtml } from './escape.js';

const COLORS = {
    danger: 'text-red-600',
    warning: 'text-amber-600',
    primary: 'text-accent-600',
};

/**
 * The icon follows the VARIANT (3.6). A `danger` or `warning` action gets the warning triangle; a `primary` one — a
 * move, an assignment, nothing destructive — gets the action's own icon, or a question mark. Every bulk dialog showed
 * the triangle, so filing twenty boxes looked like deleting them.
 *
 * @param {string} variant          `danger`, `warning` or `primary`
 * @param {string} actionIconHtml   the action's icon as `getFaIcon()` renders it, or ''
 * @returns {string}
 */
export function confirmDialogIcon(variant, actionIconHtml = '') {
    const color = COLORS[variant] ?? COLORS.danger;

    if ('primary' === variant) {
        const match = /class="([^"]*)"/.exec(actionIconHtml || '');
        const classes = match && !match[1].includes('fa-circle-question') ? match[1] : 'fa-solid fa-circle-question';

        return `<i class="${escapeAttr(classes)} text-xl ${color}"></i>`;
    }

    return `<i class="fa-solid fa-triangle-exclamation text-xl ${color}"></i>`;
}

/**
 * The optional picker of a bulk dialog (an owner, a place): a Select2, like every list of this ecosystem (3.6). It was
 * a native `<select>` — the browser's own list, in a dialog where everything else is the theme's. Stimulus connects
 * `ui--select2` as soon as the markup lands; the empty option is what puts Select2 in placeholder mode.
 *
 * ⚠️ **An empty choice says what is missing** (3.8): confirming without one only ringed the list in red — nothing to
 * read, nothing announced, the focus left on the button. The message is the application's `requiredMessage` when it
 * gives one, its placeholder otherwise ("Choose a location" reads as the instruction it is); it waits, hidden, under
 * the list that `aria-describedby` ties it to. One dialog is open at a time, so the ids are fixed.
 *
 * @param {{label?: string, placeholder?: string, requiredMessage?: string, options?: Array<{value: unknown, label: unknown}>}} input
 * @param {string} placeholder  the fallback placeholder, already translated
 * @returns {string}
 */
export function bulkInputMarkup(input, placeholder) {
    const options = (input.options || [])
        .map((option) => `<option value="${escapeAttr(String(option.value))}">${escapeHtml(String(option.label))}</option>`)
        .join('');
    const prompt = input.placeholder || placeholder || '—';
    const message = input.requiredMessage || prompt;

    return `
            <div class="mt-4">
                ${input.label ? `<label for="dt-bulk-input" class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">${escapeHtml(input.label)}</label>` : ''}
                <select id="dt-bulk-input" data-bulk-input class="form-control w-full" aria-describedby="dt-bulk-input-error"
                        data-controller="ui--select2"
                        data-ui--select2-placeholder-value="${escapeAttr(prompt)}"
                        data-ui--select2-minimum-results-for-search-value="8"
                        data-ui--select2-allow-clear-value="false">
                    <option value=""></option>
                    ${options}
                </select>
                <p id="dt-bulk-input-error" class="form-error" data-bulk-input-error hidden>${escapeHtml(message)}</p>
            </div>
        `;
}

/**
 * Marks the picker of a bulk dialog as missing its choice — or no longer. The ring goes on what is SHOWN (Select2's
 * box, the select itself without Select2), the state on the select a screen reader reads, and the focus where the
 * choice is made.
 *
 * @param {HTMLSelectElement} field
 * @param {boolean} invalid
 */
export function markBulkInputInvalid(field, invalid) {
    const container = field.parentElement;
    const shown = container?.querySelector('.select2-selection') || field;
    const message = container?.querySelector('[data-bulk-input-error]');

    if (invalid) {
        shown.classList.add('ring-2', 'ring-red-400');
        field.setAttribute('aria-invalid', 'true');
        if (message) {
            message.hidden = false;
        }
        shown.focus?.();

        return;
    }

    shown.classList.remove('ring-2', 'ring-red-400');
    field.removeAttribute('aria-invalid');
    if (message) {
        message.hidden = true;
    }
}
