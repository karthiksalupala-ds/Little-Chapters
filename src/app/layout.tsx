import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Little Chapters — Every little moment, a forever story",
  description: "A private home for your family’s childhood memories.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
