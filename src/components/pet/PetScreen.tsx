"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Inter } from "next/font/google";
import { himalayaAsset, type PetChoice } from "@/lib/himalaya";

const inter = Inter({ subsets: ["latin"], weight: ["700", "800", "900"] });

const selectedPill = "#065553";
const idlePill = "#F4EDE3";
const idleText = "#065553";

export function PetScreen() {
  const router = useRouter();
  const [pet, setPet] = useState<PetChoice | null>(null);

  function continueToCountdown() {
    if (!pet) return;
    sessionStorage.setItem("rider-pet", pet);
    router.push("/countdown");
  }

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
        <div className="absolute inset-x-[7%] top-[2.5%] bottom-[6.5%] z-10 flex flex-col items-center">
          <img
            src={himalayaAsset("Himalaya Logo.svg")}
            alt="Himalaya Animal Health"
            className="w-[32%] shrink-0"
          />
          <img
            src={himalayaAsset("Choose Your Pet.svg")}
            alt="Choose Your Pet"
            className="mt-[1.2cqh] w-[68%] shrink-0"
          />

          <div className="mt-[1.6cqh] grid min-h-0 w-full flex-1 grid-cols-2 content-center gap-[2.4cqw]">
            <PetCard
              kind="dog"
              selected={pet === "dog"}
              src={himalayaAsset("Select Dog.svg")}
              onSelect={() => setPet("dog")}
            />
            <PetCard
              kind="cat"
              selected={pet === "cat"}
              src={himalayaAsset("Select cat.svg")}
              onSelect={() => setPet("cat")}
            />
          </div>

          <button
            type="button"
            aria-label="Start"
            disabled={!pet}
            onClick={continueToCountdown}
            className={`mt-[1.2cqh] w-[52%] shrink-0 transition ${
              pet ? "opacity-100" : "pointer-events-none opacity-35 grayscale"
            }`}
          >
            <img src={himalayaAsset("Start.svg")} alt="Start" className="w-full" />
          </button>
        </div>
      </section>
    </main>
  );
}

function PetCard({
  kind,
  selected,
  src,
  onSelect,
}: {
  kind: PetChoice;
  selected: boolean;
  src: string;
  onSelect: () => void;
}) {
  const label = kind === "dog" ? "Dog" : "Cat";
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`Choose ${label}`}
      onClick={onSelect}
      className="relative overflow-hidden rounded-[2.2cqh] bg-white"
    >
      <div className="overflow-hidden">
        <img
          src={src}
          alt=""
          className="block w-full"
          style={{ marginBottom: "-30%", display: "block" }}
        />
      </div>

      <span className="relative z-[5] -mt-[3.5%] flex items-center justify-center bg-white px-[7%] pt-[1.5%] pb-[4.5%]">
        <span
          className={`${inter.className} flex h-[5.4cqh] w-full items-center justify-center gap-[1.8cqw] rounded-full text-[3.2cqh] font-extrabold leading-none tracking-[-0.01em]`}
          style={{
            background: selected ? selectedPill : idlePill,
            color: selected ? "#FFFFFF" : idleText,
            boxShadow: "0 0.25cqh 0 rgba(0,0,0,0.14)",
          }}
        >
          <PawIcon />
          {label}
        </span>
      </span>

      {selected ? (
        <img
          src={himalayaAsset("Select.svg")}
          alt=""
          className="absolute top-[4%] right-[6%] z-10 w-[18%]"
        />
      ) : null}
    </button>
  );
}

function PawIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[2.5cqh] w-[2.5cqh] shrink-0" fill="currentColor" aria-hidden="true">
      <circle cx="7" cy="7.5" r="2.1" />
      <circle cx="12" cy="5.8" r="2.1" />
      <circle cx="17" cy="7.5" r="2.1" />
      <path d="M12 10.2c-3.2 0-5.6 2.2-5.6 5.2 0 1.7 1.4 2.6 2.8 2.6 1.1 0 1.8-.5 2.8-.5s1.7.5 2.8.5c1.4 0 2.8-.9 2.8-2.6 0-3-2.4-5.2-5.6-5.2z" />
    </svg>
  );
}
