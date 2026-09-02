<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Config;

test('profiler routes return 404 when profiler is disabled at runtime', function () {
    Config::set('profiler.enabled', false);

    expect($this->get('/_profiler/api/profiles'))->assertNotFound();
    expect($this->get('/_profiler/'))->assertNotFound();
    expect($this->get('/_profiler/app.js'))->assertNotFound();
});

test('profiler routes return 404 when disabled via forbidden environments', function () {
    Config::set('profiler.environments', ['local']);
    Config::set('profiler.forbidden_environments', ['testing']);

    expect($this->get('/_profiler/api/profiles'))->assertNotFound();
});

test('profiler routes answer when enabled in an allowed environment', function () {
    Config::set('profiler.enabled', true);
    Config::set('profiler.environments', ['local', 'testing']);
    Config::set('profiler.forbidden_environments', ['production']);

    expect($this->get('/_profiler/api/profiles'))->assertOk();
});

test('SPA responses carry nosniff header while profiler is active', function () {
    expect($this->get('/_profiler/'))->assertHeader('X-Content-Type-Options', 'nosniff');
});
