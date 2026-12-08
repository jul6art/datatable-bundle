<?php

declare(strict_types=1);

namespace Jul6Art\DatatableBundle\Tests\Unit;

use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\TestCase;

/**
 * A Select2 written inside its `<label>` opens alone.
 *
 * A label forwards a click on anything inside it to its control. Select2 draws its container right after the
 * `<select>`, so inside the label: a click on the widget reached the hidden `<select>` too, and Chrome opened its own
 * list over the Select2 (cegeta, « Store in », 2026-12-08). The decision is `labelClickOutcome()`, tested with Node
 * (`Tests/js/select2-label.test.mjs`); what is pinned here is that the controller still makes it, on the enclosing
 * label, and lets go of it on disconnect.
 */
#[CoversNothing]
final class Select2LabelSourceTest extends TestCase
{
    public function testTheControllerGuardsTheLabelThatWrapsIt(): void
    {
        $source = self::source();

        self::assertMatchesRegularExpression('/connect\(\)\s*\{\s*this\._guardEnclosingLabel\(\);/', $source, 'Le contrôleur ne garde plus le label qui l\'entoure : la liste native s\'ouvrira par-dessus le Select2.');
        self::assertMatchesRegularExpression("/this\\.element\\.closest\\('label'\\)/", $source);
        self::assertMatchesRegularExpression('/labelClickOutcome\(event\.target,\s*this\.element,\s*this\.element\.nextElementSibling\)/', $source, 'La décision doit venir de labelClickOutcome(), testée sous Node.');
        self::assertMatchesRegularExpression('/event\.preventDefault\(\);/', $source, 'Sans preventDefault(), le label transmet le clic au <select> natif.');
    }

    public function testTheGuardIsReleasedOnDisconnect(): void
    {
        self::assertMatchesRegularExpression(
            "/disconnect\\(\\)\\s*\\{\\s*if \\(this\\._onLabelClick\\)\\s*\\{\\s*this\\._label\\.removeEventListener\\('click', this\\._onLabelClick\\);/",
            self::source(),
            'Un écouteur resté sur le label survivrait au contrôleur (Turbo, cadres rechargés).',
        );
    }

    private static function source(): string
    {
        $path = \dirname(__DIR__, 2).'/assets/controllers/select2_controller.js';

        self::assertFileExists($path);

        return (string) \file_get_contents($path);
    }
}
