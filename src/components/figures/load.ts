import type { Model } from "../../lib/figures/types.ts";

/** 계산 묶음은 그림이 쓸 때만 불러온다. lib/figures/index.ts의 목록과 같아야 한다(테스트가 확인한다). */
export const LOADERS: Record<string, () => Promise<Record<string, unknown>>> = {
  bond: () => import("../../lib/figures/bond.ts"),
  book: () => import("../../lib/figures/book.ts"),
  candle: () => import("../../lib/figures/candle.ts"),
  daily: () => import("../../lib/figures/daily.ts"),
  days: () => import("../../lib/figures/days.ts"),
  economy: () => import("../../lib/figures/economy.ts"),
  flow: () => import("../../lib/figures/flow.ts"),
  growth: () => import("../../lib/figures/growth.ts"),
  margin: () => import("../../lib/figures/margin.ts"),
  market: () => import("../../lib/figures/market.ts"),
  mix: () => import("../../lib/figures/mix.ts"),
  multiple: () => import("../../lib/figures/multiple.ts"),
  payoff: () => import("../../lib/figures/payoff.ts"),
  rates: () => import("../../lib/figures/rates.ts"),
  recover: () => import("../../lib/figures/recover.ts"),
  spread: () => import("../../lib/figures/spread.ts"),
  statement: () => import("../../lib/figures/statement.ts"),
  tax: () => import("../../lib/figures/tax.ts"),
};

export async function loadModel(name: string): Promise<Model | null> {
  const [family, key] = name.split(".");
  const found = (await LOADERS[family]?.())?.[key];
  return typeof found === "function" ? (found as Model) : null;
}
