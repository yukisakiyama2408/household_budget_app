const maxSharedBytes = 2 * 1024 * 1024;
const sharedToken = /^\d{13}-[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

export function isSharedCsvToken(value: string | null | undefined): value is string {
  return typeof value === "string" && sharedToken.test(value);
}

export function decodeCsv(bytes: ArrayBuffer | Uint8Array<ArrayBuffer>): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("shift_jis").decode(bytes);
  }
}

export function decodePastedCsv(value: string): string {
  const prefix = "マネメモCSV:";
  const text = value.trim();
  if (!text.startsWith(prefix)) return text;

  const base64 = text.slice(prefix.length).replace(/\s/g, "");
  if (base64.length > Math.ceil(maxSharedBytes / 3) * 4) {
    throw new Error("2 MB以下のCSVを共有してください。");
  }
  try {
    const binary = atob(base64);
    if (binary.length > maxSharedBytes) throw new Error();
    return decodeCsv(Uint8Array.from(binary, (character) => character.charCodeAt(0)));
  } catch {
    throw new Error("共有したCSVを読み込めませんでした。ショートカットからコピーし直してください。");
  }
}

export async function takeSharedCsv(token: string): Promise<string> {
  if (!isSharedCsvToken(token)) {
    if (token === "too-large") throw new Error("2 MB以下のCSVを共有してください。");
    if (token === "invalid") throw new Error("明細のCSVファイルを1つ共有してください。");
    throw new Error("CSVを受け取れませんでした。マネメモを開いてから、もう一度共有してください。");
  }

  const cache = await caches.open("shared-csv-v1");
  const key = new URL("/transactions/import", window.location.origin);
  key.searchParams.set("shared", token);
  const file = await cache.match(key);
  const removed = await cache.delete(key);
  const timestamp = Number(token.split("-")[0]);
  if (!file || !removed || Date.now() - timestamp > 10 * 60 * 1000) {
    throw new Error("共有したCSVの有効期限が過ぎました。もう一度共有してください。");
  }
  return decodeCsv(await file.arrayBuffer());
}
