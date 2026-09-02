<?php

declare(strict_types=1);

use DevAubree\Profiler\DataCollector\HttpClientCollector;
use DevAubree\Profiler\DataCollector\LogCollector;
use DevAubree\Profiler\DataCollector\RequestCollector;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Session\Store;
use Symfony\Component\HttpFoundation\Cookie;
use Symfony\Component\HttpFoundation\Session\Storage\Handler\NullSessionHandler;

test('request collector strips sensitive response headers', function () {
    $collector = new RequestCollector;

    $request = Request::create('/secure', 'POST', [], [], [], [], '{"email":"a@b.c","password":"hunter2"}');
    $request->headers->set('X-Api-Key', 'sk-live-123');
    $request->headers->set('Authorization', 'Bearer abc');
    $request->headers->set('X-Request-Id', 'req-1');

    $response = new Response('', 200);
    $response->headers->set('Set-Cookie', Cookie::create('session', 's3cr3t')->__toString());
    $response->headers->set('X-Debug-Token', 'abc123');
    $response->headers->set('Cache-Control', 'no-cache');

    // Session data is masked via a real (in-memory) session on the request.
    $store = new Store('test', new NullSessionHandler);
    $store->put('authenticated_user', ['id' => 1, 'api_token' => 'tok-abc']);
    $request->setLaravelSession($store);

    $collector->collect($request, $response);
    $data = $collector->getData();

    expect($data['headers'])->toHaveKey('x-request-id');
    expect($data['headers'])->not->toHaveKey('x-api-key');
    expect($data['headers'])->not->toHaveKey('authorization');
    expect($data['response_headers'])->toHaveKey('cache-control');
    expect($data['response_headers'])->not->toHaveKey('set-cookie');
    expect($data['session']['data']['authenticated_user']['api_token'])->toBe('***');
});

test('http client collector strips sensitive headers', function () {
    $collector = new HttpClientCollector;
    $collector->recordRequest(
        'POST',
        'https://api.example.com/v1/pay',
        201,
        320.1,
        ['Authorization' => ['Bearer secret'], 'Content-Type' => ['application/json']],
        ['Set-Cookie' => ['sid=1'], 'X-Rate-Limit' => ['100']],
    );

    $collector->collect(Request::create('/'), new JsonResponse);
    $data = $collector->getData();

    expect($data['requests'][0]['request_headers'])->toHaveKey('Content-Type');
    expect($data['requests'][0]['request_headers'])->not->toHaveKey('Authorization');
    expect($data['requests'][0]['response_headers'])->toHaveKey('X-Rate-Limit');
    expect($data['requests'][0]['response_headers'])->not->toHaveKey('Set-Cookie');
});

test('log collector masks sensitive context values', function () {
    $collector = new LogCollector;
    $collector->recordLog('error', 'Payment failed', [
        'order_id' => 42,
        'api_key' => 'sk_live_x',
        'user' => ['email' => 'a@b.c', 'password' => 'hunter2'],
        'client_secret' => 'cs_123',
    ]);

    $collector->collect(Request::create('/'), new Response('', 200));
    $logs = $collector->getData()['logs'];

    expect($logs[0]['context']['order_id'])->toBe(42);
    expect($logs[0]['context']['api_key'])->toBe('***');
    expect($logs[0]['context']['client_secret'])->toBe('***');
    expect($logs[0]['context']['user']['email'])->toBe('a@b.c');
    expect($logs[0]['context']['user']['password'])->toBe('***');
});
