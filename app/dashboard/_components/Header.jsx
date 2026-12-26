"use client";
import { UserButton } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import { AudioLines } from "lucide-react";
import Link from "next/link";

const links = [["/dashboard", "Dashboard"], ["/dashboard/question", "Questions"], ["/dashboard/works", "How it works"]];

export default function Header() {
  const path = usePathname();
  if (path.endsWith("/start")) return null;
  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4">
        <Link href="/dashboard" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <AudioLines className="size-9 rounded-xl bg-indigo-600 p-2 text-white" /> Interview Studio
        </Link>
        <nav className="order-last flex w-full justify-between gap-2 text-sm font-medium sm:order-none sm:w-auto">
          {links.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
              className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-50 aria-[current=page]:bg-indigo-50 aria-[current=page]:text-indigo-700">
              {label}
            </Link>
          ))}
        </nav>
        <UserButton />
      </div>
    </header>
  );
}
