<?php

declare(strict_types=1);

namespace Jul6Art\DatatableBundle\Tests\Unit;

use PHPUnit\Framework\Attributes\CoversNothing;
use PHPUnit\Framework\TestCase;

/**
 * The JavaScript tests are run with Node alone, and the files say how: `node --test Tests/js/*.mjs`. Three of them,
 * and a service, wrote `node --test Tests/js/` — a DIRECTORY, which Node 22+ no longer expands: it runs the directory
 * as one file and fails (« 1 test, 1 failed »), whereas the pattern runs the 40 tests. One command, written the same
 * way everywhere.
 */
#[CoversNothing]
final class NodeTestCommandSourceTest extends TestCase
{
    public function testEveryFileGivesTheCommandThatRunsTheTests(): void
    {
        $root = \dirname(__DIR__, 2);
        $files = [...(glob($root.'/Tests/js/*.mjs') ?: []), ...(glob($root.'/assets/services/*.js') ?: [])];
        self::assertNotEmpty($files, 'Aucun fichier relu : ce cas ne mesure rien.');

        $directoryForm = [];
        $mentions = 0;
        foreach ($files as $file) {
            $contents = (string) file_get_contents($file);
            $mentions += substr_count($contents, 'node --test Tests/js/*.mjs');
            if (str_contains($contents, 'node --test Tests/js/`')) {
                $directoryForm[] = basename($file);
            }
        }

        self::assertSame([], $directoryForm, 'Ces fichiers donnent `node --test Tests/js/`, qu\'un Node récent lance comme un seul fichier, en échec.');
        self::assertGreaterThan(0, $mentions, 'Plus aucun fichier ne dit comment lancer les tests.');
    }
}
