<?php

namespace DevAubree\Profiler\Toolbar;

use Illuminate\Http\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class ToolbarInjector
{
    public function inject(SymfonyResponse $response, string $token): void
    {
        $content = $response->getContent();

        if ($content === false || ! str_contains($content, '</body>')) {
            return;
        }

        $basePath = '/'.trim(config('profiler.path', '_profiler'), '/');
        $toolbarJs = $this->getToolbarScript();
        $apiUrl = $basePath.'/api/toolbar/'.$token;
        $profileUrl = $basePath.'/'.$token;

        $injection = <<<HTML

        <!-- Laravel Profiler Toolbar -->
        <script>
        (function() {
            window.__PROFILER_TOKEN__ = {{ token }};
            window.__PROFILER_API_URL__ = {{ apiUrl }};
            window.__PROFILER_URL__ = {{ profileUrl }};
            window.__PROFILER_BASE_PATH__ = {{ basePath }};
        })();
        </script>
        <script>{$toolbarJs}</script>
        <profiler-toolbar></profiler-toolbar>
        HTML;

        $injection = strtr($injection, [
            '{{ token }}' => json_encode($token),
            '{{ apiUrl }}' => json_encode($apiUrl),
            '{{ profileUrl }}' => json_encode($profileUrl),
            '{{ basePath }}' => json_encode($basePath),
        ]);

        $response->setContent(str_replace('</body>', $injection."\n</body>", $content));
    }

    public function canInject(SymfonyResponse $response): bool
    {
        if (! $response instanceof Response && ! method_exists($response, 'getContent')) {
            return false;
        }

        $contentType = $response->headers->get('Content-Type', '');

        if (! str_contains($contentType, 'text/html')) {
            return false;
        }

        if ($response->isRedirection()) {
            return false;
        }

        if ($response->headers->has('Content-Disposition')) {
            $disposition = $response->headers->get('Content-Disposition', '');
            if (str_contains($disposition, 'attachment')) {
                return false;
            }
        }

        $content = $response->getContent();

        return $content !== false && str_contains($content, '</body>');
    }

    private function getToolbarScript(): string
    {
        $path = dirname(__DIR__, 2).'/resources/toolbar/toolbar.js';

        if (! file_exists($path)) {
            return '/* Toolbar script not found */';
        }

        return file_get_contents($path);
    }
}
