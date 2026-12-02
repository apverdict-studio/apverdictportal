import { VerdictAIChat } from "@/components/VerdictAIChat";

export const metadata = {
  title: "Verdict AI Analyst · తీర్పు AI",
  description:
    "Ask about Andhra Pradesh & Telangana election results — villages, Sarpanch, Municipal, GHMC, Assembly & Lok Sabha — in Telugu or English.",
};

export default function AIStudioPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <h1 className="mb-4 text-xl font-black tracking-tight text-ink sm:text-2xl">
        Verdict AI · <span className="font-telugu text-accent-text">తీర్పు AI విశ్లేషకుడు</span>
      </h1>
      <VerdictAIChat mode="page" />
    </div>
  );
}
