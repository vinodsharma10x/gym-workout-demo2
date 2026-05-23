"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { Workout } from "./types";

const KEY = "iron-log:workouts:v1";
const EMPTY: Workout[] = [];

type Listener = () => void;
const listeners = new Set<Listener>();

let cache: Workout[] | null = null;

function readAll(): Workout[] {
  if (cache) return cache;
  if (typeof window === "undefined") {
    cache = EMPTY;
    return cache;
  }
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Workout[]) : [];
    cache = Array.isArray(parsed) ? parsed : [];
  } catch {
    cache = [];
  }
  return cache;
}

function getServerSnapshot(): Workout[] {
  return EMPTY;
}

function invalidate() {
  cache = null;
  for (const l of listeners) l();
}

function writeAll(workouts: Workout[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(workouts));
  invalidate();
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useWorkouts() {
  const workouts = useSyncExternalStore<Workout[]>(
    subscribe,
    readAll,
    getServerSnapshot,
  );

  const save = useCallback((workout: Workout) => {
    const all = readAll();
    const idx = all.findIndex((w) => w.id === workout.id);
    const next = idx >= 0
      ? [...all.slice(0, idx), workout, ...all.slice(idx + 1)]
      : [workout, ...all];
    writeAll(next);
  }, []);

  const remove = useCallback((id: string) => {
    writeAll(readAll().filter((w) => w.id !== id));
  }, []);

  const clear = useCallback(() => {
    writeAll([]);
  }, []);

  return { workouts, save, remove, clear };
}

export function useExerciseNames(): string[] {
  const { workouts } = useWorkouts();
  const set = new Set<string>();
  for (const w of workouts) {
    for (const e of w.exercises) set.add(e.name);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export { readAll as readAllWorkouts };
