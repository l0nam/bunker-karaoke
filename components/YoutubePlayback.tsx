"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "cn";
import { youtubeWatchUrl } from "@/lib/youtube";
import { Card, CardContent } from "./ui/card";
import { Button, buttonVariants } from "./ui/button";
import { ArrowUpRightIcon, XIcon } from "@phosphor-icons/react";

interface Props {
  videoId: string;
  title?: string | null;
  artist?: string | null;
  className?: string;
  onClose: () => void;
}

export function YoutubePlayback({
  videoId,
  title,
  artist,
  className,
  onClose,
}: Props) {
  const [loaded, setLoaded] = useState(false);

  const trackLabel = [artist?.trim(), title?.trim()]
    .filter(Boolean)
    .join(" — ");

  return (
    <Card className="p-0!" size="sm">
      <CardContent className="relative aspect-video w-full bg-black">
        <div className="absolute right-5 top-5 z-5 flex gap-2">
          <Link
            href={youtubeWatchUrl(videoId)}
            target="_blank"
            rel="noopener noreferrer"
            prefetch={false}
            className={cn(buttonVariants({ variant: "default", size: "sm" }))}
          >
            Открыть
            <ArrowUpRightIcon weight="bold" />
          </Link>

          <Button
            onClick={onClose}
            aria-label="Скрыть видео"
            variant="secondary"
            size="sm"
          >
            Скрыть
            <XIcon weight="bold" />
          </Button>
        </div>

        <iframe
          key={videoId}
          onLoad={() => setLoaded(true)}
          className={cn(
            "absolute inset-0 size-full border-0 transition-opacity duration-500 ease-out motion-reduce:transition-none",
            loaded ? "opacity-100" : "opacity-0",
          )}
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&controls=1&rel=0&playsinline=1`}
          title={`YouTube-плеер: ${trackLabel || "музыкальное видео"}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </CardContent>
    </Card>
  );
}
