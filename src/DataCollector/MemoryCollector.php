<?php

declare(strict_types=1);

namespace DevAubree\Profiler\DataCollector;

use DevAubree\Profiler\Contracts\LateDataCollectorInterface;
use DevAubree\Profiler\Contracts\PanelAwareInterface;
use DevAubree\Profiler\Contracts\ToolbarAwareInterface;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

final class MemoryCollector extends DataCollector implements LateDataCollectorInterface, PanelAwareInterface, ToolbarAwareInterface
{
    public function getName(): string
    {
        return 'memory';
    }

    public function collect(Request $request, Response $response): void
    {
        // Memory data is collected during lateCollect for peak accuracy
    }

    public function lateCollect(): void
    {
        $peakMemory = memory_get_peak_usage(true);
        $memoryLimit = $this->parseMemoryLimit(ini_get('memory_limit') ?: '-1');

        $opcacheMemory = null;
        if (function_exists('opcache_get_configuration')) {
            $opcacheConfig = opcache_get_configuration();
            $opcacheMemory = $opcacheConfig['directives']['opcache.memory_consumption'] ?? null;
        }

        $this->data = [
            'peak_memory_bytes' => $peakMemory,
            'peak_memory_formatted' => $this->formatMemory($peakMemory),
            'memory_limit_bytes' => $memoryLimit,
            'memory_limit_formatted' => $memoryLimit === -1 ? 'unlimited' : $this->formatMemory($memoryLimit),
            'usage_percent' => $memoryLimit > 0
                ? round(($peakMemory / $memoryLimit) * 100, 2)
                : 0.0,
            'current_memory_bytes' => memory_get_usage(true),
            'current_memory_formatted' => $this->formatMemory(memory_get_usage(true)),
            'real_peak_memory_bytes' => memory_get_peak_usage(true),
            'emalloc_peak_bytes' => memory_get_peak_usage(false),
            'php_config' => [
                'memory_limit' => ini_get('memory_limit') ?: '-1',
                'realpath_cache_size' => ini_get('realpath_cache_size') ?: 'N/A',
                'opcache_memory' => $opcacheMemory,
            ],
        ];
    }

    public function getToolbarData(): array
    {
        return [
            'peak_memory_bytes' => $this->data['peak_memory_bytes'] ?? 0,
            'peak_memory_formatted' => $this->data['peak_memory_formatted'] ?? '0B',
        ];
    }

    public function getPanelData(): array
    {
        return $this->data;
    }

    /**
     * Parses PHP memory_limit string to bytes.
     * Returns -1 for unlimited.
     */
    private function parseMemoryLimit(string $limit): int
    {
        if ($limit === '-1') {
            return -1;
        }

        $limit = trim($limit);
        $value = (int) $limit;
        $unit = strtolower(substr($limit, -1));

        return match ($unit) {
            'g' => $value * 1_073_741_824,
            'm' => $value * 1_048_576,
            'k' => $value * 1024,
            default => $value,
        };
    }
}
