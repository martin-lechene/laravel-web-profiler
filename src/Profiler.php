<?php

declare(strict_types=1);

namespace DevAubree\Profiler;

use DevAubree\Profiler\Contracts\DataCollectorInterface;
use DevAubree\Profiler\Contracts\LateDataCollectorInterface;
use DevAubree\Profiler\Contracts\ProfilerStorageInterface;
use DevAubree\Profiler\Stopwatch\Stopwatch;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

final class Profiler
{
    /** @var array<string, DataCollectorInterface> */
    private array $collectors = [];

    private ?Profile $profile = null;

    public function __construct(
        private readonly ProfilerStorageInterface $storage,
        private readonly Stopwatch $stopwatch,
    ) {}

    public function add(DataCollectorInterface $collector): void
    {
        $this->collectors[$collector->getName()] = $collector;
    }

    public function collect(Request $request, Response $response): void
    {
        $token = $request->headers->get('X-Debug-Token', bin2hex(random_bytes(16)));

        $this->profile = new Profile(
            token: $token,
            ip: $request->ip() ?? '127.0.0.1',
            method: $request->method(),
            url: $request->fullUrl(),
            statusCode: $response->getStatusCode(),
            time: microtime(true),
        );

        foreach ($this->collectors as $collector) {
            $collector->collect($request, $response);
            $this->profile->setCollectorData($collector->getName(), $collector->getData());
        }
    }

    public function lateCollect(): void
    {
        if ($this->profile === null) {
            return;
        }

        foreach ($this->collectors as $collector) {
            if ($collector instanceof LateDataCollectorInterface) {
                $collector->lateCollect();
                $this->profile->setCollectorData($collector->getName(), $collector->getData());
            }
        }
    }

    public function save(): void
    {
        $this->lateCollect();

        if ($this->profile === null) {
            return;
        }

        // Calculate duration from stopwatch if 'app' event exists
        try {
            $event = $this->stopwatch->getEvent('app');
            $this->profile->duration = $event->getDuration();
        } catch (\RuntimeException) {
            $this->profile->duration = 0.0;
        }

        $this->storage->write($this->profile);
    }

    /**
     * @return array<string, DataCollectorInterface>
     */
    public function getCollectors(): array
    {
        return $this->collectors;
    }

    public function getProfile(): ?Profile
    {
        return $this->profile;
    }

    public function getStopwatch(): Stopwatch
    {
        return $this->stopwatch;
    }
}
