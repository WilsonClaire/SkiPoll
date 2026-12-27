# Trivia Slalom (working title)

## What This Is

A browser ski race where every gate asks a one-step trivia question. The world drops into slow motion at the gate while the clock keeps running, so knowledge and skiing both count toward one total time. Everyone gets the same course and questions each day and can share their time.

It is also a portfolio piece: the repo should show product design, PM and coding skills together.

## Core Value

A run feels like a race, not a quiz with skiing in between.

## Requirements

### Validated

(None yet: ship to validate)

### Active

- [ ] Ski a downhill course with responsive steering on keyboard and touch
- [ ] Answer a trivia question in slow motion at each gate
- [ ] One total time that sums skiing, answering and penalties
- [ ] Same course and questions for everyone on a given day
- [ ] Share a result without spoiling the answers
- [ ] Question sets the owner can write and edit without touching code

### Out of Scope

- Accounts and a global leaderboard: need a backend and anti-cheat; sharing covers v1
- Real-time multiplayer: same reason
- AI-written daily questions: the owner is writing the question sets

## Context

- The owner enjoys game development and wants steady, genuine GitHub activity.
- The owner will write the question sets (math, science, pop culture and other general topics). The questions in the repo today are starter content to replace.

## Constraints

- **Hosting**: static site only, so it can run free on GitHub Pages
- **Session**: a run should take about 60 to 90 seconds
- **Questions**: readable in a couple of seconds, with three short answers

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Slow motion at gates, clock running | Owner's choice; keeps momentum | - Pending |
| General trivia, not logic puzzles | Owner's choice | - Pending |
| Same daily course for everyone | Owner's choice; makes shared times comparable | - Pending |
| Questions live in one CSV file | Editable in any spreadsheet app | - Pending |
| Missing a gate costs more than a wrong answer | Otherwise skipping questions is the best strategy | - Pending |
| TypeScript, canvas and Vite, no game engine | Small download; the game logic is visible in the repo | - Pending |
| GSD in light mode, no helper agents | Owner's choice | - Pending |

## Evolution

Update this document after each phase: move proven requirements to Validated, log decisions, and correct "What This Is" if it drifts.

---
*Last updated: 2026-12-27 after initialization*
