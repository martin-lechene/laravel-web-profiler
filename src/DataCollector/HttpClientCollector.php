<?php

namespace DevAubree\Profiler\DataCollector;

use DevAubree\Profiler\Contracts\DataCollectorInterface;
use DevAubree\Profiler\Contracts\PanelAwareInterface;
use DevAubree\Profiler\Contracts\ToolbarAwareInterface;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class HttpClientCollector extends DataCollector implements DataCollectorInterface, PanelAwareInterface, ToolbarAwareInterface
{
    private array $requests = [];

    public function getName(): string
    {
        return 'http_client';
    }

    public function recordRequest(
        string $method,
        string $url,
        int $statusCode,
        float $durationMs,
        array $requestHeaders = [],
        array $responseHeaders = [],
    ): void {
        $this->requests[] = [
            'method' => $method,
            'url' => $url,
            'status_code' => $statusCode,
            'duration' => round($durationMs, 2),
            'request_headers' => $this->filterSensitiveHeaders($requestHeaders),
            'response_headers' => $this->filterSensitiveHeaders($responseHeaders),
        ];
    }

    public function collect(Request $request, Response $response): void
    {
        $totalDuration = array_sum(array_column($this->requests, 'duration'));

        $this->data = [
            'requests' => $this->requests,
            'total_count' => count($this->requests),
            'total_duration' => round($totalDuration, 2),
        ];
    }

    public function getToolbarData(): array
    {
        return [
            'total_count' => $this->data['total_count'] ?? 0,
            'total_duration' => $this->data['total_duration'] ?? 0,
        ];
    }

    public function getPanelData(): array
    {
        return $this->data;
    }

    public function reset(): void
    {
        parent::reset();
        $this->requests = [];
    }
}
