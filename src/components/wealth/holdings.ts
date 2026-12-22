import type { AssetClass, WealthHoldingInput } from "../../api/client";

/** 로그인할 때 계정으로 옮기는 화면과 내 학습도 이 키를 읽는다. 이름과 항목 모양을 바꾸면 안 된다. */
const LOCAL_HOLDINGS_KEY = "naran.wealth.localHoldings.v1";

/** 변동성은 배분 방법을 견주려고 정해 둔 교육용 숫자다. 서버의 AssetClass와 같은 값을 쓴다. */
export const ASSET_CLASSES: { value: AssetClass; label: string; assumedVolPct: number }[] = [
  { value: "KR_EQUITY", label: "국내주식", assumedVolPct: 20 },
  { value: "US_EQUITY", label: "해외주식", assumedVolPct: 17 },
  { value: "BOND", label: "채권", assumedVolPct: 6 },
  { value: "CASH", label: "현금성", assumedVolPct: 1.5 },
  { value: "GOLD", label: "금/원자재", assumedVolPct: 14 },
  { value: "ALTERNATIVE", label: "대체자산", assumedVolPct: 12 },
];

export const MAX_FEE_PCT = 10;

export const SAMPLE_ROWS: WealthHoldingInput[] = [
  { ticker: "069500", assetName: "KODEX 200", assetClass: "KR_EQUITY", amountKrw: 15_000_000, annualFeePct: 0.15, linkSource: "CSV" },
  { ticker: "360750", assetName: "TIGER 미국S&P500", assetClass: "US_EQUITY", amountKrw: 12_000_000, annualFeePct: 0.07, linkSource: "CSV" },
  { ticker: "305080", assetName: "TIGER 미국채10년선물", assetClass: "BOND", amountKrw: 8_000_000, annualFeePct: 0.09, linkSource: "CSV" },
  { ticker: "CASH", assetName: "CMA/예금 대기 자금", assetClass: "CASH", amountKrw: 5_000_000, annualFeePct: 0, linkSource: "CSV" },
];

const same = (a: WealthHoldingInput, b: WealthHoldingInput) =>
  a.ticker === b.ticker && a.assetName === b.assetName && a.assetClass === b.assetClass
  && a.amountKrw === b.amountKrw && a.annualFeePct === b.annualFeePct;

/** 저장했다가 다시 열어도 예시인 줄 알 수 있게 내용으로 알아본다. 서버는 금액이 큰 순서로 돌려주므로 순서는 따지지 않는다. */
export const isSample = (rows: WealthHoldingInput[]) =>
  rows.length === SAMPLE_ROWS.length && SAMPLE_ROWS.every(item => rows.some(row => same(row, item)));

const clampFee = (fee: number) => (Number.isFinite(fee) ? Math.max(0, Math.min(MAX_FEE_PCT, fee)) : 0);

/** 자산군은 정해진 코드나 화면에 쓰는 이름으로 적을 수 있다. */
function classOf(text: string): AssetClass | undefined {
  const name = text.replace(/\s/g, "");
  return ASSET_CLASSES.find(item => item.value === name.toUpperCase() || item.label === name)?.value;
}

const numberOf = (text: string) => Number(text.replace(/[,\s원%]/g, ""));

/** 붙여넣은 글을 표로 바꾼다. 못 읽은 줄과 자산군을 몰라 국내주식으로 넣은 줄의 수를 함께 돌려준다. */
export function parseHoldings(text: string): { rows: WealthHoldingInput[]; skipped: number; guessed: number } {
  const rows: WealthHoldingInput[] = [];
  let skipped = 0;
  let guessed = 0;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    // 엑셀이나 시트에서 복사한 표는 칸이 탭으로 나뉜다.
    const cells = line.split(line.includes("\t") ? "\t" : ",").map(cell => cell.trim());
    if (["ticker", "코드"].includes(cells[0].toLowerCase())) continue;
    const amountKrw = cells.length < 4 ? NaN : numberOf(cells[3]);
    if (!Number.isFinite(amountKrw) || amountKrw < 0) {
      skipped += 1;
      continue;
    }
    const assetClass = classOf(cells[2]);
    if (!assetClass) guessed += 1;
    rows.push({
      ticker: cells[0].slice(0, 32),
      assetName: cells[1].slice(0, 120),
      assetClass: assetClass ?? "KR_EQUITY",
      amountKrw,
      annualFeePct: clampFee(cells[4] === undefined ? 0 : numberOf(cells[4])),
      linkSource: "CSV",
    });
  }
  return { rows, skipped, guessed };
}

function normalizeHolding(raw: unknown): WealthHoldingInput | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const amountKrw = Number(item.amountKrw);
  const annualFeePct = Number(item.annualFeePct);
  if (!Number.isFinite(amountKrw) || amountKrw < 0) return null;
  if (!Number.isFinite(annualFeePct) || annualFeePct < 0 || annualFeePct > MAX_FEE_PCT) return null;
  const assetClass = typeof item.assetClass === "string" ? item.assetClass.toUpperCase() : "";
  return {
    ticker: typeof item.ticker === "string" ? item.ticker.slice(0, 32) : "",
    assetName: typeof item.assetName === "string" ? item.assetName.slice(0, 120) : "",
    assetClass: ASSET_CLASSES.find(known => known.value === assetClass)?.value ?? "KR_EQUITY",
    amountKrw,
    annualFeePct,
    linkSource: item.linkSource === "CSV" ? "CSV" : "MANUAL",
  };
}

export function readLocalHoldings(): WealthHoldingInput[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(LOCAL_HOLDINGS_KEY) ?? "null");
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeHolding).filter((item): item is WealthHoldingInput => item !== null);
  } catch {
    return [];
  }
}

/** 저장소를 쓸 수 없는 브라우저에서는 false를 돌려준다. */
export function writeLocalHoldings(rows: WealthHoldingInput[]): boolean {
  try {
    window.localStorage.setItem(LOCAL_HOLDINGS_KEY, JSON.stringify(rows));
    return true;
  } catch {
    return false;
  }
}

export function removeLocalHoldings(): boolean {
  try {
    window.localStorage.removeItem(LOCAL_HOLDINGS_KEY);
    return true;
  } catch {
    return false;
  }
}

/** 저장하기 전에 고쳐야 하는 칸. 서버도 같은 조건으로 확인한다. */
export const wrongCells = (row: WealthHoldingInput) => ({
  ticker: !row.ticker.trim(),
  assetName: !row.assetName.trim(),
  fee: row.annualFeePct > MAX_FEE_PCT,
});

export function problemIn(rows: WealthHoldingInput[]): string | null {
  const wrong = rows.map(wrongCells);
  if (wrong.some(row => row.ticker || row.assetName)) return "코드나 이름이 빈 줄이 있어요. 채우거나 지운 뒤 다시 계산해 주세요.";
  if (wrong.some(row => row.fee)) return `연 보수는 ${MAX_FEE_PCT}%까지 적을 수 있어요. 0.15%라면 0.15로 적어 주세요.`;
  return null;
}
