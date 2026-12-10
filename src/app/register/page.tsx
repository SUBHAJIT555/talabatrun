import type { Metadata } from "next";
import { RegisterScreen } from "@/components/register/RegisterScreen";

export const metadata: Metadata = {
  title: "Let's Get Started",
};

export default function RegisterPage() {
  return <RegisterScreen />;
}
