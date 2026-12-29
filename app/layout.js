import { Inter } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";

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
    <ClerkProvider appearance={{ variables: {
      colorPrimary: "var(--primary)",
      colorBackground: "var(--background)",
      colorForeground: "var(--foreground)",
      colorNeutral: "var(--foreground)",
      colorMutedForeground: "var(--muted-foreground)",
      colorInputBackground: "var(--muted)",
      colorInputForeground: "var(--foreground)",
      fontFamily: "var(--font-inter), sans-serif",
    } }}>
      <html lang="en" suppressHydrationWarning>
        <body className={`${inter.variable} font-sans antialiased`}>
          <ThemeProvider attribute="class" defaultTheme="system" storageKey="interview-studio-theme">
            <Toaster />
            {children}
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
