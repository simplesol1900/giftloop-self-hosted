import type { Metadata } from "next"
import Studio from "./matrix-studio/studio"

export const metadata: Metadata = {
  title: "Matrix Studio | Giftloop",
  description: "Preview the five-level Giftloop matrix with fictional data and simulated checkout.",
  robots: { index: false, follow: false },
}

export default function HomePage() {
  return <Studio />
}
