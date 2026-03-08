<?php

declare(strict_types=1);

namespace DevAubree\Profiler\Stopwatch;

use JsonSerializable;

final class StopwatchPeriod implements JsonSerializable
{
    public function __construct(
        private readonly int $start,
        private readonly int $end,
        private readonly int $memory,
    ) {}

    /**
     * Returns the duration in milliseconds.
     */
    public function getDuration(): float
    {
        return ($this->end - $this->start) / 1_000_000;
    }

    /**
     * Returns the start time in milliseconds relative to origin.
     */
    public function getStartTime(): float
    {
        return $this->start / 1_000_000;
    }

    /**
     * Returns the end time in milliseconds relative to origin.
     */
    public function getEndTime(): float
    {
        return $this->end / 1_000_000;
    }

    /**
     * Returns memory usage in bytes.
     */
    public function getMemory(): int
    {
        return $this->memory;
    }

    public function jsonSerialize(): array
    {
        return [
            'start' => $this->start,
            'end' => $this->end,
            'memory' => $this->memory,
            'duration_ms' => $this->getDuration(),
        ];
    }
}
