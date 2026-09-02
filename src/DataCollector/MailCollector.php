<?php

namespace DevAubree\Profiler\DataCollector;

use DevAubree\Profiler\Contracts\DataCollectorInterface;
use DevAubree\Profiler\Contracts\PanelAwareInterface;
use DevAubree\Profiler\Contracts\ToolbarAwareInterface;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class MailCollector extends DataCollector implements DataCollectorInterface, PanelAwareInterface, ToolbarAwareInterface
{
    private array $messages = [];

    public function getName(): string
    {
        return 'mail';
    }

    public function recordMessage(array $message): void
    {
        $this->messages[] = [
            'to' => $message['to'] ?? [],
            'from' => $message['from'] ?? [],
            'cc' => $message['cc'] ?? [],
            'bcc' => $message['bcc'] ?? [],
            'subject' => $message['subject'] ?? '',
            'body' => isset($message['body']) ? mb_substr($message['body'], 0, 500) : null,
            'attachments' => $message['attachments'] ?? [],
        ];
    }

    public function collect(Request $request, Response $response): void
    {
        $this->data = [
            'messages' => $this->messages,
            'total_count' => count($this->messages),
        ];
    }

    public function getToolbarData(): array
    {
        return [
            'total_count' => $this->data['total_count'] ?? 0,
        ];
    }

    public function getPanelData(): array
    {
        return $this->data;
    }

    public function reset(): void
    {
        parent::reset();
        $this->messages = [];
    }
}
