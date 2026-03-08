<?php

use DevAubree\Profiler\Stopwatch\Stopwatch;
use DevAubree\Profiler\Stopwatch\StopwatchEvent;

test('can start and stop a stopwatch event', function () {
    $stopwatch = new Stopwatch();

    $event = $stopwatch->start('test');
    usleep(10_000); // 10ms
    $stopwatch->stop('test');

    expect($event)->toBeInstanceOf(StopwatchEvent::class);
    expect($event->getDuration())->toBeGreaterThan(0);
    expect($event->getPeriods())->toHaveCount(1);
});

test('can lap a stopwatch event', function () {
    $stopwatch = new Stopwatch();

    $stopwatch->start('test');
    usleep(5_000);
    $stopwatch->lap('test');
    usleep(5_000);
    $stopwatch->stop('test');

    $event = $stopwatch->getEvent('test');
    expect($event->getPeriods())->toHaveCount(2);
});

test('can get all events', function () {
    $stopwatch = new Stopwatch();

    $stopwatch->start('event1');
    $stopwatch->start('event2');
    $stopwatch->stop('event1');
    $stopwatch->stop('event2');

    $events = $stopwatch->getEvents();
    expect($events)->toHaveCount(2);
    expect($events)->toHaveKeys(['event1', 'event2']);
});

test('isStarted returns correct state', function () {
    $stopwatch = new Stopwatch();

    expect($stopwatch->isStarted('test'))->toBeFalse();

    $stopwatch->start('test');
    expect($stopwatch->isStarted('test'))->toBeTrue();

    $stopwatch->stop('test');
    expect($stopwatch->isStarted('test'))->toBeFalse();
});

test('throws exception when stopping unstarted event', function () {
    $stopwatch = new Stopwatch();
    $stopwatch->stop('nonexistent');
})->throws(RuntimeException::class);

test('throws exception when getting nonexistent event', function () {
    $stopwatch = new Stopwatch();
    $stopwatch->getEvent('nonexistent');
})->throws(RuntimeException::class);

test('reset clears all events', function () {
    $stopwatch = new Stopwatch();
    $stopwatch->start('test');
    $stopwatch->stop('test');

    $stopwatch->reset();
    expect($stopwatch->getEvents())->toBeEmpty();
});

test('event is json serializable', function () {
    $stopwatch = new Stopwatch();
    $stopwatch->start('test', 'category');
    usleep(5_000);
    $stopwatch->stop('test');

    $event = $stopwatch->getEvent('test');
    $json = json_encode($event);

    expect($json)->not->toBeFalse();

    $data = json_decode($json, true);
    expect($data)->toHaveKeys(['category', 'duration', 'memory', 'periods']);
    expect($data['category'])->toBe('category');
});
