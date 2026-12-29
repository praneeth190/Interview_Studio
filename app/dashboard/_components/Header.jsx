"use client";
import { UserButton } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import { AudioLines } from "lucide-react";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";

const links = [["/dashboard", "Dashboard"], ["/dashboard/question", "Questions"], ["/dashboard/works", "How it works"]];

export default function Header() {
  const path = usePathname();
  if (path.endsWith("/start")) return null;
  return (
    <header className="border-b bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4">
        <Link href="/dashboard" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <AudioLines className="size-9 rounded-xl bg-indigo-600 p-2 text-white" /> Interview Studio
        </Link>
        <nav className="order-last flex w-full justify-between gap-1 text-sm font-medium md:order-none md:w-auto">
          {links.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
              className="rounded-xl px-2 py-2 text-muted-foreground transition-colors hover:bg-muted aria-[current=page]:bg-tint aria-[current=page]:text-brand sm:px-4">
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          <ThemeToggle />
          <UserButton appearance={{ elements: { avatarBox: "size-9" } }} />
        </div>
      </div>
    </header>
  );
}
