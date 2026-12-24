/**
 * 그림 계산을 한데 모은 곳. 테스트와 정적 HTML은 여기서 계산을 찾는다.
 * 화면은 그림이 쓰는 묶음만 불러오려고 components/figures/load.ts를 쓴다. 묶음을 더하면 두 곳에 모두 적는다.
 */
import * as bond from "./bond.ts";
import * as book from "./book.ts";
import * as candle from "./candle.ts";
import * as daily from "./daily.ts";
import * as days from "./days.ts";
import * as economy from "./economy.ts";
import * as flow from "./flow.ts";
import * as growth from "./growth.ts";
import * as margin from "./margin.ts";
import * as market from "./market.ts";
import * as mix from "./mix.ts";
import * as multiple from "./multiple.ts";
import * as payoff from "./payoff.ts";
import * as rates from "./rates.ts";
import * as recover from "./recover.ts";
import * as spread from "./spread.ts";
import * as statement from "./statement.ts";
import * as tax from "./tax.ts";
import { initialVals } from "./format.ts";
import type { FigureEntry, Model, View } from "./types.ts";

export const FAMILIES: Record<string, Record<string, unknown>> = { bond, book, candle, daily, days, economy, flow, growth, margin, market, mix, multiple, payoff, rates, recover, spread, statement, tax };

/** "묶음.이름"으로 계산을 찾는다. 없으면 null */
export function modelOf(name: string): Model | null {
  const [family, key] = name.split(".");
  const found = FAMILIES[family]?.[key];
  return typeof found === "function" ? (found as Model) : null;
}

/** 처음 값으로 그린 그림. 정적 HTML과 테스트가 쓴다. */
export function describeFigure(entry: FigureEntry): View | null {
  const model = modelOf(entry.model);
  return model ? model(initialVals(entry.params, entry.controls)) : null;
}
