<?php

declare(strict_types=1);

namespace DevAubree\Profiler\DataCollector;

use DevAubree\Profiler\Contracts\PanelAwareInterface;
use DevAubree\Profiler\Contracts\ToolbarAwareInterface;
use DevAubree\Profiler\Stopwatch\Stopwatch;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

final class TimeCollector extends DataCollector implements ToolbarAwareInterface, PanelAwareInterface
{
    public function __construct(
        private readonly Stopwatch $stopwatch,
    ) {}

    public function getName(): string
    {
        return 'time';
    }

    public function collect(Request $request, Response $response): void
    {
        $durationMs = $this->resolveDuration();
        $events = [];

        foreach ($this->stopwatch->getEvents() as $name => $event) {
            $events[$name] = $event->jsonSerialize();
        }

        $this->data = [
            'duration_ms' => $durationMs,
            'duration_formatted' => $this->formatDuration($durationMs),
            'events' => $events,
        ];
    }

    public function getToolbarData(): array
    {
        return [
            'duration_ms' => $this->data['duration_ms'] ?? 0.0,
            'duration_formatted' => $this->data['duration_formatted'] ?? '0ms',
        ];
    }

    public function getPanelData(): array
    {
        return $this->data;
    }

    private function resolveDuration(): float
    {
        // Use LARAVEL_START constant if available (most accurate)
        if (defined('LARAVEL_START')) {
            return (microtime(true) - LARAVEL_START) * 1000;
        }

        // Fall back to stopwatch 'app' event
        try {
            $event = $this->stopwatch->getEvent('app');

            return $event->getDuration();
        } catch (\RuntimeException) {
            return 0.0;
        }
    }
}
