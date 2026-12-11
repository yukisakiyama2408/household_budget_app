import { getCategories } from "@/lib/data";
import { transactionEntryHref, transactionReturnTo } from "@/lib/transactions/navigation";
import ImportTabs from "@/components/import/ImportTabs";
import Link from "next/link";

export default async function ImportPage({ searchParams }: { searchParams: Promise<{ returnTo?: string; shared?: string }> }) {
  const params = await searchParams;
  const returnTo = transactionReturnTo(params.returnTo);
  const shared = typeof params.shared === "string" ? params.shared : undefined;
  const categories = await getCategories();

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-950">CSVインポート</h1>
          <p className="mt-1 text-sm text-gray-500">
            CSVを読み込み、カテゴリや重複候補を確認してから取引として登録します。
          </p>
        </div>
        <Link
          href={transactionEntryHref("new", returnTo)}
          className="inline-flex h-9 items-center justify-center rounded-md border bg-white px-3 text-xs font-bold text-gray-600 transition-colors hover:bg-gray-50"
        >
          手入力で登録
        </Link>
      </div>

      <div className="mb-5 grid gap-2 sm:grid-cols-3">
        {[
          ["1", "CSVを読み込む", "共有、貼り付け、ファイル選択から明細を読み込みます。"],
          ["2", "内容を確認", "カテゴリ補完、重複候補、店舗名を確認します。"],
          ["3", "取引に登録", "必要な行だけをまとめてインポートします。"],
        ].map(([step, title, text]) => (
          <div key={step} className="rounded-lg border bg-white p-3">
            <div className="flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">
                {step}
              </span>
              <span className="text-sm font-bold text-gray-900">{title}</span>
            </div>
            <p className="mt-2 text-xs leading-5 text-gray-500">{text}</p>
          </div>
        ))}
      </div>
      <Link href={returnTo} className="mb-4 inline-flex min-h-11 items-center text-sm text-indigo-600 hover:underline">元の画面に戻る</Link>
      <details className="mb-4 rounded-lg border bg-white p-4 text-sm text-gray-700">
        <summary className="cursor-pointer font-medium">スマホからCSVを取り込む</summary>
        <div className="mt-3 space-y-2 leading-relaxed">
          <p><strong>Android</strong>　Chromeの「アプリをインストール」でマネメモを追加します。PayPayの取引履歴でCSVを作成し、ダウンロード画面の「共有」から「マネメモ」を選びます。</p>
          <p><strong>iPhone</strong>　PayPayのCSVプレビューから共有用ショートカットを実行し、この画面の「CSVを貼り付け」に貼り付けます。</p>
          <details>
            <summary className="cursor-pointer font-medium">iPhoneショートカットの初回設定</summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>「ショートカット」アプリで「マネメモにCSVをコピー」を作成し、詳細の「共有シートに表示」をオンにして「ファイル」を受け取れるようにします。</li>
              <li>ショートカットの入力を「Base64エンコード」に渡します。</li>
              <li>「テキスト」アクションに「マネメモCSV:」と入力し、その直後にBase64エンコードの出力を変数として挿入します。</li>
              <li>そのテキストを「クリップボードにコピー」に渡します。続けて「URLを開く」でこのインポート画面を開くように設定できます。</li>
            </ol>
          </details>
          <p>カード会社のアプリやサイトにCSVの共有機能があれば、同じ方法で取り込めます。</p>
        </div>
      </details>
      <ImportTabs key={shared ?? "manual"} categories={categories} returnTo={returnTo} shared={shared} />
    </div>
  );
}
