<?php

use DevAubree\Profiler\DataCollector\QueryCollector;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

test('records queries', function () {
    $collector = new QueryCollector([
        'slow_threshold' => 100,
        'detect_duplicates' => true,
        'backtrace' => false,
    ]);

    $collector->recordQuery('SELECT * FROM users WHERE id = ?', [1], 5.0, 'mysql');
    $collector->recordQuery('SELECT * FROM posts WHERE user_id = ?', [1], 15.0, 'mysql');

    $collector->collect(Request::create('/'), new Response());
    $data = $collector->getData();

    expect($data['total_count'])->toBe(2);
    expect($data['total_time_ms'])->toBe(20.0);
    expect($data['slow_count'])->toBe(0);
});

test('detects slow queries', function () {
    $collector = new QueryCollector(['slow_threshold' => 10]);

    $collector->recordQuery('SELECT * FROM users', [], 5.0, 'mysql');
    $collector->recordQuery('SELECT * FROM heavy_table', [], 150.0, 'mysql');

    $collector->collect(Request::create('/'), new Response());
    $data = $collector->getData();

    expect($data['slow_count'])->toBe(1);
    expect($data['queries'][1]['is_slow'])->toBeTrue();
    expect($data['queries'][0]['is_slow'])->toBeFalse();
});

test('detects duplicate queries', function () {
    $collector = new QueryCollector([
        'slow_threshold' => 100,
        'detect_duplicates' => true,
        'backtrace' => false,
    ]);

    $collector->recordQuery("SELECT * FROM users WHERE id = '1'", [], 5.0, 'mysql');
    $collector->recordQuery("SELECT * FROM users WHERE id = '1'", [], 5.0, 'mysql');
    $collector->recordQuery("SELECT * FROM posts WHERE id = '1'", [], 5.0, 'mysql');

    $collector->collect(Request::create('/'), new Response());
    $data = $collector->getData();

    expect($data['duplicate_count'])->toBeGreaterThan(0);
});

test('toolbar data returns summary', function () {
    $collector = new QueryCollector(['slow_threshold' => 100, 'backtrace' => false]);

    $collector->recordQuery('SELECT 1', [], 1.0, 'mysql');
    $collector->collect(Request::create('/'), new Response());

    $toolbar = $collector->getToolbarData();

    expect($toolbar)->toHaveKeys(['total_count', 'total_time_ms', 'slow_count', 'duplicate_count']);
    expect($toolbar['total_count'])->toBe(1);
});

test('reset clears all data', function () {
    $collector = new QueryCollector(['backtrace' => false]);

    $collector->recordQuery('SELECT 1', [], 1.0, 'mysql');
    $collector->collect(Request::create('/'), new Response());

    $collector->reset();

    expect($collector->getData())->toBeEmpty();
});
