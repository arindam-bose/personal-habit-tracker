# Habit Tracker: extended README

How the tracker is built and why: the stack, the data model, how every score and
streak is worked out, storage and backups, the Notion importer, and the tests. For
what the tracker is and how to use it, start with the [README](README.md).

A static site: Vite + Preact (with signals) + TypeScript, built to plain files. All
data lives in the browser's IndexedDB; a JSON file per year is the backup, and can be kept
in a folder the user connects, where the browser allows it. There is
no server. It is built the same way as the
[Money Tracker](https://github.com/arindam-bose/personal-money-tracker), and keeps
its conventions and wording where the two meet.

## Running it

Needs Node 22 (`nvm use` picks it up from `.nvmrc`).

```sh
npm install
npm run dev        # dev server with hot reload
npm test           # unit tests (Vitest)
npm run typecheck  # app and tests (two tsconfigs, see below)
npm run build      # typecheck, then the static site in dist/
npm run preview    # serve dist/ locally
```

`vite.config.ts` sets `base: "./"`, so `dist/` works from any sub-folder of a
website.

**Deploying.** `.github/workflows/deploy.yml` runs the tests, builds, and publishes
`dist/` to GitHub Pages on every push to `main`. Pages must be set to deploy from
**GitHub Actions** (Settings > Pages > Source), not from the branch: the branch holds
the source, whose `index.html` loads `/src/main.tsx`, which browsers can't run.

The app's version is `version` in `package.json`, shown in the header after the
name. It reads `vX.0.Y`: X is the major release, Y counts the updates in between.
Bump Y with every committed change, and keep `package-lock.json` and the README's
"**Version X.0.Y**" line in step (`tests/readme.test.ts` fails if the README
drifts, which stops the deploy). Set `released` in `package.json` to that day
("YYYY-MM-DD") too: the About card on the Settings page shows the version and date
from the two.

Versions: Preact is held on 10.x, as in the Money Tracker. TypeScript is strict,
including `noUncheckedIndexedAccess`.

## Layout

| Path | What it holds |
|---|---|
| `src/types.ts` | The data model. Read this first. |
| `src/dates.ts` | `YYYY-MM-DD` dates: ranges, weeks, months, and how they read. All arithmetic in UTC. |
| `src/habits.ts` | What a habit is: when a value meets its goal, reading typed times and numbers, how values read, new ids, the starter habits. |
| `src/notes.ts` | Searching the notes: every word in any order, case and accents folded, "quoted words" together; where each match is, to mark it. The web addresses in a note (`findLinks`: http, https and www only, so no other kind of link), for the Notes page to link. |
| `src/score.ts` | Every score, streak and report figure. Plain functions, no UI. |
| `src/setup.ts` | Changing a year's habits and start day, and what the next year starts with when one is closed. Pure functions. |
| `src/validate.ts` | Checks an imported file before anything is stored. |
| `src/db.ts` | IndexedDB storage. |
| `src/backup.ts` | JSON import and export, and backup file names. |
| `src/folder.ts` | Saving to a connected folder: which side wins when the tracker and a file differ, and where it stands. `src/file-system.d.ts` has the browser types it needs that TypeScript leaves out. |
| `src/storage.ts` | Asking the browser to keep the data; when to remind about a backup; "Last updated". |
| `src/state.ts` | The open year as Preact signals, and the actions that change it. |
| `src/importing.ts` | Importing a backup file, one at a time: checked first, a stored year replaced only on a yes, then opened. |
| `src/routes.ts` | Which page an address opens, including old page names (`#/today`, `#/calendar`, `#/heatmaps`). |
| `src/demo.ts` | The demo file on the Settings page. |
| `src/device.ts` | The browser and system, for backup file names. |
| `src/theme.ts` | Light or dark: the Settings choice, or following the device. |
| `src/offline.ts`, `src/service-worker.js` | The offline copy: registering it, its status, checking for updates. |
| `src/install.ts` | Putting the tracker on the home screen. |
| `src/share.ts` | Share the tracker: the share sheet on a phone, the link copied on a computer; the Buy me a coffee link. |
| `src/analytics.ts` | Google Analytics, only with consent: the cookie banner's answer, loading and switching off GA. |
| `src/views/` | One Preact view per page, plus `today.tsx` (the day log at the top of the Dashboard), `chart.tsx` (the ECharts wrapper), `common.tsx` (the no-year notice, the score bar, the year heatmap), `icons.tsx`, `modal.tsx` (the dialog every popup uses), `help.tsx` (a card's ? with its description, as in the Money Tracker), `importer.tsx` (importing from anywhere, one file at a time: the top bar's Import, Settings' Import JSON, a file dropped on any page, the Replace? dialog and the notice), `folder.tsx` (saving to a folder: the Settings card, the status strip's words and the question when both sides changed), `connect-folder.tsx` (its button), `grid-keys.ts` (arrow keys in the Week view's table), `about.tsx` (the About card), `support.tsx` (the Support card), `more-tools.tsx` (More from the same maker: the Money Tracker and the RDR2 Crafting Guide, in the README's words) and `hooks.ts` (closing a menu). |
| `tools/notion_import.py` | Python: a Notion Habit Tracker export to a year file. |
| `tests/` | Vitest. `helpers.ts` builds small synthetic years. |
| `data/` | Your own Notion exports. Git-ignored; never commit it. |

## Data model

One year is one `YearFile` (`src/types.ts`): its **habits** and its **days**. Users
log days; habits are set up once and changed now and then.

- **A habit** has an id, a name, an emoji (may be empty) and a kind:
  - `check`: done or not. A day holds `true`, or nothing.
  - `duration`: a time in **whole minutes** (0 to 1440), typed as h:mm. Its goal is
    `{ op: "atLeast" | "atMost", value }` in minutes.
  - `number`: a count, whole or decimal, with an optional unit ("glasses") and a goal.
  A time or number habit without a goal is met by any value logged.
- **A day** (`DayLog`) is stored only when it holds something: `values` by habit id,
  and an optional note. A habit left out of `values` wasn't done. A day emptied of
  everything is deleted, not kept empty.
- **Ids are stable across years.** A habit's id comes from its name when it is
  added (`habitId`: "h_cold-shower", or "h_cold-shower-2" if taken), and never
  changes on a rename. Over the years and the streaks follow habits by id, and the
  Notion importer makes the same ids from the same names, so one habit in two
  years lines up.
- **`from` and `to`** are a habit's first and last days, for one added or stopped
  partway through the year. Days outside them neither score the habit nor break its
  streak. A `from` on or before the year's start is dropped, as is a `to` of
  December 31.
- **Dates are `YYYY-MM-DD` strings**, and every day is inside its year, on or after
  its `start`.
- **Nothing computed is stored.** Scores, streaks and reports are worked out from the
  days each time (a year is at most 366 small rows; this is fast).

A habit's kind can't change once it has days logged (`withHabit` refuses, and says
to stop it and add a new one), and two habits can't share a name.

## How the scores are worked out

`src/score.ts`, on a `Tracked` year (the setup and its days in a map by date). These
are the Notion tracker's rules, so imported years score exactly as they did there;
`tests/real-data.test.ts` holds them to it.

- **The days that count** run from the year's first day (`start`, or January 1) to
  its last day come: today, or December 31 for a past year (`countedDays`). Days
  still to come never count.
- **A day's score** is the share of the habits counting that day which were met, out
  of 100: six of nine is 66.67 (`dayScore`). A day with nothing logged scores 0 once
  it has come. A day with no habit counting has no score.
- **A month's or year's score** is the average of its days' scores (`periodStats`,
  `monthStats`, `yearStats`). Shown as a percentage ("66.67%", `percent`) or, as
  Notion did, rounded out of 100 (`points`).
