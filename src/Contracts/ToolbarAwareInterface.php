<?php

declare(strict_types=1);

namespace DevAubree\Profiler\Contracts;

interface ToolbarAwareInterface
{
    /**
     * Returns minimal data for toolbar display.
     */
    public function getToolbarData(): array;
}
