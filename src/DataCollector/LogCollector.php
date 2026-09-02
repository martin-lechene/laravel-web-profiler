<?php

declare(strict_types=1);

namespace DevAubree\Profiler\DataCollector;

use DevAubree\Profiler\Contracts\PanelAwareInterface;
use DevAubree\Profiler\Contracts\ToolbarAwareInterface;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

final class LogCollector extends DataCollector implements PanelAwareInterface, ToolbarAwareInterface
{
    private const LEVEL_PRIORITY = [
        'emergency' => 8,
        'alert' => 7,
        'critical' => 6,
        'error' => 5,
        'warning' => 4,
        'notice' => 3,
        'info' => 2,
        'debug' => 1,
    ];

    /** @var array<int, array<string, mixed>> */
    private array $logs = [];

    /** @var array<string, int> */
    private array $countsByLevel = [];

    public function getName(): string
    {
        return 'log';
    }

    /**
     * Records a log entry.
     *
     * @param  array<string, mixed>  $context
     */
    public function recordLog(string $level, string $message, array $context = []): void
    {
        $this->logs[] = [
            'level' => strtolower($level),
            'message' => $message,
            'context' => $this->maskSensitive($context),
            'time' => microtime(true),
        ];

        $normalized = strtolower($level);
        $this->countsByLevel[$normalized] = ($this->countsByLevel[$normalized] ?? 0) + 1;
    }

    public function collect(Request $request, Response $response): void
    {
        $this->data = [
            'logs' => $this->logs,
            'counts_by_level' => $this->countsByLevel,
            'total_count' => count($this->logs),
            'highest_level' => $this->resolveHighestLevel(),
            'error_count' => ($this->countsByLevel['error'] ?? 0)
                + ($this->countsByLevel['critical'] ?? 0)
                + ($this->countsByLevel['alert'] ?? 0)
                + ($this->countsByLevel['emergency'] ?? 0),
        ];
    }

    public function getToolbarData(): array
    {
        return [
            'total_count' => $this->data['total_count'] ?? 0,
            'highest_level' => $this->data['highest_level'] ?? null,
            'error_count' => $this->data['error_count'] ?? 0,
        ];
    }

    public function getPanelData(): array
    {
        return $this->data;
    }

    public function reset(): void
    {
        parent::reset();
        $this->logs = [];
        $this->countsByLevel = [];
    }

    private function resolveHighestLevel(): ?string
    {
        if (empty($this->countsByLevel)) {
            return null;
        }

        $highest = null;
        $highestPriority = 0;

        foreach ($this->countsByLevel as $level => $count) {
            if ($count === 0) {
                continue;
            }

            $priority = self::LEVEL_PRIORITY[$level] ?? 0;

            if ($priority > $highestPriority) {
                $highestPriority = $priority;
                $highest = $level;
            }
        }

        return $highest;
    }
}
