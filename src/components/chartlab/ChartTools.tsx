import type { ChartDrawingType, ChartTimeframe } from "../../api/client";
import Segmented from "../ui/Segmented";
import { TIMEFRAMES, TOOLS } from "./drawings";

export interface Shown {
  average: boolean;
  band: boolean;
  levels: boolean;
}

const pick = (types: ChartDrawingType[]) => types.map(value => ({ value, label: TOOLS[value].name }));
const LINE_TOOLS = pick(["TRENDLINE", "HORIZONTAL", "FIBONACCI"]);
const PRICE_TOOLS = pick(["ENTRY_LONG", "TAKE_PROFIT", "STOP_LOSS"]);

/** 종목, 봉 간격, 그리기 도구, 보조선을 한 줄에. 좁은 화면에서는 이 줄만 옆으로 민다. */
export default function ChartTools({ symbols, symbol, timeframe, tool, shown, onSymbol, onTimeframe, onTool, onShown }: {
  symbols: { code: string; name: string }[];
  symbol: string;
  timeframe: ChartTimeframe;
  tool: ChartDrawingType;
  shown: Shown;
  onSymbol: (code: string) => void;
  onTimeframe: (timeframe: ChartTimeframe) => void;
  onTool: (tool: ChartDrawingType) => void;
  onShown: (shown: Shown) => void;
}) {
  const guides: { key: keyof Shown; label: string }[] = [
    { key: "average", label: timeframe === "1D" ? "20일 평균선" : "20봉 평균선" },
    { key: "band", label: "볼린저 밴드" },
    ...(timeframe === "1D" ? [] : [{ key: "levels" as const, label: "일봉 20일 고점과 저점" }]),
  ];
  return (
    <div className="cl-bar" role="group" aria-label="차트 도구">
      <select className="field-input" aria-label="종목" value={symbol} onChange={event => onSymbol(event.target.value)}>
        {symbols.map(item => <option key={item.code} value={item.code}>{item.name} ({item.code})</option>)}
      </select>
      <Segmented label="봉 간격" options={TIMEFRAMES} value={timeframe} onChange={onTimeframe} />
      <Segmented label="선 긋기" options={LINE_TOOLS} value={tool} onChange={onTool} />
      <Segmented label="가격 표시" options={PRICE_TOOLS} value={tool} onChange={onTool} />
      <div className="cl-checks" role="group" aria-label="보조선">
        {guides.map(({ key, label }) => (
          <label key={key}>
            <input type="checkbox" checked={shown[key]} onChange={event => onShown({ ...shown, [key]: event.target.checked })} />
            {label}
          </label>
        ))}
      </div>
    </div>
  );
}
