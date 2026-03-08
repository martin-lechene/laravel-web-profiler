<?php

use DevAubree\Profiler\Profile;

test('profile can be created with constructor', function () {
    $profile = new Profile(
        token: 'abc123',
        ip: '127.0.0.1',
        method: 'GET',
        url: 'http://localhost/test',
        statusCode: 200,
        time: 1234567890.123,
    );

    expect($profile->token)->toBe('abc123');
    expect($profile->ip)->toBe('127.0.0.1');
    expect($profile->method)->toBe('GET');
    expect($profile->url)->toBe('http://localhost/test');
    expect($profile->statusCode)->toBe(200);
    expect($profile->duration)->toBe(0.0);
});

test('profile can set and get collector data', function () {
    $profile = new Profile(
        token: 'abc123',
        ip: '127.0.0.1',
        method: 'GET',
        url: 'http://localhost/test',
        statusCode: 200,
        time: 1234567890.123,
    );

    $profile->setCollectorData('request', ['method' => 'GET', 'url' => '/test']);

    expect($profile->hasCollector('request'))->toBeTrue();
    expect($profile->hasCollector('nonexistent'))->toBeFalse();
    expect($profile->getCollector('request'))->toBe(['method' => 'GET', 'url' => '/test']);
    expect($profile->getCollector('nonexistent'))->toBeNull();
});

test('profile is json serializable', function () {
    $profile = new Profile(
        token: 'abc123',
        ip: '127.0.0.1',
        method: 'POST',
        url: 'http://localhost/api',
        statusCode: 201,
        time: 1234567890.123,
        duration: 45.5,
    );

    $profile->setCollectorData('time', ['duration_ms' => 45.5]);

    $json = json_encode($profile);
    $data = json_decode($json, true);

    expect($data['token'])->toBe('abc123');
    expect($data['method'])->toBe('POST');
    expect($data['status_code'])->toBe(201);
    expect($data['duration'])->toBe(45.5);
    expect($data['collectors'])->toHaveKey('time');
});

test('profile can be created from array', function () {
    $data = [
        'token' => 'def456',
        'ip' => '192.168.1.1',
        'method' => 'PUT',
        'url' => 'http://localhost/update',
        'status_code' => 200,
        'time' => 1234567890.456,
        'duration' => 100.5,
        'collectors' => [
            'memory' => ['peak_memory_bytes' => 1048576],
        ],
    ];

    $profile = Profile::fromArray($data);

    expect($profile->token)->toBe('def456');
    expect($profile->method)->toBe('PUT');
    expect($profile->duration)->toBe(100.5);
    expect($profile->hasCollector('memory'))->toBeTrue();
});
