"use client";

import { useEffect, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  ArchiveBoxIcon,
  BroadcastIcon,
  DiscordLogoIcon,
  MicrophoneStageIcon,
  MusicNotesSimpleIcon,
  UsersIcon,
} from "@phosphor-icons/react";
import { SongLinks } from "@/components/public/SongLinks";
import { YoutubePlayback } from "@/components/YoutubePlayback";
import { PublicNavigation } from "@/components/public/PublicNavigation";
import { useQueue } from "@/hooks/useQueue";
import { songLabel } from "@/lib/song";
import { EASE, fadeUp, stagger, swap } from "@/lib/motion";
import type { QueueEntry } from "@/types/queue";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { cn } from "cn";
import { Input } from "../ui/input";
import Link from "next/link";
import { Button, buttonVariants } from "../ui/button";
import { TrackCover } from "../TrackCover";
import { QueueRow } from "../host/QueueRow";
import { Spinner } from "../ui/spinner";
import { SingingWave } from "@/components/public/SingingWave";
import { getWaveColors, getWaveMood } from "@/lib/music-profile";
import { Calendar } from "../ui/calendar";
import { ru } from "date-fns/locale";

const DISCORD_URL = process.env.NEXT_PUBLIC_DISCORD_URL;

// Длительность раскрытия плеера. Должна совпадать с duration-700 у сетки ниже:
// колонки (CSS) и высота плеера (motion) едут синхронно, одной кривой.
const STAGE_DURATION = 0.7;

type ArchiveSession = {
  id: string;
  started_at: string | null;
};

