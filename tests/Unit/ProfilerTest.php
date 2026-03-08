<?php

use DevAubree\Profiler\Contracts\ProfilerStorageInterface;
use DevAubree\Profiler\DataCollector\DataCollector;
use DevAubree\Profiler\Profile;
use DevAubree\Profiler\Profiler;
use DevAubree\Profiler\Stopwatch\Stopwatch;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

function createMockCollector(string $name, array $data = []): DataCollector
{
    return new class($name, $data) extends DataCollector
    {
        public function __construct(
            private readonly string $collectorName,
            private readonly array $collectorData,
        ) {}

        public function getName(): string
        {
            return $this->collectorName;
        }

        public function collect(Request $request, Response $response): void
        {
            $this->data = $this->collectorData;
        }
    };
}

test('can add collectors', function () {
    $storage = Mockery::mock(ProfilerStorageInterface::class);
    $stopwatch = new Stopwatch();
    $profiler = new Profiler($storage, $stopwatch);

    $profiler->add(createMockCollector('test'));

    expect($profiler->getCollectors())->toHaveCount(1);
    expect($profiler->getCollectors())->toHaveKey('test');
});

test('collect gathers data from all collectors', function () {
    $storage = Mockery::mock(ProfilerStorageInterface::class);
    $storage->shouldReceive('write')->once()->andReturnTrue();

    $stopwatch = new Stopwatch();
    $profiler = new Profiler($storage, $stopwatch);

    $profiler->add(createMockCollector('time', ['duration_ms' => 100.0]));
    $profiler->add(createMockCollector('memory', ['peak' => 1024]));

    $request = Request::create('/test', 'GET');
    $request->headers->set('X-Debug-Token', 'test-token');
    $response = new Response('OK', 200);

    $profiler->collect($request, $response);
    $profiler->save();

    $profile = $profiler->getProfile();
    expect($profile)->not->toBeNull();
    expect($profile->hasCollector('time'))->toBeTrue();
    expect($profile->hasCollector('memory'))->toBeTrue();
    expect($profile->getCollector('time')['duration_ms'])->toBe(100.0);
});

test('save writes to storage', function () {
    $storage = Mockery::mock(ProfilerStorageInterface::class);
    $storage->shouldReceive('write')
        ->once()
        ->with(Mockery::type(Profile::class))
        ->andReturnTrue();

    $stopwatch = new Stopwatch();
    $profiler = new Profiler($storage, $stopwatch);

    $request = Request::create('/test');
    $request->headers->set('X-Debug-Token', 'my-token');
    $profiler->collect($request, new Response('OK'));
    $profiler->save();
});
