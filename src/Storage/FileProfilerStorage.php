<?php

declare(strict_types=1);

namespace DevAubree\Profiler\Storage;

use DevAubree\Profiler\Contracts\ProfilerStorageInterface;
use DevAubree\Profiler\Profile;
use RuntimeException;

final class FileProfilerStorage implements ProfilerStorageInterface
{
    private readonly string $indexFile;

    /** @param array<string, mixed> $config */
    public function __construct(
        private readonly string $path,
        private readonly array $config = [],
    ) {
        $this->indexFile = rtrim($this->path, '/').'/index.csv';
    }

    public function write(Profile $profile): bool
    {
        $this->ensureDirectory();

        $filePath = $this->getProfilePath($profile->token);
        $dir = dirname($filePath);

        if (! is_dir($dir)) {
            mkdir($dir, 0777, true);
        }

        $json = json_encode($profile->jsonSerialize(), JSON_THROW_ON_ERROR);

        if (file_put_contents($filePath, $json) === false) {
            return false;
        }

        $this->prependToIndex($profile);

        // Auto-purge old profiles with 1/10 probability
        if (random_int(1, 10) === 1) {
            $this->autoPurge();
        }

        return true;
    }

    public function read(string $token): ?Profile
    {
        if (! $this->isValidToken($token)) {
            return null;
        }

        $filePath = $this->getProfilePath($token);

        if (! file_exists($filePath)) {
            return null;
        }

        $json = file_get_contents($filePath);

        if ($json === false) {
            return null;
        }

        try {
            $data = json_decode($json, true, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            return null;
        }

        return Profile::fromArray($data);
    }

    /**
     * @param  array<string, mixed>  $criteria
     * @return array<int, array<string, mixed>>
     */
    public function find(array $criteria = [], int $limit = 50): array
    {
        if (! file_exists($this->indexFile)) {
            return [];
        }

        $results = [];
        $lines = file($this->indexFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);

        if ($lines === false) {
            return [];
        }

        // Index is written in prepend order (newest first)
        foreach ($lines as $line) {
            if (count($results) >= $limit) {
                break;
            }

            $entry = $this->parseIndexLine($line);

            if ($entry === null) {
                continue;
            }

            if (! $this->matchesCriteria($entry, $criteria)) {
                continue;
            }

            $results[] = $entry;
        }

        return $results;
    }

    public function purge(): bool
    {
        if (! is_dir($this->path)) {
            return true;
        }

        $this->deleteDirectory($this->path);
        $this->ensureDirectory();

        return true;
    }

    public function count(): int
    {
        if (! file_exists($this->indexFile)) {
            return 0;
        }

        $lines = file($this->indexFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);

        return $lines === false ? 0 : count($lines);
    }

    private function getProfilePath(string $token): string
    {
        if (! $this->isValidToken($token)) {
            throw new RuntimeException('Invalid profile token.');
        }

        $a = $token[0] ?? '0';
        $b = $token[1] ?? '0';

        return sprintf('%s/%s/%s/%s.json', rtrim($this->path, '/'), $a, $b, $token);
    }

    /**
     * Tokens are alphanumeric (generated as hex, or hand-picked in tests).
     * Anything else (path separators, dots, null bytes) is rejected so it can
     * never escape the storage directory.
     */
    private function isValidToken(string $token): bool
    {
        return $token !== '' && strlen($token) <= 64 && preg_match('/^[A-Za-z0-9_-]+$/', $token) === 1;
    }

    private function prependToIndex(Profile $profile): void
    {
        $line = $this->csvLine([
            $profile->token,
            $profile->ip,
            $profile->method,
            $profile->url,
            (string) $profile->statusCode,
            (string) $profile->time,
            (string) $profile->duration,
        ])."\n";

        if (! file_exists($this->indexFile)) {
            file_put_contents($this->indexFile, $line);

            return;
        }

        // Prepend to existing file
        $existing = file_get_contents($this->indexFile);
        file_put_contents($this->indexFile, $line.($existing ?: ''));
    }

    /**
     * @return array<string, mixed>|null
     */
    private function parseIndexLine(string $line): ?array
    {
        $parts = str_getcsv($line, escape: '');

        if (count($parts) < 7) {
            return null;
        }

        [$token, $ip, $method, $url, $statusCode, $time, $duration] = $parts;

        return [
            'token' => $token,
            'ip' => $ip,
            'method' => $method,
            'url' => $url,
            'status_code' => (int) $statusCode,
            'time' => (float) $time,
            'duration' => (float) $duration,
        ];
    }

    /**
     * @param  array<string, mixed>  $entry
     * @param  array<string, mixed>  $criteria
     */
    private function matchesCriteria(array $entry, array $criteria): bool
    {
        if (isset($criteria['ip']) && $entry['ip'] !== $criteria['ip']) {
            return false;
        }

        if (isset($criteria['url']) && ! str_contains($entry['url'], $criteria['url'])) {
            return false;
        }

        if (isset($criteria['method']) && strtoupper($entry['method']) !== strtoupper($criteria['method'])) {
            return false;
        }

        if (isset($criteria['status_code']) && (int) $entry['status_code'] !== (int) $criteria['status_code']) {
            return false;
        }

        // Status range filter (e.g. "2xx", "4xx")
        if (isset($criteria['status']) && preg_match('/^(\d)xx$/i', $criteria['status'], $m)) {
            if (intdiv((int) $entry['status_code'], 100) !== (int) $m[1]) {
                return false;
            }
        }

        if (isset($criteria['search']) && ! str_contains($entry['url'], $criteria['search'])) {
            return false;
        }

        if (isset($criteria['start']) && $entry['time'] < $criteria['start']) {
            return false;
        }

        if (isset($criteria['end']) && $entry['time'] > $criteria['end']) {
            return false;
        }

        return true;
    }

    private function autoPurge(): void
    {
        $maxProfiles = (int) ($this->config['max_profiles'] ?? 200);
        $expiration = (int) ($this->config['expiration'] ?? 86400);
        $cutoff = time() - $expiration;

        if (! file_exists($this->indexFile)) {
            return;
        }

        $lines = file($this->indexFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);

        if ($lines === false) {
            return;
        }

        $kept = [];
        $removed = 0;

        foreach ($lines as $index => $line) {
            $entry = $this->parseIndexLine($line);

            if ($entry === null) {
                continue;
            }

            $isExpired = $entry['time'] < $cutoff;
            $isOverLimit = ($index - $removed) >= $maxProfiles;

            if ($isExpired || $isOverLimit) {
                $filePath = $this->getProfilePath($entry['token']);
                if (file_exists($filePath)) {
                    unlink($filePath);
                }
                $removed++;
            } else {
                $kept[] = $line;
            }
        }

        if ($removed > 0) {
            file_put_contents($this->indexFile, implode("\n", $kept).(count($kept) > 0 ? "\n" : ''));
        }
    }

    /**
     * @param  array<int, string>  $fields
     */
    private function csvLine(array $fields): string
    {
        $stream = fopen('php://temp', 'r+');
        fputcsv($stream, $fields, escape: '');
        rewind($stream);
        $line = stream_get_contents($stream);
        fclose($stream);

        return rtrim((string) $line, "\n");
    }

    private function ensureDirectory(): void
    {
        if (! is_dir($this->path)) {
            if (! mkdir($this->path, 0777, true) && ! is_dir($this->path)) {
                throw new RuntimeException("Unable to create profiler storage directory: {$this->path}");
            }
        }
    }

    private function deleteDirectory(string $dir): void
    {
        if (! is_dir($dir)) {
            return;
        }

        $items = scandir($dir);

        if ($items === false) {
            return;
        }

        foreach ($items as $item) {
            if ($item === '.' || $item === '..') {
                continue;
            }

            $itemPath = $dir.'/'.$item;

            if (is_dir($itemPath)) {
                $this->deleteDirectory($itemPath);
            } else {
                unlink($itemPath);
            }
        }

        rmdir($dir);
    }
}
