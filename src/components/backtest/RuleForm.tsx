import { useId } from "react";
import type { ForecastModel, StrategyType, StudioSymbolDto } from "../../api/client";
import NumberField from "../chartlab/NumberField";
import Spinner from "../ui/Spinner";
import { MODELS, MODEL_TYPES, STRATEGIES, STRATEGY_TYPES, type Rule } from "./config";

/** 종목, 규칙, 비용과 위험, 예측 순서로 정한다. 기본값이 있어 바로 계산할 수 있고, 덜 쓰는 값은 접어 둔다. */
export default function RuleForm({ symbols, symbol, rule, busy, error, onSymbol, onRule, onSubmit }: {
  symbols: StudioSymbolDto[];
  symbol: string;
  rule: Rule;
  busy: boolean;
  error: string | null;
  onSymbol: (code: string) => void;
  onRule: (change: Partial<Rule>) => void;
  onSubmit: () => void;
}) {
  const id = useId();
  const strategy = STRATEGIES[rule.strategyType];
  return (
    <form className="bt-form" onSubmit={event => { event.preventDefault(); onSubmit(); }}>
      <fieldset>
        <legend>종목</legend>
        <select className="field-input" aria-label="종목" value={symbol} onChange={event => onSymbol(event.target.value)}>
          {symbols.map(item => <option key={item.code} value={item.code}>{item.name}, {item.barCount}일치</option>)}
        </select>
      </fieldset>

      <fieldset>
        <legend>규칙</legend>
        <select className="field-input" aria-label="규칙" value={rule.strategyType} onChange={event => onRule({ strategyType: event.target.value as StrategyType })}>
          {STRATEGY_TYPES.map(type => <option key={type} value={type}>{STRATEGIES[type].label}</option>)}
        </select>
        <p>{strategy.explain(rule)}</p>
        <div className="bt-fields">
          {strategy.fields.map(({ key, ...field }) => <NumberField key={key} {...field} value={rule[key]} onChange={value => onRule({ [key]: value })} />)}
        </div>
      </fieldset>

      <fieldset>
        <legend>비용과 위험</legend>
        <NumberField label="거래 비용" unit="%" help="살 때와 팔 때 각각 빼요." value={rule.feeBps / 100} min={0} max={1} step={0.01} onChange={value => onRule({ feeBps: Math.round(value * 100) })} />
        <details className="fold">
          <summary>손절, 목표 수익, 비중</summary>
          <div className="bt-fields">
            <NumberField label="손절" unit="%" help="0이면 쓰지 않아요." value={rule.stopLossPct} min={0} max={30} step={0.5} onChange={value => onRule({ stopLossPct: value })} />
            <NumberField label="목표 수익" unit="%" help="0이면 쓰지 않아요." value={rule.takeProfitPct} min={0} max={80} onChange={value => onRule({ takeProfitPct: value })} />
            <NumberField label="투자 비중" unit="%" help="나머지는 현금으로 둬요." value={rule.positionPct} min={10} max={100} step={10} onChange={value => onRule({ positionPct: value })} />
          </div>
        </details>
      </fieldset>

      <fieldset>
        <legend>예측</legend>
        <details className="fold">
          <summary>예측 방법과 검증 구간</summary>
          <div>
            <label className="field-label" htmlFor={`${id}-model`}>예측 방법</label>
            <select id={`${id}-model`} className="field-input" value={rule.forecastModel} onChange={event => onRule({ forecastModel: event.target.value as ForecastModel })}>
              {MODEL_TYPES.map(type => <option key={type} value={type}>{MODELS[type].label}</option>)}
            </select>
            <p>{MODELS[rule.forecastModel].explain}</p>
            <div className="bt-fields">
              <NumberField label="예측 기간" unit="거래일" value={rule.horizonDays} min={5} max={30} onChange={value => onRule({ horizonDays: value })} />
              <NumberField label="학습 구간" unit="%" help="나머지가 검증 구간이에요." value={rule.trainRatioPct} min={50} max={80} step={5} onChange={value => onRule({ trainRatioPct: value })} />
            </div>
          </div>
        </details>
      </fieldset>

      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>{busy ? <><Spinner />계산하는 중</> : "이 규칙으로 계산하기"}</button>
      {error && <p className="error-text" role="alert">{error}</p>}
    </form>
  );
}
