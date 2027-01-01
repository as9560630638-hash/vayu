import type { Metadata } from "next";
import { Inter, Montserrat, Roboto_Mono, Pixelify_Sans } from "next/font/google";
import "./globals.css";
import PersistentScene from "@/3d/PersistentScene";

const montserrat = Montserrat({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  style: ["normal", "italic"],
});

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const robotoMono = Roboto_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const pixelify = Pixelify_Sans({
  variable: "--font-pixel",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Vayu Drifters — Go Kart Racing Team | VIT Bhopal",
  description:
    "Drift into the thrill and future engineering excellence. Official collegiate motorsport website & team management portal of Vayu Drifters, VIT Bhopal University.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${montserrat.variable} ${inter.variable} ${robotoMono.variable} ${pixelify.variable} antialiased`}
    >
      <body
        className="min-h-full flex flex-col selection:bg-[#FF4F00] selection:text-white"
        style={{ background: "#efede6" }}
      >
        <PersistentScene />
        {children}
      </body>
    </html>
  );
}
