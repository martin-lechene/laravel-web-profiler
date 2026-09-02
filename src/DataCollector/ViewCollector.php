<?php

namespace DevAubree\Profiler\DataCollector;

use DevAubree\Profiler\Contracts\DataCollectorInterface;
use DevAubree\Profiler\Contracts\PanelAwareInterface;
use DevAubree\Profiler\Contracts\ToolbarAwareInterface;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ViewCollector extends DataCollector implements DataCollectorInterface, PanelAwareInterface, ToolbarAwareInterface
{
    private array $views = [];

    public function getName(): string
    {
        return 'view';
    }

    public function recordView(string $name, string $path, array $dataKeys = [], ?float $renderTimeMs = null): void
    {
        $this->views[] = [
            'name' => $name,
            'path' => $path,
            'data_keys' => $dataKeys,
            'render_time' => $renderTimeMs,
        ];
    }

    public function collect(Request $request, Response $response): void
    {
        $totalRenderTime = array_sum(array_filter(array_column($this->views, 'render_time')));

        $this->data = [
            'views' => $this->views,
            'total_count' => count($this->views),
            'total_render_time' => round($totalRenderTime, 2),
        ];
    }

    public function getToolbarData(): array
    {
        return [
            'total_count' => $this->data['total_count'] ?? 0,
            'total_render_time' => $this->data['total_render_time'] ?? 0,
        ];
    }

    public function getPanelData(): array
    {
        return $this->data;
    }

    public function reset(): void
    {
        parent::reset();
        $this->views = [];
    }
}
