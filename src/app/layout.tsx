import type { Metadata, Viewport } from "next";
import { LocaleProvider } from "@/lib/i18n";
import { serverI18n } from "@/lib/locale";
import { RTL } from "@/lib/messages";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/instrument-sans";
import "./globals.css";
import { Header } from "@/components/Chrome";
import { SkipLink } from "@/components/SkipLink";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await serverI18n();
  return {
    title: { default: t("Plotline: see the maths move"), template: "%s | Plotline" },
    description: t("Interactive maths lessons with live graphs, instant feedback and a tutor."),
    icons: { icon: "/icon.svg" },
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// Runs before paint so a saved theme never flashes the wrong colours.
const themeScript = `try{var t=localStorage.getItem("plotline.theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale } = await serverI18n();
  return (
    <html lang={locale} dir={RTL.includes(locale) ? "rtl" : "ltr"} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <LocaleProvider locale={locale}>
        <SkipLink />
        <Header />
        <main id="main" tabIndex={-1}>{children}</main>
        </LocaleProvider>
      </body>
    </html>
  );
}
