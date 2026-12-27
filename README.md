# SkiTrivia

A daily ski race where every gate asks a trivia question. The slope drops into slow motion while you answer, but the clock keeps running. Everyone gets the same course each day, and your total time is shareable.

**Status:** Phase 2 of 3, ready for the owner to review. See the [roadmap](.planning/ROADMAP.md).

## Play it locally

```bash
npm install
npm run dev
```

## How a run is scored

Total time = skiing + answering + penalties. A right answer gives a speed boost, a wrong or late one adds 4 seconds, and a missed gate adds 6. Missing costs more so that guessing always beats skipping.

## One run a day

Each browser gets one run per day. Closing the page does not reset it: an interrupted run continues where it stopped, and the clock keeps counting if you leave during a question. There are no accounts, so a private window or another browser still gets its own run.

While developing, run `resetToday()` in the browser console to play again.

## Streaks

Finishing a run each day keeps the streak going, however slow it was. Missing a full day ends it. Results are stored only in the player's browser.

## Write questions

Edit [`questions.csv`](questions.csv) in any spreadsheet app and export it as CSV.

| Column | What goes in it |
|---|---|
| `category` | One of the existing categories, or a new one |
| `question` | Up to 60 characters |
| `answer`, `wrong1`, `wrong2` | Up to 20 characters each |
| `difficulty` | 1 easy, 2 medium, 3 hard |
| `status` | `draft` until someone has checked it, then `approved`. Both are playable |

Run `npm test` after editing. It points to the line of any mistake, and names any category too small to go two weeks without a repeat. With 8 categories, each needs at least 15 questions.

Changing the file reshuffles the upcoming days, including today for anyone who has not started. Add questions in batches rather than one at a time.

All 120 questions are currently drafts.

## Where things are

| File | What it does |
|---|---|
| `src/config.ts` | Every number that changes how the game feels |
| `src/race.ts` | Race rules and timing, with no drawing, so they can be tested |
| `src/course.ts` | Builds the day's course from the date |
| `src/questions.ts` | Reads, checks and picks questions |
| `src/daily.ts` | Limits each browser to one run per day |
| `src/history.ts` | Past results, streaks and averages, kept in the browser |
| `src/scene.ts` | Draws the slope |
| `.planning/` | Product brief, requirements, roadmap and current state |

## Credits

All graphics are drawn by code in `src/scene.ts`; there are no image or sound files. Fonts are [Lilita One](https://fonts.google.com/specimen/Lilita+One) and [Figtree](https://fonts.google.com/specimen/Figtree), both under the SIL Open Font License. Code and starter questions were written with Claude Code.
