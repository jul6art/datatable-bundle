<?php

declare(strict_types=1);

namespace Jul6Art\DatatableBundle\Tests\Unit;

use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\TestCase;

/**
 * A Select2 and the mobile filter sheet take 44 px under a finger (devinthedocs, 2026-12-16): measured at 390, the box
 * of a Select2 was 38 px (42 in a form, 32 in the sheet), an option of its list 40, the list's search field 38, the
 * sheet's close cross 32 × 32 and its two buttons 42. The rule is CSS under the phone query, `min-height` so that no
 * `h-[…]` of a variant wins; this case holds every target in it.
 */
#[CoversNothing]
final class Select2TouchTargetSourceTest extends TestCase
{
    public function testEverySelect2TargetReachesFortyFourPixels(): void
    {
        $block = self::phoneBlockAfter(self::style('select2.css'), '── Touch targets');

        foreach ([
            '.select2-container--default .select2-selection--single,',
            '.select2-container--default .select2-selection--multiple,',
            '.select2-container .select2-search--dropdown .select2-search__field,',
            '.select2-container .select2-results__option--selectable {',
        ] as $selector) {
            self::assertStringContainsString($selector, $block);
        }
        self::assertStringContainsString('min-height: 2.75rem;', $block);
        self::assertStringNotContainsString('height: 2.75rem', str_replace('min-height: 2.75rem', '', $block), 'Jamais height : il perdrait contre les h-[…] des variantes, ou les écraserait au bureau.');
        self::assertMatchesRegularExpression('/\.select2-container\.select2-container--default \.select2-selection--single \.select2-selection__arrow \{\s*top: 0;\s*bottom: 0;\s*height: auto;\s*\}/', $block, 'La flèche couvre la zone agrandie : Select2 centre sa pointe dedans.');
        self::assertStringNotContainsString('translateY', $block, '3.9.6 : un consommateur qui pose son propre `top` gardait le décalage (devingame, `.action-combo`).');
    }

    public function testTheMobileSheetReachesFortyFourPixels(): void
    {
        $css = self::style('datatable.css');

        self::assertMatchesRegularExpression('/\.dt-mobile-filter-close \{\s*min-width: 2\.75rem;\s*\}/', $css);
        self::assertMatchesRegularExpression('/\.dt-mobile-filter-close,\s*\.dt-mobile-filter-reset,\s*\.dt-mobile-filter-apply,\s*\.dt-mobile-filter-sheet input\.dt-mobile-filter-input \{\s*min-height: 2\.75rem;\s*\}/', $css);
    }

    private static function phoneBlockAfter(string $css, string $marker): string
    {
        $start = strpos($css, $marker);
        self::assertIsInt($start, 'Le bloc des cibles tactiles de select2.css.');
        $rest = substr($css, $start);
        $media = strpos($rest, '@media (pointer: coarse), (max-width: 1023px) {');
        self::assertIsInt($media);

        return substr($rest, $media);
    }

    private static function style(string $file): string
    {
        return (string) file_get_contents(\dirname(__DIR__, 2).'/assets/styles/'.$file);
    }
}