- **A perfect day** meets every habit counting that day.
- **A habit's rate** is the share of the days it counted on that it was met; time
  and number habits also get the sum and average of the days with a value.
- **The heatmap's shade** (`level`) is 0 for nothing met, 1 to 4 in quarters, 5 for
  a perfect day.

### Streaks

A streak is the days in a row a habit was met (or, for the perfect-day streak, days
in a row that were perfect), worked out by `chainRun`:

- Days the habit doesn't count on are skipped: they neither add to a run nor break it.
- **Today doesn't break a streak** until it's over: not done yet, the current streak
  is the run up to yesterday.
- **Across years**: `state.ts` loads every stored year before the open one
  (`earlier`, `chain`), so a run on December 31 carries on into January 1, and the
  best is the longest in any stored year. It joins only when both years are stored,
  the later one is tracked from January 1, and the habit counts from its first day.
- **Carried in**: closing a year stores the streaks running on December 31 in the
  next year's `streaksIn` (`closingStreaks`; `perfect` for the perfect-day streak).
  Where the year before isn't stored (a new device, or it was deleted), the run
  starts from that number instead of 0.

## Storage

`src/db.ts`. One IndexedDB database, `habit-tracker`, with three stores:

- `years`: one `YearSetup` per year (habits, start day, `closed`, the carried-in
  streaks, the change times and `lastBackupAt`), keyed by year.
