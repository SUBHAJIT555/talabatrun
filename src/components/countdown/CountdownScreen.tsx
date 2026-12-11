"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { himalayaAsset } from "@/lib/himalaya";

const steps = [
  { src: himalayaAsset("Count 3.svg"), alt: "3" },
  { src: himalayaAsset("Count 2.svg"), alt: "2" },
  { src: himalayaAsset("Count 1.svg"), alt: "1" },
  { src: himalayaAsset("Go.svg"), alt: "Go" },
];

const stepMs = 1000;
const countSounds = [
  "/sounds/game/count-3.ogg",
  "/sounds/game/count-2.ogg",
  "/sounds/game/count-1.ogg",
  "/sounds/game/count-go.ogg",
];

export function CountdownScreen() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const current = steps[step];

  useEffect(() => {
    for (const src of countSounds) {
      const audio = new Audio(src);
      audio.preload = "auto";
      audio.load();
    }
  }, []);

  useEffect(() => {
    const audio = new Audio(countSounds[step]);
    audio.volume = 1;
    void audio.play().catch(() => {});
    return () => {
      audio.pause();
    };
  }, [step]);

  useEffect(() => {
    if (step < steps.length - 1) {
      const id = window.setTimeout(() => setStep((value) => value + 1), stepMs);
      return () => window.clearTimeout(id);
    }

    const id = window.setTimeout(() => router.push("/game"), stepMs);
    return () => window.clearTimeout(id);
  }, [router, step]);

  return (
    <main className="flex h-dvh w-full items-center justify-center overflow-hidden bg-black">
      <section
        className="relative overflow-hidden"
        style={{
          containerType: "size",
          width: "min(100vw, calc(100dvh * 9 / 16))",
          height: "min(100dvh, calc(100vw * 16 / 9))",
        }}
      >
        <img
          src={himalayaAsset("BG_04-01.svg")}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="absolute inset-x-[7%] top-[2.5%] z-10 flex justify-center">
          <img
            src={himalayaAsset("Himalaya Logo.svg")}
            alt="Himalaya Animal Health"
            className="w-[32%]"
          />
        </div>

        <div className="absolute inset-0 z-10 flex items-center justify-center" aria-live="assertive">
          <div className="relative w-[70%] aspect-square">
            <img
              src={himalayaAsset("Count BG.svg")}
              alt=""
              className="absolute inset-0 h-full w-full object-contain"
            />
            <div className="absolute inset-[22%] flex items-center justify-center overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.img
                  key={current.alt}
                  src={current.src}
                  alt={current.alt}
                  className="h-full w-full object-contain drop-shadow-[0_0.6cqh_0_rgba(0,0,0,0.18)]"
                  initial={reduce ? false : { opacity: 1, scale: 0.55 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.25 }}
                  transition={{ duration: 0.28, ease: "easeOut" }}
                />
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
