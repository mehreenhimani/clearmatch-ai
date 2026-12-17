import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ClearMatch AI: P2P exception resolver for SAP S/4HANA",
  description: "Portfolio prototype: an AI agent that diagnoses blocked supplier invoices and drafts the fix, with guardrails and human approval.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <header className="topbar">
          <div className="topbar-inner">
            <Link href="/" className="brand">
              ClearMatch AI<span>portfolio prototype · simulated SAP data · not affiliated with SAP</span>
            </Link>
            <nav className="nav">
              <Link href="/">Exception inbox</Link>
              <Link href="/insights">Insights &amp; eval</Link>
              <Link href="/rules">Rules &amp; guardrails</Link>
              <Link href="/audit">Audit log</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
