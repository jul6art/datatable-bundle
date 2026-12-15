<?php

declare(strict_types=1);

namespace Jul6Art\DatatableBundle\Tests\Unit;

use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\TestCase;

/**
 * Three faults seen on a consumer's screens (devinthedocs, 2026-12-15), guarded at the source — this bundle ships no
 * browser runner (see `Select2ClearSourceTest`):
 *
 * - a background GET that does not say so (`X-Requested-With`) is remembered by Symfony as the page asked for when the
 *   session has expired, and the next sign-in lands on it (the Mercure token is tested with Node);
 * - the counter wrote « sur 1 éléments »: DataTables 2 agrees the word with `language.entries` and `_ENTRIES-TOTAL_`;
 * - the sort headers and the pagination spoke English to a screen reader: DataTables 2 reads `aria.orderable*` and
 *   `aria.paginate`, not the 1.x `sortAscending` / `sortDescending` this bundle still passed.
 */
#[CoversNothing]
final class LanguageAndBackgroundCallSourceTest extends TestCase
{
    public function testTheBackgroundGetsSayTheyAreBackgroundCalls(): void
    {
        $controller = self::file('assets/controllers/datatable_controller.js');
        $preview = self::file('assets/services/preview-sheet.js');

        self::assertStringContainsString("headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },", $controller, 'La lecture des préférences.');
        self::assertStringContainsString("'X-Requested-With': 'XMLHttpRequest' },", $preview, 'L\'aperçu d\'une ligne.');
    }

    public function testTheCounterAgreesItsWord(): void
    {
        $controller = self::file('assets/controllers/datatable_controller.js');

        self::assertMatchesRegularExpression("/entries: \\{\\s*_: this\\.t\\('datatable\\.dt\\.entries\\.other'\\),\\s*0: this\\.t\\('datatable\\.dt\\.entries\\.one'\\),\\s*1: this\\.t\\('datatable\\.dt\\.entries\\.one'\\),\\s*\\}/", $controller);
    }

    public function testTheSortHeadersAndThePaginationSpeakTheLanguageOfThePage(): void
    {
        $controller = self::file('assets/controllers/datatable_controller.js');

        foreach (['orderable', 'orderableReverse', 'orderableRemove'] as $key) {
            self::assertMatchesRegularExpression(\sprintf("/%s: this\\.t\\('datatable\\.dt\\.aria\\.[a-z_]+'\\)/", $key), $controller, $key);
        }
        foreach (['first', 'previous', 'next', 'last'] as $button) {
            self::assertMatchesRegularExpression(\sprintf("/paginate: \\{[^}]*%s: this\\.t\\('datatable\\.dt\\.aria\\.paginate\\.%s'\\)/s", $button, $button), $controller, $button);
        }
        self::assertStringNotContainsString('sortAscending:', $controller, 'Une clé de DataTables 1.x, que la 2 ne lit pas.');
        self::assertStringContainsString("this.t('datatable.dt.aria.paging')", $controller, 'Le <nav> de la pagination, que DataTables nomme en dur.');
    }

    private static function file(string $path): string
    {
        $contents = file_get_contents(\dirname(__DIR__, 2).'/'.$path);
        self::assertIsString($contents);

        return $contents;
    }
}
