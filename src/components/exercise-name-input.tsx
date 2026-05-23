"use client";

import { useId, useMemo, useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { useExerciseNames } from "@/lib/storage";
import { cn } from "@/lib/utils";

export function ExerciseNameInput({
  value,
  onChange,
  placeholder = "e.g. Bench Press",
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const id = useId();
  const names = useExerciseNames();
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  const matches = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return names.slice(0, 6);
    return names.filter((n) => n.toLowerCase().includes(q)).slice(0, 6);
  }, [value, names]);

  useEffect(() => {
    setHighlight(0);
  }, [value]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div ref={wrapRef} className="relative">
      <Input
        id={id}
        value={value}
        autoFocus={autoFocus}
        autoComplete="off"
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (!open || matches.length === 0) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setHighlight((h) => (h + 1) % matches.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlight((h) => (h - 1 + matches.length) % matches.length);
          } else if (e.key === "Enter") {
            if (matches[highlight]) {
              e.preventDefault();
              onChange(matches[highlight]);
              setOpen(false);
            }
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {open && matches.length > 0 && (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-md border border-border bg-popover shadow-md">
          {matches.map((m, i) => (
            <button
              key={m}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(m);
                setOpen(false);
              }}
              onMouseEnter={() => setHighlight(i)}
              className={cn(
                "block w-full px-3 py-2 text-left text-sm",
                i === highlight
                  ? "bg-secondary text-foreground"
                  : "text-foreground/90 hover:bg-secondary/60",
              )}
            >
              {m}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
