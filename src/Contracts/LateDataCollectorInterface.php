<?php

declare(strict_types=1);

namespace DevAubree\Profiler\Contracts;

interface LateDataCollectorInterface
{
    public function lateCollect(): void;
}
