<?php

namespace DevAubree\Profiler\DataCollector;

use DevAubree\Profiler\Contracts\DataCollectorInterface;
use DevAubree\Profiler\Contracts\PanelAwareInterface;
use DevAubree\Profiler\Contracts\ToolbarAwareInterface;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ExceptionCollector extends DataCollector implements DataCollectorInterface, PanelAwareInterface, ToolbarAwareInterface
{
    private ?\Throwable $exception = null;

    public function getName(): string
    {
        return 'exception';
    }

    public function recordException(\Throwable $exception): void
    {
        $this->exception = $exception;
    }

    public function collect(Request $request, Response $response): void
    {
        if ($this->exception === null) {
            $this->data = ['has_exception' => false];

            return;
        }

        $this->data = [
            'has_exception' => true,
            'exception' => $this->formatException($this->exception),
        ];
    }

    public function getToolbarData(): array
    {
        return [
            'has_exception' => $this->data['has_exception'] ?? false,
            'class' => $this->data['exception']['class'] ?? null,
            'message' => isset($this->data['exception']['message'])
                ? mb_substr($this->data['exception']['message'], 0, 100)
                : null,
        ];
    }

    public function getPanelData(): array
    {
        return $this->data;
    }

    public function reset(): void
    {
        parent::reset();
        $this->exception = null;
    }

    private function formatException(\Throwable $e): array
    {
        $data = [
            'class' => get_class($e),
            'message' => $e->getMessage(),
            'code' => $e->getCode(),
            'file' => $e->getFile(),
            'line' => $e->getLine(),
            'trace' => $this->formatTrace($e),
        ];

        if ($e->getPrevious() !== null) {
            $data['previous'] = $this->formatException($e->getPrevious());
        }

        return $data;
    }

    private function formatTrace(\Throwable $e): array
    {
        $frames = [];

        foreach ($e->getTrace() as $i => $frame) {
            $frames[] = [
                'index' => $i,
                'file' => $frame['file'] ?? null,
                'line' => $frame['line'] ?? null,
                'class' => $frame['class'] ?? null,
                'function' => $frame['function'] ?? null,
                'type' => $frame['type'] ?? null,
            ];
        }

        return array_slice($frames, 0, 30);
    }
}
