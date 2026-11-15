"use client";

import { useState } from "react";
import type { Ref } from "react";
import { Autocomplete } from "@base-ui/react/autocomplete";
import { UserCircleIcon } from "@phosphor-icons/react";
import { api } from "@/lib/api";
import { useDebouncedSearch } from "@/hooks/useDebouncedSearch";
import { Spinner } from "../ui/spinner";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";

interface Participant {
  id: string;
  nickname: string;
  discord_id: string | null;
}

async function searchParticipants(query: string, signal: AbortSignal) {
  const data = await api<{ participants: Participant[] }>(
    `/api/participants/search?q=${encodeURIComponent(query)}`,
    "GET",
    undefined,
    signal,
  );

  return data.participants;
}

interface Props {
  value: string;
  onValueChange: (value: string) => void;
  onDiscordIdChange: (value: string) => void;
  /** Вызывается после выбора участника из списка (например, чтобы перейти к полю песни). */
  onPick?: () => void;
  /** Помечает в подсказках тех, кто уже выступал в этот вечер. */
  hasSungBefore?: (nickname: string) => boolean;
  inputRef?: Ref<HTMLInputElement>;
}

const MIN_CHARS = 2;

export function ParticipantAutocomplete({
  value,
  onValueChange,
  onDiscordIdChange,
  onPick,
  hasSungBefore,
  inputRef,
}: Props) {
  const [open, setOpen] = useState(false);
  const [selectedNickname, setSelectedNickname] = useState<string | null>(null);

  const query = value.trim();
  const searchable = query.length >= MIN_CHARS;
  const { items: suggestions, loading } = useDebouncedSearch<Participant>({
    query,
    search: searchParticipants,
    minChars: MIN_CHARS,
  });

  function pick(item: Participant) {
    setSelectedNickname(item.nickname);
    onValueChange(item.nickname);
    onDiscordIdChange(item.discord_id ?? "");
    setOpen(false);
    onPick?.();
  }

  function handleInputChange(next: string, details: { reason: string }) {
    onValueChange(next);

    if (
      details.reason === "input-change" ||
      details.reason === "input-clear" ||
      details.reason === "clear-press"
    ) {
      // Если изменили выбранный ник, старый Discord ID больше не подходит.
      if (
        selectedNickname &&
        next.trim().toLowerCase() !== selectedNickname.toLowerCase()
      ) {
        onDiscordIdChange("");
      }

      setSelectedNickname(null);
      setOpen(next.trim().length >= MIN_CHARS);
    }
  }

  return (
    <div className="w-full min-w-0">
      <Autocomplete.Root
        items={suggestions}
        value={value}
        mode="none"
        itemToStringValue={(item: Participant) => item.nickname}
        open={open && searchable}
        onOpenChange={setOpen}
        onValueChange={handleInputChange}
      >
        <div className="relative w-full">
          <span className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-muted-foreground">
            <UserCircleIcon className="size-5" weight="bold" />
          </span>

          <Autocomplete.Input
            render={
              <Input
                ref={inputRef}
                id="nickname-input"
                autoComplete="off"
                autoFocus
                placeholder="Например, lonam"
                className="h-11 w-full pl-10 pr-10 text-base"
              />
            }
          />

          {loading && searchable && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2">
              <Spinner className="size-4" />
            </span>
          )}
        </div>

        <Autocomplete.Portal>
          <Autocomplete.Positioner sideOffset={6} className="z-50 outline-none">
            <Autocomplete.Popup className="w-(--anchor-width) overflow-hidden rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg">
              <Autocomplete.Empty className="flex items-center justify-center gap-2 px-3 py-3 text-center text-sm text-muted-foreground empty:hidden">
                {loading ? (
                  <>
                    <Spinner className="size-4" />
                    Ищем участников...
                  </>
                ) : (
                  "Такого участника нет. Запишем как нового."
                )}
              </Autocomplete.Empty>

              <Autocomplete.List className="max-h-72 overflow-y-auto">
                {(item: Participant) => (
                  <Autocomplete.Item
                    key={item.id}
                    value={item}
                    onClick={() => pick(item)}
                    className="flex cursor-pointer items-center gap-3 rounded-md px-2.5 py-2 outline-none data-highlighted:bg-accent"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-background text-sm font-semibold uppercase text-muted-foreground">
                      {item.nickname.slice(0, 1)}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {item.nickname}
                      </span>

                      <span className="block truncate text-xs text-muted-foreground">
                        {item.discord_id
                          ? `Discord ${item.discord_id}`
                          : "Без Discord ID"}
                      </span>
                    </span>

                    {hasSungBefore?.(item.nickname) && (
                      <Badge variant="secondary">уже пел(а)</Badge>
                    )}
                  </Autocomplete.Item>
                )}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
    </div>
  );
}
