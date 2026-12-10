"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createGame } from "@/game/createGame";
import { ProductMarquee } from "@/components/game/ProductMarquee";
import { himalayaAsset } from "@/lib/himalaya";
import { submitScore } from "@/lib/leaderboard";

export default function GameCanvas() {
  const host = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const parent = host.current;
    if (!parent) return;
    const game = createGame(parent, ({ score, healthy, junk }) => {
      sessionStorage.setItem("rider-score", String(score));
      sessionStorage.setItem("rider-healthy", String(healthy));
      sessionStorage.setItem("rider-junk", String(junk));
      const name = sessionStorage.getItem("rider-name");
      const phone = sessionStorage.getItem("rider-phone") ?? "";
      const pet = sessionStorage.getItem("rider-pet") ?? "";
      const runId = crypto.randomUUID();
      sessionStorage.setItem("rider-run", runId);
      const goNext = () => router.push("/result");
      if (!name) {
        goNext();
        return;
      }
      void Promise.race([
        submitScore({ name, score, healthy, junk, runId, phone, pet }),
        new Promise((resolve) => setTimeout(resolve, 4000)),
      ]).finally(goNext);
    });
    return () => {
      game?.destroy(true);
    };
  }, [router]);

  return (
    <div className="absolute inset-0">
      <video
        src={himalayaAsset("Himalya_Game BG.mp4")}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[112%] w-[112%] max-w-none -translate-x-1/2 -translate-y-1/2 object-cover"
      />
      <div ref={host} id="game-container" className="absolute inset-0" />
      <ProductMarquee />
    </div>
  );
}