export function PublicQueue() {
  const { singing, main, repeat, upNext, isActive, session, loading, error } =
    useQueue();

  const reduce = useReducedMotion();

  const [lookup, setLookup] = useState("");
  const [youtubeOpen, setYoutubeOpen] = useState(false);
  const [karaokeDates, setKaraokeDates] = useState<Date[]>([]);

  useEffect(() => {
    if (loading || (session && isActive)) return;

    const controller = new AbortController();

    async function loadKaraokeDates() {
      try {
        const response = await fetch("/api/archive", {
          signal: controller.signal,
        });

        if (!response.ok) return;

        const data: { sessions?: ArchiveSession[] } = await response.json();

        const dates = (data.sessions ?? []).flatMap(({ started_at }) => {
          if (!started_at) return [];

          const date = new Date(started_at);

          return Number.isNaN(date.getTime()) ? [] : [date];
        });

        setKaraokeDates(dates);
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Ошибка загрузки данных караоке:", error);
        }
      }
    }

    loadKaraokeDates();

    return () => controller.abort();
  }, [loading, session, isActive]);

  // Закрываем плеер при смене исполнителя.
  useEffect(() => {
    setYoutubeOpen(false);
  }, [singing?.id]);

  const query = lookup.trim().toLowerCase();

  const mainIndex = query
    ? main.findIndex((e) => e.nickname.toLowerCase() === query)
    : -1;

  const repeatIndex = query
    ? repeat.findIndex((e) => e.nickname.toLowerCase() === query)
    : -1;

  if (loading) {
    return (
      <PublicNavigation>
        <motion.main
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, ease: EASE }}
          className="flex min-h-svh w-full items-center justify-center px-4 py-8 sm:px-6 sm:py-12"
        >
          <Spinner />
        </motion.main>
      </PublicNavigation>
    );
  }

  const date = new Date();

  if (!loading && (!session || !isActive)) {
    return (
      <PublicNavigation active="home">
        <MotionConfig reducedMotion="user">
          <main className="flex min-h-svh w-full items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="w-full max-w-xl"
            >
              <Card className="w-full">
                <CardHeader className="text-center">
                  <CardTitle className="text-2xl font-bold">
                    {!session ? "Спасибо за вечер!" : "Сейчас караоке на паузе"}
                  </CardTitle>

                  <CardDescription className="mx-auto mt-2 max-w-sm text-base text-foreground">
                    {!session
                      ? "Караоке подошло к концу. Загляни в песенный архив и вспомни, как проходили наши прошлые вечера."
                      : "Микрофоны пока отдыхают. Следи за новостями в Discord — там сообщим, когда продолжим петь."}
                  </CardDescription>
                </CardHeader>

                {!session && (
                  <CardContent>
                    <Calendar
                      className="pointer-events-none mx-auto select-none"
                      disableNavigation
                      mode="single"
                      selected={date}
                      locale={ru}
                      modifiers={{
                        karaoke: karaokeDates,
                        weekend: { dayOfWeek: [0, 6] },
                      }}
                      modifiersClassNames={{
                        karaoke: "bg-primary/25 text-primary font-bold",
                        weekend: "bg-muted/60",
                      }}
                    />

                    <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-2">
                        <span className="size-2.5 rounded-full bg-primary" />
                        Сегодня
                      </span>

                      <span className="flex items-center gap-2">
                        <span className="size-2.5 rounded-full bg-primary/50" />
                        Караоке состоялось
                      </span>

                      <span className="flex items-center gap-2">
                        <span className="size-2.5 rounded-full bg-muted" />
                        Выходные
                      </span>
                    </div>

                    <p className="mt-3 text-center text-sm">
                      Обычно встречаемся по выходным. Следи за анонсами в
                      Discord!
                    </p>
                  </CardContent>
                )}

                <CardFooter className="mx-auto flex flex-col gap-2">
                  <Link
                    href="/archive"
                    className={cn(buttonVariants({ variant: "default" }))}
                  >
                    <ArchiveBoxIcon weight="bold" />
                    Открыть песенный архив
                  </Link>

                  {DISCORD_URL && (
                    <Link
                      href={DISCORD_URL}
                      target="_blank"
                      rel="noreferrer"
                      className={cn(buttonVariants({ variant: "secondary" }))}
                    >
                      <DiscordLogoIcon weight="fill" />
                      Новости в Discord
                    </Link>
                  )}
                </CardFooter>
              </Card>
            </motion.div>
          </main>
        </MotionConfig>
      </PublicNavigation>
    );
  }

  const isSinging = Boolean(query && singing?.nickname.toLowerCase() === query);

  const peopleAhead =
    mainIndex >= 0
      ? (singing ? 1 : 0) + mainIndex
      : repeatIndex >= 0
        ? (singing ? 1 : 0) + main.length + repeatIndex
        : -1;

  const overallPosition = peopleAhead + 1;

  const peopleWord = (count: number) => {
    const mod100 = count % 100;
    const mod10 = count % 10;

    if (mod100 >= 11 && mod100 <= 14) return "человек";
    if (mod10 === 1) return "человек";
    if (mod10 >= 2 && mod10 <= 4) return "человека";

    return "человек";
  };

  const lookupMessage = !query
    ? ""
    : isSinging
      ? `Сейчас поёшь ты — ${songLabel(singing!) ?? "трек не указан"}.`
      : mainIndex >= 0 || repeatIndex >= 0
        ? `${mainIndex >= 0 ? "Ты в основной" : "Ты в повторной"} очереди. До тебя ${
            peopleAhead === 0
              ? "никого"
              : `${peopleAhead} ${peopleWord(peopleAhead)}`
          }. Общая позиция — №${overallPosition}.`
        : "Тебя пока нет в очереди. Записаться можно в чате трибуны.";

  const playerOpen = youtubeOpen && Boolean(singing?.song_youtube_id);

  // 0, если пользователь просит уменьшить анимацию.
  const t = (seconds: number) => (reduce ? 0 : seconds);

  return (
    <PublicNavigation active="home">
      <MotionConfig reducedMotion="user">
        <motion.main
          variants={stagger}
          initial="hidden"
          animate="show"
          className="mx-auto flex min-h-svh w-full max-w-7xl flex-col justify-center px-4 py-8 sm:px-6 sm:py-12"
        >
          <motion.header
            variants={fadeUp}
            className="flex flex-col text-center"
          >
            <h1 className="font-heading text-4xl font-bold text-primary sm:text-5xl">
              Бункер-оке
            </h1>

            <p className="mx-auto mt-3.5 max-w-lg">
              Здесь видно, кто сейчас поёт и всю дальнейшую очередь. Хочешь
              попеть? Записывайся в чате трибуны!
            </p>
          </motion.header>

          <AnimatePresence initial={false}>
            {error && (
              <motion.div
                key="error"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.4, ease: EASE }}
                className="overflow-hidden"
              >
                <div className="mt-5 rounded-lg bg-destructive/10 p-4 text-sm text-destructive ring-1 ring-destructive/30">
                  Не удалось загрузить очередь: {error}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/*
            Сцена «Сейчас поёт» + плеер.

            Десктоп (lg+): две колонки. Закрыто: [1fr 0fr], открыто: [1fr 1fr].
            Колонки анимирует CSS, высоту плеера motion (0 -> auto). Строка сетки
            всегда равна max(карточка, плеер), а карточка растягивается на всю
            строку (align-items: stretch), поэтому высоты совпадают на каждом кадре,
            без JS-замеров и без скачков.

            Мобильный: одна колонка, плеер раскрывается вниз по высоте.

            @container нужен, чтобы плеер имел постоянную ширину (cqw) и не
            перерисовывал iframe, пока колонка едет: ширина колонки только
            «открывает» его, как шторка.
          */}
          <motion.div
            variants={fadeUp}
            className={cn(
              "@container mt-5 grid grid-cols-1 lg:transition-[grid-template-columns,column-gap] lg:duration-700 lg:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              playerOpen
                ? "lg:grid-cols-[1fr_1fr] lg:gap-x-5"
                : "lg:grid-cols-[1fr_0fr] lg:gap-x-0",
            )}
          >
            {/* Карточка исполнителя: тянется на высоту строки */}
            <div className="min-w-0">
              <Card className="relative isolate flex h-full flex-col overflow-hidden">
                <SingingWave
                  active={Boolean(singing)}
                  trackKey={singing?.id ?? singing?.nickname ?? "unknown-track"}
                  mood={getWaveMood(singing?.song_genre)}
                  colors={getWaveColors(singing?.song_genre)}
                />

                <CardHeader className="relative z-10 flex flex-row items-center justify-between gap-3">
                  <CardTitle className="flex items-center gap-2">
                    <MicrophoneStageIcon className="size-4" weight="bold" />
                    Сейчас поёт
                  </CardTitle>

                  <AnimatePresence initial={false}>
                    {singing?.song_youtube_id && !youtubeOpen && (
                      <motion.div
                        key="listen"
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.94 }}
                        transition={{ duration: 0.25, ease: EASE }}
                      >
                        <CardAction>
                          <Button
                            onClick={() => setYoutubeOpen(true)}
                            variant="outline"
                            size="sm"
                          >
                            Слушать на сайте
                          </Button>
                        </CardAction>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardHeader>

                <CardContent className="relative z-10 flex min-h-0 flex-1 flex-col">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={singing?.id ?? "empty"}
                      {...swap}
                      className="flex flex-1 flex-col"
                    >
                      {singing ? (
                        <>
                          <div
                            className={cn(
                              youtubeOpen
                                ? "flex h-full justify-start items-center gap-5"
                                : "my-auto flex min-w-0 items-center gap-4",
                            )}
                          >
                            {singing.song_cover && (
                              <TrackCover
                                src={singing.song_cover}
                                title={singing.song}
                                artist={singing.song_artist}
                                className={cn(
                                  "inline-flex",
                                  youtubeOpen && "md:size-40!",
                                )}
                              />
                            )}

                            <div className={cn("min-w-0")}>
                              <p className="wrap-break-word font-heading text-3xl font-bold sm:text-4xl">
                                {singing.nickname}
                              </p>

                              {songLabel(singing) && (
                                <p className="mt-1 flex items-center gap-2 text-base sm:text-lg">
                                  <MusicNotesSimpleIcon
                                    className="size-4 shrink-0"
                                    weight="bold"
                                  />

                                  <span className="min-w-0 wrap-break-word">
                                    {songLabel(singing)}
                                  </span>
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="mt-5 empty:hidden">
                            <SongLinks entry={singing} />
                          </div>
                        </>
                      ) : (
                        <p className="my-auto text-xl text-muted-foreground">
                          Пока никто не поёт
                        </p>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </CardContent>
              </Card>
            </div>

            {/*
              Слот плеера. overflow-hidden работает как шторка для колонки;
              -m-1 + p-1 оставляют по 4px воздуха, чтобы не срезались ring и тень.
            */}
            <div className="-m-1 min-w-0 overflow-hidden p-1">
              <AnimatePresence initial={false}>
                {playerOpen && singing?.song_youtube_id && (
                  <motion.div
                    key={singing.id}
                    style={{ transformOrigin: "top left" }}
                    initial={{ height: 0, opacity: 0, scale: 0.985 }}
                    animate={{
                      height: "auto",
                      opacity: 1,
                      scale: 1,
                      transition: {
                        height: { duration: t(STAGE_DURATION), ease: EASE },
                        scale: { duration: t(STAGE_DURATION), ease: EASE },
                        opacity: {
                          duration: t(0.5),
                          ease: EASE,
                          delay: t(0.12),
                        },
                      },
                    }}
                    exit={{
                      height: 0,
                      opacity: 0,
                      scale: 0.985,
                      transition: {
                        height: { duration: t(0.6), ease: EASE },
                        scale: { duration: t(0.6), ease: EASE },
                        opacity: { duration: t(0.25), ease: "easeOut" },
                      },
                    }}
                  >
                    {/* Постоянная ширина: на мобильном вся, на десктопе ровно половина сцены. */}
                    <div className="w-full pt-5 lg:w-[calc((100cqw-1.25rem)/2)] lg:pt-0">
                      <YoutubePlayback
                        videoId={singing.song_youtube_id}
                        title={singing.song}
                        artist={singing.song_artist}
                        onClose={() => setYoutubeOpen(false)}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          <motion.div
            variants={fadeUp}
            className="mt-5 grid gap-5 md:grid-cols-2"
          >
            {/* Дальше */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BroadcastIcon className="size-4" weight="bold" />
                  Дальше
                </CardTitle>
              </CardHeader>

              <CardContent>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={upNext?.id ?? "empty"} {...swap}>
                    {upNext ? (
                      <QueueRow
                        entry={upNext}
                        numberless
                        showFullName
                        actions={<SongLinks entry={upNext} compact />}
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Очередь пуста. Самое время записаться!
                      </p>
                    )}
                  </motion.div>
                </AnimatePresence>
              </CardContent>
            </Card>

            {/* Поиск себя */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UsersIcon className="size-4" weight="bold" />
                  Где я в очереди?
                </CardTitle>
              </CardHeader>

              <CardContent>
                <Input
                  value={lookup}
                  onChange={(event) => setLookup(event.target.value)}
                  placeholder="Введи свой ник"
                />

                <AnimatePresence initial={false}>
                  {lookupMessage && (
                    <motion.div
                      key="lookup"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.4, ease: EASE }}
                      className="overflow-hidden"
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.p
                          key={lookupMessage}
                          {...swap}
                          className="pt-3 text-muted-foreground"
                        >
                          {lookupMessage}
                        </motion.p>
                      </AnimatePresence>
                    </motion.div>
                  )}
                </AnimatePresence>

                {DISCORD_URL && (
                  <Link
                    href={DISCORD_URL}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(buttonVariants({ variant: "default" }))}
                  >
                    Открыть Discord
                  </Link>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Полные списки */}
          <motion.div
            variants={fadeUp}
            className="mt-5 grid gap-6 md:grid-cols-2"
          >
            <FullList
              title="Основная очередь"
              hint="Первые выступления, приоритет"
              entries={main}
            />

            <FullList
              title="Повторные участники"
              hint="Выступают, когда основная очередь пуста"
              entries={repeat}
            />
          </motion.div>
        </motion.main>
      </MotionConfig>
    </PublicNavigation>
  );
}

function FullList({
  title,
  hint,
  entries,
}: {
  title: string;
  hint: string;
  entries: QueueEntry[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{hint}</CardDescription>

        <CardAction className="grid size-7 place-items-center rounded bg-muted">
          {entries.length}
        </CardAction>
      </CardHeader>

      <CardContent>
        {entries.length === 0 ? (
          <p className="mx-auto py-5 text-sm text-muted-foreground">Пусто</p>
        ) : (
          <ol className="max-h-96 space-y-2 overflow-y-auto">
            <AnimatePresence initial={false}>
              {entries.map((entry, index) => (
                <motion.li
                  key={entry.id}
                  layout="position"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.35, ease: EASE }}
                >
                  <QueueRow
                    entry={entry}
                    index={index + 1}
                    showFullName
                    actions={<SongLinks entry={entry} compact />}
                  />
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
