"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyUpiButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label="Copy UPI ID"
      className="flex shrink-0 items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          /* clipboard blocked — the ID is visible to copy by hand */
        }
      }}
    >
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}
