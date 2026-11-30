import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "LAKBAYORA | Learn Beyond Borders",
    template: "%s | LAKBAYORA",
  },
  description:
    "Explore tourism, languages, and destinations through LAKBAYORA, a learning platform built for a more connected world.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
