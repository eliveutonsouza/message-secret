import type React from "react";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { CosmicBackground } from "@/components/cosmic-background";
import { Toaster } from "@/components/ui/sonner";
import { SessionProvider } from "next-auth/react";
import { DomainDebug } from "@/components/domain-debug";
import { CookieTest } from "@/components/cookie-test";
import { SecurityTest } from "@/components/security-test";
import { ThemeProvider } from "@/components/theme-provider";
import { SonnerProvider } from "@/components/providers/sonner-provider";
import { getDynamicBaseUrl } from "@/lib/config";
import { headers } from "next/headers";

const inter = Inter({ subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const headersList = await headers();
  const baseUrl = getDynamicBaseUrl(headersList);

  return {
    title: "Message Secret - Cartas Temporais",
    description:
      "Crie cartas que serão liberadas na data escolhida. Uma forma única de expressar sentimentos no momento certo.",
    keywords: [
      "cartas temporais",
      "mensagens secretas",
      "declarações",
      "amor",
      "sentimentos",
      "surpresas",
    ],
    authors: [{ name: "Message Secret" }],
    creator: "Message Secret",
    publisher: "Message Secret",
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    metadataBase: new URL(baseUrl),
    alternates: {
      canonical: "/",
    },
    openGraph: {
      title: "Message Secret - Cartas Temporais",
      description:
        "Crie cartas que serão liberadas na data escolhida. Uma forma única de expressar sentimentos no momento certo.",
      url: baseUrl,
      siteName: "Message Secret",
      images: [
        {
          url: `${baseUrl}/logo-with-text.svg`,
          width: 1200,
          height: 630,
          alt: "Message Secret - Cartas Temporais",
        },
      ],
      locale: "pt_BR",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: "Message Secret - Cartas Temporais",
      description:
        "Crie cartas que serão liberadas na data escolhida. Uma forma única de expressar sentimentos no momento certo.",
      images: [`${baseUrl}/logo-with-text.svg`],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION,
    },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/logo.svg" />
        <link rel="manifest" href="/manifest.json" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1"
        />
        <meta name="theme-color" content="#8b5cf6" />
        <meta name="color-scheme" content="dark" />
      </head>
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <SessionProvider>
            <CosmicBackground />
            <div className="relative z-10 min-h-screen">{children}</div>
            <Toaster />
            <DomainDebug />
            <SonnerProvider />

            {/* Componentes de teste apenas em desenvolvimento */}
            {process.env.NODE_ENV === "development" && (
              <>
                <CookieTest />
                <SecurityTest />
              </>
            )}
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
