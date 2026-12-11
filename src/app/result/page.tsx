"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { didQualify, himalayaAsset, prizeArt, prizeLabel } from "@/lib/himalaya";

const confettiColors = ["#F36C00", "#FFD56A", "#7BC67E", "#FFFFFF", "#FF8A3D", "#5EC8FF", "#FF5FA2", "#C6F54A"];
/** Bronze+ congrats overlay — closes only, no redirect. */
const awardSeconds = 5;
/** Result screen visible, then auto leaderboard. */
const resultSeconds = 10;

export default function ResultPage() {
  const router = useRouter();
  const [score, setScore] = useState(0);
  const [name, setName] = useState("");
  const [qualified, setQualified] = useState(false);
  const [showAward, setShowAward] = useState(false);
  const [ready, setReady] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(awardSeconds);
  const cheered = useRef(false);

  useEffect(() => {
    const nextScore = Number(sessionStorage.getItem("rider-score") ?? 0);
    const nextName = sessionStorage.getItem("rider-name") ?? "Player";
    const award = didQualify(nextScore);
    setScore(nextScore);
    setName(nextName);
    setQualified(award);
    setShowAward(award);
    setReady(true);

    if (cheered.current) return;
    cheered.current = true;
    const cheer = new Audio("/sounds/game/cheer.ogg");
    cheer.volume = 0.85;
    void cheer.play().catch(() => {});
  }, []);

  useEffect(() => {
    if (!ready || !showAward) return;
    setSecondsLeft(awardSeconds);
    const tick = window.setInterval(() => {
      setSecondsLeft((value) => Math.max(0, value - 1));
    }, 1000);
    const done = window.setTimeout(() => {
      setShowAward(false);
    }, awardSeconds * 1000);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(done);
    };
  }, [ready, showAward]);

  useEffect(() => {
    if (!ready || showAward) return;
    const done = window.setTimeout(() => {
      router.push("/leaderboard");
    }, resultSeconds * 1000);
    return () => window.clearTimeout(done);
  }, [ready, showAward, router]);

  return (
    <main className="flex h-dvh w-full items-center justify-center overflow-hidden bg-black text-[#1F4D3A]">
      <section
        className="relative overflow-hidden"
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
        <img
          src={himalayaAsset("Himalaya Logo.svg")}
          alt="Himalaya Animal Health"
          className="absolute top-[2.5%] left-1/2 z-10 w-[34%] -translate-x-1/2"
        />
        {!showAward ? <Confetti /> : null}

        <div className="absolute inset-x-[6%] top-[10%] bottom-[4%] z-20 flex flex-col items-center">
          <div className="relative w-[72%] shrink-0">
            <img src={himalayaAsset("Your Score.svg")} alt="Your Score" className="block w-full" />
            <p className="absolute top-[77.5%] left-1/2 max-w-[70%] -translate-x-1/2 -translate-y-1/2 text-center text-[8.5cqh] leading-none font-black tracking-tight tabular-nums">
              {score}
            </p>
          </div>

          <img
            src={prizeArt(score)}
            alt={prizeLabel(score)}
            className="mt-[1cqh] w-[58%] shrink-0"
          />

          <div className="mt-auto flex w-[78%] flex-col items-center gap-[1cqh] pb-[0.5cqh]">
            <Link href="/leaderboard" className="block w-full">
              <img src={himalayaAsset("Leaderboard_Sign.svg")} alt="Leaderboard" className="w-full" />
            </Link>
            <Link href="/" aria-label="Restart" className="block w-[16%]">
              <img src={himalayaAsset("restart.svg")} alt="Restart" className="w-full" />
            </Link>
          </div>
        </div>

        {showAward ? (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0B2A1C]/60 px-[8%] backdrop-blur-[3px]">
            <div className="w-full rounded-[2.4cqh] bg-[#FFF8EE] px-[6%] py-[3.5cqh] text-center shadow-[0_18px_40px_rgba(11,42,28,0.4)] ring-[0.35cqh] ring-[#F36C00]/4">
              <img src={prizeArt(score)} alt={prizeLabel(score)} className="mx-auto w-[72%]" />
              <p className="mt-[2.2cqh] text-[2.8cqh] leading-tight font-black wrap-break-words text-[#F36C00]">
                Congratulations, {name}!
              </p>
              <p className="mt-[0.8cqh] text-[2.1cqh] font-black text-[#065553]">{prizeLabel(score)}</p>
              <p className="mt-[1.2cqh] text-[1.85cqh] leading-snug font-semibold text-[#1F4D3A]">
                You crossed the Healthy Paws award mark. A prize is waiting for you at the booth.
              </p>
              <p className="mt-[2cqh] text-[1.45cqh] font-bold text-[#1F4D3A]/65">Closing in {secondsLeft}s</p>
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}

function Confetti() {
  const pieces = Array.from({ length: 54 }, (_, index) => {
    const color = confettiColors[index % confettiColors.length];
    const left = ((index * 37) % 100) + ((index % 5) - 2) * 0.8;
    const delay = (index % 12) * 0.12;
    const duration = 2.4 + (index % 7) * 0.18;
    const drift = `${((index % 9) - 4) * 8}%`;
    const spin = `${720 + (index % 5) * 90}deg`;
    return {
      color,
      left,
      delay,
      duration,
      drift,
      spin,
      width: 0.7 + (index % 4) * 0.25,
      height: 1.1 + (index % 3) * 0.35,
    };
  });

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden" aria-hidden="true">
      {pieces.map((piece, index) => (
        <span
          key={index}
          className="absolute top-0 animate-[confetti-fall_linear_forwards] rounded-[0.2cqh]"
          style={{
            left: `${piece.left}%`,
            width: `${piece.width}cqw`,
            height: `${piece.height}cqh`,
            background: piece.color,
            animationDelay: `${piece.delay}s`,
            animationDuration: `${piece.duration}s`,
            ["--drift" as string]: piece.drift,
            ["--spin" as string]: piece.spin,
          }}
        />
      ))}
    </div>
  );
}
