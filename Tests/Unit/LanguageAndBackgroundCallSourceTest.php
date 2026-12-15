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

        self::assertMatchesRegularExpression("/entries: \\{\\s*_: this\\.t\\('datatable\\.dt\\.entries\\.other'\\),\\s*1: this\\.t\\('datatable\\.dt\\.entries\\.one'\\),\\s*\\}/", $controller, "Zéro est l'affaire d'`infoEmpty` (3.9.1).");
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

    /**
     * 44 px under a finger (3.9), like the `.btn-*` of admin-bundle: the pagination was even SHRUNK to 28 px on a
     * phone, the column and view buttons and the row actions stayed at 32, the clear cross of a Select2 at 20.
     */
    public function testTheTouchTargetsOfATableAreFortyFourPixels(): void
    {
        $css = self::file('assets/styles/datatable.css');
        $custom = self::file('assets/styles/datatable-custom.css');

        // DataTables pose la largeur de ses boutons par `div.dt-container .dt-paging .dt-paging-button` (0,3,1) : une
        // classe seule y perdait la largeur (33 px mesurés en 3.9.1). Le sélecteur de la règle tactile le dépasse.
        self::assertMatchesRegularExpression('/@media \(pointer: coarse\), \(max-width: 1023px\) \{\s*div\.dt-container div\.dt-paging \.dt-paging-button,\s*\.dt-prefs-btn,\s*\.action-btn,\s*\.dt-mobile-filter-btn,\s*\.dt-card-select-all,\s*\.dt-card-select-target \{\s*min-width: 2\.75rem;\s*min-height: 2\.75rem;/', $css);
        self::assertStringContainsString('.select2-container--default .select2-selection--single .select2-selection__clear::before', $css);
        self::assertStringNotContainsString('h-7', $custom, 'La pagination n\'est plus réduite au téléphone.');
        self::assertStringNotContainsString('min-w-[1.75rem] h-7', $css, 'Ni dans `datatable.css` (3.9.2).');

        // 3.9.3 : la recherche d'un tableau (38 px) et le lien du nom d'une carte (20 px), mesurés à 390 sur devinthedocs.
        self::assertMatchesRegularExpression('/div\.dt-container div\.dt-search input,\s*\.dt-card-primary a \{\s*min-height: 2\.75rem;\s*\}\s*\.dt-card-primary a \{\s*display: inline-flex;\s*align-items: center;/', $css);

        // La case d'une carte (20 px à l'œil) a sa zone de 44 px : un `<label>` autour, que la règle tactile agrandit.
        self::assertStringContainsString('<label class="dt-card-select-target"><input type="checkbox" class="dt-card-select"', self::file('assets/controllers/datatable_controller.js'));
    }

    private static function file(string $path): string
    {
        $contents = file_get_contents(\dirname(__DIR__, 2).'/'.$path);
        self::assertIsString($contents);

        return $contents;
    }
}
