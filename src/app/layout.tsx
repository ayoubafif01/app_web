import type { Metadata } from "next";
import Link from "next/link";
import { Geist } from "next/font/google";
import { AMAZON_DISCLOSURE } from "@/lib/amazon/affiliate";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "Alerte Prix : préviens-moi quand le prix Amazon baisse",
    template: "%s · Alerte Prix",
  },
  description:
    "Colle un lien Amazon, choisis ton prix, et reçois un e-mail dès que le prix baisse. Gratuit, en français, sans application à installer.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <header className="border-b border-slate-200 bg-white">
          <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <Link href="/" className="text-lg font-bold tracking-tight">
              📉 Alerte<span className="text-orange-500">Prix</span>
            </Link>
            <div className="flex items-center gap-4 text-sm">
              <Link href="/#tarifs" className="hidden text-slate-600 hover:text-slate-900 sm:inline">
                Tarifs
              </Link>
              <Link
                href="/tableau-de-bord"
                className="rounded-lg bg-slate-900 px-3 py-2 font-medium text-white hover:bg-slate-700"
              >
                Mes alertes
              </Link>
            </div>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white text-sm text-slate-500">
          <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
            <p>{AMAZON_DISCLOSURE}</p>
            <div className="flex gap-4">
              <Link href="/mentions-legales" className="hover:text-slate-900">
                Mentions légales
              </Link>
              <Link href="/confidentialite" className="hover:text-slate-900">
                Confidentialité
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
