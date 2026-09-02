<?php

use DevAubree\Profiler\Http\Controllers\ProfilerController;
use Illuminate\Support\Facades\Route;

Route::middleware('profiler.guard')
    ->prefix(config('profiler.path', '_profiler').'/api')
    ->name('profiler.api.')
    ->group(function () {
        Route::get('/profiles', [ProfilerController::class, 'index'])->name('profiles.index');
        Route::get('/profiles/{token}', [ProfilerController::class, 'show'])->name('profiles.show');
        Route::delete('/purge', [ProfilerController::class, 'purge'])->name('purge');
        Route::get('/toolbar/{token}', [ProfilerController::class, 'toolbar'])->name('toolbar');
    });
