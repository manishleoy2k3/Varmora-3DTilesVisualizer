import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Varmora 3D Experience | Nandi Granite, Patna",
  description:
    "Professional 3D architectural tile visualization platform for Nandi Granite / Exclusive Varmora Tiles and Granite showroom, Patna.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased font-sans bg-[#111214] text-zinc-100">
        {children}
      </body>
    </html>
  );
}
