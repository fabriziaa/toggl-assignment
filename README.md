# toggl-assignment

**Try it live: https://toggl-assignment-omega.vercel.app/** (best on a desktop screen, 1440px wide or more)

It's 09:12 on Tuesday, a freelancer's second day on Toggl Track. The timer they started on their phone for a 16:30 call yesterday is still running. Two of yesterday's logs overlap, and nothing is logged from 14:30 to 16:30, which their plan had down as client work.

This prototype, **Review yesterday**, is how they'd fix that day on the web and see the result on their phone: Toggl catches the running timer before it gets saved at 16h 42m, walks them through yesterday one issue at a time, and the phone shows the same corrected day.

## Run it

```bash
npm install
npm run dev
```

The laptop and the phone sit side by side and share one state, so a fix on one shows on the other. **Reset scenario** in the top bar restores the starting data. The clock starts at Tue 15 Dec, 09:12 and ticks in real time.

## Things to try

1. Stop the running timer from the top bar. Because it started yesterday, Toggl asks first and suggests 17:00, when the call's calendar event ended.
2. Start today's work from the ▶ on Tuesday's "Onboarding deck" block, or from the sidebar. That would also end yesterday's timer at the current time, so the same question comes up.
3. Open the review from the banner or the "3 issues" warning on Monday. The timer and the overlap each come with a suggested fix you can preview on the timeline. For the unlogged gap, the review asks whether you were working. Every fix can be undone, an issue can be marked as right, and you can finish with something skipped: it stays flagged on Monday.
4. Watch the phone after each fix on the web, or stop the timer from the phone and watch the web update.

## How it's built

- React 19, TypeScript, Vite
- [Mantine](https://mantine.dev) as the component library, themed with colours, type and radii sampled from Toggl's web app
- Zustand for the state the web and phone share
- Tabler icons

```
src/
  data/scenario.ts     fake entries, planned blocks and calendar events
  lib/issues.ts        detection: runaway timer, overlap, unlogged planned time
  lib/fixes.ts         fixes as before/after entry sets, so each can be undone
  store.ts             shared state, simulated clock, review list
  web/                 calendar, top bar catch, review, done
  phone/               timer, day lists, sync notice
```

## Assumptions

- One client (Lumen Studio) and one timezone; every entry is billable.
- Google Calendar is connected, and the call is a calendar event. Without an event, the suggestion falls back to the end of the planned block.
- Detection thresholds:
  - a timer is flagged when it runs 30+ minutes past its event or planned block, or crosses midnight;
  - overlaps over 1 minute are flagged;
  - unlogged stretches of 30+ minutes inside planned time are flagged.
- Sync between devices is immediate, with a short simulated delay on the phone.

## Not built

- Flagging overlaps while logging.
- Delivering the phone nudge (only the opt-in is shown).
- Conflicts when the phone is offline while the web is fixing the same entry.
- Editing entries on the phone.
- Days with several clients.
