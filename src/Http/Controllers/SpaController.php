<?php

namespace DevAubree\Profiler\Http\Controllers;

use Illuminate\Http\Response;
use Illuminate\Routing\Controller;

class SpaController extends Controller
{
    private const MIME_TYPES = [
        'js' => 'application/javascript',
        'css' => 'text/css',
        'svg' => 'image/svg+xml',
        'png' => 'image/png',
        'jpg' => 'image/jpeg',
        'ico' => 'image/x-icon',
        'woff' => 'font/woff',
        'woff2' => 'font/woff2',
        'ttf' => 'font/ttf',
        'json' => 'application/json',
        'map' => 'application/json',
    ];

    public function index(?string $any = null): Response
    {
        // Serve static assets from dist/ if the path matches a real file
        if ($any !== null) {
            $distDir = dirname(__DIR__, 3).'/resources/dist';
            $assetPath = $distDir.'/'.ltrim($any, '/');

            // Prevent directory traversal: the resolved path must live inside
            // the dist directory (with a directory boundary).
            $realDist = realpath($distDir);
            $realAsset = realpath($assetPath);

            if ($realDist !== false && $realAsset !== false && $this->isInside($realAsset, $realDist) && is_file($realAsset)) {
                $ext = strtolower(pathinfo($realAsset, PATHINFO_EXTENSION));
                $mime = self::MIME_TYPES[$ext] ?? 'application/octet-stream';

                return new Response(
                    file_get_contents($realAsset),
                    200,
                    [
                        'Content-Type' => $mime,
                        'X-Content-Type-Options' => 'nosniff',
                        'Cache-Control' => str_contains($any, 'assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
                    ]
                );
            }
        }

        // Serve the SPA index.html for all other paths
        $distPath = dirname(__DIR__, 3).'/resources/dist/index.html';

        if (! file_exists($distPath)) {
            return new Response(
                '<h1>Profiler SPA not built</h1><p>Run <code>cd vendor/devaubree/laravel-profiler && bun run build:ui</code></p>',
                500,
                ['Content-Type' => 'text/html']
            );
        }

        $html = file_get_contents($distPath);

        $basePath = '/'.trim(config('profiler.path', '_profiler'), '/').'/';
        $apiBase = $basePath.'api';

        $script = sprintf(
            '<script>window.__PROFILER_BASE__=%s;window.__PROFILER_API__=%s;</script>',
            json_encode($basePath),
            json_encode($apiBase)
        );

        $html = str_replace('<head>', '<head>'.$script, $html);

        return new Response($html, 200, [
            'Content-Type' => 'text/html',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /**
     * Ensure $path is strictly inside $root (with directory boundary).
     */
    private function isInside(string $path, string $root): bool
    {
        return str_starts_with($path, rtrim($root, '/'.DIRECTORY_SEPARATOR).DIRECTORY_SEPARATOR);
    }
}
