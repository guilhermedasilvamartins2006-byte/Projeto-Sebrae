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
  | { kind: "shift"; label: string }
  | { kind: "rest"; label: "Folga" };

export interface ScheduleWorker {
  id: string;
  name: string;
  schedule: Record<Weekday, ScheduleEntry>;
}
