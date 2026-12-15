export type Case = [number[], number, boolean | number];
export type Challenge = {
  id: string;
  title: string;
  description: string;
  topic: string;
  tests: Case[];
};

export const challenges: Challenge[] = [
  {
    id: "binary",
    title: "Binary search",
    topic: "Search",
    description:
      "Return any index of target in the sorted integer array a, or −1 if absent. Aim for logarithmic time.",
    tests: [
      [[1, 3, 6, 8, 10], 8, 3],
      [[], 4, -1],
      [[7], 7, 0],
      [[-3, 0, 2], -3, 0],
      [[2, 3], 3, 1],
      [[1, 4, 5], 2, -1],
    ],
  },
  {
    id: "pairs",
    title: "Pair sum",
    topic: "Hash tables",
    description:
      "Return true if two distinct positions in the integer array a sum to target. The array may contain duplicates.",
    tests: [
      [[1, 4, 7], 8, true],
      [[2], 4, false],
      [[2, 2], 4, true],
      [[], 0, false],
      [[-8, 6, 4], -2, true],
      [[1, 3, 6], 8, false],
    ],
  },
  {
    id: "peak",
    title: "Peak count",
    topic: "Arrays",
    description:
      "Count values in a strictly greater than both immediate neighbours. Endpoints never count.",
    tests: [
      [[1, 3, 2, 4, 1], 0, 2],
      [[5, 5, 5], 0, 0],
      [[], 0, 0],
      [[4, 1], 0, 0],
      [[-3, -1, -2], 0, 1],
      [[0, 2, 2, 1], 0, 0],
    ],
  },
  {
    id: "bugforge",
    title: "BugForge · First match",
    topic: "Debugging",
    description:
      "Fix the binary search. Return the first index of target in sorted array a, or −1 if absent. Keep logarithmic time.",
    tests: [
      [[1, 3, 4], 3, 1],
      [[2, 2, 2], 2, 0],
      [[0, 3, 3, 3, 3], 3, 1],
      [[], 0, -1],
      [[7], 3, -1],
      [[-3, -2, -2, 1, 5, 6], -2, 1],
    ],
  },
  {
    id: "project",
    title: "Free workspace",
    topic: "Projects",
    description:
      "Run a single file, or open the terminal for Node.js and framework projects.",
    tests: [],
  },
];
