import { fetchLeaderboardAction, submitScoreAction } from "@/lib/leaderboard-server";
import type { PetChoice } from "@/lib/himalaya";

export type BoardEntry = {
  name: string;
  score: number;
  healthy: number;
  junk: number;
};

export type RankedEntry = BoardEntry & {
  rank: number;
};

export type ScoreSubmission = {
  name: string;
  score: number;
  healthy: number;
  junk: number;
  runId: string;
  phone?: string;
  pet?: PetChoice | string;
};

export function firstInitial(name: string) {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return first.charAt(0).toUpperCase() || "?";
}

export function rankBoard(entries: BoardEntry[]): RankedEntry[] {
  return [...entries]
    .sort((a, b) => b.score - a.score || b.healthy - a.healthy || a.name.localeCompare(b.name))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

/** Sends the run to Supabase only (name, phone, score, pet). No localStorage board. */
export async function submitScore(input: ScoreSubmission) {
  sessionStorage.setItem("rider-run", input.runId);
  sessionStorage.setItem("rider-pending", "1");
  const ok = await submitScoreAction(input);
  if (ok) sessionStorage.removeItem("rider-pending");
  return ok;
}

/** Leaderboard from Supabase only. */
export async function loadLeaderboard(): Promise<BoardEntry[]> {
  const remote = await fetchLeaderboardAction();
  return remote ?? [];
}
