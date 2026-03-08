<?php

declare(strict_types=1);

namespace DevAubree\Profiler;

use JsonSerializable;

final class Profile implements JsonSerializable
{
    /** @var array<string, array<string, mixed>> */
    private array $collectors = [];

    public function __construct(
        public readonly string $token,
        public readonly string $ip,
        public readonly string $method,
        public readonly string $url,
        public readonly int $statusCode,
        public readonly float $time,
        public float $duration = 0.0,
    ) {}

    public function getCollector(string $name): ?array
    {
        return $this->collectors[$name] ?? null;
    }

    public function setCollectorData(string $name, array $data): void
    {
        $this->collectors[$name] = $data;
    }

    public function hasCollector(string $name): bool
    {
        return isset($this->collectors[$name]);
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    public function getCollectors(): array
    {
        return $this->collectors;
    }

    public function jsonSerialize(): array
    {
        return [
            'token' => $this->token,
            'ip' => $this->ip,
            'method' => $this->method,
            'url' => $this->url,
            'status_code' => $this->statusCode,
            'time' => $this->time,
            'duration' => $this->duration,
            'collectors' => $this->collectors,
        ];
    }

    public static function fromArray(array $data): self
    {
        $profile = new self(
            token: $data['token'],
            ip: $data['ip'],
            method: $data['method'],
            url: $data['url'],
            statusCode: $data['status_code'],
            time: $data['time'],
            duration: $data['duration'] ?? 0.0,
        );

        foreach ($data['collectors'] ?? [] as $name => $collectorData) {
            $profile->setCollectorData($name, $collectorData);
        }

        return $profile;
    }
}
