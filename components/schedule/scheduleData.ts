import type { ScheduleDay, ScheduleEntry, ScheduleWorker } from "./types";

const shift = (label: string): ScheduleEntry => ({ kind: "shift", label, hours: 8 });
const rest: ScheduleEntry = { kind: "rest", label: "Folga", hours: 0 };

export const scheduleDays = [
  { key: "monday", label: "Segunda-feira" },
  { key: "tuesday", label: "Terça-feira" },
  { key: "wednesday", label: "Quarta-feira" },
  { key: "thursday", label: "Quinta-feira" },
  { key: "friday", label: "Sexta-feira" },
  { key: "saturday", label: "Sábado" },
  { key: "sunday", label: "Domingo" },
] satisfies readonly ScheduleDay[];

export const sampleSchedule = [
  {
    id: "ana-costa",
    name: "Ana Costa",
    schedule: {
      monday: shift("08h–16h"),
      tuesday: shift("08h–16h"),
      wednesday: shift("08h–16h"),
      thursday: shift("08h–16h"),
      friday: shift("08h–16h"),
      saturday: rest,
      sunday: rest,
    },
  },
  {
    id: "bruno-lima",
    name: "Bruno Lima",
    schedule: {
      monday: rest,
      tuesday: rest,
      wednesday: shift("12h–20h"),
      thursday: shift("12h–20h"),
      friday: shift("12h–20h"),
      saturday: shift("12h–20h"),
      sunday: shift("12h–20h"),
    },
  },
  {
    id: "camila-rocha",
    name: "Camila Rocha",
    schedule: {
      monday: shift("14h–22h"),
      tuesday: shift("14h–22h"),
      wednesday: shift("14h–22h"),
      thursday: rest,
      friday: rest,
      saturday: shift("14h–22h"),
      sunday: shift("14h–22h"),
    },
  },
  {
    id: "diego-alves",
    name: "Diego Alves",
    schedule: {
      monday: rest,
      tuesday: shift("06h–14h"),
      wednesday: shift("06h–14h"),
      thursday: shift("06h–14h"),
      friday: shift("06h–14h"),
      saturday: shift("06h–14h"),
      sunday: rest,
    },
  },
] satisfies readonly ScheduleWorker[];
