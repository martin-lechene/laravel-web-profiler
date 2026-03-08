<?php

declare(strict_types=1);

namespace DevAubree\Profiler\Contracts;

use DevAubree\Profiler\Profile;

interface ProfilerStorageInterface
{
    public function read(string $token): ?Profile;

    public function write(Profile $profile): bool;

    /**
     * @param  array<string, mixed>  $criteria
     * @return array<int, array<string, mixed>>
     */
    public function find(array $criteria = [], int $limit = 50): array;

    public function purge(): bool;

    public function count(): int;
}
