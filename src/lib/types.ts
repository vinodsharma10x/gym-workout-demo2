export type ExerciseKind = "strength" | "cardio";

export type StrengthSet = {
  reps: number;
  weight: number;
};

export type CardioSet = {
  durationSec: number;
  distanceKm?: number;
};

export type StrengthExercise = {
  id: string;
  kind: "strength";
  name: string;
  sets: StrengthSet[];
};

export type CardioExercise = {
  id: string;
  kind: "cardio";
  name: string;
  sets: CardioSet[];
};

export type Exercise = StrengthExercise | CardioExercise;

export type Workout = {
  id: string;
  date: string;
  exercises: Exercise[];
  notes?: string;
};
