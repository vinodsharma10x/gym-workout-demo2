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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { ExerciseNameInput } from "@/components/exercise-name-input";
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
import type {
  CardioExercise,
  CardioSet,
  Exercise,
  StrengthExercise,
  StrengthSet,
  Workout,
} from "@/lib/types";
import {
  exerciseSummary,
  formatDateLong,
  formatDuration,
  parseDurationInput,
  todayISO,
  uid,
  workoutVolume,
} from "@/lib/format";
import { Plus, Trash2, Dumbbell, Timer, X } from "lucide-react";

type DraftStrengthSet = { reps: string; weight: string };
type DraftCardioSet = { duration: string; distance: string };

export function TodayClient() {
  const { workouts, save, remove } = useWorkouts();
  const today = todayISO();

  const todaysWorkout = useMemo<Workout>(() => {
    return (
      workouts.find((w) => w.date === today) ?? {
        id: uid(),
        date: today,
        exercises: [],
      }
    );
  }, [workouts, today]);

  const [adding, setAdding] = useState(false);
  const totalVolume = workoutVolume(todaysWorkout);
  const totalExercises = todaysWorkout.exercises.length;
  const totalSets = todaysWorkout.exercises.reduce(
    (n, e) => n + e.sets.length,
    0,
  );

  function persist(next: Workout) {
    if (next.exercises.length === 0) {
      remove(next.id);
    } else {
      save(next);
    }
  }

  function addExercise(ex: Exercise) {
    persist({
      ...todaysWorkout,
      exercises: [...todaysWorkout.exercises, ex],
    });
    setAdding(false);
  }

  function updateExercise(updated: Exercise) {
    persist({
      ...todaysWorkout,
      exercises: todaysWorkout.exercises.map((e) =>
        e.id === updated.id ? updated : e,
      ),
    });
  }

  function deleteExercise(id: string) {
    persist({
      ...todaysWorkout,
      exercises: todaysWorkout.exercises.filter((e) => e.id !== id),
    });
  }

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="text-sm text-muted-foreground">
            {formatDateLong(today)}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight mt-1">
            Today&rsquo;s workout
          </h1>
        </div>
        {totalExercises > 0 && (
          <div className="flex gap-2 text-sm">
            <Badge variant="secondary" className="font-normal">
              {totalExercises} {totalExercises === 1 ? "exercise" : "exercises"}
            </Badge>
            <Badge variant="secondary" className="font-normal">
              {totalSets} {totalSets === 1 ? "set" : "sets"}
            </Badge>
            {totalVolume > 0 && (
              <Badge variant="secondary" className="font-normal font-mono">
                {totalVolume.toLocaleString()} lb·reps
              </Badge>
            )}
          </div>
        )}
      </header>

      <div className="space-y-3">
        {todaysWorkout.exercises.map((ex) => (
          <ExerciseCard
            key={ex.id}
            exercise={ex}
            onChange={updateExercise}
            onDelete={() => deleteExercise(ex.id)}
          />
        ))}

        {todaysWorkout.exercises.length === 0 && !adding && (
          <Card className="border-dashed">
            <CardContent className="py-12 text-center">
              <Dumbbell className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">
                No exercises yet. Start logging your workout.
              </p>
            </CardContent>
          </Card>
        )}

        {adding ? (
          <AddExerciseForm
            onCancel={() => setAdding(false)}
            onAdd={addExercise}
          />
        ) : (
          <Button
            onClick={() => setAdding(true)}
            className="w-full h-12 text-base"
            size="lg"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add exercise
          </Button>
        )}
      </div>
    </div>
  );
}

