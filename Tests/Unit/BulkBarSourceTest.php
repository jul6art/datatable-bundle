<?php

declare(strict_types=1);

namespace Jul6Art\DatatableBundle\Tests\Unit;

use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\TestCase;

/**
 * The bulk bar and the row menu (3.6): the bar was inserted ABOVE the table — every row moved down by its height, and
 * the next click landed one row off — and an open row menu stayed on screen, detached from its row, after a redraw.
 * Source guards: this bundle ships no browser runner (see `Select2ClearSourceTest`).
 */
#[CoversNothing]
final class BulkBarSourceTest extends TestCase
{
    public function testTheBulkBarLiesOverTheToolbarOnAWideScreen(): void
    {
        $source = self::file('assets/controllers/datatable_controller.js');
        $css = self::file('assets/styles/datatable.css');

        self::assertStringContainsString("container.classList.add('dt-bulk-bar-host');", $source);
        self::assertMatchesRegularExpression('/@media \(min-width: 1025px\) \{[\s\S]*?\.dt-bulk-bar-host > \.dt-bulk-bar \{\s*@apply absolute inset-x-0 top-0/', $css, 'La barre de masse repousse encore les lignes.');
    }

    public function testAnOpenRowMenuClosesWhenItsRowGoesAndOnEscape(): void
    {
        $dropdown = self::file('assets/services/dropdown.js');

        self::assertStringContainsString('if (!btn.isConnected) {', $dropdown, 'Un menu ouvert reste affiché, décroché de sa ligne.');
        self::assertStringContainsString("if ('Escape' !== event.key) return;", $dropdown);
    }

    private static function file(string $path): string
    {
        $contents = file_get_contents(\dirname(__DIR__, 2).'/'.$path);
        self::assertIsString($contents);

        return $contents;
    }
}
