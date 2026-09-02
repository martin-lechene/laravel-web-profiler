<?php

declare(strict_types=1);

use DevAubree\Profiler\Profile;
use DevAubree\Profiler\Storage\FileProfilerStorage;

function makeStorage(): FileProfilerStorage
{
    return new FileProfilerStorage(sys_get_temp_dir().'/profiler-guard-tests-'.uniqid());
}

test('storage returns null for path-traversal tokens', function () {
    $storage = makeStorage();

    expect($storage->read('../../../../etc/passwd'))->toBeNull();
    expect($storage->read('..%2F..%2Fetc'))->toBeNull();
    expect($storage->read('..\\..\\windows\\system32'))->toBeNull();
    expect($storage->read('a/b/json'))->toBeNull();
    expect($storage->read(''))->toBeNull();
    expect($storage->read(str_repeat('a', 65)))->toBeNull();
});

test('storage accepts valid tokens', function () {
    $storage = makeStorage();

    $storage->write(new Profile(
        token: 'tok_ab12cd-3E',
        ip: '127.0.0.1',
        method: 'GET',
        url: 'http://localhost/',
        statusCode: 200,
        time: microtime(true),
    ));

    expect($storage->read('tok_ab12cd-3E'))->not->toBeNull();
    expect($storage->count())->toBe(1);
});
