<?php

declare(strict_types=1);

namespace Jul6Art\DatatableBundle\Tests\Unit;

use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\TestCase;

/**
 * The filter row lives in the `<thead>` and inherited the column titles' capitals (3.6): a select filter read
 * « TOUS LES STATUTS » beside a date filter in plain case. A source guard: this bundle ships no browser runner.
 */
#[CoversNothing]
final class FilterRowTypographySourceTest extends TestCase
{
    public function testTheFilterRowDoesNotTakeTheColumnTitlesCapitals(): void
    {
        self::assertMatchesRegularExpression(
            '/table\.dataTable thead tr\.dt-filter-row th \{\s*@apply [^;]*\bnormal-case font-normal tracking-normal\b/',
            self::file('assets/styles/datatable.css'),
            'Les filtres de la ligne d\'en-tête s\'écrivent encore en capitales.',
        );
    }

    private static function file(string $path): string
    {
        $contents = file_get_contents(\dirname(__DIR__, 2).'/'.$path);
        self::assertIsString($contents);

        return $contents;
    }
}
