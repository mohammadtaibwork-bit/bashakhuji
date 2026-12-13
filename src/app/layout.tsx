import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BashaKhuji - Find Home & Mess",
  description: "Find Your Dream Home, Mess Seat & Property in Bangladesh",
  icons: { icon: '/icon' },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) { navigator.serviceWorker.register('/sw.js'); }
              const hideNetlifyBadge = () => {
                document.querySelectorAll('div, a, iframe, aside').forEach((el) => {
                  const txt = (el.innerText || '').toLowerCase();
                  const href = (el.getAttribute('href') || '').toLowerCase();
                  if ((txt.includes('powered by netlify') && txt.length < 40) || href.includes('netlify.com')) {
                    el.remove();
                  }
                });
              };
              hideNetlifyBadge();
              new MutationObserver(hideNetlifyBadge).observe(document.documentElement, { childList: true, subtree: true });
            `,
          }}
        />
      </body>
    </html>
  );
}
