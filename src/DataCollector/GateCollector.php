<?php

namespace DevAubree\Profiler\DataCollector;

use DevAubree\Profiler\Contracts\DataCollectorInterface;
use DevAubree\Profiler\Contracts\PanelAwareInterface;
use DevAubree\Profiler\Contracts\ToolbarAwareInterface;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class GateCollector extends DataCollector implements DataCollectorInterface, ToolbarAwareInterface, PanelAwareInterface
{
    private array $checks = [];

    public function getName(): string
    {
        return 'gate';
    }

    public function recordCheck(string $ability, bool $result, ?string $user = null, array $arguments = []): void
    {
        $this->checks[] = [
            'ability' => $ability,
            'result' => $result,
            'user' => $user,
            'arguments' => array_map(fn ($arg) => is_object($arg) ? get_class($arg) : (is_scalar($arg) ? $arg : gettype($arg)), $arguments),
        ];
    }

    public function collect(Request $request, Response $response): void
    {
        $allowed = count(array_filter($this->checks, fn ($c) => $c['result']));
        $denied = count($this->checks) - $allowed;

        $this->data = [
            'checks' => $this->checks,
            'total_count' => count($this->checks),
            'allowed_count' => $allowed,
            'denied_count' => $denied,
        ];
    }

    public function getToolbarData(): array
    {
        return [
            'total_count' => $this->data['total_count'] ?? 0,
            'denied_count' => $this->data['denied_count'] ?? 0,
        ];
    }

    public function getPanelData(): array
    {
        return $this->data;
    }

    public function reset(): void
    {
        parent::reset();
        $this->checks = [];
    }
}
