<?php

declare(strict_types=1);

namespace DevAubree\Profiler\Stopwatch;

use JsonSerializable;
use RuntimeException;

final class StopwatchEvent implements JsonSerializable
{
    /** @var array<int, int> */
    private array $started = [];

    /** @var array<int, StopwatchPeriod> */
    private array $periods = [];

    public function __construct(
        private readonly int $origin,
        private readonly string $category,
    ) {}

    public function start(): self
    {
        $this->started[] = hrtime(true) - $this->origin;

        return $this;
    }

    public function stop(): self
    {
        if (empty($this->started)) {
            throw new RuntimeException('Cannot stop an event that is not started.');
        }

        $end = hrtime(true) - $this->origin;
        $start = array_pop($this->started);

        $this->periods[] = new StopwatchPeriod($start, $end, memory_get_usage(true));

        return $this;
    }

    public function lap(): self
    {
        if (empty($this->started)) {
            throw new RuntimeException('Cannot lap an event that is not started.');
        }

        $now = hrtime(true) - $this->origin;
        $start = array_pop($this->started);

        $this->periods[] = new StopwatchPeriod($start, $now, memory_get_usage(true));

        $this->started[] = $now;

        return $this;
    }

    public function getCategory(): string
    {
        return $this->category;
    }

    public function getOrigin(): int
    {
        return $this->origin;
    }

    /**
     * @return array<int, StopwatchPeriod>
     */
    public function getPeriods(): array
    {
        return $this->periods;
    }

    /**
     * @return array<int, int>
     */
    public function getStarted(): array
    {
        return $this->started;
    }

    /**
     * Returns the total duration in milliseconds across all completed periods.
     */
    public function getDuration(): float
    {
        $total = 0.0;

        foreach ($this->periods as $period) {
            $total += $period->getDuration();
        }

        // Include currently running periods
        foreach ($this->started as $start) {
            $now = hrtime(true) - $this->origin;
            $total += ($now - $start) / 1_000_000;
        }

        return $total;
    }

    /**
     * Returns the peak memory usage in bytes.
     */
    public function getMemory(): int
    {
        $max = 0;

        foreach ($this->periods as $period) {
            if ($period->getMemory() > $max) {
                $max = $period->getMemory();
            }
        }

        return $max;
    }

    /**
     * Returns start time of the first period in milliseconds.
     */
    public function getStartTime(): float
    {
        if (! empty($this->periods)) {
            return $this->periods[0]->getStartTime();
        }

        if (! empty($this->started)) {
            return $this->started[0] / 1_000_000;
        }

        return 0.0;
    }

    /**
     * Returns end time of the last period in milliseconds.
     */
    public function getEndTime(): float
    {
        if (! empty($this->periods)) {
            return end($this->periods)->getEndTime();
        }

        return 0.0;
    }

    public function isStarted(): bool
    {
        return ! empty($this->started);
    }

    public function jsonSerialize(): array
    {
        return [
            'category' => $this->category,
            'origin' => $this->origin,
            'periods' => array_map(fn (StopwatchPeriod $p) => $p->jsonSerialize(), $this->periods),
            'started' => $this->started,
            'duration_ms' => $this->getDuration(),
            'memory' => $this->getMemory(),
            'start_time' => $this->getStartTime(),
            'end_time' => $this->getEndTime(),
        ];
    }
}
