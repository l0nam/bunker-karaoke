"use client";

import { useState } from "react";
import { buildQueueMessages } from "@/lib/discord";
import { notifyError, notifySuccess } from "@/components/ui/toast";
import type { QueueEntry } from "@/types/queue";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { Button } from "../ui/button";

interface Props {
  main: QueueEntry[];
  repeat: QueueEntry[];
  singing: QueueEntry | null;
}

/** Содержимое диалога «Discord»: готовые сообщения с пингами и кнопкой копирования. */
export function DiscordExport({ main, repeat, singing }: Props) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const messages = buildQueueMessages(main, repeat, singing);

  async function copy(text: string, index: number) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      notifySuccess("Скопировано", "Вставляй в чат Discord");
      setTimeout(() => setCopiedIndex((c) => (c === index ? null : c)), 2000);
    } catch (e) {
      notifyError(e, "Не удалось скопировать");
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Текст уже с пингами, если указан Discord ID. Длинная очередь
        разбивается на несколько сообщений.
      </p>

      {messages.map((message, i) => (
        <article
          key={i}
          className="overflow-hidden rounded-lg bg-background ring-1 ring-foreground/15"
        >
          <header className="flex items-center justify-between gap-3 border-b px-3 py-2 text-xs text-muted-foreground">
            <span className="tabular-nums">
              Сообщение {i + 1} из {messages.length} · {message.length}/2000
            </span>
            <Button
              onClick={() => copy(message, i)}
              variant="secondary"
              size="sm"
            >
              {copiedIndex === i ? (
                <CheckIcon weight="bold" />
              ) : (
                <CopyIcon weight="bold" />
              )}
              {copiedIndex === i ? "Скопировано" : "Скопировать"}
            </Button>
          </header>
          <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap wrap-break-word p-3 font-sans text-sm leading-relaxed">
            {message}
          </pre>
        </article>
      ))}
    </div>
  );
}
