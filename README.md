# SkiPoll

**Ski eight gates, collect up to eight letters, find one hidden word.** One course and one word a day, the same for everyone.

![The skier racing toward a gate at sunset](public/og.png)

### [Play today's course](https://wilsonclaire.github.io/SkiPoll/)

## The idea

Daily word games give everyone the same start. SkiPoll makes you earn yours. Each gate you ski through gives you a letter from the day's eight-letter word, so a good run makes the puzzle easier and a bad one leaves you guessing.

The rule every decision was held to: **how you ski should change how you solve.**

| At the finish line | The result, ready to share |
|---|---|
| <img src="docs/word.png" width="300" alt="Collected letters above a grid of guesses and an on-screen keyboard"> | <img src="docs/result.png" width="300" alt="The result screen with guesses used, letters collected, a copy button and stats"> |

## The change of direction

The first version asked a trivia question at every gate and scored total time. It worked, and it went live. But the two halves only met on the clock: knowing an answer did not change the skiing, and skiing well did not change the questions. After playing it, the owner replaced trivia with letters, so the first half now feeds the second. The trivia version is in the [project history](https://github.com/WilsonClaire/SkiPoll/tree/0be583a).

## Decisions that shaped it

| Decision | Alternatives | Why |
|---|---|---|
| Letters are in the word, but not placed | Show each letter in its position | Placed letters would spell the word out and leave no puzzle |
| A gate for every letter | Six gates, leaving two letters unknown | Easier to explain, and a perfect run earns a pure anagram |
| Score is guesses and letters, not time | Keep the clock | Two small numbers say more: how you skied and how you solved |
| No letters still gets six guesses | End the run | One bad run should not end the day |
| Speed builds, gates are narrow and guarded | Uniform difficulty | The skiing has to be hard enough for letters to feel earned |
| Two crashes close the next gate | Only losing speed | Hitting a tree has to cost something the player wants. The first crash is a warning |
| Every course is skied by the computer first | Trust random placement | A perfect run is always possible, which a year of dates is tested for |
| Common words as answers, any real word as a guess | One list for both | Nobody should lose to a word they have never seen |
| Tile shapes differ as well as colors | Color alone | Clues work without telling green from amber |
| One run per day, no replays | Unlimited practice | Keeps shared results fair |

## What was cut

- **Trivia, the clock and time penalties.** See above. The 120 questions stay in the project history.
- **Accounts and a leaderboard.** They need a server and cheat prevention. A copied result covers the social part for now. The cost: a private window gets a second run.
- **Hiding the answers.** The word list is in this repo and in the page, so a determined player can look. That is a fair trade for having no server.
- **Sound.** Not needed to find out whether the idea works.

## What playtesting changed

*Not done yet.* Five sessions are planned using the [playtest guide](docs/playtest.md), with success criteria set in advance. Findings and fixes will go here.

## How it was made

The owner set the concept and direction, and playtested each version. Claude Code wrote the code, the graphics and the word picks, and recommended several of the details above. Work runs in phases, each with its own scope and review. The brief, requirements and decisions are in [`.planning/`](.planning/PROJECT.md).

## Play it locally

```bash
npm install
npm run dev
```

## One run a day

Each browser gets one run per day. Closing the page does not reset it: the run or the guesses continue where they stopped. There are no accounts, so a private window or another browser still gets its own run.

While developing, run `resetToday()` in the browser console to play again. `npx vite build --mode preview` makes a copy with a replay button, for tuning.

Finishing each day keeps a streak going, whether or not the word was found. Missing a full day ends it. Results are stored only in the player's browser.

## Change the words

[`src/words/answers.txt`](src/words/answers.txt) holds the daily words in order, one per day. **It is a spoiler.** Add new eight-letter words at the end, so days already planned stay the same. `npm test` catches repeats and wrong lengths.

`src/words/allowed.txt` holds every word accepted as a guess.

## Tune the skiing

Every number is in [`src/config.ts`](src/config.ts): speed, gate width, how hard a crash hits. If a change makes any day in a year impossible to ski perfectly, the tests fail.

## Where things are

| File | What it does |
|---|---|
| `src/config.ts` | Every number that changes how the game feels |
| `src/race.ts` | Skiing rules, with no drawing, so they can be tested |
| `src/course.ts` | Builds the day's course and proves it can be skied |
| `src/words.ts` | Picks the day's word and marks guesses |
| `src/daily.ts` | Limits each browser to one run per day |
| `src/history.ts` | Past results and streaks, kept in the browser |
| `src/scene.ts` | Draws the slope |
| `.github/workflows/ci.yml` | Tests every push, and publishes `main` to the live site |
| `docs/playtest.md` | How to run a playtest and choose what to fix |
| `.planning/` | Product brief, requirements, roadmap and current state |

## Credits

All graphics are drawn by code in `src/scene.ts`; there is no stock art and no sound. The images in this repo are screenshots of the game. Fonts are [Lilita One](https://fonts.google.com/specimen/Lilita+One) and [Figtree](https://fonts.google.com/specimen/Figtree), both under the SIL Open Font License. The accepted guesses come from [SCOWL](http://wordlist.aspell.net/) by Kevin Atkinson, used under [its license](public/scowl-license.txt). Code was written with Claude Code.
