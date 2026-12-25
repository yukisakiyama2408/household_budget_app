"use client";

import { useId, useState } from "react";
import { decodeCsv, decodePastedCsv } from "@/lib/import-csv-source";

export default function CsvSource({
  allowPaste = false,
  label,
  sharedCsv,
  onRead,
  disabled,
}: {
  allowPaste?: boolean;
  label: string;
  sharedCsv?: string;
  onRead: (csv: string) => Promise<void>;
  disabled: boolean;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const [showShared, setShowShared] = useState(Boolean(sharedCsv));

  async function read(getCsv: () => string | Promise<string>) {
    setReading(true);
    setError("");
    try {
      const csv = await getCsv();
      if (!csv.trim()) throw new Error("明細のCSVが空です。");
      await onRead(csv);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "CSVを読み込めませんでした。");
    } finally {
      setReading(false);
    }
  }

  const locked = disabled || reading;
  const buttonClass = "inline-flex min-h-11 items-center rounded-md bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50";

  return (
    <div className="space-y-4 rounded-lg border border-gray-200 bg-white p-4">
      {showShared && sharedCsv && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-indigo-50 p-3">
          <p className="text-sm font-medium text-indigo-900">共有したCSVを受け取りました。</p>
          <button type="button" className={buttonClass} disabled={locked} onClick={() => {
            setShowShared(false);
            void read(() => sharedCsv);
          }}>
            共有したCSVを読み込む
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-gray-700">{label}の明細CSV</label>
        <input
          id={id}
          type="file"
          accept=".csv,text/csv,application/csv"
          disabled={locked}
          className="max-w-full text-sm text-gray-600 file:mr-2 file:min-h-11 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:font-medium file:text-indigo-800 disabled:opacity-50"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            setShowShared(false);
            void read(async () => decodeCsv(await file.arrayBuffer()));
          }}
        />
      </div>
      {allowPaste && (
        <div className="space-y-2 border-t border-gray-100 pt-3">
          <label htmlFor={`${id}-text`} className="block text-sm font-medium text-gray-700">CSVを貼り付け</label>
          <textarea
            id={`${id}-text`}
            rows={3}
            value={text}
            disabled={locked}
            onChange={(event) => setText(event.target.value)}
            placeholder="列名を含むCSV、またはiPhoneショートカットでコピーした内容"
            className="block w-full rounded-md border border-gray-300 p-2 font-mono text-base text-gray-900"
          />
          <button type="button" className={buttonClass} disabled={locked || !text.trim()} onClick={() => {
            setShowShared(false);
            void read(() => decodePastedCsv(text));
          }}>
            貼り付けたCSVを読み込む
          </button>
        </div>
      )}
      {reading && <p role="status" className="text-sm text-gray-500">CSVを読み込み中…</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
