/** Every number that changes how the game feels. Start here when tuning. */
export const CONFIG = {
  gates: 8,
  gateSpacing: 105,
  gateHalfWidth: 2.7,
  pisteHalfWidth: 9,
  firstGateAt: 95,
  finishAfterLastGate: 70,

  cruiseSpeed: 27,
  boostSpeed: 40,
  crashSpeed: 6,
  acceleration: 11,
  steerSpeed: 13,
  steerResponse: 7,

  /** Heights are what you see; the hit radius is what you feel. Keep it below CLEAR_LINE in course.ts. */
  treeHeight: 4.6,
  rockHeight: 1.9,
  obstacleHitRadius: 1.3,

  /** Slow motion starts this far before the gate. */
  questionDistance: 11,
  slowMotionSpeed: 0.75,
  answerSeconds: 10,

  wrongPenalty: 4,
  /** Must stay above wrongPenalty, or skipping gates becomes the best strategy. */
  missPenalty: 6,
} as const;
