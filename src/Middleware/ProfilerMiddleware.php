<?php

declare(strict_types=1);

namespace DevAubree\Profiler\Middleware;

use Closure;
use DevAubree\Profiler\Profiler;
use DevAubree\Profiler\Toolbar\ToolbarInjector;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

final class ProfilerMiddleware
{
    public function __construct(
        private readonly Profiler $profiler,
        private readonly ToolbarInjector $toolbarInjector,
    ) {}

    public function handle(Request $request, Closure $next): SymfonyResponse
    {
        if (! $this->isEnabled()) {
            return $next($request);
        }

        if ($this->isProfilerPath($request) || $this->isExcludedPath($request)) {
            return $next($request);
        }

        $token = bin2hex(random_bytes(16));
        $request->headers->set('X-Debug-Token', $token);

        $this->profiler->getStopwatch()->start('app', 'section');

        /** @var SymfonyResponse $response */
        $response = $next($request);

        $response->headers->set('X-Debug-Token', $token);
        $response->headers->set(
            'X-Debug-Token-Link',
            url(config('profiler.path', '_profiler') . '/' . $token)
        );

        if (
            config('profiler.toolbar.enabled', true)
            && $this->toolbarInjector->canInject($response)
            && ! $this->isBinaryResponse($response)
        ) {
            $this->toolbarInjector->inject($response, $token);
        }

        return $response;
    }

    public function terminate(Request $request, SymfonyResponse $response): void
    {
        if (! $this->isEnabled()) {
            return;
        }

        if ($this->isProfilerPath($request) || $this->isExcludedPath($request)) {
            return;
        }

        try {
            $this->profiler->getStopwatch()->stop('app');
        } catch (\RuntimeException) {
            // Event was not started, ignore
        }

        // Wrap SymfonyResponse in Illuminate Response if needed
        $illuminateResponse = $response instanceof Response
            ? $response
            : new Response($response->getContent() ?: '', $response->getStatusCode(), $response->headers->all());

        $this->profiler->collect($request, $illuminateResponse);
        $this->profiler->save();
    }

    private function isEnabled(): bool
    {
        return (bool) config('profiler.enabled', false);
    }

    private function isProfilerPath(Request $request): bool
    {
        $path = config('profiler.path', '_profiler');

        return str_starts_with($request->path(), $path);
    }

    private function isExcludedPath(Request $request): bool
    {
        $excludedPaths = config('profiler.exclude_paths', []);

        foreach ($excludedPaths as $pattern) {
            if (fnmatch($pattern, $request->path())) {
                return true;
            }
        }

        return false;
    }

    private function isHtmlResponse(SymfonyResponse $response): bool
    {
        $contentType = $response->headers->get('Content-Type', '');

        return str_contains($contentType, 'text/html');
    }

    private function isBinaryResponse(SymfonyResponse $response): bool
    {
        $contentType = $response->headers->get('Content-Type', '');
        $binaryTypes = [
            'image/',
            'video/',
            'audio/',
            'application/octet-stream',
            'application/pdf',
            'application/zip',
        ];

        foreach ($binaryTypes as $type) {
            if (str_starts_with($contentType, $type)) {
                return true;
            }
        }

        return false;
    }
}
