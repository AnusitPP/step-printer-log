"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Popover } from "radix-ui";
import { Info } from "lucide-react";
import { Button } from "./ui/button";

export function InfoHint({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false),
    [pinned, setPinned] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const show = () => {
    clear();
    setOpen(true);
  };
  const leave = () => {
    clear();
    if (!pinned) timer.current = setTimeout(() => setOpen(false), 200);
  };
  return (
    <Popover.Root
      open={open}
      onOpenChange={(value) => {
        clear();
        setOpen(value);
        if (!value) setPinned(false);
      }}
    >
      <Popover.Trigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="size-7 shrink-0 rounded-full p-0 text-muted-foreground"
          aria-label={`ข้อมูลเพิ่มเติม: ${label}`}
          onPointerEnter={show}
          onPointerLeave={leave}
          onFocus={show}
          onBlur={leave}
          onClick={(event) => {
            event.preventDefault();
            clear();
            setPinned(!pinned);
            setOpen(!pinned);
          }}
        >
          <Info aria-hidden="true" size={14} />
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={6}
          collisionPadding={16}
          aria-label={label}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onPointerEnter={show}
          onPointerLeave={leave}
          className="z-50 max-w-[min(20rem,calc(100vw-2rem))] rounded-lg border border-border bg-popover p-3 text-sm leading-relaxed text-popover-foreground shadow-md outline-none"
        >
          {children}
          <Popover.Arrow className="fill-popover" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
