"use client";

import { useEffect, useRef, useState } from "react";
import CsvImportForm from "./CsvImportForm";
import CreditCsvImportForm from "./CreditCsvImportForm";
import type { Category } from "@/types/database";
import { takeSharedCsv } from "@/lib/import-csv-source";

type Tab = "paypay" | "credit";

const tabs: { key: Tab; label: string; description: string }[] = [
  { key: "paypay", label: "PayPay", description: "PayPayの利用明細CSV" },
  { key: "credit", label: "クレジットカード", description: "カード利用明細CSV" },
];

export default function ImportTabs({ categories, returnTo, shared }: { categories: Category[]; returnTo: string; shared?: string }) {
  const [tab, setTab] = useState<Tab>("paypay");
  const [sharedCsv, setSharedCsv] = useState<string>();
  const [shareError, setShareError] = useState("");
  const shareRead = useRef<Promise<string> | null>(null);

  useEffect(() => {
    if (shared === undefined) return;

    let active = true;
    shareRead.current ??= takeSharedCsv(shared);
    shareRead.current.then((csv) => {
      if (!active) return;
      const header = csv.trimStart().split(/\r?\n/, 1)[0];
      if (header.includes("利用金額") && (header.includes("利用年月日") || header.includes("利用日"))) {
        setTab("credit");
      }
      setSharedCsv(csv);
    }).catch((error) => {
      if (active) setShareError(error instanceof Error ? error.message : "共有したCSVを読み込めませんでした。");
    });
    return () => { active = false; };
  }, [shared]);

  if (shared !== undefined && sharedCsv === undefined && !shareError) {
    return <p role="status" className="text-sm text-gray-500">共有したCSVを受け取り中…</p>;
  }

  return (
    <div className="space-y-5">
      {shareError && <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{shareError}</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        {tabs.map(({ key, label, description }) => (
          <button
            key={key}
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
            className={`rounded-lg border p-4 text-left transition-colors ${
              tab === key
                ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            <span className="block text-sm font-bold">{label}</span>
            <span className="mt-1 block text-xs text-gray-500">{description}</span>
          </button>
        ))}
      </div>
      {tab === "paypay" ? (
        <CsvImportForm categories={categories} returnTo={returnTo} sharedCsv={sharedCsv} />
      ) : (
        <CreditCsvImportForm categories={categories} returnTo={returnTo} sharedCsv={sharedCsv} />
      )}
    </div>
  );
}
