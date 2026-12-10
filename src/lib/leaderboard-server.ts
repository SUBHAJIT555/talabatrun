"use server";

import { createClient } from "@/lib/supabase/server";
import type { BoardEntry, ScoreSubmission } from "@/lib/leaderboard";

function configured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export async function submitScoreAction(input: ScoreSubmission): Promise<boolean> {
  if (!configured()) return false;
  const name = input.name.trim();
  const score = Math.round(Number(input.score));
  const healthy = Math.max(0, Math.round(Number(input.healthy) || 0));
  const junk = Math.max(0, Math.round(Number(input.junk) || 0));
  if (!name || name.length > 24 || !Number.isFinite(score) || score < 0) return false;
  const phone = (input.phone ?? "").replace(/\D/g, "");
  const pet = input.pet === "dog" || input.pet === "cat" ? input.pet : null;
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("submit_score", {
      player_name: name,
      player_score: score,
      player_healthy: healthy,
      player_junk: junk,
      run_id: input.runId,
      player_phone: phone || null,
      player_pet: pet,
    });
    if (error) {
      console.error("[submit_score]", error.message, { name, score, phone, pet });
      return false;
    }
    return true;
  } catch (error) {
    console.error("[submit_score] failed", error);
    return false;
  }
}

export async function fetchLeaderboardAction(): Promise<BoardEntry[] | null> {
  if (!configured()) return null;
  try {
    const supabase = await createClient();
    const withJunk = await supabase.from("leaderboard").select("name, score, healthy, junk");
    const result = withJunk.error
      ? await supabase.from("leaderboard").select("name, score, healthy")
      : withJunk;
    const { data, error } = result;
    if (error || !data) return null;
    return data.flatMap((row) => {
      const name = typeof row.name === "string" ? row.name.trim() : "";
      const score = Number(row.score);
      const healthy = Number(row.healthy);
      const junk = "junk" in row ? Number(row.junk) : 0;
      if (!name || !Number.isFinite(score)) return [];
      return [{
        name,
        score,
        healthy: Number.isFinite(healthy) ? healthy : 0,
        junk: Number.isFinite(junk) ? junk : 0,
      }];
    });
  } catch {
    return null;
  }
}
