import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Signage Control Panel",
  description: "Digital signage management system — control your devices, manage content, and push updates in real-time.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
