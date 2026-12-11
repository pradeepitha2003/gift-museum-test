import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Museum of Us — Virtual Memory Museum",
  description: "A private candlelit 3D gallery of cherished moments.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#160d12] text-[#f6ece4] flex flex-col selection:bg-[#d4af37]/30 selection:text-[#fff8ef]">
        {children}
      </body>
    </html>
  );
}
