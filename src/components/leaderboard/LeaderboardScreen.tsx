"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Geist } from "next/font/google";
import {
  rankBoard,
  loadLeaderboard,
  submitScore,
  type RankedEntry,
} from "@/lib/leaderboard";
import { himalayaAsset } from "@/lib/himalaya";

const geist = Geist({ subsets: ["latin"] });
const ink = "#1F4D3A";
const headerTeal = "#065553";

function sameRider(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function LeaderboardScreen() {
  const [board, setBoard] = useState<RankedEntry[]>([]);
  const [ready, setReady] = useState(false);
  const [you, setYou] = useState("");

  useEffect(() => {
    let cancel = false;
    const name = sessionStorage.getItem("rider-name") ?? "";
    const storedScore = sessionStorage.getItem("rider-score");
    const runId = sessionStorage.getItem("rider-run");
    const pending = sessionStorage.getItem("rider-pending") === "1";
    const phone = sessionStorage.getItem("rider-phone") ?? "";
    const pet = sessionStorage.getItem("rider-pet") ?? "";
    setYou(name);

    void (async () => {
      if (pending && name && storedScore !== null && runId) {
        await submitScore({
          name,
          score: Number(storedScore),
          healthy: Number(sessionStorage.getItem("rider-healthy") ?? 0),
          junk: Number(sessionStorage.getItem("rider-junk") ?? 0),
          runId,
          phone,
          pet,
        });
      }
      const entries = await loadLeaderboard();
      if (cancel) return;
      setBoard(rankBoard(entries));
      setReady(true);
    })();

    return () => {
      cancel = true;
    };
  }, []);

  const youEntry = board.find((entry) => you && sameRider(entry.name, you));
  const pinYou = youEntry && youEntry.rank > 10 ? youEntry : null;
  const list = board.filter((entry) => entry.rank !== pinYou?.rank);

  return (
    <main className="flex h-dvh w-full items-center justify-center overflow-hidden bg-black" style={{ color: ink }}>
      <section
        className={`relative overflow-hidden ${geist.className}`}
        style={{
          containerType: "size",
          width: "min(100vw, calc(100dvh * 9 / 16))",
          height: "min(100dvh, calc(100vw * 16 / 9))",
        }}
      >
        <img
          src={himalayaAsset("BG_05-01.svg")}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-x-[7%] top-[2%] bottom-[6.5%] z-10 flex flex-col items-center">
          <img src={himalayaAsset("Himalaya Logo.svg")} alt="Himalaya Animal Health" className="w-[32%] shrink-0" />
          <img
            src={himalayaAsset("Leaderboard_score.svg")}
            alt="Leaderboard"
            className="mt-[0.8cqh] w-[56%] shrink-0"
          />

          <div className="mt-[1.4cqh] flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-[2.2cqh] bg-white shadow-[0_10px_24px_rgba(31,77,58,0.16)]">
            <div
              className="grid shrink-0 grid-cols-[22%_1fr_24%] items-center px-[5%] py-[1.35cqh] text-[1.6cqh] font-black text-white"
              style={{ backgroundColor: headerTeal }}
            >
              <span>Rank</span>
              <span>Name</span>
              <span className="text-right">Score</span>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {!ready ? null : board.length === 0 ? (
                <p className="py-[3cqh] text-center text-[1.7cqh] font-bold opacity-60">No scores yet</p>
              ) : (
                <ul className="flex flex-col">
                  {list.map((entry, index) => (
                    <Row key={entry.rank} entry={entry} you={you} alt={index % 2 === 1} />
                  ))}
                </ul>
              )}
            </div>
            {pinYou ? <Row entry={pinYou} you={you} alt pinned /> : null}
          </div>

          <Link href="/" className="mt-[1.2cqh] block w-[92%] shrink-0 pb-[0.4cqh]">
            <img src={himalayaAsset("Play Again.svg")} alt="Play Again" className="w-full" />
          </Link>
        </div>
      </section>
    </main>
  );
}

function RankCell({ rank }: { rank: number }) {
  if (rank >= 1 && rank <= 3) {
    const medal = rank === 1 ? "hud-1-sm.png" : rank === 2 ? "hud-2-sm.png" : "hud-3-sm.png";
    return <img src={himalayaAsset(medal)} alt={`${rank}`} className="h-[3.4cqh] w-[3.4cqh] object-contain" />;
  }
  return <span className="text-[1.9cqh] font-black">{rank}</span>;
}

function Row({
  entry,
  you,
  alt = false,
  pinned = false,
}: {
  entry: RankedEntry;
  you: string;
  alt?: boolean;
  pinned?: boolean;
}) {
  const isYou = Boolean(you) && sameRider(entry.name, you);
  return (
    <li
      className={`grid grid-cols-[22%_1fr_24%] items-center px-[5%] py-[1.35cqh] text-[1.85cqh] font-bold ${
        isYou ? "bg-[#C6F54A] font-black" : alt ? "bg-[#F7F1E8]" : "bg-white"
      } ${pinned ? "border-t border-[#E6E0D6]" : ""}`}
    >
      <span className="flex items-center">
        <RankCell rank={entry.rank} />
      </span>
      <span className="truncate">{isYou ? "You" : entry.name}</span>
      <span className="text-right font-black">{entry.score}</span>
    </li>
  );
}