function ExerciseCard({
  exercise,
  onChange,
  onDelete,
}: {
  exercise: Exercise;
  onChange: (e: Exercise) => void;
  onDelete: () => void;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-3">
        <div className="min-w-0">
          <CardTitle className="text-base leading-tight truncate">
            {exercise.name}
          </CardTitle>
          <CardDescription className="mt-0.5 font-mono text-xs">
            {exerciseSummary(exercise)}
          </CardDescription>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              size="icon"
              variant="ghost"
              className="text-muted-foreground hover:text-destructive shrink-0"
              aria-label="Delete exercise"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove {exercise.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                This will delete all sets logged for this exercise today.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={onDelete}>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardHeader>
      <CardContent>
        {exercise.kind === "strength" ? (
          <StrengthSets exercise={exercise} onChange={onChange} />
        ) : (
          <CardioSets exercise={exercise} onChange={onChange} />
        )}
      </CardContent>
    </Card>
  );
}

function StrengthSets({
  exercise,
  onChange,
}: {
  exercise: StrengthExercise;
  onChange: (e: StrengthExercise) => void;
}) {
  const [reps, setReps] = useState("");
  const [weight, setWeight] = useState(
    exercise.sets.at(-1)?.weight?.toString() ?? "",
  );

  function addSet() {
    const r = parseInt(reps, 10);
    const w = parseFloat(weight);
    if (!r || isNaN(w)) return;
    const set: StrengthSet = { reps: r, weight: w };
    onChange({ ...exercise, sets: [...exercise.sets, set] });
    setReps("");
  }

  function removeSet(i: number) {
    onChange({
      ...exercise,
      sets: exercise.sets.filter((_, idx) => idx !== i),
    });
  }

  return (
    <div className="space-y-3">
      {exercise.sets.length > 0 && (
        <div className="rounded-md border border-border overflow-hidden">
          <div className="grid grid-cols-[2rem_1fr_1fr_2rem] items-center px-3 py-2 text-xs text-muted-foreground bg-secondary/40 font-medium uppercase tracking-wide">
            <span>#</span>
            <span>Reps</span>
            <span>Weight</span>
            <span />
          </div>
          {exercise.sets.map((s, i) => (
            <div
              key={i}
              className="grid grid-cols-[2rem_1fr_1fr_2rem] items-center px-3 py-2 text-sm border-t border-border first:border-t-0"
            >
              <span className="text-muted-foreground font-mono">{i + 1}</span>
              <span className="font-mono">{s.reps}</span>
              <span className="font-mono">{s.weight} lb</span>
              <button
                type="button"
                onClick={() => removeSet(i)}
                className="text-muted-foreground hover:text-destructive justify-self-end"
                aria-label="Remove set"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-[1fr_1fr_auto] gap-2 items-end">
        <div className="space-y-1">
          <Label htmlFor={`reps-${exercise.id}`} className="text-xs">
            Reps
          </Label>
          <Input
            id={`reps-${exercise.id}`}
            inputMode="numeric"
            type="number"
            min={1}
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addSet();
            }}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`weight-${exercise.id}`} className="text-xs">
            Weight (lb)
          </Label>
          <Input
            id={`weight-${exercise.id}`}
            inputMode="decimal"
            type="number"
            step="0.5"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addSet();
            }}
          />
        </div>
        <Button
          type="button"
          onClick={addSet}
          disabled={!reps || weight === ""}
        >
          Add set
        </Button>
      </div>
    </div>
  );
}

function CardioSets({
  exercise,
  onChange,
}: {
  exercise: CardioExercise;
  onChange: (e: CardioExercise) => void;
}) {
  const [duration, setDuration] = useState("");
  const [distance, setDistance] = useState("");

  function addSet() {
    const secs = parseDurationInput(duration);
    if (secs <= 0) return;
    const set: CardioSet = { durationSec: secs };
    const d = parseFloat(distance);
    if (!isNaN(d) && d > 0) set.distanceKm = d;
    onChange({ ...exercise, sets: [...exercise.sets, set] });
    setDuration("");
    setDistance("");
  }

  function removeSet(i: number) {
    onChange({
      ...exercise,
      sets: exercise.sets.filter((_, idx) => idx !== i),
    });
  }

  return (
    <div className="space-y-3">
      {exercise.sets.length > 0 && (
        <div className="rounded-md border border-border overflow-hidden">
          {exercise.sets.map((s, i) => (
            <div
              key={i}
              className="flex items-center justify-between px-3 py-2 text-sm border-t border-border first:border-t-0"
            >
              <span className="font-mono">
                {formatDuration(s.durationSec)}
                {s.distanceKm ? ` · ${s.distanceKm} km` : ""}
              </span>
              <button
                type="button"
                onClick={() => removeSet(i)}
                className="text-muted-foreground hover:text-destructive"
                aria-label="Remove set"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-[1fr_1fr_auto] gap-2 items-end">
        <div className="space-y-1">
          <Label htmlFor={`dur-${exercise.id}`} className="text-xs">
            Duration
          </Label>
          <Input
            id={`dur-${exercise.id}`}
            placeholder="30m, 1:15:00"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addSet();
            }}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`dist-${exercise.id}`} className="text-xs">
            Distance (km)
          </Label>
          <Input
            id={`dist-${exercise.id}`}
            inputMode="decimal"
            type="number"
            step="0.01"
            value={distance}
            onChange={(e) => setDistance(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addSet();
            }}
          />
        </div>
        <Button type="button" onClick={addSet} disabled={!duration}>
          Add
        </Button>
      </div>
    </div>
  );
}

function AddExerciseForm({
  onAdd,
  onCancel,
}: {
  onAdd: (e: Exercise) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"strength" | "cardio">("strength");

  // Strength initial set
  const [strengthSets, setStrengthSets] = useState<DraftStrengthSet[]>([
    { reps: "", weight: "" },
  ]);

  // Cardio initial set
  const [cardioSet, setCardioSet] = useState<DraftCardioSet>({
    duration: "",
    distance: "",
  });

  function submit() {
    if (!name.trim()) return;
    if (kind === "strength") {
      const sets: StrengthSet[] = strengthSets
        .map((s) => ({
          reps: parseInt(s.reps, 10),
          weight: parseFloat(s.weight),
        }))
        .filter((s) => s.reps > 0 && !isNaN(s.weight));
      onAdd({
        id: uid(),
        kind: "strength",
        name: name.trim(),
        sets,
      });
    } else {
      const secs = parseDurationInput(cardioSet.duration);
      const d = parseFloat(cardioSet.distance);
      const sets: CardioSet[] = [];
      if (secs > 0) {
        const set: CardioSet = { durationSec: secs };
        if (!isNaN(d) && d > 0) set.distanceKm = d;
        sets.push(set);
      }
      onAdd({
        id: uid(),
        kind: "cardio",
        name: name.trim(),
        sets,
      });
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">New exercise</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="ex-name">Exercise name</Label>
          <ExerciseNameInput value={name} onChange={setName} autoFocus />
        </div>

        <Tabs
          value={kind}
          onValueChange={(v) => setKind(v as "strength" | "cardio")}
        >
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="strength" className="gap-2">
              <Dumbbell className="h-4 w-4" />
              Strength
            </TabsTrigger>
            <TabsTrigger value="cardio" className="gap-2">
              <Timer className="h-4 w-4" />
              Cardio
            </TabsTrigger>
          </TabsList>

          <TabsContent value="strength" className="mt-4 space-y-3">
            {strengthSets.map((s, i) => (
              <div
                key={i}
                className="grid grid-cols-[2rem_1fr_1fr_2rem] gap-2 items-end"
              >
                <span className="text-muted-foreground text-sm pb-2.5 font-mono">
                  {i + 1}
                </span>
                <div className="space-y-1">
                  {i === 0 && <Label className="text-xs">Reps</Label>}
                  <Input
                    inputMode="numeric"
                    type="number"
                    min={1}
                    value={s.reps}
                    onChange={(e) => {
                      const next = [...strengthSets];
                      next[i] = { ...next[i], reps: e.target.value };
                      setStrengthSets(next);
                    }}
                  />
                </div>
                <div className="space-y-1">
                  {i === 0 && <Label className="text-xs">Weight (lb)</Label>}
                  <Input
                    inputMode="decimal"
                    type="number"
                    step="0.5"
                    value={s.weight}
                    onChange={(e) => {
                      const next = [...strengthSets];
                      next[i] = { ...next[i], weight: e.target.value };
                      setStrengthSets(next);
                    }}
                  />
                </div>
                {strengthSets.length > 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setStrengthSets(strengthSets.filter((_, idx) => idx !== i))
                    }
                    className="text-muted-foreground hover:text-destructive pb-2.5 justify-self-end"
                    aria-label="Remove set"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : (
                  <span />
                )}
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const last = strengthSets.at(-1);
                setStrengthSets([
                  ...strengthSets,
                  { reps: last?.reps ?? "", weight: last?.weight ?? "" },
                ]);
              }}
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Add another set
            </Button>
          </TabsContent>

          <TabsContent value="cardio" className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="cardio-dur" className="text-xs">
                  Duration
                </Label>
                <Input
                  id="cardio-dur"
                  placeholder="30m, 1:15:00"
                  value={cardioSet.duration}
                  onChange={(e) =>
                    setCardioSet({ ...cardioSet, duration: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cardio-dist" className="text-xs">
                  Distance (km)
                </Label>
                <Input
                  id="cardio-dist"
                  inputMode="decimal"
                  type="number"
                  step="0.01"
                  value={cardioSet.distance}
                  onChange={(e) =>
                    setCardioSet({ ...cardioSet, distance: e.target.value })
                  }
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <Separator />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!name.trim()}>
            Save exercise
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
