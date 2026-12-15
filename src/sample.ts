import type { Session } from "./insights/types";
import { challenges } from "./ide/challenges";
export function samples(): Session[] {
  return Array.from({ length: 9 }, (_, i) => {
    const c = challenges[i % 3],
      started = Date.now() - (10 - i) * 86400000;
    const mode = (["control", "adaptive", "unrestricted"] as const)[
      Math.floor(i / 3)
    ];
    return {
      id: "example-" + i,
      challengeId: c.id,
      title: c.title,
      concept: c.topic,
      mode,
      started,
      ended: started + 600000 - i * 22000,
      passed: i !== 1 && i !== 5,
      hints: i < 3 ? 0 : (i % 3) + 1,
      score: 60 + ((i * 13) % 39),
      frames: [
        "function solve(a,target){",
        "function solve(a,target){\n  // " + c.description + "\n}",
      ].map((code, n) => ({ code, time: started + n * 10000 })),
    };
  });
}
