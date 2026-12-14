/** iCalendar (.ics) and Google Calendar links for entry deadlines. */

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

function esc(s: string) {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Fold lines to 75 octets as RFC 5545 requires. */
function fold(line: string) {
  const out: string[] = [];
  let cur = '';
  for (const ch of line) {
    if (Buffer.byteLength(cur + ch) > 73) { out.push(cur); cur = ' ' + ch; } else cur += ch;
  }
  out.push(cur);
  return out.join('\r\n');
}

export interface DeadlineEvent {
  uid: string; title: string; closesAt: Date; description: string; url: string;
}

export function deadlineIcs(e: DeadlineEvent): string {
  const start = new Date(e.closesAt.getTime() - 30 * 60 * 1000);
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Snooker World//Registration//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${e.uid}@snooker-world`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(e.closesAt)}`,
    `SUMMARY:${esc(e.title)}`,
    `DESCRIPTION:${esc(e.description)}`,
    `URL:${e.url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'TRIGGER:-P3D', 'END:VALARM',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'TRIGGER:-P1D', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function googleCalendarUrl(e: DeadlineEvent): string {
  const start = new Date(e.closesAt.getTime() - 30 * 60 * 1000);
  const p = new URLSearchParams({
    action: 'TEMPLATE', text: e.title, dates: `${stamp(start)}/${stamp(e.closesAt)}`,
    details: `${e.description}\n${e.url}`,
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
