<?php

declare(strict_types=1);

namespace Jul6Art\DatatableBundle\Tests\Unit;

use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * The sheets compile under Tailwind 3 and 4 (3.11). What Tailwind 4 refuses, or drops without a word, is kept out
 * here: a consumer's build is where it would show, on a file of `vendor/` nobody there wrote.
 */
#[CoversNothing]
final class TailwindFourSourceTest extends TestCase
{
    /**
     * Tailwind 4 writes `@layer` as a native cascade layer, which loses to every rule outside one: the plain sheets of
     * DataTables and Select2 would take their own look back.
     */
    #[DataProvider('sheets')]
    public function testASheetUsesNoCascadeLayer(string $sheet): void
    {
        self::assertDoesNotMatchRegularExpression('/@layer\b|\blayer\(/', self::css($sheet));
    }

    /** `@apply dark:…` in a rule that ends in a pseudo-element disappears, in dark mode only: a rule under `.dark`. */
    #[DataProvider('sheets')]
    public function testAPseudoElementTakesItsDarkHalfFromARuleOfItsOwn(string $sheet): void
    {
        preg_match_all('/([^{}]*::(?:before|after|placeholder|marker)[^{}]*)\{([^{}]*)\}/', self::css($sheet), $rules, \PREG_SET_ORDER);

        self::assertSame([], array_values(array_filter($rules, static fn (array $rule): bool => str_contains($rule[2], 'dark:'))));
    }

    /** `@apply a b !important` is a syntax of Tailwind 3: `!a !b` says the same to both. */
    #[DataProvider('sheets')]
    public function testAnApplyMarksEachUtilityItMakesImportant(string $sheet): void
    {
        self::assertDoesNotMatchRegularExpression('/@apply [^;]*\s!important;/', self::css($sheet));
    }

    /**
     * @return iterable<string, array{0: string}>
     */
    public static function sheets(): iterable
    {
        foreach (glob(\dirname(__DIR__, 2).'/assets/styles/*.css') ?: [] as $sheet) {
            yield basename($sheet) => [$sheet];
        }
    }

    private static function css(string $sheet): string
    {
        $css = file_get_contents($sheet);
        self::assertIsString($css);

        return (string) preg_replace('!/\*.*?\*/!s', '', $css);
    }
}
