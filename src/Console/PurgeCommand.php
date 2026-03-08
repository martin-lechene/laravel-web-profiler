<?php

namespace DevAubree\Profiler\Console;

use DevAubree\Profiler\Contracts\ProfilerStorageInterface;
use Illuminate\Console\Command;

class PurgeCommand extends Command
{
    protected $signature = 'profiler:purge {--force : Skip confirmation}';

    protected $description = 'Delete all stored profiler data';

    public function handle(ProfilerStorageInterface $storage): int
    {
        $count = $storage->count();

        if ($count === 0) {
            $this->info('No profiles to purge.');

            return self::SUCCESS;
        }

        if (! $this->option('force') && ! $this->confirm("Delete {$count} stored profiles?")) {
            $this->info('Aborted.');

            return self::SUCCESS;
        }

        $storage->purge();

        $this->info("Purged {$count} profiles.");

        return self::SUCCESS;
    }
}
