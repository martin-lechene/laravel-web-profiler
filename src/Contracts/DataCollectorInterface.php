<?php

declare(strict_types=1);

namespace DevAubree\Profiler\Contracts;

use Illuminate\Http\Request;
use Illuminate\Http\Response;

interface DataCollectorInterface
{
    public function getName(): string;

    public function collect(Request $request, Response $response): void;

    public function getData(): array;

    public function reset(): void;
}
