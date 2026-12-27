/** Every number that changes how the skiing feels. Start here when tuning. */
export const CONFIG = {
  /** One for every letter of the word. */
  gates: 8,
  gateSpacing: 88,
  gateHalfWidth: 2,
  /** How far each side of the middle a gate can be. */
  gateMinOffset: 3,
  gateMaxOffset: 7,
  pisteHalfWidth: 10,
  firstGateAt: 100,
  finishAfterLastGate: 60,

  /** Speed climbs steadily from the first of these to the second. */
  startSpeed: 26,
  endSpeed: 40,
  acceleration: 12,
  steerSpeed: 15,
  steerResponse: 7,

  /** Heights are what you see; the hit radius is what you feel. */
  treeHeight: 4.6,
  rockHeight: 1.9,
  obstacleHitRadius: 1.3,
  /** A crash cuts speed and locks steering for a moment, which often costs the next gate. */
  crashSpeed: 0.5,
  crashSeconds: 0.7,
  /** This many crashes on the way to a gate close it, and its letter is lost. */
  hitsToClose: 2,

  guesses: 6,
} as const;

/** The speed the slope pulls you to, at a point between the start (0) and finish (1). */
export const slopeSpeed = (progress: number) =>
  CONFIG.startSpeed + (CONFIG.endSpeed - CONFIG.startSpeed) * Math.min(1, Math.max(0, progress));
