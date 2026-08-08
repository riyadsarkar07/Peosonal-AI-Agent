import type { Metadata } from "next";
import "./globals.css";
import "highlight.js/styles/github-dark.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: {
    default: "Recovery AI - Account Recovery Assistant",
    template: "%s | Recovery AI",
  },
  description:
    "AI-powered account recovery assistant. Understand platform issues, generate professional appeals, Additional Information, email replies, and guide users through official recovery processes.",
  keywords: [
    "account recovery",
    "Facebook",
    "Instagram",
    "Google",
    "YouTube",
    "AdSense",
    "appeal",
    "Additional Information",
    "Meta",
    "hacked account",
  ],
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