- `days`: one `DayLog` per logged day, keyed by `[year, date]`.
- `settings`: app-wide values (the year last opened, the first day of the week, the
  connected folder and what was last agreed with it).

Replacing a year on import runs in one transaction: if anything fails, the old data
stays. Saving a setup with days (deleting a habit takes its values off every day)
is one transaction too (`putChange`). The app calls `navigator.storage.persist()` on
start so the browser doesn't clear the data under storage pressure; the Settings
page shows whether it agreed.

### Offline copy

`src/service-worker.js` is the service worker. It is plain JavaScript outside the
bundle: the `serviceWorker` plugin in `vite.config.ts` fills in the version and the
list of built files, and writes it as `dist/sw.js`. Built files carry content
hashes, so all of them are cached on install and served from the cache; only the
page itself goes to the network first. The cache is named `habit-tracker-v<version>`,
and a new build makes a new `sw.js`, so every deploy reaches people as an update: it
downloads by itself, and the top bar offers **Reload**. **Check for updates** on the
Settings page asks for it straight away. There is no service worker in development
(`npm run dev`), so edits always show.

### Light and dark

`src/theme.ts` holds the choice from the Settings page: System (the default), Light
or Dark. It lives in `localStorage` under `habit-tracker-theme`, on this device only,
so backups and Erase everything leave it alone. The page shows the result as
`data-theme="light" | "dark"` on `<html>`, and `style.css` swaps every colour token
under it. A small inline script in `index.html` sets it before the first paint, so
there is no flash of the wrong theme. Charts read the tokens and redraw when `theme`
changes. The Dashboard's Day or Week choice is kept per tab, in `sessionStorage`.

### State changes

`src/state.ts` holds the open year in a signal (`current`). Every change goes
through an action that writes to IndexedDB first, then updates the signal.
**Actions run one at a time** (`inTurn`), each reading the latest state when its
turn comes, so ticking habits quickly can't have one save overwrite another;
`tests/state.test.ts` guards against it.
Each change is announced to other open tabs (`followOtherTabs`, a BroadcastChannel), which
load the year again, so no tab writes an old copy back. A closed year refuses every change, as does
a day before the start or still to come. A save that lands after the year picker
moved to another year is stored but not shown.

### Starting partway through a year

A year can start on any day: `start` in the year file (left out, it is January 1).
Days before it can't be logged, and don't count in any score. The start can be moved
on the Habits page (`withStart`), but not past a day already logged. A year started
late doesn't join streaks from the year before; it starts from the carried-in ones.

### Backups

