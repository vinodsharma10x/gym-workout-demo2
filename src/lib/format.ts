import type { Exercise, Workout } from "./types";

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatDateLong(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateShort(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function formatDuration(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m${s ? ` ${s}s` : ""}`;
  return `${s}s`;
}

export function parseDurationInput(input: string): number {
  // Accepts: "30", "30m", "1h 15m", "45s", "1:15", "1:15:30"
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return 0;

  if (trimmed.includes(":")) {
    const parts = trimmed.split(":").map((p) => parseInt(p, 10) || 0);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
  }

  let total = 0;
  let matched = false;
  const re = /(\d+)\s*(h|m|s)?/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(trimmed)) !== null) {
    matched = true;
    const n = parseInt(match[1], 10);
    const unit = match[2];
    if (unit === "h") total += n * 3600;
    else if (unit === "s") total += n;
    else total += n * 60; // default = minutes
  }
  if (!matched) return 0;
  return total;
}

export function exerciseSummary(ex: Exercise): string {
  if (ex.kind === "strength") {
    if (ex.sets.length === 0) return "No sets";
    const reps = ex.sets.map((s) => s.reps).join(", ");
    const weights = new Set(ex.sets.map((s) => s.weight));
    if (weights.size === 1) {
      const w = ex.sets[0].weight;
      return `${ex.sets.length} × ${ex.sets[0].reps} @ ${w} lb`;
    }
    return `${ex.sets.length} sets · ${reps} reps`;
  }
  const total = ex.sets.reduce((sum, s) => sum + s.durationSec, 0);
  const distance = ex.sets.reduce((sum, s) => sum + (s.distanceKm ?? 0), 0);
  return distance > 0
    ? `${formatDuration(total)} · ${distance.toFixed(2)} km`
    : formatDuration(total);
}

export function workoutVolume(w: Workout): number {
  let v = 0;
  for (const e of w.exercises) {
    if (e.kind === "strength") {
      for (const s of e.sets) v += s.reps * s.weight;
    }
  }
  return v;
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
