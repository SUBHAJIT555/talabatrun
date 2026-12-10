"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { himalayaAsset } from "@/lib/himalaya";

export function HomeScreen() {
  const reduce = useReducedMotion();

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
          src={himalayaAsset("BG_01-01.svg")}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="absolute inset-x-[8%] top-[4%] z-10 flex flex-col items-center">
          <img src={himalayaAsset("Himalaya Logo.svg")} alt="Himalaya Animal Health" className="w-[42%]" />
          <img
            src={himalayaAsset("Game Logo-01.svg")}
            alt="Healthy Paws Challenge"
            className="mt-[2.4cqh] w-[72%]"
          />
        </div>

        <div className="absolute inset-x-[10%] bottom-[7%] z-20 flex flex-col items-center gap-[1.4cqh]">
          <motion.div
            className="w-full"
            animate={reduce ? undefined : { scale: [1, 1.03, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <Link href="/register" className="block">
              <img src={himalayaAsset("Home B_01.svg")} alt="Start" className="w-full" />
            </Link>
          </motion.div>
          <Link href="/leaderboard" className="block w-[92%]">
            <img src={himalayaAsset("Home B_02.svg")} alt="Leaderboard" className="w-full" />
          </Link>
        </div>
      </section>
    </main>
  );
}
