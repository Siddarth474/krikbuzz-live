export interface SimulatedDelivery {
  batterName: string;
  bowlerName: string;
  batterRuns: number;
  extras: number;
  isWicket: boolean;
  isLegal: boolean;
}

/**
 * 5-over realistic scripted sequence (30 legal balls + wides/no-balls).
 * Cycled forever via `seq % DEMO_DELIVERIES.length`.
 */
export const DEMO_DELIVERIES: SimulatedDelivery[] = [
  // Over 1 — J. Bumrah to R. Sharma & V. Kohli
  { batterName: "R. Sharma", bowlerName: "J. Bumrah", batterRuns: 0, extras: 0, isWicket: false, isLegal: true },
  { batterName: "R. Sharma", bowlerName: "J. Bumrah", batterRuns: 4, extras: 0, isWicket: false, isLegal: true },
  { batterName: "R. Sharma", bowlerName: "J. Bumrah", batterRuns: 0, extras: 1, isWicket: false, isLegal: false }, // wide
  { batterName: "R. Sharma", bowlerName: "J. Bumrah", batterRuns: 1, extras: 0, isWicket: false, isLegal: true },
  { batterName: "V. Kohli", bowlerName: "J. Bumrah", batterRuns: 2, extras: 0, isWicket: false, isLegal: true },
  { batterName: "V. Kohli", bowlerName: "J. Bumrah", batterRuns: 0, extras: 0, isWicket: false, isLegal: true },
  { batterName: "V. Kohli", bowlerName: "J. Bumrah", batterRuns: 1, extras: 0, isWicket: false, isLegal: true },

  // Over 2 — M. Starc to V. Kohli & R. Sharma
  { batterName: "V. Kohli", bowlerName: "M. Starc", batterRuns: 4, extras: 0, isWicket: false, isLegal: true },
  { batterName: "V. Kohli", bowlerName: "M. Starc", batterRuns: 1, extras: 1, isWicket: false, isLegal: false }, // no-ball + 1
  { batterName: "R. Sharma", bowlerName: "M. Starc", batterRuns: 6, extras: 0, isWicket: false, isLegal: true },
  { batterName: "R. Sharma", bowlerName: "M. Starc", batterRuns: 0, extras: 0, isWicket: true, isLegal: true }, // wicket
  { batterName: "S. Gill", bowlerName: "M. Starc", batterRuns: 0, extras: 0, isWicket: false, isLegal: true },
  { batterName: "S. Gill", bowlerName: "M. Starc", batterRuns: 2, extras: 0, isWicket: false, isLegal: true },
  { batterName: "S. Gill", bowlerName: "M. Starc", batterRuns: 1, extras: 0, isWicket: false, isLegal: true },

  // Over 3 — R. Khan to S. Gill & V. Kohli
  { batterName: "S. Gill", bowlerName: "R. Khan", batterRuns: 0, extras: 0, isWicket: false, isLegal: true },
  { batterName: "S. Gill", bowlerName: "R. Khan", batterRuns: 1, extras: 0, isWicket: false, isLegal: true },
  { batterName: "V. Kohli", bowlerName: "R. Khan", batterRuns: 3, extras: 0, isWicket: false, isLegal: true },
  { batterName: "S. Gill", bowlerName: "R. Khan", batterRuns: 4, extras: 0, isWicket: false, isLegal: true },
  { batterName: "S. Gill", bowlerName: "R. Khan", batterRuns: 0, extras: 0, isWicket: false, isLegal: true },
  { batterName: "S. Gill", bowlerName: "R. Khan", batterRuns: 1, extras: 0, isWicket: false, isLegal: true },

  // Over 4 — P. Cummins to S. Gill & V. Kohli
  { batterName: "S. Gill", bowlerName: "P. Cummins", batterRuns: 0, extras: 1, isWicket: false, isLegal: false }, // wide
  { batterName: "S. Gill", bowlerName: "P. Cummins", batterRuns: 6, extras: 0, isWicket: false, isLegal: true },
  { batterName: "S. Gill", bowlerName: "P. Cummins", batterRuns: 2, extras: 0, isWicket: false, isLegal: true },
  { batterName: "S. Gill", bowlerName: "P. Cummins", batterRuns: 0, extras: 0, isWicket: true, isLegal: true }, // wicket
  { batterName: "H. Pandya", bowlerName: "P. Cummins", batterRuns: 4, extras: 0, isWicket: false, isLegal: true },
  { batterName: "H. Pandya", bowlerName: "P. Cummins", batterRuns: 1, extras: 0, isWicket: false, isLegal: true },
  { batterName: "V. Kohli", bowlerName: "P. Cummins", batterRuns: 0, extras: 0, isWicket: false, isLegal: true },

  // Over 5 — J. Archer to H. Pandya & V. Kohli
  { batterName: "H. Pandya", bowlerName: "J. Archer", batterRuns: 6, extras: 0, isWicket: false, isLegal: true },
  { batterName: "H. Pandya", bowlerName: "J. Archer", batterRuns: 4, extras: 0, isWicket: false, isLegal: true },
  { batterName: "H. Pandya", bowlerName: "J. Archer", batterRuns: 0, extras: 1, isWicket: false, isLegal: false }, // wide
  { batterName: "H. Pandya", bowlerName: "J. Archer", batterRuns: 2, extras: 0, isWicket: false, isLegal: true },
  { batterName: "H. Pandya", bowlerName: "J. Archer", batterRuns: 0, extras: 0, isWicket: true, isLegal: true }, // wicket
  { batterName: "R. Jadeja", bowlerName: "J. Archer", batterRuns: 1, extras: 0, isWicket: false, isLegal: true },
  { batterName: "V. Kohli", bowlerName: "J. Archer", batterRuns: 4, extras: 0, isWicket: false, isLegal: true },
];

export function getNextDelivery(seq: number): SimulatedDelivery {
  return DEMO_DELIVERIES[seq % DEMO_DELIVERIES.length];
}
