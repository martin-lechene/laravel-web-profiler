<?php

namespace DevAubree\Profiler\DataCollector;

use DevAubree\Profiler\Contracts\DataCollectorInterface;
use DevAubree\Profiler\Contracts\PanelAwareInterface;
use DevAubree\Profiler\Contracts\ToolbarAwareInterface;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RouteCollector extends DataCollector implements DataCollectorInterface, PanelAwareInterface, ToolbarAwareInterface
{
    public function getName(): string
    {
        return 'route';
    }

    public function collect(Request $request, Response $response): void
    {
        $route = $request->route();

        if ($route === null) {
            $this->data = [
                'uri' => $request->getPathInfo(),
                'name' => null,
                'action' => null,
                'controller' => null,
                'middleware' => [],
                'parameters' => [],
                'wheres' => [],
                'methods' => [$request->getMethod()],
            ];

            return;
        }

        $this->data = [
            'uri' => $route->uri(),
            'name' => $route->getName(),
            'action' => $route->getActionName(),
            'controller' => $this->extractController($route->getActionName()),
            'middleware' => $this->resolveMiddleware($route),
            'parameters' => $route->parameters(),
            'wheres' => $route->wheres,
            'methods' => $route->methods(),
            'domain' => $route->getDomain(),
            'prefix' => $route->getPrefix(),
        ];
    }

    public function getToolbarData(): array
    {
        return [
            'name' => $this->data['name'] ?? null,
            'uri' => $this->data['uri'] ?? '',
            'controller' => $this->data['controller'] ?? null,
        ];
    }

    public function getPanelData(): array
    {
        return $this->data;
    }

    private function extractController(string $action): ?string
    {
        if ($action === 'Closure' || ! str_contains($action, '@')) {
            return null;
        }

        return $action;
    }

    private function resolveMiddleware($route): array
    {
        try {
            return array_values($route->gatherMiddleware());
        } catch (\Throwable) {
            return [];
        }
    }
}
