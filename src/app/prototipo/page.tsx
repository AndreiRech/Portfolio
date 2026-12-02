import type { Metadata } from "next";
import ArcadeHome from "@/features/portfolio/prototype/ArcadeHome";
import "./prototipo.css";

export const metadata: Metadata = {
  title: "Protótipo: fliperama",
  robots: { index: false },
};

export default function Prototype() {
  return <ArcadeHome />;
}
