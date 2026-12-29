import { SignIn } from "@clerk/nextjs";
import { AudioLines } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function Page() {
  return (
    <main className="grid min-h-dvh place-content-center gap-7 bg-linear-to-br from-canvas to-tint px-4 py-16">
      <div className="absolute right-4 top-4"><ThemeToggle /></div>
      <h1 className="flex items-center justify-center gap-3 text-2xl">
        <AudioLines className="size-10 rounded-xl bg-indigo-600 p-2 text-white" /> Interview Studio
      </h1>
      <SignIn />
    </main>
  );
}
