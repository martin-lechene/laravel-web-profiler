<?php

use DevAubree\Profiler\Http\Controllers\SpaController;
use Illuminate\Support\Facades\Route;

Route::middleware('profiler.guard')->group(function () {
    Route::get(config('profiler.path', '_profiler').'/{any?}', [SpaController::class, 'index'])
        ->where('any', '.*')
        ->name('profiler.spa');
});
