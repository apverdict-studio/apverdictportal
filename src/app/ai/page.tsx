import { VerdictAIChat } from "@/components/VerdictAIChat";

export const metadata = {
  title: "Verdict AI Analyst · తీర్పు AI",
  description:
    "Interactive AI-powered Andhra Pradesh election analyst built with Vercel AI SDK — query villages, Sarpanch, Mayor, Assembly & Lok Sabha results in Telugu or English.",
};

export default function AIStudioPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <VerdictAIChat mode="page" />
    </div>
  );
}
