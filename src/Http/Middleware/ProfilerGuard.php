<?php

declare(strict_types=1);

namespace DevAubree\Profiler\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Hard gate for the profiler SPA/API routes.
 *
 * The endpoints only ever answer inside allowed environments while the
 * profiler is enabled; anywhere else they return 404 so a misconfigured
 * host never leaks profiles.
 */
final class ProfilerGuard
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($this->isEnabled()) {
            return $next($request);
        }

        abort(404);
    }

    private function isEnabled(): bool
    {
        if (! config('profiler.enabled', false)) {
            return false;
        }

        $environment = app()->environment();

        if (in_array($environment, config('profiler.forbidden_environments', ['production']), true)) {
            return false;
        }

        $environments = config('profiler.environments', ['local', 'testing']);

        return in_array($environment, $environments, true);
    }
}