A backup is the year's `YearFile`, downloaded from the Settings page or the top bar's
**Backup** button, which is there for the open year on every page but Over the years
(just its icon on a phone). Both go through `backUpYear` in `state.ts`, in turn with
the changes being saved. The button turns into a red reminder for an open year with
days logged that was never backed up, or that changed since a backup at least 7 days
old, in its days or its setup (`backupDue` in `storage.ts`). Importing a file counts
as a backup made at its `exportedAt` time. Importing over a stored year first asks in a
dialog (`ReplaceDialog` in `settings.tsx`, as in the Money Tracker): days logged, habits
and last updated in the tracker and in the file side by side, rows that differ
tinted (`--diff-bg`), and a warning when the tracker's changes are newer. JSON keys are written in a fixed order and
days oldest first, so two backups of the same year diff cleanly.

Backups are named `habit-tracker-<year>_<date>_<time>_<browser>_<system>.json`
(`backupFileName` in `backup.ts`, `src/device.ts`), e.g.
`habit-tracker-2026_2026-11-11_21-30-05_chrome_linux.json`: local time, to the
second, so backups from different days and devices sit side by side.

A backup holds everything needed to rebuild the year on a clean device:

- `start`, when the year was started partway through.
- `lastChangedAt`, when a day's log last changed, and `setupChangedAt`, when the
  habits or the start day last changed. "Last updated", in the strip under the top
  bar, is the later of the two (`lastUpdatedAt`). Left out until the first change.
- `closed: true` for a closed year, so it comes back read-only.
- `streaksIn`, the streaks carried in from the year before.
- `settings.weekStart`, the first day of the week. It is app-wide, so importing
  applies it only to a device that has none saved yet.

All of these are optional on import, so older backups still import.
`tests/transfer.test.ts` moves a year that uses every optional field to a clean device
and back, and checks the second backup is byte for byte the first; its file is typed
`Required<YearFile>`, so a field added later must be added there too. Left out on
purpose: `lastBackupAt` (an import counts as a backup at `exportedAt`), the year last
opened, the theme and the Day or Week choice.

`validate.ts` checks every file before anything is stored and lists every problem in
words, so a hand-edited file can be fixed: unknown habit kinds, values of the wrong
type, days outside the year or before the start, values for habits that aren't
there, duplicate days or ids. A Money Tracker file is recognised and turned away by
name.

### Saving to a folder

`src/folder.ts`, with the File System Access API, so only where `showDirectoryPicker`
exists (Chromium browsers). The folder's handle is stored in `settings`. The page never
learns the folder's path, only its name. On a later visit the browser may want it allowed
again, which takes a click (`reconnectFolder`).

IndexedDB stays the working copy and the folder mirrors it: one
`habit-tracker-<year>.json` per year (`folderFileName`), in the backup's format. Every
action in `state.ts` raises `changes`; a second after the first one, `syncFolder` goes
through every year, stored or in the folder. It also runs on start and whenever the tab or
its window is left or come back to. Syncs run one at a time, across tabs too (a Web Lock).

`folderSynced` keeps, per year, a hash of the content the two last agreed on
(`contentHash`: not the export or change times, nor the app-wide settings). Then, in
`syncYear`:

| The tracker's year | The file | What happens |
|---|---|---|
| changed or new | unchanged or missing | the file is written |
| unchanged or never stored | changed or new | the file is loaded |
| changed | changed | the user is asked (`differs`) |
| stored | can't be read | left alone until the user says to save over it (`damaged`) |
| any | in use by another program | tried again next time, without holding up the other years (`failed`) |
| deleted here | any | left alone, and not loaded back |

Change times can't decide it: closing a year doesn't set them, and clocks differ. A
deleted year is kept as `""`, which matches nothing, so starting that year again asks
before its old file is replaced. A load runs in turn with the other actions and checks
the tracker's year is still what it was when that was decided. It waits (`waiting`) while a
dialog is open or an existing item is being edited (a form with `data-editing`), so Save can't
put the old version back. An empty file, left by a first save cut short, counts as missing. The first day of the week
goes into a file with the next change to its year, not by itself.

### Closing a year

