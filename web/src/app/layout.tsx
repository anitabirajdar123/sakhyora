import type { Metadata, Viewport } from "next";
import { Montserrat, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { cartCount, getMe } from "@/lib/session";
import { getSettings } from "@/lib/settings";

const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], weight: ["500", "600", "700"] });
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "SAKHYORA — Her Talent. Her Business. Her World.", template: "%s · SAKHYORA" },
  description: "Shop unique products, book services and rent festive fashion from women-run home businesses across India.",
  icons: { icon: "/brand/favicon.svg", apple: "/brand/app-icon.svg" },
};

export const viewport: Viewport = { themeColor: "#5A0B4F" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [me, settings] = await Promise.all([getMe(), getSettings()]);
  return (
    <html lang="en-IN">
      <body className={`${playfair.variable} ${montserrat.variable} min-h-screen antialiased`}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
        <Header account={me ? (me.full_name || me.email || "Account").split(" ")[0] : null} role={me?.role} cartCount={me ? await cartCount() : 0} announcement={settings.announcement} />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
