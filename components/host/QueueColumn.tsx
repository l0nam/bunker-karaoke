"use client";

import { useEffect, useRef } from "react";
import type { QueueEntry, QueueType } from "@/types/queue";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ArrowsLeftRightIcon,
  MusicNotesSimpleIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { songLabel } from "@/lib/song";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { TrackCover } from "../TrackCover";

interface Props {
  title: string;
  hint: string;
  emptyText: string;
  items: QueueEntry[];
  busy: boolean;
  moveTo: QueueType;
  /** Первая запись этой очереди будет следующей на сцене. */
  highlightFirst?: boolean;
  /** Только что добавленная запись: подсвечивается и прокручивается в зону видимости. */
  freshId?: string | null;
  onShift: (id: string, direction: "up" | "down") => void;
  onMove: (id: string, to: QueueType) => void;
  onRemove: (id: string) => void;
}

export function QueueColumn({
  title,
  hint,
  emptyText,
  items,
  busy,
  moveTo,
  highlightFirst = false,
  freshId = null,
  onShift,
  onMove,
  onRemove,
}: Props) {
  const moveLabel =
    moveTo === "repeat" ? "В повторные" : "В основную";
  const listRef = useRef<HTMLOListElement>(null);

  // Новая запись может оказаться ниже видимой области: подтягиваем её.
  useEffect(() => {
    if (!freshId) return;
    const row = listRef.current?.querySelector<HTMLElement>(
      `[data-entry-id="${CSS.escape(freshId)}"]`,
    );
    if (!row) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }, [freshId, items.length]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardAction className="grid h-7 min-w-7 place-items-center rounded-md bg-muted px-2 text-sm font-medium tabular-nums">
          {items.length}
        </CardAction>
        <CardDescription>{hint}</CardDescription>
      </CardHeader>

      <CardContent>
        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
            {emptyText}
          </p>
        ) : (
          <ol ref={listRef} className="-mx-1 flex flex-col gap-0.5">
            {items.map((entry, index) => {
              const isNext = highlightFirst && index === 0;
              const isFresh = entry.id === freshId;
              const song = songLabel(entry);

              return (
                <li
                  key={entry.id}
                  data-entry-id={entry.id}
                  className={`group flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors duration-700 ${
                    isFresh
                      ? "bg-primary/20 ring-1 ring-primary/50"
                      : isNext
                        ? "bg-primary/10 ring-1 ring-primary/30"
                        : "hover:bg-muted/60"
                  }`}
                >
                  <span className="w-5 shrink-0 text-center text-sm tabular-nums text-muted-foreground">
                    {index + 1}
                  </span>

                  {entry.song_cover ? (
                    <TrackCover
                      src={entry.song_cover}
                      title={entry.song}
                      artist={entry.song_artist}
                      className="size-9! shrink-0 rounded-md!"
                    />
                  ) : (
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                      <MusicNotesSimpleIcon className="size-4" weight="bold" />
                    </span>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium">
                        {entry.nickname}
                      </span>
                      {isNext && (
                        <span className="shrink-0 text-xs font-medium text-primary">
                          следующий
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {song || "Песня не указана"}
                    </p>
                  </div>

                  {/* Кнопки видны при наведении, фокусе и всегда на тач-экранах */}
                  <div className="flex shrink-0 items-center opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
                    <IconButton
                      label="Выше"
                      disabled={busy || index === 0}
                      onClick={() => onShift(entry.id, "up")}
                    >
                      <ArrowUpIcon />
                    </IconButton>
                    <IconButton
                      label="Ниже"
                      disabled={busy || index === items.length - 1}
                      onClick={() => onShift(entry.id, "down")}
                    >
                      <ArrowDownIcon />
                    </IconButton>
                    <IconButton
                      label={moveLabel}
                      disabled={busy}
                      onClick={() => onMove(entry.id, moveTo)}
                    >
                      <ArrowsLeftRightIcon />
                    </IconButton>
                    <IconButton
                      label="Удалить"
                      disabled={busy}
                      tone="danger"
                      onClick={() => onRemove(entry.id)}
                    >
                      <TrashIcon />
                    </IconButton>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  tone,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: "danger";
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-md p-1.5 transition outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95 disabled:pointer-events-none disabled:opacity-30 ${
        tone === "danger"
          ? "text-destructive hover:bg-destructive/10"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}
