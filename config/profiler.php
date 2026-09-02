<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Profiler Enabled
    |--------------------------------------------------------------------------
    |
    | Enable or disable the profiler. When disabled, no data is collected
    | and no toolbar is injected. Defaults to APP_DEBUG.
    |
    */
    'enabled' => env('PROFILER_ENABLED', env('APP_DEBUG', false)),

    /*
    |--------------------------------------------------------------------------
    | Environments
    |--------------------------------------------------------------------------
    |
    | The profiler will only activate in these environments. This is a
    | safety net to prevent accidental activation in production.
    |
    */
    'environments' => ['local', 'testing'],

    /*
    |--------------------------------------------------------------------------
    | Forbidden Environments
    |--------------------------------------------------------------------------
    |
    | Kill-switch: even if the profiler is enabled, it never activates in
    | these environments. This is the last line of defence against leaking
    | profiles/routes on production hosts.
    |
    */
    'forbidden_environments' => ['production', 'staging'],

    /*
    |--------------------------------------------------------------------------
    | URL Path Prefix
    |--------------------------------------------------------------------------
    |
    | The URL prefix for the profiler routes (API + SPA).
    |
    */
    'path' => '_profiler',

    /*
    |--------------------------------------------------------------------------
    | Toolbar
    |--------------------------------------------------------------------------
    |
    | Configuration for the debug toolbar injected into HTML responses.
    |
    */
    'toolbar' => [
        'enabled' => true,
        'intercept_redirects' => false,
        'position' => 'bottom', // bottom or top
    ],

    /*
    |--------------------------------------------------------------------------
    | Storage
    |--------------------------------------------------------------------------
    |
    | Configuration for profile storage.
    |
    */
    'storage' => [
        'driver' => 'file',
        'path' => storage_path('profiler'),
        'max_profiles' => 200,
        'expiration' => 86400, // 24 hours in seconds
    ],

    /*
    |--------------------------------------------------------------------------
    | Collectors
    |--------------------------------------------------------------------------
    |
    | List of data collectors to enable. Each collector gathers specific
    | information about the request lifecycle.
    |
    */
    'collectors' => [
        'request' => true,
        'time' => true,
        'memory' => true,
        'query' => true,
        'log' => true,
        'route' => true,
        'event' => true,
        'exception' => true,
        'cache' => true,
        'mail' => true,
        'view' => true,
        'gate' => true,
        'http_client' => true,
    ],

    /*
    |--------------------------------------------------------------------------
    | Excluded Paths
    |--------------------------------------------------------------------------
    |
    | URL patterns that should not be profiled. The profiler path is
    | automatically excluded.
    |
    */
    'exclude_paths' => [
        'telescope*',
        'horizon*',
        '_debugbar*',
    ],

    /*
    |--------------------------------------------------------------------------
    | Query Collector Options
    |--------------------------------------------------------------------------
    */
    'query' => [
        'slow_threshold' => 100, // milliseconds
        'detect_duplicates' => true,
        'backtrace' => true,
        'backtrace_limit' => 10,
    ],

];
