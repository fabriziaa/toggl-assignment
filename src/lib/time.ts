// All times are minutes since Monday 00:00 of the scenario week.
export const DAY = 1440;

const pad = (n: number) => String(n).padStart(2, '0');

export const dayOf = (m: number) => Math.floor(m / DAY);

export const fmtClock = (m: number) => {
  const inDay = ((Math.floor(m) % DAY) + DAY) % DAY;
  return `${pad(Math.floor(inDay / 60))}:${pad(inDay % 60)}`;
};

export const fmtDur = (m: number) => {
  const total = Math.max(0, Math.round(m));
  const h = Math.floor(total / 60);
  const r = total % 60;
  return h > 0 ? `${h}h ${pad(r)}m` : `${r}m`;
};

export const fmtTimer = (m: number) => {
  const secs = Math.max(0, Math.floor(m * 60));
  const h = Math.floor(secs / 3600);
  return `${h}:${pad(Math.floor((secs % 3600) / 60))}:${pad(secs % 60)}`;
};

/** "HH:MM" -> minutes within a day, or null when invalid. */
export const parseClock = (value: string): number | null => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const min = Number(match[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
};

export const DAY_NAMES = ['Mon 14 Dec', 'Tue 15 Dec'];
export const DAY_SHORT = ['Mon', 'Tue'];
export const DAY_NUM = [14, 15];
