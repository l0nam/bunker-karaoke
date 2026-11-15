"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChatIcon,
  PauseIcon,
  PlayIcon,
  SignOutIcon,
  StopIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { api } from "@/lib/api";
import { useQueue } from "@/hooks/useQueue";
import { notifyError, notifyInfo, notifySuccess } from "@/components/ui/toast";
import {
  AddEntryForm,
  type AddEntryInput,
} from "@/components/host/AddEntryForm";
import { QueueColumn } from "@/components/host/QueueColumn";
import { NowSinging } from "@/components/host/NowSinging";
import { DiscordExport } from "@/components/host/DiscordExport";
import { ConfirmDialog } from "@/components/host/ConfirmDialog";
import type { QueueEntry, QueueType } from "@/types/queue";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { ThemeToggle } from "../ThemeToggle";

export function QueuePanel() {
  const router = useRouter();
  const {
    singing,
    main,
    repeat,
    hasSungBefore,
    isActive,
    session,
    loading,
    error,
    refresh,
  } = useQueue();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"finish" | "clear" | null>(null);
  const [freshId, setFreshId] = useState<string | null>(null);

  // Подсветка только что добавленной записи гаснет сама.
  useEffect(() => {
    if (!freshId) return;
    const t = setTimeout(() => setFreshId(null), 3000);
    return () => clearTimeout(t);
  }, [freshId]);

  const run = useCallback(
    async (action: () => Promise<string | void>): Promise<boolean> => {
      setBusy(true);
      try {
        const message = await action();
        if (message) notifySuccess(message);
        await refresh();
        return true;
      } catch (e) {
        notifyError(e);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [refresh],
  );

  const startSession = useCallback(
    () =>
      run(async () => {
        await api("/api/queue", "PATCH", { action: "start-session" });
        return "Вечер начат, караоке в эфире";
      }),
    [run],
  );

  const finishSession = useCallback(
    () =>
      run(async () => {
        await api("/api/queue", "PATCH", { action: "finish-session" });
        return "Вечер завершён. История сохранена.";
      }),
    [run],
  );

  const toggleKaraoke = useCallback(
    () =>
      run(async () => {
        const nextIsActive = !isActive;
        await api("/api/queue", "PATCH", {
          action: "set-active",
          isActive: nextIsActive,
        });
        return nextIsActive ? "Караоке возобновлено" : "Караоке приостановлено";
      }),
    [isActive, run],
  );

  const addOne = useCallback(
    (input: AddEntryInput) =>
      run(async () => {
        const entry = await api<QueueEntry>("/api/queue", "POST", {
          nickname: input.nickname,
          discord_id: input.discord_id || null,
          song: input.song || null,
          song_artist: input.song_artist || null,
          song_url: input.song_url || null,
          song_cover: input.song_cover || null,
          song_genre: input.song_genre || null,
          song_source: input.song_source || null,
          song_album_id: input.song_album_id || null,
          song_youtube_id: input.song_youtube_id || null,
          queue_type: input.queue_type,
        });
        setFreshId(entry.id);
        return `Добавлен(а): ${input.nickname} · ${entry.queue_type === "repeat" ? "повторная" : "основная"} очередь`;
      }),
    [run],
  );

  const addMany = useCallback(
    (nicknames: string[]) =>
      run(async () => {
        const result = await api<{
          added: number;
          requested: number;
          skippedDuplicates: number;
          main: number;
          repeat: number;
        }>("/api/queue", "POST", { nicknames });
        const skipped = result.skippedDuplicates
          ? ` · повторов пропущено: ${result.skippedDuplicates}`
          : "";
        return `Добавлено: ${result.added} · основная: ${result.main} · повторная: ${result.repeat}${skipped}`;
      }),
    [run],
  );

  const next = useCallback(
    () =>
      run(async () => {
        const entry = await api<QueueEntry | null>("/api/queue", "PATCH", {
          action: "next",
        });
        if (!entry) {
          notifyInfo("Очередь закончилась");
          return;
        }
        return "Выступает: " + entry.nickname;
      }),
    [run],
  );

  const shift = useCallback(
    (id: string, direction: "up" | "down") =>
      run(() => api("/api/queue", "PATCH", { action: "shift", id, direction })),
    [run],
  );

  const move = useCallback(
    (id: string, to: QueueType) =>
      run(async () => {
        await api("/api/queue", "PATCH", { action: "move", id, to });
        return to === "repeat"
          ? "Перенесено в повторные"
          : "Перенесено в основную";
      }),
    [run],
  );

  const remove = useCallback(
    (id: string) =>
      run(async () => {
        await api("/api/queue", "PATCH", { action: "remove", id });
        return "Удалено из очереди";
      }),
    [run],
  );

  const clearAll = useCallback(
    () =>
      run(async () => {
        await api("/api/queue", "DELETE");
        return "Очередь очищена, история сохранена";
      }),
    [run],
  );

  async function logout() {
    try {
      await api("/api/host/logout", "POST");
      router.replace("/host");
      router.refresh();
    } catch (e) {
      notifyError(e, "Не удалось выйти");
    }
  }

  // Горячие клавиши: N / Т - следующий, A / Ф или "/" - фокус на поле ника.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (el?.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;

      const key = e.key.toLowerCase();

      if ((key === "n" || key === "т") && !e.repeat) {
        if (!busy && isActive && session) {
          e.preventDefault();
          next();
        }
        return;
      }

      if (key === "a" || key === "ф" || key === "/") {
        const input = document.getElementById("nickname-input");
        if (input) {
          e.preventDefault();
          input.focus();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [next, busy, isActive, session]);

  const upNext = main[0] ?? repeat[0] ?? null;
  const startedAt = session
    ? new Date(session.started_at).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div className="min-h-svh bg-background">
      {/* Верхняя панель: статус вечера и редкие действия */}
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="mx-auto flex w-full max-w-375 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="font-heading text-lg font-bold sm:text-xl">
              Панель ведущего
            </h1>
            <StatusPill hasSession={!!session} isActive={isActive} />
            {startedAt && (
              <span className="hidden text-sm tabular-nums text-muted-foreground sm:inline">
                с {startedAt}
              </span>
            )}
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Dialog>
              <DialogTrigger
                render={
                  <Button variant="outline" size="sm">
                    <ChatIcon weight="bold" />
                    Discord
                  </Button>
                }
              />
              <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="text-lg font-bold">
                    Сообщения для Discord
                  </DialogTitle>
                </DialogHeader>
                <DiscordExport main={main} repeat={repeat} singing={singing} />
              </DialogContent>
            </Dialog>

            {session && (
              <>
                <Button
                  onClick={toggleKaraoke}
                  disabled={busy || loading}
                  variant="outline"
                  size="sm"
                >
                  {isActive ? (
                    <PauseIcon weight="bold" />
                  ) : (
                    <PlayIcon weight="bold" />
                  )}
                  {isActive ? "Пауза" : "Продолжить"}
                </Button>

                <Button
                  onClick={() => setConfirm("finish")}
                  disabled={busy || loading}
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                >
                  <StopIcon weight="bold" />
                  Завершить вечер
                </Button>
              </>
            )}

            <span className="mx-1 hidden h-5 w-px bg-border sm:block" />

            <Button
              onClick={() => setConfirm("clear")}
              disabled={busy}
              variant="outline"
              size="sm"
              title="Очистить очередь"
              aria-label="Очистить очередь"
              className="px-2"
            >
              <TrashIcon weight="bold" />
            </Button>
            <ThemeToggle />
            <Button
              onClick={logout}
              variant="outline"
              size="sm"
              title="Выйти"
              aria-label="Выйти"
              className="px-2"
            >
              <SignOutIcon weight="bold" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-375 flex-col gap-4 px-4 py-4 sm:px-6">
        {error && (
          <div className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive ring-1 ring-destructive/30">
            {error}
          </div>
        )}

        <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(340px,420px)_minmax(0,1fr)] lg:items-start">
          {/* Слева рабочая зона: сцена и быстрый ввод, остаётся на виду при прокрутке */}
          {/* [&>*]:shrink-0 — карточки не сжимаются, при нехватке высоты прокручивается колонка */}
          <div className="flex flex-col gap-4 lg:sticky lg:top-10 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:overscroll-contain lg:px-1 lg:pb-1 *:shrink-0!">
            <NowSinging
              loading={loading}
              hasSession={!!session}
              isActive={isActive}
              singing={singing}
              upNext={upNext}
              busy={busy}
              onNext={next}
              onStart={startSession}
              onResume={toggleKaraoke}
            />

            <AddEntryForm
              hasSungBefore={hasSungBefore}
              onAdd={addOne}
              onBulkAdd={addMany}
              busy={busy}
            />
          </div>

          {/* Справа очереди рядом, чтобы видеть обе сразу */}
          <div className="grid min-w-0 gap-4 xl:grid-cols-2 xl:items-start">
            <QueueColumn
              title="Основная очередь"
              hint="Первые выступления, идут раньше повторных."
              emptyText="Пока никого. Введи ник слева и нажми Enter."
              items={main}
              busy={busy}
              moveTo="repeat"
              highlightFirst
              freshId={freshId}
              onShift={shift}
              onMove={move}
              onRemove={remove}
            />

            <QueueColumn
              title="Повторные"
              hint="Вызываются, когда основная очередь пуста."
              emptyText="Повторных участников нет."
              items={repeat}
              busy={busy}
              moveTo="main"
              highlightFirst={main.length === 0}
              freshId={freshId}
              onShift={shift}
              onMove={move}
              onRemove={remove}
            />
          </div>
        </div>
      </main>

      <ConfirmDialog
        open={confirm === "finish"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Завершить вечер?"
        description="Неисполненные записи сохранятся в архиве, текущая очередь будет очищена."
        confirmLabel="Завершить вечер"
        tone="destructive"
        busy={busy}
        onConfirm={finishSession}
      />

      <ConfirmDialog
        open={confirm === "clear"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Очистить очередь?"
        description={
          session
            ? "История исполненных песен сохранится, а оставшиеся записи этого вечера попадут в архив как неисполненные."
            : "Очередь ещё не привязана к вечеру, поэтому в архив она не попадёт."
        }
        confirmLabel="Очистить"
        tone="destructive"
        busy={busy}
        onConfirm={clearAll}
      />
    </div>
  );
}

function StatusPill({
  hasSession,
  isActive,
}: {
  hasSession: boolean;
  isActive: boolean;
}) {
  if (!hasSession) {
    return (
      <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
        Вечер не начат
      </span>
    );
  }

  if (!isActive) {
    return (
      <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
        Пауза
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
      <span className="size-1.5 rounded-full bg-primary motion-safe:animate-pulse" />
      В эфире
    </span>
  );
}