`closeYear` makes the year read-only and starts the next one (`nextYearFile` in
`setup.ts`): the habits still counting on December 31, each for the whole year (their
first and last days don't carry), the streaks running on December 31, and no days. If
the next year already exists, only its carried-in streaks are updated. The Settings
page downloads the year's backup first. A closed year can be reopened.

## Pages

| Page | File | Notes |
|---|---|---|
| Dashboard | `views/dashboard.tsx`, `views/today.tsx` | The main page. The day log on top (Day or Week view), the year at a glance below: the score tiles, the heatmap, the year month by month (`monthPassed`, `monthStats`), the streaks and the month by habit. Old `#/today` links open it. |
| Habitmaps | `views/habitmaps.tsx` | A heatmap of the day score, then one per habit. Clicking a day opens it on the Dashboard (`selectedDay`). Old `#/calendar` and `#/heatmaps` links open it. |
| Reports | `views/reports.tsx` | Loaded on demand (see Charts). Overview (ending with the year's report card), a report card for every month, and More on this: habits month by month, and times and numbers against their goals by month and by weekday (`weekdayStats`, counted as a month's are). |
| Notes | `views/notes.tsx` | Every day's note in the open year, newest first or oldest first (a choice kept for the tab, as on the Money Tracker's Ledger), with a search box (`searchNotes` in `notes.ts`) that keeps what's typed while the tab is open. 30 notes show at a time (`PAGE`), with Show more and Show fewer below, as on the Money Tracker's Ledger; a new search, order or year starts again from 30. The edit button (✎) opens the note in the Week view's dialog (`views/note-dialog.tsx`) and saves it with `setNote`; where the day can't be changed (`lockedReason`: a closed year, or a day before tracking starts or still to come) a lock takes its place, at the same size, saying why on hover and to screen readers. Clicking a day opens it on the Dashboard. |
| Habits | `views/habits.tsx` | Add, change, reorder, stop and delete habits; the day tracking starts. |
| Over the years | `views/years.tsx` | In the menu only with two or more years; the year picker shows "All years" there. Loads every year (`loadAllYears`). The year still under way is marked *. Loaded on demand with the charts. |
| Settings | `views/settings.tsx`, `views/about.tsx` | Your data (back up, close, reopen, delete years), import, start a year, the demo file, the first day of the week, appearance, offline, the home screen, erase everything, Support the tracker, More from the same maker, About. |

Routing is by URL hash (`#/reports`), which works on any static host.

### Keyboard

On the Dashboard's Day view: <kbd>←</kbd> / <kbd>→</kbd> the day before or after,
<kbd>T</kbd> today. In the Week view's table, the arrow keys move between the
boxes (`views/grid-keys.ts`) and <kbd>Space</kbd> ticks one; in a box with text, <kbd>←</kbd> /
<kbd>→</kbd> leave it from the text's ends. In a time or number box, <kbd>Enter</kbd> saves
(and in the Week view goes to the next day) and <kbd>Esc</kbd> puts back what was there. On Notes: <kbd>/</kbd> jumps to the search
(which a mouse or trackpad also starts in, as on the Money Tracker's Ledger, though not a touch
screen, where it would pop up the keyboard); <kbd>Esc</kbd> clears it, and again leaves it. The
About card lists them too.

## Charts

`views/chart.tsx` wraps ECharts 6 and registers only the parts used (bar, line;
grid, legend, mark line, tooltip; SVG renderer). A chart type or component used
without being registered draws nothing, silently: register it there first. The
Reports and Over the years pages are separate chunks loaded when first opened
(`chartPage` in `app.tsx`), so ECharts never slows the rest of the app; a tab left
open across a release offers **Reload** if the old chunk is gone.

Chart colours are CSS tokens (`--series-1` … `--series-10` in `style.css`), with
separate light and dark steps. The score is always `--series-1`; Over the years gives
habits `seriesColors(10)`. The heatmaps shade one hue (`--heat`) by `level`. Every
chart has its numbers as a table under it. Animation is off under
`prefers-reduced-motion`.

## The Notion importer

