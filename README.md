# SkiTrivia

A daily ski race where every gate asks a trivia question. The slope drops into slow motion while you answer, but the clock keeps running. Everyone gets the same course each day, and your total time is shareable.

**Status:** Phase 1 of 3, playable prototype. See the [roadmap](.planning/ROADMAP.md).

## Play it locally

```bash
npm install
npm run dev
```

## How a run is scored

Total time = skiing + answering + penalties. A right answer gives a speed boost, a wrong or late one adds 4 seconds, and a missed gate adds 6. Missing costs more so that guessing always beats skipping.

## Write questions

Edit [`questions.csv`](questions.csv) in any spreadsheet app and export it as CSV. Each row is `category, question, answer, wrong1, wrong2`. Questions can be up to 60 characters and answers up to 20. `npm test` points to the line of any mistake.

The questions in the file now are starter content.

## Where things are

| File | What it does |
|---|---|
| `src/config.ts` | Every number that changes how the game feels |
| `src/race.ts` | Race rules and timing, with no drawing, so they can be tested |
| `src/course.ts` | Builds the day's course from the date |
| `src/questions.ts` | Reads, checks and picks questions |
| `src/scene.ts` | Draws the slope |
| `.planning/` | Product brief, requirements, roadmap and current state |
