"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  CaretDownIcon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
} from "@phosphor-icons/react";
import { notifyError } from "@/components/ui/toast";
import { parseYouTubeVideoId, youtubeSearchUrl } from "@/lib/youtube";
import { SongAutocomplete } from "@/components/host/SongAutocomplete";
import type { QueueChoice, QueueType, Track } from "@/types/queue";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Button, buttonVariants } from "../ui/button";
import { Kbd } from "../ui/kbd";
import { Field, FieldContent, FieldLabel } from "../ui/field";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";
import { ParticipantAutocomplete } from "./ParticipantAutocomplete";
import { cn } from "cn";

type Choice = "auto" | QueueType;
type Mode = "single" | "bulk";

export interface AddEntryInput {
  nickname: string;
  discord_id: string;
  song: string;
  song_artist: string;
  song_url: string;
  song_cover: string;
  song_genre: string;
  song_source: Track["source"] | "";
  song_album_id: string;
  song_youtube_id: string;
  queue_type: QueueChoice;
}

interface Props {
  hasSungBefore: (nickname: string) => boolean;
  onAdd: (input: AddEntryInput) => Promise<boolean>;
  onBulkAdd: (nicknames: string[]) => Promise<boolean>;
  busy: boolean;
}

const DISCORD_ID = /^\d{15,25}$/;

