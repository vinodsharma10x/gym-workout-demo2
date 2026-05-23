"use client";

import { useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useWorkouts } from "@/lib/storage";
import { formatDateShort } from "@/lib/format";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { TrendingUp } from "lucide-react";

type Metric = "topWeight" | "volume" | "totalReps";

type Point = {
  date: string;
  label: string;
  topWeight: number;
  volume: number;
  totalReps: number;
};

export function ProgressClient() {
  const { workouts } = useWorkouts();

  const exerciseNames = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of workouts) {
      for (const e of w.exercises) {
        if (e.kind === "strength") {
          map.set(e.name, (map.get(e.name) ?? 0) + 1);
        }
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name);
  }, [workouts]);

  const [selected, setSelected] = useState<string | undefined>();
  const [metric, setMetric] = useState<Metric>("topWeight");

  const exerciseName = selected ?? exerciseNames[0];

  const points = useMemo<Point[]>(() => {
    if (!exerciseName) return [];
    const rows: Point[] = [];
    const sorted = [...workouts].sort((a, b) => a.date.localeCompare(b.date));
    for (const w of sorted) {
      let topWeight = 0;
      let volume = 0;
      let totalReps = 0;
      let found = false;
      for (const e of w.exercises) {
        if (e.kind !== "strength" || e.name !== exerciseName) continue;
        found = true;
        for (const s of e.sets) {
          topWeight = Math.max(topWeight, s.weight);
          volume += s.reps * s.weight;
          totalReps += s.reps;
        }
      }
      if (found) {
        rows.push({
          date: w.date,
          label: formatDateShort(w.date),
          topWeight,
          volume,
          totalReps,
        });
      }
    }
    return rows;
  }, [workouts, exerciseName]);

  const summary = useMemo(() => {
    if (points.length < 1) return null;
    const first = points[0];
    const last = points[points.length - 1];
    const delta = last[metric] - first[metric];
    const pct = first[metric] > 0 ? (delta / first[metric]) * 100 : 0;
    return { first, last, delta, pct };
  }, [points, metric]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Progress</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Track strength gains over time
        </p>
      </header>

      {exerciseNames.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <TrendingUp className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground">
              Log a strength workout to see your progress.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Select
                value={exerciseName}
                onValueChange={(v) => setSelected(v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose exercise" />
                </SelectTrigger>
                <SelectContent>
                  {exerciseNames.map((n) => (
                    <SelectItem key={n} value={n}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Select
                value={metric}
                onValueChange={(v) => setMetric(v as Metric)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="topWeight">Top set weight</SelectItem>
                  <SelectItem value="volume">Total volume</SelectItem>
                  <SelectItem value="totalReps">Total reps</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-baseline justify-between gap-4 flex-wrap">
                <CardTitle className="text-base">{exerciseName}</CardTitle>
                {summary && points.length > 1 && (
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-mono font-semibold">
                      {summary.last[metric].toLocaleString()}
                      {metric === "topWeight" ? " lb" : ""}
                    </span>
                    <Badge
                      variant="secondary"
                      className={
                        summary.delta > 0
                          ? "font-mono font-normal text-emerald-500"
                          : summary.delta < 0
                            ? "font-mono font-normal text-rose-500"
                            : "font-mono font-normal"
                      }
                    >
                      {summary.delta > 0 ? "+" : ""}
                      {summary.delta.toLocaleString()}
                      {summary.pct !== 0 &&
                        ` (${summary.pct > 0 ? "+" : ""}${summary.pct.toFixed(1)}%)`}
                    </Badge>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {points.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">
                  No data for this exercise.
                </p>
              ) : points.length === 1 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">
                  Log this exercise on another day to see your progress trend.
                </p>
              ) : (
                <div className="h-72 w-full -ml-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={points}
                      margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
                    >
                      <CartesianGrid
                        stroke="var(--border)"
                        strokeDasharray="3 3"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="label"
                        stroke="var(--muted-foreground)"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        stroke="var(--muted-foreground)"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        width={48}
                      />
                      <Tooltip
                        contentStyle={{
                          background: "var(--popover)",
                          border: "1px solid var(--border)",
                          borderRadius: "var(--radius)",
                          fontSize: 12,
                        }}
                        labelStyle={{ color: "var(--muted-foreground)" }}
                        formatter={(value) => {
                          const n = Number(value);
                          return [
                            metric === "topWeight"
                              ? `${n} lb`
                              : n.toLocaleString(),
                            metric === "topWeight"
                              ? "Top set"
                              : metric === "volume"
                                ? "Volume"
                                : "Total reps",
                          ];
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey={metric}
                        stroke="var(--primary)"
                        strokeWidth={2}
                        dot={{ fill: "var(--primary)", r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
