import type { Metadata } from "next";
import { PetScreen } from "@/components/pet/PetScreen";

export const metadata: Metadata = {
  title: "Choose Your Pet",
};

export default function PetPage() {
  return <PetScreen />;
}
