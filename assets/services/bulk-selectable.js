/**
 * Whether a row may join the bulk selection (3.6.2): one bulk action at least applies to it — an action without a
 * `condition`, or one whose `condition` holds for the row.
 *
 * ⚠️ The rule reads the `condition` the actions already carry for their row button: no new option to declare. A
 * soft-deleted account in a table whose every bulk action reads `!row.isDeleted` kept a live box (cegeta, audit of
 * 2026-12-06) — ticked, each gesture then skipped it in silence, and the bar counted it.
 *
 * @param {Array<{condition?: string}>} actions the table's bulk actions
 * @param {object} row
 * @param {(condition: string, row: object) => boolean} evaluate the table's condition reader
 * @returns {boolean}
 */
export function isBulkSelectable(actions, row, evaluate) {
    return actions.some((action) => !action.condition || Boolean(evaluate(action.condition, row)));
}
