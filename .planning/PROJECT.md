# SkiPoll

## What This Is

A daily browser game in two halves. Skiing through each of eight gates earns a letter from a hidden eight-letter word. At the finish line, the player has six guesses to find it. Everyone gets the same course and word each day and can share letters collected and guesses used.

It is also a portfolio piece: the repo should show product design, PM and coding skills together.

## Core Value

How you ski changes how you solve.

## Requirements

### Validated

- ✓ A full race with steering, slow-motion trivia, one total time and a shareable result - Phase 1

- ✓ Eight hard gates that each give a letter, then a word puzzle at the finish - Phase 4

### Active

- [ ] Five playtests, with the top three problems fixed - Phase 3

### Out of Scope

- Accounts and a global leaderboard: need a backend and anti-cheat; sharing covers v1
- Real-time multiplayer: same reason
- Trivia: replaced by letters in Phase 4; the trivia version is at commit 0be583a

## Context

- The owner enjoys game development and wants steady, genuine GitHub activity.

## Constraints

- **Hosting**: static site only, so it can run free on GitHub Pages
- **Session**: a run should take about 20 seconds of skiing, then the puzzle
- **Fairness**: every course can be skied perfectly, and every answer is a common word

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Slow motion at gates, clock running | Owner's choice; keeps momentum | ✓ Owner approved |
| One run per day per browser, no replays | Owner's choice after playtest; keeps shared times fair | ✓ Built |
| Letters and a word puzzle replace trivia and time | Owner's idea after playing the live version; more unique | ✓ Built |
| Eight gates, one per letter | Owner's choice after first trying six | ✓ Built |
| Letters are in the word but not placed; six guesses | Owner's choice | ✓ Built |
| Named SkiPoll | Owner's choice | ✓ Done |
| Same daily course for everyone | Owner's choice; makes shared times comparable | - Pending |
| TypeScript, canvas and Vite, no game engine | Small download; the game logic is visible in the repo | - Pending |
| GSD in light mode, no helper agents | Owner's choice | - Pending |

## Evolution

Update this document after each phase: move proven requirements to Validated, log decisions, and correct "What This Is" if it drifts.

---
*Last updated: 2026-12-27 after the change to letters*
