import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import { Geist, Geist_Mono, Pacifico, Noto_Sans_Gujarati, Anek_Gujarati, Anton } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { data } from "@/data/data";
import { Analytics } from "@vercel/analytics/next";
import { CommandPalette } from "@/components/command-palette/command-palette";
import { getAllPosts } from "@/lib/blog";
import { ViewTransitions } from "next-view-transitions";
import { VianAssistant } from "@/components/vian/VianAssistant";
import { SmoothScroll } from "@/components/layout/smooth-scroll";
import { CanvasCursorTrail } from "@/components/ui/canvas-cursor-trail";
import { HarryPotterBackground } from "@/components/ui/harry-potter-background";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const pacifico = Pacifico({
  variable: "--font-script",
  subsets: ["latin"],
  weight: "400",
});

const notoSansGujarati = Noto_Sans_Gujarati({
  variable: "--font-gujarati",
  subsets: ["gujarati"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const anekGujarati = Anek_Gujarati({
  variable: "--font-anek-gujarati",
  subsets: ["gujarati"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const anton = Anton({
  variable: "--font-anton",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://thatvivekhingu.github.io/portfolio-website"),
  title: "Vivek Hingu - AI/ML Engineer",
  description: "Personal portfolio of Vivek Hingu, AI/ML Engineer specializing in machine learning, voice systems, and modern AI applications.",
  icons: {
    icon: [
      { url: "/favicon.ico?v=2" },
      { url: "/favicon-196.png?v=2", sizes: "196x196", type: "image/png" },
      { url: "/avatars/vivek-voxel-logo.png", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon-180.png?v=2", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    url: "https://thatvivekhingu.github.io/portfolio-website",
    title: "Vivek Hingu — AI/ML Engineer",
    description: "AI/ML Engineer building intelligent systems and autonomous agents.",
    siteName: "Vivek Hingu",
  },
  twitter: {
    card: "summary_large_image",
    title: "Vivek Hingu — AI/ML Engineer",
    description: "AI/ML Engineer building intelligent systems and autonomous agents.",
  },
  alternates: {
    types: {
      "application/rss+xml": "/feed.xml",
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const palettePosts = getAllPosts().map((p) => ({
    slug: p.slug,
    title: p.title,
    description: p.description,
    date: p.date,
  }));

  return (
    <ViewTransitions>
      <html lang="en" className="dark" suppressHydrationWarning>
        <body
          className={`${geistSans.variable} ${geistMono.variable} ${pacifico.variable} ${notoSansGujarati.variable} ${anekGujarati.variable} ${anton.variable} antialiased relative bg-transparent text-white selection:bg-blue-500/30 selection:text-white`}
        >
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){try{if(sessionStorage.getItem('hasSeenIntro')==='true'){document.documentElement.classList.add('has-seen-intro');}}catch(e){}})();`,
            }}
          />
          <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
            {/* Dark Black Harry Potter Enchanted Night + Luminous Floating Candles, Golden Snitch & Castle Background - Fixed at z-0 below z-10 content */}
            <div className="mobile-locked-bg" aria-hidden="true">
              <div className="portfolio-bg-aurora" />
              <div className="portfolio-bg-frost-mist" />
              <HarryPotterBackground />
              <div className="portfolio-bg-grain" />
              <div className="portfolio-bg-vignette" />
            </div>

            <Navbar navItems={data.nav} />
            <CommandPalette posts={palettePosts} />

            <div className="relative z-10">
              <SmoothScroll>
                {children}
              </SmoothScroll>
              <Footer />
            </div>
            <VianAssistant />
            <CanvasCursorTrail />
          </ThemeProvider>

          <Analytics />
        </body>
      </html>
    </ViewTransitions>
  );
}


