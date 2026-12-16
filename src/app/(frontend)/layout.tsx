import React from "react"
import type { Metadata } from "next"
import "./styles.css"

const title = "Giftloop — Community rewards, clearly structured"
const description =
  "A transparent platform for structured community rewards, auditable allocations, and member-owned records."

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title,
  description,
  applicationName: "Giftloop",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/giftloop-icon.svg", type: "image/svg+xml", sizes: "any" },
    ],
  },
  openGraph: {
    title,
    description,
    siteName: "Giftloop",
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en-NG">
      <body className="min-h-screen bg-white text-zinc-950 antialiased">
        <a className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-3" href="#root">
          Skip to content
        </a>
        <div id="root" tabIndex={-1}>
          {children}
        </div>
      </body>
    </html>
  )
}
