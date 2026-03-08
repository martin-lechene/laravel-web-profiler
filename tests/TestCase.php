<?php

namespace DevAubree\Profiler\Tests;

use DevAubree\Profiler\ProfilerServiceProvider;
use Orchestra\Testbench\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function getPackageProviders($app): array
    {
        return [
            ProfilerServiceProvider::class,
        ];
    }

    protected function defineEnvironment($app): void
    {
        $app['config']->set('profiler.enabled', true);
        $app['config']->set('profiler.environments', ['testing']);
        $app['config']->set('profiler.storage.path', sys_get_temp_dir() . '/profiler-tests-' . uniqid());
    }

    protected function tearDown(): void
    {
        $storagePath = config('profiler.storage.path');

        if ($storagePath && is_dir($storagePath)) {
            $this->deleteDirectory($storagePath);
        }

        parent::tearDown();
    }

    private function deleteDirectory(string $dir): void
    {
        if (! is_dir($dir)) {
            return;
        }

        $items = scandir($dir);
        if ($items === false) {
            return;
        }

        foreach ($items as $item) {
            if ($item === '.' || $item === '..') {
                continue;
            }

            $path = $dir . '/' . $item;
            is_dir($path) ? $this->deleteDirectory($path) : unlink($path);
        }

        rmdir($dir);
    }
}
