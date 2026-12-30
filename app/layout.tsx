import { Geist, Geist_Mono } from "next/font/google";
import { DevtoolsPanel } from "@/components/devtools-panel";
import { ThemeBridge } from "@/components/theme-bridge";
import { siteMetadata } from "@/lib/site-metadata";
import { STALE_ASSET_BOOT_SCRIPT } from "@/lib/stale-asset";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = siteMetadata;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: STALE_ASSET_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <ThemeBridge />
        {children}
        <DevtoolsPanel />
      </body>
    </html>
  );
}
