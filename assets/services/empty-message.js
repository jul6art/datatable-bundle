/**
 * The words of an empty table: « No data available » when there is nothing at all, « No matching records » when a
 * search or a column filter narrowed the list to nothing.
 *
 * ⚠️ DataTables cannot tell the two apart here: the API's total is ALREADY filtered, and it is handed over as both
 * `recordsTotal` and `recordsFiltered` — so an emptied list looks like an empty table, and DataTables writes
 * `emptyTable`. The controller asks this instead, from the query it sent.
 */

/** True when the search box or a column filter carries a value. */
export function isNarrowed(search, filters) {
    if ('' !== String(search ?? '').trim()) {
        return true;
    }

    return Object.values(filters ?? {}).some((value) => {
        if (null === value || undefined === value) {
            return false;
        }

        return Array.isArray(value) ? value.length > 0 : '' !== String(value).trim();
    });
}

/** The translation key of the empty message (`javascript` domain). */
export function emptyMessageKey(search, filters) {
    return isNarrowed(search, filters) ? 'datatable.dt.zero_records' : 'datatable.dt.empty_table';
}
