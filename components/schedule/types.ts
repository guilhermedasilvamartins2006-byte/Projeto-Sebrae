export type Weekday =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export interface ScheduleDay {
  key: Weekday;
  label: string;
}

export type ScheduleEntry =
  | { kind: "shift"; label: string; hours: number }
  | { kind: "rest"; label: "Folga"; hours: 0 };

export interface ScheduleWorker {
  id: string;
  name: string;
  schedule: Record<Weekday, ScheduleEntry>;
}
