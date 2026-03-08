<?php

declare(strict_types=1);

namespace DevAubree\Profiler\DataCollector;

use DevAubree\Profiler\Contracts\PanelAwareInterface;
use DevAubree\Profiler\Contracts\ToolbarAwareInterface;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

final class RequestCollector extends DataCollector implements ToolbarAwareInterface, PanelAwareInterface
{
    private const SENSITIVE_HEADERS = [
        'authorization',
        'cookie',
        'x-csrf-token',
        'x-xsrf-token',
        'php-auth-pw',
        'x-api-key',
    ];

    public function getName(): string
    {
        return 'request';
    }

    public function collect(Request $request, Response $response): void
    {
        $this->data = [
            // Request data
            'method' => $request->method(),
            'url' => $request->fullUrl(),
            'path' => $request->path(),
            'query_string' => $request->getQueryString() ?? '',
            'headers' => $this->filterHeaders($request->headers->all()),
            'content_type' => $request->header('Content-Type', ''),
            'content_length' => (int) $request->header('Content-Length', 0),
            'cookies' => array_keys($request->cookies->all()),
            'session' => $this->getSessionData($request),
            'route' => $this->getRouteInfo($request),

            // Response data
            'status_code' => $response->getStatusCode(),
            'response_headers' => $response->headers->all(),
            'format' => $request->format(),
        ];
    }

    public function getToolbarData(): array
    {
        return [
            'method' => $this->data['method'] ?? 'GET',
            'status_code' => $this->data['status_code'] ?? 0,
            'url' => $this->data['url'] ?? '',
            'path' => $this->data['path'] ?? '',
        ];
    }

    public function getPanelData(): array
    {
        return $this->data;
    }

    /**
     * @param  array<string, array<int, string>>  $headers
     * @return array<string, array<int, string>>
     */
    private function filterHeaders(array $headers): array
    {
        return array_filter(
            $headers,
            fn (string $name) => ! in_array(strtolower($name), self::SENSITIVE_HEADERS, true),
            ARRAY_FILTER_USE_KEY,
        );
    }

    private function getSessionData(Request $request): array
    {
        if (! $request->hasSession()) {
            return [];
        }

        try {
            $session = $request->session();

            return [
                'id' => $session->getId(),
                'data' => $session->all(),
            ];
        } catch (\Exception) {
            return [];
        }
    }

    private function getRouteInfo(Request $request): array
    {
        $route = $request->route();

        if ($route === null) {
            return [];
        }

        $action = $route->getAction();

        return [
            'name' => $route->getName(),
            'action' => $action['uses'] ?? null,
            'controller' => $action['controller'] ?? null,
            'middleware' => $route->gatherMiddleware(),
            'parameters' => $route->parameters(),
        ];
    }
}
