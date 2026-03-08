<?php

declare(strict_types=1);

namespace DevAubree\Profiler\Contracts;

interface PanelAwareInterface
{
    /**
     * Returns full data for SPA panel.
     */
    public function getPanelData(): array;
}
