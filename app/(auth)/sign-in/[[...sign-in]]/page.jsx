import { SignIn } from "@clerk/nextjs";
import { AudioLines } from "lucide-react";

export default function Page() {
  return (
    <main className="grid min-h-dvh place-content-center gap-7 bg-linear-to-br from-slate-50 to-indigo-100 px-4 py-10">
      <h1 className="flex items-center justify-center gap-3 text-2xl">
        <AudioLines className="size-10 rounded-xl bg-indigo-600 p-2 text-white" /> Interview Studio
      </h1>
      <SignIn appearance={{ variables: { colorPrimary: "#4f46e5", fontFamily: "inherit" } }} />
    </main>
  );
}
