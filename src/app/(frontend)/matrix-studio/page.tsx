import type { Metadata } from "next"
import Studio from "./studio"

export const metadata: Metadata = {
  title: "Matrix Studio | Giftloop",
  description: "An interactive sandbox for the five-level Giftloop matrix.",
  robots: { index: false, follow: false },
}

export default function Page() {
  return <Studio />
}
