<?php

namespace DevAubree\Profiler\Http\Controllers;

use DevAubree\Profiler\Contracts\ProfilerStorageInterface;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;

class ProfilerController extends Controller
{
    public function __construct(
        private readonly ProfilerStorageInterface $storage,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $criteria = array_filter([
            'ip' => $request->query('ip'),
            'url' => $request->query('url'),
            'method' => $request->query('method'),
            'status_code' => $request->query('status_code') ? (int) $request->query('status_code') : null,
            'status' => $request->query('status'),
            'start' => $request->query('start'),
            'end' => $request->query('end'),
            'search' => $request->query('search'),
        ], fn ($value) => $value !== null && $value !== '');

        $limit = min((int) $request->query('limit', 50), 200);

        return response()->json([
            'profiles' => $this->storage->find($criteria, $limit),
            'total' => $this->storage->count(),
        ]);
    }

    public function show(string $token): JsonResponse
    {
        $profile = $this->storage->read($token);

        if ($profile === null) {
            return response()->json(['error' => 'Profile not found'], 404);
        }

        return response()->json($profile);
    }

    public function purge(): JsonResponse
    {
        $this->storage->purge();

        return response()->json(['message' => 'All profiles purged']);
    }

    public function toolbar(string $token): JsonResponse
    {
        $profile = $this->storage->read($token);

        if ($profile === null) {
            return response()->json(['error' => 'Profile not found'], 404);
        }

        return response()->json([
            'token' => $profile->token,
            'method' => $profile->method,
            'url' => $profile->url,
            'status_code' => $profile->statusCode,
            'time' => $profile->time,
            'collectors' => $profile->getCollectors(),
        ]);
    }
}
