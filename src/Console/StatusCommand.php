<?php

namespace DevAubree\Profiler\Console;

use DevAubree\Profiler\Contracts\ProfilerStorageInterface;
use Illuminate\Console\Command;

class StatusCommand extends Command
{
    protected $signature = 'profiler:status';

    protected $description = 'Display the profiler status and storage information';

    public function handle(ProfilerStorageInterface $storage): int
    {
        $enabled = config('profiler.enabled', false);
        $environments = config('profiler.environments', []);
        $currentEnv = app()->environment();
        $storagePath = config('profiler.storage.path', storage_path('profiler'));
        $maxProfiles = config('profiler.storage.max_profiles', 200);
        $expiration = config('profiler.storage.expiration', 86400);

        $this->newLine();
        $this->line('<fg=cyan;options=bold>  Laravel Profiler Status</>');
        $this->newLine();

        $this->table(
            ['Setting', 'Value'],
            [
                ['Enabled', $enabled ? '<fg=green>Yes</>' : '<fg=red>No</>'],
                ['Current Environment', $currentEnv],
                ['Allowed Environments', implode(', ', $environments)],
                ['Active', in_array($currentEnv, $environments) && $enabled ? '<fg=green>Yes</>' : '<fg=red>No</>'],
                ['Storage Path', $storagePath],
                ['Max Profiles', (string) $maxProfiles],
                ['Expiration', $this->formatDuration($expiration)],
                ['Stored Profiles', (string) $storage->count()],
                ['Disk Usage', $this->getDiskUsage($storagePath)],
            ]
        );

        $collectors = config('profiler.collectors', []);
        $enabledCollectors = array_keys(array_filter($collectors));
        $disabledCollectors = array_keys(array_filter($collectors, fn ($v) => ! $v));

        $this->newLine();
        $this->line('  <fg=cyan>Collectors</>');
        $this->line('  Enabled:  <fg=green>' . implode(', ', $enabledCollectors) . '</>');

        if (! empty($disabledCollectors)) {
            $this->line('  Disabled: <fg=yellow>' . implode(', ', $disabledCollectors) . '</>');
        }

        $this->newLine();

        return self::SUCCESS;
    }

    private function formatDuration(int $seconds): string
    {
        if ($seconds >= 86400) {
            return round($seconds / 86400, 1) . ' days';
        }

        if ($seconds >= 3600) {
            return round($seconds / 3600, 1) . ' hours';
        }

        return round($seconds / 60, 1) . ' minutes';
    }

    private function getDiskUsage(string $path): string
    {
        if (! is_dir($path)) {
            return '0 B';
        }

        $size = 0;
        $iterator = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator($path, \FilesystemIterator::SKIP_DOTS)
        );

        foreach ($iterator as $file) {
            $size += $file->getSize();
        }

        $units = ['B', 'KB', 'MB', 'GB'];
        $i = 0;

        while ($size >= 1024 && $i < count($units) - 1) {
            $size /= 1024;
            $i++;
        }

        return round($size, 2) . ' ' . $units[$i];
    }
}
