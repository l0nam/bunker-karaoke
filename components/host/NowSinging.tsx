"use client";

import {
  MicrophoneStageIcon,
  MusicNotesSimpleIcon,
  PlayIcon,
  SkipForwardIcon,
} from "@phosphor-icons/react";
import { songLabel } from "@/lib/song";
import type { QueueEntry } from "@/types/queue";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { Button } from "../ui/button";
import { Kbd } from "../ui/kbd";
import { TrackCover } from "../TrackCover";

interface Props {
  loading: boolean;
  hasSession: boolean;
  isActive: boolean;
  singing: QueueEntry | null;
  upNext: QueueEntry | null;
  busy: boolean;
  onNext: () => void;
  onStart: () => void;
  onResume: () => void;
}

/** Сцена: кто поёт сейчас, кто следующий, и одна главная кнопка. */
export function NowSinging({
  loading,
  hasSession,
  isActive,
  singing,
  upNext,
  busy,
  onNext,
  onStart,
  onResume,
}: Props) {
  const live = hasSession && isActive && !!singing;
  const upNextSong = upNext ? songLabel(upNext) : "";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <MicrophoneStageIcon className="size-4" weight="bold" />
          Сейчас поёт
        </CardTitle>
      </CardHeader>

      <CardContent>
        <div className="flex min-h-16">
          {loading ? (
            <div className="h-14 w-full animate-pulse rounded-md bg-muted" />
          ) : !hasSession ? (
            <p className="text-lg text-muted-foreground">
              Вечер ещё не начат. Очередь можно готовить заранее.
            </p>
          ) : !isActive ? (
            <p className="text-lg text-muted-foreground">Караоке на паузе</p>
          ) : singing ? (
            <div className="flex min-w-0 items-center gap-4">
              {singing.song_cover && (
                <TrackCover
                  src={singing.song_cover}
                  title={singing.song}
                  artist={singing.song_artist}
                  size="sm"
                />
              )}
              <div className="min-w-0">
                <p className="truncate font-heading text-3xl font-bold leading-tight">
                  {singing.nickname}
                </p>
                {songLabel(singing) && (
                  <p className="mt-1 flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
                    <MusicNotesSimpleIcon
                      className="size-4 shrink-0"
                      weight="bold"
                    />
                    <span className="truncate">{songLabel(singing)}</span>
                  </p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-lg text-muted-foreground">
              Сейчас никто не поёт
            </p>
          )}
        </div>

        {!loading && (
          <div className="mt-4 flex items-baseline gap-2 text-sm">
            <span className="shrink-0 text-muted-foreground">Дальше</span>
            {upNext ? (
              <span className="min-w-0 truncate font-medium">
                {upNext.nickname}
                {upNextSong && (
                  <span className="font-normal text-muted-foreground">
                    {" "}
                    · {upNextSong}
                  </span>
                )}
              </span>
            ) : (
              <span className="text-muted-foreground/80 italic">
                очередь пуста
              </span>
            )}
          </div>
        )}
      </CardContent>

      <CardFooter>
        {!hasSession ? (
          <Button
            className="w-full"
            size="lg"
            variant="white"
            onClick={onStart}
            disabled={busy || loading}
          >
            <MicrophoneStageIcon weight="bold" /> Начать вечер
          </Button>
        ) : !isActive ? (
          <Button
            className="w-full"
            size="lg"
            variant="white"
            onClick={onResume}
            disabled={busy || loading}
          >
            <PlayIcon weight="bold" /> Возобновить караоке
          </Button>
        ) : (
          <Button
            className="w-full"
            size="lg"
            variant="white"
            onClick={onNext}
            disabled={busy || loading}
          >
            <SkipForwardIcon weight="bold" /> Следующий <Kbd>N</Kbd>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
