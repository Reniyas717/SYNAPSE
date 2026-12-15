export type Session = {
  id: string;
  challengeId: string;
  title: string;
  concept: string;
  mode: "control" | "adaptive" | "unrestricted";
  started: number;
  ended: number;
  passed: boolean;
  hints: number;
  score?: number;
  frames: { time: number; code: string }[];
};

export type Practice = (challengeId: string) => void;

export type InsightsProps = {
  sessions: Session[];
  onPractice: Practice;
  view: "progress" | "replay" | "research" | "roadmap";
  demo?: boolean;
};
