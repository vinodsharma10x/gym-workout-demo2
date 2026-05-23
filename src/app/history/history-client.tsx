"use client";

import { useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useWorkouts } from "@/lib/storage";
import {
  exerciseSummary,
  formatDateLong,
  workoutVolume,
} from "@/lib/format";
import {
  ChevronDown,
  ChevronRight,
  History as HistoryIcon,
  Trash2,
} from "lucide-react";

export function HistoryClient() {
  const { workouts, remove } = useWorkouts();

  const sorted = useMemo(
    () => [...workouts].sort((a, b) => b.date.localeCompare(a.date)),
    [workouts],
  );

  const [openIds, setOpenIds] = useState<Set<string>>(new Set());

  function toggle(id: string) {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">History</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {sorted.length} {sorted.length === 1 ? "workout" : "workouts"} logged
        </p>
      </header>

      {sorted.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <HistoryIcon className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground">
              No workouts logged yet.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {sorted.map((w) => {
            const open = openIds.has(w.id);
            const totalSets = w.exercises.reduce(
              (n, e) => n + e.sets.length,
              0,
            );
            const volume = workoutVolume(w);
            return (
              <Card key={w.id}>
                <CardHeader
                  className="flex flex-row items-center justify-between gap-3 space-y-0 cursor-pointer pb-3"
                  onClick={() => toggle(w.id)}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {open ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    )}
                    <div className="min-w-0">
                      <CardTitle className="text-base leading-tight truncate">
                        {formatDateLong(w.date)}
                      </CardTitle>
                      <CardDescription className="mt-0.5">
                        {w.exercises.length}{" "}
                        {w.exercises.length === 1 ? "exercise" : "exercises"}
                        {" · "}
                        {totalSets} {totalSets === 1 ? "set" : "sets"}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {volume > 0 && (
                      <Badge variant="secondary" className="font-mono font-normal hidden sm:inline-flex">
                        {volume.toLocaleString()} lb·reps
                      </Badge>
                    )}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={(e) => e.stopPropagation()}
                          className="text-muted-foreground hover:text-destructive"
                          aria-label="Delete workout"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete workout?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete{" "}
                            {formatDateLong(w.date)} and all its exercises.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => remove(w.id)}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardHeader>
                {open && (
                  <CardContent className="pt-0 space-y-2 border-t border-border">
                    {w.exercises.map((ex) => (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between py-2 text-sm"
                      >
                        <span className="font-medium">{ex.name}</span>
                        <span className="text-muted-foreground font-mono text-xs">
                          {exerciseSummary(ex)}
                        </span>
                      </div>
                    ))}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
