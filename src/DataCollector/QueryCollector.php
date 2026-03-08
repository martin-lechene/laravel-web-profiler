<?php

declare(strict_types=1);

namespace DevAubree\Profiler\DataCollector;

use DevAubree\Profiler\Contracts\PanelAwareInterface;
use DevAubree\Profiler\Contracts\ToolbarAwareInterface;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

final class QueryCollector extends DataCollector implements ToolbarAwareInterface, PanelAwareInterface
{
    /** @var array<int, array<string, mixed>> */
    private array $queries = [];

    private float $totalTime = 0.0;

    private readonly int $slowThreshold;

    private readonly bool $detectDuplicates;

    private readonly bool $collectBacktrace;

    private readonly int $backtraceLimit;

    /** @param array<string, mixed> $config */
    public function __construct(array $config = [])
    {
        $this->slowThreshold = (int) ($config['slow_threshold'] ?? 100);
        $this->detectDuplicates = (bool) ($config['detect_duplicates'] ?? true);
        $this->collectBacktrace = (bool) ($config['backtrace'] ?? true);
        $this->backtraceLimit = (int) ($config['backtrace_limit'] ?? 10);
    }

    public function getName(): string
    {
        return 'query';
    }

    /**
     * Records a database query.
     *
     * @param  array<int, mixed>  $bindings
     * @param  array<int, array<string, mixed>>|null  $backtrace
     */
    public function recordQuery(
        string $sql,
        array $bindings,
        float $timeMs,
        string $connection,
        ?array $backtrace = null,
    ): void {
        $boundSql = $this->replaceBindings($sql, $bindings);

        $this->queries[] = [
            'sql' => $sql,
            'bindings' => $bindings,
            'bound_sql' => $boundSql,
            'time_ms' => $timeMs,
            'connection' => $connection,
            'is_slow' => $timeMs > $this->slowThreshold,
            'backtrace' => $backtrace !== null ? $this->filterBacktrace($backtrace) : null,
        ];

        $this->totalTime += $timeMs;
    }

    public function collect(Request $request, Response $response): void
    {
        $duplicates = $this->detectDuplicates ? $this->findDuplicates() : [];

        $this->data = [
            'queries' => array_map(
                fn (array $query, int $index) => array_merge($query, [
                    'is_duplicate' => isset($duplicates[$query['bound_sql']]) && $duplicates[$query['bound_sql']] > 1,
                    'duplicate_count' => $duplicates[$query['bound_sql']] ?? 1,
                    'index' => $index,
                ]),
                $this->queries,
                array_keys($this->queries),
            ),
            'total_count' => count($this->queries),
            'total_time_ms' => $this->totalTime,
            'total_time_formatted' => $this->formatDuration($this->totalTime),
            'slow_count' => count(array_filter($this->queries, fn (array $q) => $q['is_slow'])),
            'duplicate_count' => count(array_filter(
                $duplicates,
                fn (int $count) => $count > 1,
            )),
        ];
    }

    public function getToolbarData(): array
    {
        return [
            'total_count' => $this->data['total_count'] ?? 0,
            'total_time_ms' => $this->data['total_time_ms'] ?? 0.0,
            'total_time_formatted' => $this->data['total_time_formatted'] ?? '0ms',
            'slow_count' => $this->data['slow_count'] ?? 0,
            'duplicate_count' => $this->data['duplicate_count'] ?? 0,
        ];
    }

    public function getPanelData(): array
    {
        return $this->data;
    }

    public function reset(): void
    {
        parent::reset();
        $this->queries = [];
        $this->totalTime = 0.0;
    }

    /**
     * Replaces binding placeholders with actual values for display.
     *
     * @param  array<int, mixed>  $bindings
     */
    private function replaceBindings(string $sql, array $bindings): string
    {
        foreach ($bindings as $binding) {
            $value = match (true) {
                is_null($binding) => 'NULL',
                is_bool($binding) => $binding ? '1' : '0',
                is_string($binding) => "'" . addslashes($binding) . "'",
                $binding instanceof \DateTimeInterface => "'" . $binding->format('Y-m-d H:i:s') . "'",
                default => (string) $binding,
            };

            $sql = preg_replace('/\?/', $value, $sql, 1) ?? $sql;
        }

        return $sql;
    }

    /**
     * @return array<string, int> Map of bound SQL => occurrence count
     */
    private function findDuplicates(): array
    {
        $counts = [];

        foreach ($this->queries as $query) {
            $key = $query['bound_sql'];
            $counts[$key] = ($counts[$key] ?? 0) + 1;
        }

        return $counts;
    }

    /**
     * Filters backtrace frames, keeping only application frames and removing vendor ones.
     *
     * @param  array<int, array<string, mixed>>  $backtrace
     * @return array<int, array<string, mixed>>
     */
    private function filterBacktrace(array $backtrace): array
    {
        $appPath = defined('LARAVEL_BASE_PATH') ? LARAVEL_BASE_PATH : (base_path() ?? '');
        $vendorPath = $appPath . '/vendor';

        $filtered = array_filter(
            $backtrace,
            function (array $frame) use ($vendorPath): bool {
                $file = $frame['file'] ?? '';

                // Keep frames not in vendor directory
                return ! str_starts_with($file, $vendorPath);
            },
        );

        return array_values(array_slice($filtered, 0, $this->backtraceLimit));
    }
}
