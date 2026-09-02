<?php

namespace DevAubree\Profiler\DataCollector;

use DevAubree\Profiler\Contracts\DataCollectorInterface;
use DevAubree\Profiler\Contracts\PanelAwareInterface;
use DevAubree\Profiler\Contracts\ToolbarAwareInterface;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CacheCollector extends DataCollector implements DataCollectorInterface, PanelAwareInterface, ToolbarAwareInterface
{
    private array $operations = [];

    private int $hits = 0;

    private int $misses = 0;

    private int $writes = 0;

    private int $deletes = 0;

    public function getName(): string
    {
        return 'cache';
    }

    public function recordHit(string $key, ?string $store = null): void
    {
        $this->hits++;
        $this->operations[] = ['type' => 'hit', 'key' => $key, 'store' => $store];
    }

    public function recordMiss(string $key, ?string $store = null): void
    {
        $this->misses++;
        $this->operations[] = ['type' => 'miss', 'key' => $key, 'store' => $store];
    }

    public function recordWrite(string $key, ?string $store = null): void
    {
        $this->writes++;
        $this->operations[] = ['type' => 'write', 'key' => $key, 'store' => $store];
    }

    public function recordDelete(string $key, ?string $store = null): void
    {
        $this->deletes++;
        $this->operations[] = ['type' => 'delete', 'key' => $key, 'store' => $store];
    }

    public function collect(Request $request, Response $response): void
    {
        $total = $this->hits + $this->misses;
        $hitRatio = $total > 0 ? round($this->hits / $total * 100, 1) : 0;

        $this->data = [
            'hits' => $this->hits,
            'misses' => $this->misses,
            'writes' => $this->writes,
            'deletes' => $this->deletes,
            'total_operations' => count($this->operations),
            'hit_ratio' => $hitRatio,
            'operations' => $this->operations,
        ];
    }

    public function getToolbarData(): array
    {
        return [
            'hits' => $this->data['hits'] ?? 0,
            'misses' => $this->data['misses'] ?? 0,
            'total_operations' => $this->data['total_operations'] ?? 0,
            'hit_ratio' => $this->data['hit_ratio'] ?? 0,
        ];
    }

    public function getPanelData(): array
    {
        return $this->data;
    }

    public function reset(): void
    {
        parent::reset();
        $this->operations = [];
        $this->hits = 0;
        $this->misses = 0;
        $this->writes = 0;
        $this->deletes = 0;
    }
}
