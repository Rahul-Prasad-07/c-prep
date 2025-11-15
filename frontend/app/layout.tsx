import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { WalletConnectionProvider } from "@/components/WalletConnectionProvider";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Avlon | Confidential Cross-Chain P2P Exchange",
  description: "A privacy-preserving, non-custodial exchange enabling secure, cross-chain peer-to-peer trading with confidential identities. Built on Solana with Arcium MPC.",
  keywords: ["DeFi", "Solana", "Privacy", "Cross-Chain", "P2P Exchange", "MPC", "Arcium", "Confidential Trading"],
  authors: [{ name: "Rahul Prasad" }],
  openGraph: {
    title: "Avlon - Confidential Cross-Chain P2P Exchange",
    description: "Privacy-preserving decentralized exchange for secure cross-chain trading",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className={`${inter.className} bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950 text-white`}>
        <WalletConnectionProvider>
          {children}
        </WalletConnectionProvider>
      </body>
    </html>
  );
}
