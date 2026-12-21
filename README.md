# Habit Tracker

**Version 4.0.21** ·
[Use it online](https://arindambose.com/personal-habit-tracker/)

Track your daily habits for a year, January to December, and see how you're doing.

Each day you tick off what you did, and type in times or numbers (sleep, screen time, glasses of
water). The tracker works out the rest: each day's score, your streaks, heatmaps, and monthly and
yearly reports.

## Your data stays with you

There is no account and no server. Everything you log is stored in your own browser, on your own
computer, and is never sent anywhere.

If you say yes when the tracker first asks (or later, under **Cookie settings** in Settings' About
card), Google Analytics counts visits to the site. It never sees what you log, and nothing of
Google's loads unless you say yes.

That also means **you are the backup**. **Backup** in the top bar downloads the open year (an icon
on a phone), and turns red a week after your last backup, if anything changed since. If you clear
your browser data or switch computers, bring that file back with **Import** beside it, or drop the
file anywhere on the page, one at a time: you're asked before a year you already have is replaced.

### Save to a folder

In Chrome, Edge and other browsers like them, the tracker can save to a folder on your computer by
itself. It's optional: **Connect a folder** on the Settings page, or on the empty first screen.

- Every year is saved as a file of its own (`habit-tracker-2026.json`), a second after each change.
  Year files already in the folder are loaded. Dated backups there are left alone.
- The tracker still opens from your browser, so a missing folder never hides your log. The line under
  the top bar says whether it's saved. If it says **Reconnect**, the browser wants you to allow the
  folder again; pick "Allow on every visit" if it's offered.
- A change made to a file, by the tracker on another computer, say, is loaded when you come back to
  the page. If both sides changed, you're asked which to keep.
- Disconnecting, deleting a year or erasing everything leaves the files where they are.

The files are in the backup's format, so any browser can **Import** them. Firefox and Safari can't
connect a folder; there the tracker works as it always has. The tracker sends nothing anywhere, but if
you pick a folder that Dropbox, Google Drive or the like keeps in step, that service has a copy too.

Once opened, the tracker keeps a copy of itself in your browser, so it works without a signal too.
New versions download by themselves; the top bar then offers **Reload**.

## Getting started

1. Open the **Settings** page.
2. **Start a year**: pick a starter set of habits, the same habits as last year, or none, and
   optionally the day you start. Or **import** a Habit Tracker file (`.json`).
3. Add, change or reorder habits on the **Habits** page.
4. Log each day at the top of the **Dashboard**.

Want to look around first? On the Settings page, **Download a demo file** and import it.

## Habits

- **Done / not done**: tick it on the days you do it (Meditation, No smoking).
- **Time**: the day's time as h:mm, met when it's at least or at most a goal
  (Sleep at least 7:30 hrs, Screen time at most 6:00 hrs). Typing 7:45, 7h45 or 7.75 all work.
- **Number**: the day's count, with a goal (Water at least 8 glasses).

A habit added partway through the year counts from the day it's added, so the days before don't
score lower. **Stop** a habit you're giving up: its days so far keep counting, later days don't.

## Scores and streaks

- A **day's score** is the share of its habits met: six of nine is 66.67%. A day with nothing logged
  scores 0 once it has come.
- A **month's or year's score** is the average of its days so far, out of 100.
- A **perfect day** meets every habit.
- A **streak** is the days in a row a habit was met. Today doesn't break it until it's over. With
  earlier years stored, a streak carries on over New Year, and the Dashboard's best is the longest
  in any stored year. Closing a year also keeps the streaks running on December 31 in the next
  year, so they carry on even on a device without the old year.

These are the same rules as the Notion tracker this replaces, so imported years score exactly as
they did there.

## What's in it

- **Dashboard**, the main page. At the top, the day to log: a card per habit to tick or fill in,
  the day's score, a note, and the last seven days as a strip, today last. **Week** shows those
  seven days as a table, for catching up on several days at once; 📝 beside a day opens its note to
  read or change, and a faint 📝 on hover adds one; the arrows step seven days at a time.
  The arrow keys move around the table, space ticks a box, and Enter in a time or number box saves it and goes to the next day. Below it, the year at a glance: today, this week,
  this month and the year; the year as a heatmap; the year month by month, with how much of each
  month has gone by, each habit's share of days met, the average time or number, and the score,
  with the year so far beneath;
  every habit's streak, now and best; and how each habit is going this month against the whole year.
- **Habitmaps**: a heatmap of the day score, and one for each habit. Click a day to open it on the Dashboard.
- **Reports**: the day score through the year, each month's score (to one decimal place) and the
  average by weekday, each with its best and hardest, a report card for every month and for the year, and on **More on this**, habits month by month,
  and times and numbers against their goals, each month and on each weekday. Every chart has its numbers as a table, too.
- **Notes**: every day's note in the year picked in the top bar, newest or oldest first, with a box to search
  them: every word typed must be in the note, in any order, and capitals and accents don't matter
  ("quoted words" are found together). The words found are marked; the ✎ button changes a note right
  there (a lock shows instead where it can't be changed, as in a closed year), and clicking a day opens it on the Dashboard. Web
  addresses in a note (http://, https:// or www.) are links, opened in a new tab.
  <kbd>/</kbd> jumps to the search. 30 notes show at a time,
  with **Show 30 more** below.
- **Habits**: add, change, reorder, stop or delete habits; and the day tracking starts.
- **Over the years**: once two or more years are stored, each year's score, perfect days and habits
  side by side. Habits are followed from year to year by their id.
- **Settings**: start, import, back up, close, reopen and delete years; saving to a folder; the first day of the week;
  light or dark; the offline copy; putting it on your home screen; erasing everything; **Support the
  tracker** (Buy me a coffee, or share the link); the other two tools; and About.

Closing a year downloads its backup, makes it read-only, and starts the next year with the habits
still counting on December 31 and the streaks running then. Add more habits there as you like.

## Handy keys

| Key | Does |
|---|---|
| <kbd>←</kbd> / <kbd>→</kbd> | On the Dashboard's Day view: the day before or after |
| <kbd>T</kbd> | On the Dashboard's Day view: today |
| <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> | In the Dashboard's Week view: move around the table; <kbd>Space</kbd> ticks a box |
| <kbd>Enter</kbd> | On the Dashboard: save a time or number; in the Week view, also go to the next day |
| <kbd>Esc</kbd> | On the Dashboard: undo what's typed in a box; on Notes: clear the search |
| <kbd>/</kbd> | On Notes: jump to the search |

## Bringing in a Notion tracker

`tools/notion_import.py` turns a Notion Habit Tracker export into a file the tracker imports:

```sh
python3 -I tools/notion_import.py data/notion/2026 2026 habit-tracker-2026.json
```

Every Yes/No column becomes a habit, and the Sleep Time and Screen Time columns become time habits,
with goals read from Notion's own "OK" columns. Import each year on the Settings page, then close
the earlier year so its streaks carry into the later one.

## For developers

Vite, Preact with signals, TypeScript and IndexedDB; ECharts for the Reports and Over the years
charts, loaded only when those pages open.

```sh
npm install
npm run dev     # http://localhost:5173
npm test        # unit tests; with data/notion present, also checks every score against Notion's
npm run build   # type-checks, then builds into dist/
```

The build is static: copy `dist/` to any web host, in any folder.

## More from the same maker

Two more free tools, made the same way: no ads, no sign-up, they work offline, and what you enter stays
with you.

- **[Money Tracker](https://arindambose.com/personal-money-tracker/)** ([source](https://github.com/arindam-bose/personal-money-tracker)): what you earn, spend, save and invest, a year at a
  time, with monthly budgets, reports and your net worth.
- **[RDR2 Crafting Guide](https://arindambose.com/rdr2-crafting-guide/)** ([source](https://github.com/arindam-bose/rdr2-crafting-guide)): for Red Dead Redemption 2's story
  mode: what you can craft, what it needs, and what you already have.

---

For how it's built, and how to run, test or change it, see the
[extended README](README_EXTENDED.md).
