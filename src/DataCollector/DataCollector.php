<?php

declare(strict_types=1);

namespace DevAubree\Profiler\DataCollector;

use DevAubree\Profiler\Contracts\DataCollectorInterface;

abstract class DataCollector implements DataCollectorInterface
{
    /** Header names never stored, whatever the collector. */
    protected const SENSITIVE_HEADERS = [
        'authorization',
        'proxy-authorization',
        'cookie',
        'set-cookie',
        'x-csrf-token',
        'x-xsrf-token',
        'php-auth-pw',
        'x-api-key',
        'x-auth-token',
        'x-auth-user',
    ];

    /** Keys whose values are masked when stored by a collector. */
    protected const SENSITIVE_KEYS = '/password|passwd|secret|token|api[_-]?key|private[_-]?key|access[_-]?key|session[_-]?id|cookie|csrf|credit[_-]?card|authorization|bearer/i';

    /** @var array<string, mixed> */
    protected array $data = [];

    public function getData(): array
    {
        return $this->data;
    }

    public function reset(): void
    {
        $this->data = [];
    }

    /**
     * Drop sensitive headers from a headers map.
     *
     * @param  array<string, mixed>  $headers
     * @return array<string, mixed>
     */
    protected function filterSensitiveHeaders(array $headers): array
    {
        return array_filter(
            $headers,
            fn (string $name) => ! in_array(strtolower($name), self::SENSITIVE_HEADERS, true),
            ARRAY_FILTER_USE_KEY,
        );
    }

    /**
     * Recursively mask values whose key looks sensitive.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function maskSensitive(array $data): array
    {
        $result = [];

        foreach ($data as $key => $value) {
            if (is_array($value)) {
                $result[$key] = $this->maskSensitive($value);

                continue;
            }

            $result[$key] = preg_match(self::SENSITIVE_KEYS, (string) $key) === 1 ? '***' : $value;
        }

        return $result;
    }

    /**
     * Formats a duration in milliseconds to a human-readable string.
     */
    protected function formatDuration(float $ms): string
    {
        if ($ms < 1.0) {
            return number_format($ms * 1000, 2).'μs';
        }

        if ($ms < 1000.0) {
            return number_format($ms, 2).'ms';
        }

        return number_format($ms / 1000, 2).'s';
    }

    /**
     * Formats memory bytes to a human-readable string.
     */
    protected function formatMemory(int $bytes): string
    {
        if ($bytes < 1024) {
            return $bytes.'B';
        }

        if ($bytes < 1_048_576) {
            return number_format($bytes / 1024, 2).'KB';
        }

        if ($bytes < 1_073_741_824) {
            return number_format($bytes / 1_048_576, 2).'MB';
        }

        return number_format($bytes / 1_073_741_824, 2).'GB';
    }
}
