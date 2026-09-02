<?php

declare(strict_types=1);

namespace DevAubree\Profiler;

use DevAubree\Profiler\Console\PurgeCommand;
use DevAubree\Profiler\Console\StatusCommand;
use DevAubree\Profiler\Contracts\ProfilerStorageInterface;
use DevAubree\Profiler\DataCollector\CacheCollector;
use DevAubree\Profiler\DataCollector\EventCollector;
use DevAubree\Profiler\DataCollector\ExceptionCollector;
use DevAubree\Profiler\DataCollector\GateCollector;
use DevAubree\Profiler\DataCollector\HttpClientCollector;
use DevAubree\Profiler\DataCollector\LogCollector;
use DevAubree\Profiler\DataCollector\MailCollector;
use DevAubree\Profiler\DataCollector\MemoryCollector;
use DevAubree\Profiler\DataCollector\QueryCollector;
use DevAubree\Profiler\DataCollector\RequestCollector;
use DevAubree\Profiler\DataCollector\RouteCollector;
use DevAubree\Profiler\DataCollector\TimeCollector;
use DevAubree\Profiler\DataCollector\ViewCollector;
use DevAubree\Profiler\Http\Middleware\ProfilerGuard;
use DevAubree\Profiler\Middleware\ProfilerMiddleware;
use DevAubree\Profiler\Stopwatch\Stopwatch;
use DevAubree\Profiler\Storage\FileProfilerStorage;
use DevAubree\Profiler\Toolbar\ToolbarInjector;
use Illuminate\Cache\Events\CacheHit;
use Illuminate\Cache\Events\CacheMissed;
use Illuminate\Cache\Events\KeyForgotten;
use Illuminate\Cache\Events\KeyWritten;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Foundation\Http\Events\RequestHandled;
use Illuminate\Http\Client\Events\ResponseReceived;
use Illuminate\Log\Events\MessageLogged;
use Illuminate\Mail\Events\MessageSending;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\View;
use Illuminate\Support\ServiceProvider;

class ProfilerServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/../config/profiler.php', 'profiler');

        // Container bindings are always registered so the profiler can be
        // enabled through runtime config after registration (tests, dynamic
        // hosts). Only the *activation* (routes, middleware, listeners) is
        // gated in boot() below and by the route guard.
        $this->app->singleton(Stopwatch::class);

        $this->app->singleton(ProfilerStorageInterface::class, function ($app) {
            return new FileProfilerStorage(
                config('profiler.storage.path', storage_path('profiler')),
                config('profiler.storage', []),
            );
        });

        $this->app->singleton(ToolbarInjector::class);

        $this->registerCollectors();

        $this->app->singleton(Profiler::class, function ($app) {
            $profiler = new Profiler(
                $app->make(ProfilerStorageInterface::class),
                $app->make(Stopwatch::class),
            );

            $collectorMap = $this->getCollectorMap();

            foreach ($collectorMap as $key => $class) {
                if (config("profiler.collectors.{$key}", true) && $app->bound($class)) {
                    $profiler->add($app->make($class));
                }
            }

            return $profiler;
        });
    }

    public function boot(): void
    {
        $this->publishes([
            __DIR__.'/../config/profiler.php' => config_path('profiler.php'),
        ], 'profiler-config');

        $this->registerRouteGuard();

        if (! $this->isEnabled()) {
            return;
        }

        $this->registerRoutes();
        $this->registerMiddleware();
        $this->registerListeners();
        $this->registerCommands();
    }

    /**
     * Register the route middleware used to hard-gate profiler endpoints.
     * Even if a host flips 'profiler.enabled' on in a forbidden environment,
     * the SPA/API routes answer with 404.
     */
    private function registerRouteGuard(): void
    {
        $this->app['router']->aliasMiddleware('profiler.guard', ProfilerGuard::class);
    }

    private function isEnabled(): bool
    {
        if (! config('profiler.enabled', false)) {
            return false;
        }

        $environment = $this->app->environment();

        // Explicit kill-switch for dangerous environments.
        if (in_array($environment, config('profiler.forbidden_environments', ['production']), true)) {
            return false;
        }

        $environments = config('profiler.environments', ['local', 'testing']);

        return in_array($environment, $environments, true);
    }

    private function registerCollectors(): void
    {
        $stopwatch = fn () => $this->app->make(Stopwatch::class);

        $this->app->singleton(RequestCollector::class);
        $this->app->singleton(TimeCollector::class, fn () => new TimeCollector($stopwatch()));
        $this->app->singleton(MemoryCollector::class);
        $this->app->singleton(QueryCollector::class, fn () => new QueryCollector(config('profiler.query', [])));
        $this->app->singleton(LogCollector::class);
        $this->app->singleton(RouteCollector::class);
        $this->app->singleton(EventCollector::class);
        $this->app->singleton(ExceptionCollector::class);
        $this->app->singleton(CacheCollector::class);
        $this->app->singleton(MailCollector::class);
        $this->app->singleton(ViewCollector::class);
        $this->app->singleton(GateCollector::class);
        $this->app->singleton(HttpClientCollector::class);
    }

    private function registerRoutes(): void
    {
        $this->loadRoutesFrom(__DIR__.'/../routes/api.php');
        $this->loadRoutesFrom(__DIR__.'/../routes/web.php');
    }

    private function registerMiddleware(): void
    {
        /** @var Kernel $kernel */
        $kernel = $this->app->make(Kernel::class);

        if (method_exists($kernel, 'pushMiddleware')) {
            $kernel->pushMiddleware(ProfilerMiddleware::class);
        }
    }

    private function registerListeners(): void
    {
        // Query listener
        if (config('profiler.collectors.query', true)) {
            $this->app['events']->listen(QueryExecuted::class, function (QueryExecuted $event) {
                $backtrace = config('profiler.query.backtrace', true)
                    ? debug_backtrace(DEBUG_BACKTRACE_IGNORE_ARGS, config('profiler.query.backtrace_limit', 10) + 10)
                    : null;

                $this->app->make(QueryCollector::class)->recordQuery(
                    $event->sql,
                    $event->bindings,
                    $event->time,
                    $event->connectionName,
                    $backtrace,
                );
            });
        }

        // Log listener
        if (config('profiler.collectors.log', true)) {
            $this->app['events']->listen(MessageLogged::class, function (MessageLogged $event) {
                $this->app->make(LogCollector::class)->recordLog(
                    $event->level,
                    $event->message,
                    $event->context ?? [],
                );
            });
        }

        // Event listener
        if (config('profiler.collectors.event', true)) {
            Event::listen('*', function (string $eventName, array $data) {
                // Skip profiler internal events
                if (str_starts_with($eventName, 'DevAubree\\Profiler\\')) {
                    return;
                }

                $listenerCount = count(Event::getListeners($eventName));
                $this->app->make(EventCollector::class)->recordEvent($eventName, $listenerCount);
            });
        }

        // Cache listeners
        if (config('profiler.collectors.cache', true)) {
            $this->app['events']->listen(CacheHit::class, function (CacheHit $event) {
                $this->app->make(CacheCollector::class)->recordHit($event->key, $event->storeName ?? null);
            });

            $this->app['events']->listen(CacheMissed::class, function (CacheMissed $event) {
                $this->app->make(CacheCollector::class)->recordMiss($event->key, $event->storeName ?? null);
            });

            $this->app['events']->listen(KeyWritten::class, function (KeyWritten $event) {
                $this->app->make(CacheCollector::class)->recordWrite($event->key, $event->storeName ?? null);
            });

            $this->app['events']->listen(KeyForgotten::class, function (KeyForgotten $event) {
                $this->app->make(CacheCollector::class)->recordDelete($event->key, $event->storeName ?? null);
            });
        }

        // Mail listeners
        if (config('profiler.collectors.mail', true)) {
            $this->app['events']->listen(MessageSending::class, function (MessageSending $event) {
                $message = $event->message;
                $this->app->make(MailCollector::class)->recordMessage([
                    'to' => array_keys($message->getTo() ?? []),
                    'from' => array_keys($message->getFrom() ?? []),
                    'subject' => $message->getSubject(),
                ]);
            });
        }

        // View listener
        if (config('profiler.collectors.view', true)) {
            View::composer('*', function ($view) {
                $this->app->make(ViewCollector::class)->recordView(
                    $view->name(),
                    $view->getPath() ?? '',
                    array_keys($view->getData()),
                );
            });
        }

        // Gate listener
        if (config('profiler.collectors.gate', true)) {
            Gate::after(function ($user, $ability, $result, $arguments = []) {
                $this->app->make(GateCollector::class)->recordCheck(
                    $ability,
                    (bool) $result,
                    $user ? get_class($user).':'.($user->getKey() ?? '?') : null,
                    $arguments ?? [],
                );
            });
        }

        // HTTP Client listener
        if (config('profiler.collectors.http_client', true)) {
            $this->app['events']->listen(ResponseReceived::class, function (ResponseReceived $event) {
                $request = $event->request;
                $response = $event->response;

                $this->app->make(HttpClientCollector::class)->recordRequest(
                    $request->method(),
                    $request->url(),
                    $response->status(),
                    $response->transferStats?->getTransferTime() * 1000 ?? 0,
                    $request->headers(),
                    $response->headers(),
                );
            });
        }

        // Exception listener
        if (config('profiler.collectors.exception', true)) {
            $this->app['events']->listen(RequestHandled::class, function (RequestHandled $event) {
                $exception = $event->response->exception ?? null;
                if ($exception instanceof \Throwable) {
                    $this->app->make(ExceptionCollector::class)->recordException($exception);
                }
            });
        }
    }

    private function registerCommands(): void
    {
        if ($this->app->runningInConsole()) {
            $this->commands([
                PurgeCommand::class,
                StatusCommand::class,
            ]);
        }
    }

    /** @return array<string, class-string> */
    private function getCollectorMap(): array
    {
        return [
            'request' => RequestCollector::class,
            'time' => TimeCollector::class,
            'memory' => MemoryCollector::class,
            'query' => QueryCollector::class,
            'log' => LogCollector::class,
            'route' => RouteCollector::class,
            'event' => EventCollector::class,
            'exception' => ExceptionCollector::class,
            'cache' => CacheCollector::class,
            'mail' => MailCollector::class,
            'view' => ViewCollector::class,
            'gate' => GateCollector::class,
            'http_client' => HttpClientCollector::class,
        ];
    }
}
