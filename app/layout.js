import { Inter } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata = {
  title: "Interview Studio",
  description: "Practice interviews and review personalized feedback.",
};

export default function RootLayout({ children }) {
  return (
    <ClerkProvider>
    <html lang="en">
      <body
        className={`${inter.variable} font-sans antialiased`}>
        <Toaster />
        {children}
      </body>
    </html>
    </ClerkProvider>
  );
}
