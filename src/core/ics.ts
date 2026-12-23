import { addDays, at, dayKey, fromKey } from './dates';
import type { Profile } from './types';
const BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const p = (n: number) => String(n).padStart(2, '0');
const local = (d: Date) => `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
const esc = (s: string) => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
/** Repeating training days for any calendar app. Times are "floating", so they stay put when the clocks change. */
export function trainingCalendar(pr: Profile, time: string, minutes: number, planName: string, now = Date.now()): string {
  let d = dayKey(now);
  while (pr.trainDays.length && !pr.trainDays.includes(fromKey(d).getDay())) d = addDays(d, 1);
  const start = at(d, time);
  const stamp = new Date(now).toISOString().replace(/[-:]|\.\d+/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wellness//Training//EN', 'BEGIN:VEVENT', 'UID:training-days@wellness', `DTSTAMP:${stamp}`, `DTSTART:${local(start)}`, `DURATION:PT${minutes}M`,
    `RRULE:FREQ=WEEKLY;BYDAY=${pr.trainDays.map((x) => BY[x]).join(',')}`, `SUMMARY:${esc(`Train: ${planName}`)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Training time', 'TRIGGER:-PT15M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
