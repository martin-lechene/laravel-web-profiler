<?php

use DevAubree\Profiler\DataCollector\LogCollector;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

test('records log entries', function () {
    $collector = new LogCollector();

    $collector->recordLog('info', 'User logged in', ['user_id' => 1]);
    $collector->recordLog('warning', 'Slow query detected');

    $collector->collect(Request::create('/'), new Response());
    $data = $collector->getData();

    expect($data['total_count'])->toBe(2);
    expect($data['logs'])->toHaveCount(2);
});

test('counts by level', function () {
    $collector = new LogCollector();

    $collector->recordLog('info', 'Info 1');
    $collector->recordLog('info', 'Info 2');
    $collector->recordLog('error', 'Error 1');
    $collector->recordLog('warning', 'Warning 1');

    $collector->collect(Request::create('/'), new Response());
    $data = $collector->getData();

    expect($data['counts_by_level']['info'])->toBe(2);
    expect($data['counts_by_level']['error'])->toBe(1);
    expect($data['counts_by_level']['warning'])->toBe(1);
});

test('computes error count', function () {
    $collector = new LogCollector();

    $collector->recordLog('error', 'Error 1');
    $collector->recordLog('critical', 'Critical 1');
    $collector->recordLog('info', 'Info 1');

    $collector->collect(Request::create('/'), new Response());
    $data = $collector->getData();

    expect($data['error_count'])->toBe(2);
});

test('resolves highest level', function () {
    $collector = new LogCollector();

    $collector->recordLog('info', 'Info');
    $collector->recordLog('warning', 'Warning');

    $collector->collect(Request::create('/'), new Response());

    expect($collector->getData()['highest_level'])->toBe('warning');
});

test('toolbar data returns summary', function () {
    $collector = new LogCollector();

    $collector->recordLog('error', 'Test error');
    $collector->collect(Request::create('/'), new Response());

    $toolbar = $collector->getToolbarData();

    expect($toolbar)->toHaveKeys(['total_count', 'error_count', 'highest_level']);
    expect($toolbar['error_count'])->toBe(1);
    expect($toolbar['highest_level'])->toBe('error');
});
