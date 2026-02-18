import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "UniKey TH",
  description: "Trust-first university requirements explorer for Thai admissions."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html>
      <body>{children}</body>
    </html>
  );
}
