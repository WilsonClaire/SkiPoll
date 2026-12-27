# Requirements: Trivia Slalom

**Defined:** 2026-12-27
**Core Value:** A run feels like a race, not a quiz with skiing in between.

## v1 Requirements

### Race

- [x] **RACE-01**: Player can steer downhill with the keyboard or by touch
- [x] **RACE-02**: Hitting an obstacle costs speed; missing a gate adds a time penalty
- [x] **RACE-03**: Player sees one total time made of skiing, answering and penalties

### Trivia

- [x] **TRIV-01**: Each gate shows one question with three answers in slow motion
- [x] **TRIV-02**: A right answer gives a speed boost; a wrong or late answer adds time and shows the right one
- [x] **TRIV-03**: Owner can edit questions in one CSV file, and mistakes in it are caught automatically
- [x] **TRIV-04**: Bank is large enough that questions do not repeat within two weeks

### Daily

- [x] **DAY-01**: Everyone gets the same course and questions on the same date
- [x] **DAY-02**: Each browser gets one run per day, with no replays
- [x] **DAY-03**: Player can copy a spoiler-free result
- [x] **DAY-04**: Player can see their streak and past times

### Launch

- [ ] **LNCH-01**: Game is live on a public URL and redeploys on every merge
- [ ] **LNCH-02**: Five people have playtested it, and the top three problems are fixed
- [ ] **LNCH-03**: README tells the product story: problem, decisions, cuts and lessons

## v2 Requirements

- **BOARD-01**: Friends leaderboard
- **PACK-01**: Themed question packs

## Out of Scope

| Feature | Reason |
|---------|--------|
| Accounts | Needs a backend; not needed to share a time |
| Multiplayer | Large cost, not the core value |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| RACE-01 | Phase 1 | Complete |
| RACE-02 | Phase 1 | Complete |
| RACE-03 | Phase 1 | Complete |
| TRIV-01 | Phase 1 | Complete |
| TRIV-02 | Phase 1 | Complete |
| TRIV-03 | Phase 1 | Complete |
| DAY-01 | Phase 1 | Complete |
| DAY-03 | Phase 1 | Complete |
| DAY-02 | Phase 1 | Complete |
| DAY-04 | Phase 2 | Complete |
| TRIV-04 | Phase 2 | Complete |
| LNCH-02 | Phase 3 | Pending |
| LNCH-01 | Phase 3 | Pending |
| LNCH-03 | Phase 3 | Pending |

**Coverage:** 14 v1 requirements, 14 mapped, 0 unmapped

---
*Requirements defined: 2026-12-27*
