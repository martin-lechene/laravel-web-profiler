<?php

declare(strict_types=1);

namespace DevAubree\Profiler\DataCollector;

use DevAubree\Profiler\Contracts\DataCollectorInterface;

abstract class DataCollector implements DataCollectorInterface
{
    /** @var array<string, mixed> */
    protected array $data = [];

    public function getData(): array
    {
        return $this->data;
    }

    public function reset(): void
    {
        $this->data = [];
    }

    /**
     * Formats a duration in milliseconds to a human-readable string.
     */
    protected function formatDuration(float $ms): string
    {
        if ($ms < 1.0) {
            return number_format($ms * 1000, 2) . 'μs';
        }

        if ($ms < 1000.0) {
            return number_format($ms, 2) . 'ms';
        }

        return number_format($ms / 1000, 2) . 's';
    }

    /**
     * Formats memory bytes to a human-readable string.
     */
    protected function formatMemory(int $bytes): string
    {
        if ($bytes < 1024) {
            return $bytes . 'B';
        }

        if ($bytes < 1_048_576) {
            return number_format($bytes / 1024, 2) . 'KB';
        }

        if ($bytes < 1_073_741_824) {
            return number_format($bytes / 1_048_576, 2) . 'MB';
        }

        return number_format($bytes / 1_073_741_824, 2) . 'GB';
    }
}
