# Roadmap: SkiPoll

## Overview

First prove that a run is fun, then make it worth returning to daily, then put it in front of people and tell the story.

## Phases

- [x] **Phase 1: Playable run** - One full race with trivia gates, a total time and a copyable result
- [x] **Phase 2: Daily habit** - Streaks, history and a real question bank
- [ ] **Phase 3: Playtest and launch** - Fix what real players stumble on, go live, write the case study
- [x] **Phase 4: Letters and a word** - Replace trivia with letters earned at gates and a word puzzle. Done before the Phase 3 playtests

## Phase Details

### Phase 1: Playable run
**Goal**: The owner can play a full race and judge whether the core idea is fun
**Depends on**: Nothing (first phase)
**Requirements**: RACE-01, RACE-02, RACE-03, TRIV-01, TRIV-02, TRIV-03, DAY-01, DAY-02, DAY-03
**Success Criteria** (what must be TRUE):
  1. A run can be played start to finish on desktop and phone
  2. Every gate triggers a slow-motion question while the clock keeps running
  3. The final time equals skiing plus answering plus penalties
  4. Two people on the same date get an identical course and questions
  5. Editing the CSV changes the questions, and a malformed row fails the tests
**Plans**: 1 plan

Plans:
- [x] 01-01: Race simulation, question bank, rendering and result screen

### Phase 2: Daily habit
**Goal**: Shared times are fair, and there is a reason to return tomorrow
**Depends on**: Phase 1
**Requirements**: DAY-04, TRIV-04
**Success Criteria** (what must be TRUE):
  1. Streak and past times survive closing the browser
  2. No question repeats within two weeks
**Plans**: 1 plan

Plans:
- [x] 02-01: History, streaks, difficulty and question bank

### Phase 3: Playtest and launch
**Goal**: Strangers can play it from a link, and the repo explains the product thinking
**Depends on**: Phase 2
**Requirements**: LNCH-01, LNCH-02, LNCH-03
**Success Criteria** (what must be TRUE):
  1. Five observed playtests are logged and the top three problems fixed
  2. The game is live on GitHub Pages and redeploys on merge
  3. The README works as a case study
**Plans**: 1 plan

Plans:
- [ ] 03-01: Launch groundwork, going public and playtests

### Phase 4: Letters and a word
**Goal**: The skiing decides how much help you get with the day's word
**Depends on**: Phase 2
**Requirements**: WORD-01, WORD-02, WORD-03, WORD-04, WORD-05
**Success Criteria** (what must be TRUE):
  1. Each gate skied through gives a letter, and a missed gate gives none
  2. The computer can ski every course in a year perfectly
  3. The puzzle can be finished on a small phone without scrolling
  4. The shared result shows letters and guesses without giving the word away
**Plans**: Built directly, reviewed by the owner

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Playable run | 1/1 | Complete | 2026-12-27 |
| 2. Daily habit | 1/1 | Complete | 2026-12-27 |
| 3. Playtest and launch | 0/1 | In progress | - |
| 4. Letters and a word | - | Complete | 2026-12-27 |
