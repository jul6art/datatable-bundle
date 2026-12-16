/**
 * The pieces of the BULK confirmation dialog that do not need a DOM: its icon, and its optional picker.
 *
 * Kept out of the controller so they can be tested with Node alone (`node --test Tests/js/*.mjs`).
 */
import { escapeAttr, escapeHtml } from './escape.js';
import { labelSelect2 } from '../select2-config.js';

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
 * 3.9.5: without a label, the prompt names the list (`aria-label`, which `labelSelect2()` gives the Select2's box) — the
 * box read its value alone.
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
                <select id="dt-bulk-input" data-bulk-input${input.label ? '' : ` aria-label="${escapeAttr(prompt)}"`} class="form-control w-full" aria-describedby="dt-bulk-input-error"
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
 * box, the select itself without Select2), the state on the select, and the focus where the choice is made.
 *
 * 3.9.4: the `<select>` under a Select2 is hidden from assistive technology — its state and its message only reach the
 * box a screen reader reads through `labelSelect2()`, called again once both have changed.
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
        labelSelect2(field);
        shown.focus?.();

        return;
    }

    shown.classList.remove('ring-2', 'ring-red-400');
    field.removeAttribute('aria-invalid');
    if (message) {
        message.hidden = true;
    }
    labelSelect2(field);
}

/**
 * What a key does in a confirmation dialog: Escape CANCELS — never confirms, the dialog guards gestures such as
 * « Paid » — and Tab / Shift+Tab go round the dialog's own targets instead of leaving for the page behind it.
 * Enter is left alone: on « Cancel », which has the focus first, it cancels.
 *
 * @param {string}  key   the event's `key`
 * @param {boolean} shift whether Shift is held
 * @param {number}  count how many targets the dialog has
 * @param {number}  index the focused one, -1 when the focus is outside the dialog
 *
 * @returns {{cancel: true}|{focus: number}|null}
 */
export function dialogKey(key, shift, count, index) {
    if ('Escape' === key || 'Esc' === key) {
        return { cancel: true };
    }
    if ('Tab' !== key || 0 === count) {
        return null;
    }
    if (shift) {
        return { focus: index <= 0 ? count - 1 : index - 1 };
    }

    return { focus: index < 0 || index >= count - 1 ? 0 : index + 1 };
}

const TARGETS = 'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]';

/**
 * Makes a confirmation overlay a modal dialog — both of this bundle's (`ui--modal`, the bulk dialog):
 * `role="dialog"`, `aria-modal`, its title and message as its name and description; the focus on « Cancel » (the
 * gesture without consequence), kept inside; Escape = `onCancel`; the focus given back to what opened it.
 *
 * The overlay must be in the document. The panel carries `data-dialog`, the title `data-title`, the message
 * `data-message`, the cancel button `data-cancel`. Returns `release()`, which every way of closing calls.
 *
 * ⚠️ The keys are listened to on the OVERLAY, not the document: a Select2 opened from the dialog puts its dropdown
 * under `<body>`, and its own Escape must close the dropdown, not cancel the dialog.
 */
export function wireConfirmDialog(overlay, { onCancel }) {
    const panel = overlay.querySelector('[data-dialog]') ?? overlay;
    const opener = overlay.ownerDocument.activeElement;
    const id = `dt-dialog-${Math.random().toString(36).slice(2, 10)}`;

    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    // A click on the text keeps the focus in the dialog instead of giving it to the page behind.
    panel.setAttribute('tabindex', '-1');
    const title = panel.querySelector('[data-title]');
    if (title) {
        title.id = `${id}-title`;
        panel.setAttribute('aria-labelledby', title.id);
    }
    const message = panel.querySelector('[data-message]');
    if (message) {
        message.id = `${id}-message`;
        panel.setAttribute('aria-describedby', message.id);
    }

    const targets = () => [...panel.querySelectorAll(TARGETS)].filter((element) => '-1' !== element.getAttribute('tabindex')
        && !element.classList.contains('hidden')
        && null !== element.offsetParent);

    const onKeydown = (event) => {
        const list = targets();
        const action = dialogKey(event.key, event.shiftKey, list.length, list.indexOf(overlay.ownerDocument.activeElement));
        if (null === action) {
            return;
        }
        event.preventDefault();
        if (action.cancel) {
            onCancel();

            return;
        }
        list[action.focus].focus();
    };
    // The focus that leaves for the page comes back — except into a Select2 dropdown the dialog opened.
    const onFocusin = (event) => {
        if (overlay.contains(event.target) || event.target.closest?.('.select2-container')) {
            return;
        }
        (targets()[0] ?? panel).focus();
    };
    overlay.addEventListener('keydown', onKeydown);
    overlay.ownerDocument.addEventListener('focusin', onFocusin);

    const cancel = panel.querySelector('[data-cancel]');
    (cancel && targets().includes(cancel) ? cancel : panel).focus();

    return () => {
        overlay.removeEventListener('keydown', onKeydown);
        overlay.ownerDocument.removeEventListener('focusin', onFocusin);
        if (opener && opener.isConnected && 'function' === typeof opener.focus) {
            opener.focus();
        }
    };
}
