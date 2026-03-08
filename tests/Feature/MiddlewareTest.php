<?php

use Illuminate\Support\Facades\Route;

beforeEach(function () {
    Route::get('/test-page', function () {
        return response('<html><head></head><body><h1>Test</h1></body></html>')
            ->header('Content-Type', 'text/html');
    });

    Route::get('/test-json', function () {
        return response()->json(['data' => 'test']);
    });
});

test('adds X-Debug-Token header to response', function () {
    $response = $this->get('/test-page');

    $response->assertHeader('X-Debug-Token');
    $response->assertHeader('X-Debug-Token-Link');

    $token = $response->headers->get('X-Debug-Token');
    expect($token)->toBeString();
    expect(strlen($token))->toBe(32);
});

test('adds X-Debug-Token to JSON responses', function () {
    $response = $this->get('/test-json');

    $response->assertHeader('X-Debug-Token');
});

test('injects toolbar into HTML responses', function () {
    $response = $this->get('/test-page');

    $content = $response->getContent();
    expect($content)->toContain('profiler-toolbar');
    expect($content)->toContain('__PROFILER_TOKEN__');
});

test('does not inject toolbar into JSON responses', function () {
    $response = $this->get('/test-json');

    $content = $response->getContent();
    expect($content)->not->toContain('profiler-toolbar');
});

test('does not profile profiler routes', function () {
    $response = $this->get('/_profiler/api/profiles');

    $response->assertHeaderMissing('X-Debug-Token');
});