`tools/notion_import.py` turns a Notion Habit Tracker export into a `YearFile`:

```sh
python3 -I tools/notion_import.py data/notion/2026 2026 habit-tracker-2026.json
```

It reads the entries database, one row per day: `*Entries*_all.csv` (2026) or
`*Habits Database*_all.csv` (2025). Notion exports `_all` files (every row) next to
filtered views; only those are read. Keep each year's export in
`data/notion/<year>/`.

- Every Yes/No column becomes a check habit, except Notion's own formula columns
  ("Sleep Time OK", "Screen Time OK", "Perfect Score OK").
- "Sleep Time (hh:mm)" and "Screen Time (hh:mm)" become time habits. Their goals come
  from Notion's OK columns: Sleep Time's is at least the shortest sleep Notion called
  OK, Screen Time's at most the longest screen time it called OK.
- Habits keep the order of the database's main view, and their ids come from their
  names, as in the app.
- Days with nothing ticked, no time and no note are left out: they score 0 either way.

Import every year, then close the earlier one so its streaks carry into the later.

## Tests

`npm test` runs everything; `npm run typecheck` checks app and tests (the tests have
their own `tests/tsconfig.json` so Node's types stay out of the app).

- **Unit tests** (`score`, `habits`, `validate`, `demo`) run on small synthetic years
  from `tests/helpers.ts`, with expected numbers worked out by hand.
- **Storage tests** (`state.test.ts`) use `fake-indexeddb` (`tests/setup.ts`): logging
  and clearing a day, quick changes made before the first is saved, refusing days to
  come, deleting a habit with its values, streaks across stored years, a save landing
  after the year switched, closing a year.
- **Backup test** (`transfer.test.ts`): a year with every optional field survives a
  move to a clean device unchanged; a backup's settings never undo a device's own;
  importing over a year leaves none of the old days behind.
- **Folder test** (`folder.test.ts`): against a stand-in folder, each row of the table
  under Saving to a folder, a change landing while a file is read, a folder that's gone or
  not allowed, and disconnecting and erasing leaving the files.
- **Share test** (`share.test.ts`): a phone opens its share sheet, a computer copies the
  link, closing the sheet (or a second tap while it's open) says nothing, a sheet that fails falls back to copying, and a Cmd-, Ctrl- or Shift-click is left to the browser.
- **Small pieces of the pages**: `chart-room.test.ts` (the room a chart leaves for a goal or
  average named past its line), `install.test.ts` (what On your home screen shows once the
  browser's prompt is answered), `consent.test.ts` (Cookie settings hands itself to the banner,
  so focus can go back to it).
- **README test**: the README names the version in `package.json`.
- **Real-data tests** (`tests/real-data.test.ts`) run for each `data/notion/<year>/`
  present, and are skipped when there is none (as on GitHub): the importer's file is
  valid, and every month's score, every habit's share of days and the year's score
  match Notion's own summaries. The import runs in `beforeAll`, since vitest runs a
  skipped `describe`'s body too.

No real figure is ever written into a test: expected values are read from Notion's
export at test time, so the repository can be public.

## Privacy

- `data/` is in `.gitignore`. Real data never goes into the repository; tests that
  need it read it locally.
- The app makes no network requests of its own: code and charts are bundled, and
  text uses the system's fonts. The one exception is Google Analytics
  (`src/analytics.ts`, the same property as the Money Tracker's), and only once the
  visitor accepts the cookie banner: until then nothing of Google's loads, declining
  later deletes its cookies, and it never runs in development. The answer is kept in
  `localStorage` under `habit-tracker-analytics-consent`; Cookie settings in the About
  card asks again. It counts visits only; it never reads IndexedDB. The README promises
  users their data "is never sent anywhere"; anything that changes that (a font or
  script from another site, a sync feature) must update that promise too.
- **Buy me a coffee** on the Support card is a plain link that opens buymeacoffee.com in a
  new tab, not that site's widget or button image, which would load from its servers.
  Nothing of it loads until it is followed.
