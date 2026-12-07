import "./globals.css";
import BottomNav from "@/components/BottomNav";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import NotificationBell from "@/components/NotificationBell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});
export const metadata: Metadata = {
  title: "TaleemCycle",
  description: "Student marketplace for study resources",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
    <body className="bg-page text-ink">
  <div className="mx-auto min-h-screen max-w-md bg-page pb-20 shadow-sm">
    {children}
  </div>
<BottomNav />
<NotificationBell />
</body>
    </html>
  );
}
