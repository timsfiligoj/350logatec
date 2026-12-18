// Koledar odvozov odpadkov za vsa leta, za katera imamo podatke.
// Novo leto dodaš tako, da ustvariš schedule-<leto>.ts in ga vpišeš v SCHEDULES.

import { schedule2026 } from './schedule-2026';
import { schedule2027 } from './schedule-2027';

export type WasteType = 'E' | 'M' | 'B';

export interface CollectionDay {
  date: string; // ISO format YYYY-MM-DD
  types: WasteType[];
  okolisEM?: number; // 1-12 za E/M
  okolisB?: number;  // 1-2 za B
}

const SCHEDULES: Record<number, Record<string, string[]>> = {
  2026: schedule2026,
  2027: schedule2027,
};

const YEARS = Object.keys(SCHEDULES).map(Number).sort((a, b) => a - b);
export const SCHEDULE_FIRST_YEAR = YEARS[0];
export const SCHEDULE_LAST_YEAR = YEARS[YEARS.length - 1];

// Vsi datumi po ključih (E1, M1, ... B2) čez vsa leta, urejeni.
const schedule: Record<string, string[]> = {};
for (const year of YEARS) {
  for (const [key, dates] of Object.entries(SCHEDULES[year])) {
    (schedule[key] ??= []).push(...dates);
  }
}
for (const dates of Object.values(schedule)) dates.sort();

// Datum (YYYY-MM-DD) po slovenskem času, ne glede na časovni pas strežnika.
export function dateInLjubljana(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Ljubljana',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function getCollectionDates(okolisEM: number, okolisB: number): CollectionDay[] {
  const byDate = new Map<string, CollectionDay>();

  const add = (key: string, type: WasteType) => {
    for (const date of schedule[key] ?? []) {
      const existing = byDate.get(date);
      if (!existing) {
        byDate.set(date, type === 'B' ? { date, types: [type], okolisB } : { date, types: [type], okolisEM });
      } else if (!existing.types.includes(type)) {
        existing.types.push(type);
        if (type === 'B') existing.okolisB = okolisB;
      }
    }
  };

  add(`E${okolisEM}`, 'E');
  add(`M${okolisEM}`, 'M');
  add(`B${okolisB}`, 'B');

  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function getNextCollection(okolisEM: number, okolisB: number, fromDate: Date = new Date()): CollectionDay | null {
  const today = dateInLjubljana(fromDate);
  return getCollectionDates(okolisEM, okolisB).find(d => d.date >= today) || null;
}

export function getUpcomingCollections(okolisEM: number, okolisB: number, days: number = 30): CollectionDay[] {
  const today = dateInLjubljana();
  const end = addDays(today, days);
  return getCollectionDates(okolisEM, okolisB).filter(d => d.date >= today && d.date <= end);
}

export function isCollectionTomorrow(okolisEM: number, okolisB: number): CollectionDay | null {
  const tomorrow = addDays(dateInLjubljana(), 1);
  return getCollectionDates(okolisEM, okolisB).find(d => d.date === tomorrow) || null;
}
