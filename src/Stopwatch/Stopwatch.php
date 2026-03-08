<?php

declare(strict_types=1);

namespace DevAubree\Profiler\Stopwatch;

use RuntimeException;

final class Stopwatch
{
    /** @var array<string, StopwatchEvent> */
    private array $events = [];

    private readonly int $origin;

    public function __construct()
    {
        $this->origin = hrtime(true);
    }

    public function start(string $name, ?string $category = null): StopwatchEvent
    {
        if (! isset($this->events[$name])) {
            $this->events[$name] = new StopwatchEvent($this->origin, $category ?? 'default');
        }

        return $this->events[$name]->start();
    }

    public function stop(string $name): StopwatchEvent
    {
        $event = $this->getEvent($name);
        $event->stop();

        return $event;
    }

    public function lap(string $name): StopwatchEvent
    {
        $event = $this->getEvent($name);
        $event->lap();

        return $event;
    }

    public function getEvent(string $name): StopwatchEvent
    {
        if (! isset($this->events[$name])) {
            throw new RuntimeException("Event '{$name}' does not exist.");
        }

        return $this->events[$name];
    }

    /**
     * @return array<string, StopwatchEvent>
     */
    public function getEvents(): array
    {
        return $this->events;
    }

    public function isStarted(string $name): bool
    {
        return isset($this->events[$name]) && $this->events[$name]->isStarted();
    }

    public function reset(): void
    {
        $this->events = [];
    }

    public function getOrigin(): int
    {
        return $this->origin;
    }
}
