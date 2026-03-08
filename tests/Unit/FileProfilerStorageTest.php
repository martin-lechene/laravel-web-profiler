<?php

use DevAubree\Profiler\Profile;
use DevAubree\Profiler\Storage\FileProfilerStorage;

beforeEach(function () {
    $this->storagePath = sys_get_temp_dir() . '/profiler-storage-test-' . uniqid();
    $this->storage = new FileProfilerStorage($this->storagePath, [
        'max_profiles' => 10,
        'expiration' => 86400,
    ]);
});

afterEach(function () {
    if (is_dir($this->storagePath)) {
        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($this->storagePath, FilesystemIterator::SKIP_DOTS),
            RecursiveIteratorIterator::CHILD_FIRST,
        );
        foreach ($iterator as $file) {
            $file->isDir() ? rmdir($file->getPathname()) : unlink($file->getPathname());
        }
        rmdir($this->storagePath);
    }
});

function createProfile(string $token = 'abc123', string $method = 'GET', int $statusCode = 200): Profile
{
    return new Profile(
        token: $token,
        ip: '127.0.0.1',
        method: $method,
        url: 'http://localhost/test',
        statusCode: $statusCode,
        time: microtime(true),
        duration: 50.0,
    );
}

test('can write and read a profile', function () {
    $profile = createProfile();
    $this->storage->write($profile);

    $loaded = $this->storage->read('abc123');

    expect($loaded)->not->toBeNull();
    expect($loaded->token)->toBe('abc123');
    expect($loaded->method)->toBe('GET');
    expect($loaded->statusCode)->toBe(200);
});

test('read returns null for nonexistent token', function () {
    expect($this->storage->read('nonexistent'))->toBeNull();
});

test('can find profiles with no criteria', function () {
    $this->storage->write(createProfile('token1'));
    $this->storage->write(createProfile('token2'));

    $results = $this->storage->find();
    expect($results)->toHaveCount(2);
});

test('can find profiles filtered by method', function () {
    $this->storage->write(createProfile('token1', 'GET'));
    $this->storage->write(createProfile('token2', 'POST'));
    $this->storage->write(createProfile('token3', 'GET'));

    $results = $this->storage->find(['method' => 'GET']);
    expect($results)->toHaveCount(2);
});

test('can find profiles filtered by status code', function () {
    $this->storage->write(createProfile('token1', 'GET', 200));
    $this->storage->write(createProfile('token2', 'GET', 404));
    $this->storage->write(createProfile('token3', 'GET', 500));

    $results = $this->storage->find(['status_code' => 200]);
    expect($results)->toHaveCount(1);
});

test('find respects limit', function () {
    for ($i = 0; $i < 5; $i++) {
        $this->storage->write(createProfile('token' . $i));
    }

    $results = $this->storage->find([], 3);
    expect($results)->toHaveCount(3);
});

test('count returns correct number', function () {
    expect($this->storage->count())->toBe(0);

    $this->storage->write(createProfile('token1'));
    $this->storage->write(createProfile('token2'));

    expect($this->storage->count())->toBe(2);
});

test('purge removes all profiles', function () {
    $this->storage->write(createProfile('token1'));
    $this->storage->write(createProfile('token2'));

    $this->storage->purge();

    expect($this->storage->count())->toBe(0);
    expect($this->storage->read('token1'))->toBeNull();
});

test('profiles are sharded in subdirectories', function () {
    $token = 'ab' . str_repeat('c', 30);
    $this->storage->write(createProfile($token));

    $expectedPath = $this->storagePath . '/a/b/' . $token . '.json';
    expect(file_exists($expectedPath))->toBeTrue();
});

test('profile data with collectors is preserved', function () {
    $profile = createProfile();
    $profile->setCollectorData('time', ['duration_ms' => 123.4]);
    $profile->setCollectorData('memory', ['peak_memory_bytes' => 1048576]);

    $this->storage->write($profile);
    $loaded = $this->storage->read('abc123');

    expect($loaded->hasCollector('time'))->toBeTrue();
    expect($loaded->getCollector('time')['duration_ms'])->toBe(123.4);
    expect($loaded->hasCollector('memory'))->toBeTrue();
});