export function AddEntryForm({ hasSungBefore, onAdd, onBulkAdd, busy }: Props) {
  const nicknameRef = useRef<HTMLInputElement>(null);
  const songRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<Mode>("single");
  const [nickname, setNickname] = useState("");
  const [discordId, setDiscordId] = useState("");
  const [song, setSong] = useState("");
  const [track, setTrack] = useState<Track | null>(null);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [choice, setChoice] = useState<Choice>("auto");
  const [extrasOpen, setExtrasOpen] = useState(false);
  const [bulk, setBulk] = useState("");

  const trimmed = nickname.trim();
  const id = discordId.trim();
  const url = youtubeUrl.trim();
  const youtubeVideoId = parseYouTubeVideoId(youtubeUrl);

  const discordInvalid = id !== "" && !DISCORD_ID.test(id);
  const youtubeInvalid = url !== "" && !youtubeVideoId;
  const extrasCount = (id ? 1 : 0) + (url ? 1 : 0);
  const showExtras = extrasOpen || discordInvalid || youtubeInvalid;

  const youtubeSearchTerm = [
    track?.artist,
    track?.title ?? song.trim(),
    "караоке",
  ]
    .filter(Boolean)
    .join(" ");
  const suggestRepeat = trimmed !== "" && hasSungBefore(trimmed);

  const bulkNames = bulk
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  function focusSong() {
    requestAnimationFrame(() => songRef.current?.focus());
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!trimmed || busy) return;

    if (discordInvalid) {
      setExtrasOpen(true);
      notifyError(new Error("Discord ID: число из 15-25 цифр"), "Проверь ID");
      return;
    }

    if (youtubeInvalid) {
      setExtrasOpen(true);
      notifyError(
        new Error("Вставь ссылку на обычное видео YouTube"),
        "Неверная ссылка",
      );
      return;
    }

    const ok = await onAdd({
      nickname: trimmed,
      discord_id: id,
      song: track ? track.title : song.trim(),
      song_artist: track?.artist ?? "",
      song_url: track?.url ?? "",
      song_cover: track?.cover ?? "",
      song_genre: track?.genre ?? "",
      song_source: track?.source ?? "",
      song_album_id: track?.albumId ?? "",
      song_youtube_id: youtubeVideoId ?? "",
      queue_type: choice,
    });

    if (ok) {
      setNickname("");
      setDiscordId("");
      setSong("");
      setTrack(null);
      setYoutubeUrl("");
      setExtrasOpen(false);
    }
    nicknameRef.current?.focus();
  }

  async function submitBulk(e?: React.SyntheticEvent) {
    e?.preventDefault();
    if (bulkNames.length === 0 || busy) return;

    const ok = await onBulkAdd(bulkNames);
    if (ok) setBulk("");
  }

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <CardTitle>Добавить в очередь</CardTitle>

        <CardAction>
          <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
            <TabsList>
              <TabsTrigger value="single">Один</TabsTrigger>
              <TabsTrigger value="bulk">Списком</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardAction>
      </CardHeader>

      <CardContent>
        {mode === "single" ? (
          <form onSubmit={submit} className="space-y-4">
            {/* 1. Кто */}
            <Field className="gap-2">
              <div className="flex items-center justify-between gap-2">
                <FieldLabel
                  htmlFor="nickname-input"
                  className="inline-flex gap-1"
                >
                  Ник <span className="text-destructive">*</span>
                </FieldLabel>

                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  фокус <Kbd>A</Kbd>
                </span>
              </div>

              <FieldContent>
                <ParticipantAutocomplete
                  value={nickname}
                  onValueChange={setNickname}
                  onDiscordIdChange={setDiscordId}
                  onPick={focusSong}
                  hasSungBefore={hasSungBefore}
                  inputRef={nicknameRef}
                />
              </FieldContent>
            </Field>

            {/* 2. Что поёт */}
            <Field className="gap-2">
              <FieldLabel htmlFor="song-input">Песня</FieldLabel>

              <FieldContent>
                <SongAutocomplete
                  value={song}
                  onValueChange={setSong}
                  track={track}
                  onTrackChange={setTrack}
                  inputRef={songRef}
                />
              </FieldContent>
            </Field>

            {/* 3. Куда: обычно «Авто», поэтому компактно */}
            <Field className="gap-2">
              <div className="flex items-center justify-between gap-2">
                <FieldLabel>Очередь</FieldLabel>
                {choice === "auto" && trimmed && (
                  <span className="text-xs text-muted-foreground">
                    {suggestRepeat
                      ? "уже пел(а), уйдёт в повторные"
                      : "новый участник, уйдёт в основную"}
                  </span>
                )}
              </div>

              <FieldContent>
                <Tabs
                  value={choice}
                  onValueChange={(value) => setChoice(value as Choice)}
                  className="w-full"
                >
                  <TabsList className="w-full">
                    <TabsTrigger value="auto">Авто</TabsTrigger>
                    <TabsTrigger value="main">Основная</TabsTrigger>
                    <TabsTrigger value="repeat">Повторная</TabsTrigger>
                  </TabsList>
                </Tabs>
              </FieldContent>
            </Field>

            {/* 4. Редко нужное спрятано */}
            <div className="-mt-1">
              <Button
                type="button"
                className="w-full text-muted-foreground hover:text-foreground"
                variant="ghost"
                size="sm"
                onClick={() => setExtrasOpen((v) => !v)}
              >
                <CaretDownIcon
                  weight="bold"
                  className={cn(
                    "size-3.5 transition-transform",
                    showExtras ? "rotate-180" : "",
                  )}
                />
                Видео для караоке и Discord ID
              </Button>

              {showExtras && (
                <div className="mt-3 space-y-4">
                  <Field className="gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <FieldLabel htmlFor="youtube-video-url">
                        Ссылка на YouTube
                      </FieldLabel>

                      {youtubeSearchTerm.trim() && (
                        <Link
                          href={youtubeSearchUrl(youtubeSearchTerm)}
                          target="_blank"
                          rel="noopener noreferrer"
                          prefetch={false}
                          className={cn(
                            buttonVariants({ variant: "link", size: "xs" }),
                          )}
                        >
                          Найти караоке
                        </Link>
                      )}
                    </div>
                    <FieldContent>
                      <Input
                        id="youtube-video-url"
                        value={youtubeUrl}
                        onChange={(event) => setYoutubeUrl(event.target.value)}
                        placeholder="https://youtu.be/..."
                        autoComplete="off"
                        aria-invalid={youtubeInvalid}
                      />
                    </FieldContent>
                    {youtubeInvalid ? (
                      <p className="text-xs text-destructive">
                        Не удалось распознать ссылку на видео.
                      </p>
                    ) : url ? (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400">
                        Ссылка распознана, видео запустится на сайте.
                      </p>
                    ) : null}
                  </Field>

                  <Field className="min-w-0 gap-2">
                    <FieldLabel htmlFor="discord-id-input">
                      Discord ID
                    </FieldLabel>
                    <FieldContent>
                      <Input
                        id="discord-id-input"
                        value={discordId}
                        onChange={(e) => setDiscordId(e.target.value)}
                        placeholder="Подставляется сам, если участник уже был"
                        inputMode="numeric"
                        autoComplete="off"
                        className="min-w-0"
                        aria-invalid={discordInvalid}
                      />
                    </FieldContent>
                    {discordInvalid && (
                      <p className="text-xs text-destructive">
                        Нужно число из 15-25 цифр.
                      </p>
                    )}
                  </Field>
                </div>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={busy || !trimmed}
              className="w-full"
            >
              Добавить
              <Kbd>Enter</Kbd>
            </Button>
          </form>
        ) : (
          <form onSubmit={submitBulk} className="space-y-4">
            <Field className="gap-2">
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="bulk-input">
                  Ники, по одному в строке
                </FieldLabel>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {bulkNames.length > 0 ? `строк: ${bulkNames.length}` : ""}
                </span>
              </div>
              <FieldContent>
                <Textarea
                  id="bulk-input"
                  value={bulk}
                  onChange={(e) => setBulk(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                      submitBulk(e);
                    }
                  }}
                  rows={6}
                  placeholder={"lonam\ncrazy\ndobribog"}
                  className="max-h-64 min-h-36"
                />
              </FieldContent>
              <p className="text-xs text-muted-foreground">
                Кто уже выступал, попадёт в повторные, остальные в основную.
              </p>
            </Field>

            <Button
              type="submit"
              size="lg"
              disabled={busy || bulkNames.length === 0}
              className="w-full"
            >
              {bulkNames.length > 0
                ? `Добавить всех (${bulkNames.length})`
                : "Добавить всех"}
              <Kbd>Ctrl+Enter</Kbd>
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
