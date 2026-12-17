import type { ChrononutritionPlan } from './crononutrition';

function toIcsTimestamp(dateYmd: string, hhmm: string): string {
  const cleanDate = dateYmd.replace(/-/g, '');
  const [h, m] = hhmm.split(':');
  return `${cleanDate}T${h}${m}00`;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatUtcStamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

/**
 * Generates an RFC 5545 .ics calendar file for peri-workout windows (TRAINING)
 * or postprandial NEAT walks (REST).
 */
export function generatePeriWorkoutIcs(params: {
  date: string;
  plan: ChrononutritionPlan;
  now?: Date;
}): string {
  const dtStamp = formatUtcStamp(params.now);
  const events: string[] = [];

  if (params.plan.dayType === 'TRAINING' && params.plan.windows.length > 0) {
    for (const win of params.plan.windows) {
      const uid = `glico-${params.date}-${win.id.toLowerCase()}@glico-os.local`;
      const summary = `GLICO OS: ${win.title}`;
      const description = [
        `Carbos: ${win.carbsPrescription}`,
        `Proteína: ${win.proteinPrescription}`,
        `Grasas: ${win.fatsPrescription}`,
        `Hidratación/Na: ${win.hydrationAndSodium}`,
      ].join('\n');

      events.push(
        [
          'BEGIN:VEVENT',
          `UID:${uid}`,
          `DTSTAMP:${dtStamp}`,
          `DTSTART:${toIcsTimestamp(params.date, win.startTime)}`,
          `DTEND:${toIcsTimestamp(params.date, win.endTime)}`,
          `SUMMARY:${escapeIcsText(summary)}`,
          `DESCRIPTION:${escapeIcsText(description)}`,
          'END:VEVENT',
        ].join('\r\n')
      );
    }
  } else {
    const restWalks = [
      { id: 'neat-1', start: '13:30', end: '13:50', label: 'Caminata Postprandial 1 (NEAT 15-20m)' },
      { id: 'neat-2', start: '17:30', end: '17:50', label: 'Caminata Postprandial 2 (NEAT 15-20m)' },
      { id: 'neat-3', start: '21:00', end: '21:20', label: 'Caminata Postprandial 3 (NEAT 15-20m)' },
    ];
    for (const walk of restWalks) {
      events.push(
        [
          'BEGIN:VEVENT',
          `UID:glico-${params.date}-${walk.id}@glico-os.local`,
          `DTSTAMP:${dtStamp}`,
          `DTSTART:${toIcsTimestamp(params.date, walk.start)}`,
          `DTEND:${toIcsTimestamp(params.date, walk.end)}`,
          `SUMMARY:${escapeIcsText(`GLICO OS: ${walk.label}`)}`,
          `DESCRIPTION:${escapeIcsText('Día de descanso: meta 10.000-12.000 pasos y activación AMPK sin picos insulínicos.')}`,
          'END:VEVENT',
        ].join('\r\n')
      );
    }
  }

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GLICO OS v2.0//Crononutricion//ES',
    'CALSCALE:GREGORIAN',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function downloadIcsFile(icsContent: string, filename: string): void {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
