<?php

namespace DevAubree\Profiler\DataCollector;

use DevAubree\Profiler\Contracts\DataCollectorInterface;
use DevAubree\Profiler\Contracts\PanelAwareInterface;
use DevAubree\Profiler\Contracts\ToolbarAwareInterface;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EventCollector extends DataCollector implements DataCollectorInterface, ToolbarAwareInterface, PanelAwareInterface
{
    /** @var array<string, array{count: int, listeners: int, duration: float}> */
    private array $events = [];

    public function getName(): string
    {
        return 'event';
    }

    public function recordEvent(string $eventName, int $listenerCount, float $durationMs = 0): void
    {
        if (! isset($this->events[$eventName])) {
            $this->events[$eventName] = [
                'count' => 0,
                'listeners' => $listenerCount,
                'total_duration' => 0,
            ];
        }

        $this->events[$eventName]['count']++;
        $this->events[$eventName]['total_duration'] += $durationMs;
    }

    public function collect(Request $request, Response $response): void
    {
        $this->data = [
            'events' => $this->events,
            'total_count' => array_sum(array_column($this->events, 'count')),
            'unique_count' => count($this->events),
        ];
    }

    public function getToolbarData(): array
    {
        return [
            'total_count' => $this->data['total_count'] ?? 0,
            'unique_count' => $this->data['unique_count'] ?? 0,
        ];
    }

    public function getPanelData(): array
    {
        return $this->data;
    }

    public function reset(): void
    {
        parent::reset();
        $this->events = [];
    }
}
