"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { himalayaAsset } from "@/lib/himalaya";

export function InstructionScreen() {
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
          src={himalayaAsset("BG_03-01.svg")}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="absolute inset-x-[7%] top-[2.5%] bottom-[6.5%] z-10 flex flex-col items-center">
          <img
            src={himalayaAsset("Himalaya Logo.svg")}
            alt="Himalaya Animal Health"
            className="w-[32%] shrink-0"
          />
          <img
            src={himalayaAsset("How to Play.svg")}
            alt="How to Play"
            className="mt-[1cqh] w-[66%] shrink-0"
          />
          <img
            src={himalayaAsset("Help Your pet stay.svg")}
            alt="Help your pet stay healthy by choosing the right foods!"
            className="mt-[0.8cqh] w-[80%] shrink-0"
          />

          <div className="mt-[1cqh] flex min-h-0 w-[90%] flex-1 flex-col justify-evenly gap-[0.4cqh]">
            <img
              src={himalayaAsset("Instruction_01.svg")}
              alt="Collect healthy pet foods for plus 10 points"
              className="h-auto max-h-[18cqh] w-full object-contain"
            />
            <img
              src={himalayaAsset("Instruction_02.svg")}
              alt="Avoid unhealthy foods for minus 5 points"
              className="h-auto max-h-[18cqh] w-full object-contain"
            />
            <img
              src={himalayaAsset("Instruction_Time.svg")}
              alt="You have 60 seconds to get the highest score"
              className="h-auto max-h-[10cqh] w-full object-contain"
            />
          </div>

          <motion.div
            className="mt-[0.8cqh] w-[52%] shrink-0 pb-[0.5cqh]"
            animate={reduce ? undefined : { scale: [1, 1.03, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <Link href="/pet" aria-label="Play" className="block">
              <img src={himalayaAsset("Play.svg")} alt="Play" className="w-full" />
            </Link>
          </motion.div>
        </div>
      </section>
    </main>
  );
}
