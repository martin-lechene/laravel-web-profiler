<?php

use DevAubree\Profiler\DataCollector\MemoryCollector;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

test('collects memory data in lateCollect', function () {
    $collector = new MemoryCollector();

    $collector->collect(Request::create('/'), new Response());
    expect($collector->getData())->toBeEmpty();

    $collector->lateCollect();
    $data = $collector->getData();

    expect($data)->toHaveKeys(['peak_memory_bytes', 'peak_memory_formatted', 'memory_limit_bytes', 'usage_percent']);
    expect($data['peak_memory_bytes'])->toBeGreaterThan(0);
});

test('toolbar data returns peak memory', function () {
    $collector = new MemoryCollector();
    $collector->lateCollect();

    $toolbar = $collector->getToolbarData();

    expect($toolbar)->toHaveKeys(['peak_memory_bytes', 'peak_memory_formatted']);
    expect($toolbar['peak_memory_bytes'])->toBeGreaterThan(0);
});
