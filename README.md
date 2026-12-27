# SkiPoll

**A daily ski race where every gate asks a trivia question.** One course a day, eight questions, one time to share.

![The skier racing toward a gate at sunset](public/og.png)

### [Play today's course](https://wilsonclaire.github.io/SkiPoll/)

**Status:** live, with playtesting next.

## The idea

Daily games such as Wordle work because everyone faces the same challenge and compares one simple result. Trivia has that social pull too, but it usually means sitting still and tapping answers. SkiPoll asks whether trivia can feel like a race.

The rule every decision was held to: **a run should feel like a race, not a quiz with skiing in between.**

| The question, in slow motion | The result, ready to share |
|---|---|
| <img src="docs/question.png" width="300" alt="A question panel under the skier, who is about to pass a gate"> | <img src="docs/result.png" width="300" alt="The result screen with total time, copy button, streak and recent times"> |

## Decisions that shaped it

| Decision | Alternatives | Why |
|---|---|---|
| Slow motion at gates, clock running | Full stop, or steering through answers | Keeps momentum while leaving time to read |
| A missed gate costs 6s, a wrong answer 4s | Equal penalties | Otherwise skipping questions would be the fastest strategy |
| One run per day, no replays | Unlimited practice runs | The first version allowed replays. After playing it, the owner removed them so shared times stay fair |
| Leaving mid-question keeps the clock running | Pause when the tab is hidden | Looking up an answer should never help |
| Any finished run keeps a streak | Require a minimum score | Hard trivia should not punish someone for showing up |
| Copy button directly under the time | Below the stats | Adding stats pushed it off the screen, and sharing is the point |
| Questions in one spreadsheet file | A database or admin page | Anyone can edit it, and tests catch mistakes |

## What was cut

- **Accounts and a leaderboard.** They need a server and cheat prevention. A copied result covers the social part for now. The cost: a private window gets a second run.
- **Percent right by category.** Interesting, but it crowded the result screen.
- **Sound.** Not needed to find out whether the idea works.

## What playtesting changed

*Not done yet.* Five sessions are planned using the [playtest guide](docs/playtest.md), with success criteria set in advance. Findings and fixes will go here.

## How it was made

The owner set the concept and direction, and playtested each version. Claude Code wrote the code, the graphics and the draft questions, and recommended several of the details above. Work ran in three phases, each with its own scope, review and pull request. The brief, requirements and decisions are in [`.planning/`](.planning/PROJECT.md).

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
| `.github/workflows/ci.yml` | Tests every push, and publishes `main` to the live site |
| `docs/playtest.md` | How to run a playtest and choose what to fix |
| `.planning/` | Product brief, requirements, roadmap and current state |

## Credits

All graphics are drawn by code in `src/scene.ts`; there is no stock art and no sound. The images in this repo are screenshots of the game. Fonts are [Lilita One](https://fonts.google.com/specimen/Lilita+One) and [Figtree](https://fonts.google.com/specimen/Figtree), both under the SIL Open Font License. Code and starter questions were written with Claude Code.
