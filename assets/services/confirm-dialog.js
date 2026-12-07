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
 * @param {{label?: string, placeholder?: string, options?: Array<{value: unknown, label: unknown}>}} input
 * @param {string} placeholder  the fallback placeholder, already translated
 * @returns {string}
 */
export function bulkInputMarkup(input, placeholder) {
    const options = (input.options || [])
        .map((option) => `<option value="${escapeAttr(String(option.value))}">${escapeHtml(String(option.label))}</option>`)
        .join('');
    const prompt = input.placeholder || placeholder || '—';

    return `
            <div class="mt-4">
                ${input.label ? `<label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">${escapeHtml(input.label)}</label>` : ''}
                <select data-bulk-input class="form-control w-full"
                        data-controller="ui--select2"
                        data-ui--select2-placeholder-value="${escapeAttr(prompt)}"
                        data-ui--select2-minimum-results-for-search-value="8"
                        data-ui--select2-allow-clear-value="false">
                    <option value=""></option>
                    ${options}
                </select>
            </div>
        `;
}
