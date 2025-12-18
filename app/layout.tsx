import type { Metadata } from "next";
import "./globals.css";

const title = "Maison Hudson | Voice Concierge";
const description =
  "Conversational AI voice assistant for securing reservations at Maison Hudson, a contemporary New York dining experience.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: "https://agentic-713ef31d.vercel.app",
    siteName: "Maison Hudson",
    locale: "en_US",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title,
    description
  }
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-body">{children}</body>
    </html>
  );
}
