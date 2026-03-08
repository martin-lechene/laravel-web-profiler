<?php

use DevAubree\Profiler\Contracts\ProfilerStorageInterface;
use DevAubree\Profiler\Profile;

test('GET /profiles returns profile list', function () {
    /** @var ProfilerStorageInterface $storage */
    $storage = app(ProfilerStorageInterface::class);

    $profile = new Profile(
        token: 'test-token-abc',
        ip: '127.0.0.1',
        method: 'GET',
        url: 'http://localhost/test',
        statusCode: 200,
        time: microtime(true),
        duration: 50.0,
    );
    $storage->write($profile);

    $response = $this->getJson('/_profiler/api/profiles');

    $response->assertOk();
    $response->assertJsonStructure([
        'profiles' => [
            '*' => ['token', 'ip', 'method', 'url', 'status_code', 'time', 'duration'],
        ],
        'total',
    ]);
});

test('GET /profiles/{token} returns profile detail', function () {
    $storage = app(ProfilerStorageInterface::class);

    $profile = new Profile(
        token: 'detail-token',
        ip: '127.0.0.1',
        method: 'POST',
        url: 'http://localhost/api/users',
        statusCode: 201,
        time: microtime(true),
        duration: 100.0,
    );
    $profile->setCollectorData('time', ['duration_ms' => 100.0]);
    $storage->write($profile);

    $response = $this->getJson('/_profiler/api/profiles/detail-token');

    $response->assertOk();
    $response->assertJsonPath('token', 'detail-token');
    $response->assertJsonPath('method', 'POST');
    $response->assertJsonPath('status_code', 201);
});

test('GET /profiles/{token} returns 404 for unknown token', function () {
    $response = $this->getJson('/_profiler/api/profiles/nonexistent');

    $response->assertNotFound();
});

test('DELETE /purge removes all profiles', function () {
    $storage = app(ProfilerStorageInterface::class);

    $storage->write(new Profile('token1', '127.0.0.1', 'GET', 'http://localhost/', 200, microtime(true)));
    $storage->write(new Profile('token2', '127.0.0.1', 'GET', 'http://localhost/', 200, microtime(true)));

    expect($storage->count())->toBe(2);

    $response = $this->deleteJson('/_profiler/api/purge');

    $response->assertOk();
    expect($storage->count())->toBe(0);
});

test('GET /toolbar/{token} returns toolbar data', function () {
    $storage = app(ProfilerStorageInterface::class);

    $profile = new Profile(
        token: 'toolbar-token',
        ip: '127.0.0.1',
        method: 'GET',
        url: 'http://localhost/',
        statusCode: 200,
        time: microtime(true),
    );
    $profile->setCollectorData('time', [
        'toolbar' => ['duration_ms' => 50.0],
        'duration_ms' => 50.0,
    ]);
    $storage->write($profile);

    $response = $this->getJson('/_profiler/api/toolbar/toolbar-token');

    $response->assertOk();
    $response->assertJsonPath('token', 'toolbar-token');
    $response->assertJsonStructure(['token', 'method', 'url', 'status_code', 'collectors']);
});
