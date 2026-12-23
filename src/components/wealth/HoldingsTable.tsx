import { useRef, useState, type InputHTMLAttributes } from "react";
import type { AssetClass, WealthHoldingInput } from "../../api/client";
import Icon from "../Icon";
import AmountInput from "../ui/AmountInput";
import { ASSET_CLASSES, wrongCells } from "./holdings";

const BLANK: WealthHoldingInput = { ticker: "", assetName: "", assetClass: "KR_EQUITY", amountKrw: 0, annualFeePct: 0, linkSource: "MANUAL" };

/** 자산을 한 줄에 하나씩 적는 표. 좁은 화면에서는 한 줄이 이름표 붙은 칸 묶음으로 바뀐다. */
export default function HoldingsTable({ rows, empty, onChange, onSample, showWrong }: {
  rows: WealthHoldingInput[];
  /** 표가 비었을 때 보여 줄 말 */
  empty: string;
  onChange: (rows: WealthHoldingInput[]) => void;
  onSample: () => void;
  /** 계산하려다 멈춘 뒤에만 고칠 칸을 표시한다. */
  showWrong: boolean;
}) {
  const [added, setAdded] = useState(-1);
  const addButton = useRef<HTMLButtonElement>(null);

  const add = () => {
    setAdded(rows.length);
    onChange([...rows, BLANK]);
  };
  const update = (index: number, patch: Partial<WealthHoldingInput>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  const remove = (index: number) => {
    setAdded(-1);
    onChange(rows.filter((_, i) => i !== index));
    // 마지막 줄을 지우면 누르던 단추가 사라져 초점이 화면 맨 위로 돌아간다.
    if (index === rows.length - 1) addButton.current?.focus();
  };

  if (rows.length === 0) {
    return (
      <div className="empty">
        <p>{empty}</p>
        <div className="we-empty-actions">
          <button type="button" className="btn btn-primary btn-small" onClick={add}>행 추가</button>
          <button type="button" className="btn btn-secondary btn-small" onClick={onSample}>예시 채우기</button>
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="table-wrap">
        <table className="we-table">
          <thead>
            <tr><th scope="col">코드</th><th scope="col">이름</th><th scope="col">자산군</th><th scope="col">평가금액(원)</th><th scope="col">연 보수(%)</th><th scope="col"><span className="sr-only">삭제</span></th></tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const wrong = wrongCells(row);
              const nth = `${index + 1}번째 자산`;
              return (
                <tr key={index}>
                  <td data-label="코드">
                    <input className="field-input" aria-label={`${nth} 코드`} aria-invalid={showWrong && wrong.ticker} autoFocus={index === added} autoComplete="off" maxLength={32} placeholder="069500" value={row.ticker} onChange={event => update(index, { ticker: event.target.value })} />
                  </td>
                  <td data-label="이름">
                    <input className="field-input" aria-label={`${nth} 이름`} aria-invalid={showWrong && wrong.assetName} autoComplete="off" maxLength={120} placeholder="KODEX 200" value={row.assetName} onChange={event => update(index, { assetName: event.target.value })} />
                  </td>
                  <td data-label="자산군">
                    <select className="field-input" aria-label={`${nth} 자산군`} value={row.assetClass} onChange={event => update(index, { assetClass: event.target.value as AssetClass })}>
                      {ASSET_CLASSES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </td>
                  <td data-label="평가금액(원)">
                    <AmountInput className="field-input we-number" aria-label={`${nth} 평가금액(원)`} placeholder="0" value={row.amountKrw || NaN} onChange={amount => update(index, { amountKrw: amount || 0 })} />
                  </td>
                  <td data-label="연 보수(%)">
                    <FeeInput aria-label={`${nth} 연 보수(%)`} aria-invalid={showWrong && wrong.fee} value={row.annualFeePct} onValue={annualFeePct => update(index, { annualFeePct })} />
                  </td>
                  <td>
                    <button type="button" className="we-remove" aria-label={`${row.assetName.trim() || nth} 삭제`} onClick={() => remove(index)}>삭제</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <button ref={addButton} type="button" className="btn btn-secondary btn-small we-add" onClick={add}><Icon name="plus" size={16} />행 추가</button>
    </>
  );
}

/** 보수를 적는 칸. 고치는 동안에는 "0."처럼 적는 중인 글자를 그대로 둔다. */
function FeeInput({ value, onValue, ...rest }: InputHTMLAttributes<HTMLInputElement> & {
  value: number;
  onValue: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const change = (typed: string) => {
    const text = typed.replace(/[^\d.]/g, "").slice(0, 8);
    const next = text === "." ? 0 : Number(text);
    if (Number.isNaN(next)) return;
    setDraft(text);
    onValue(next);
  };
  return (
    <input
      {...rest}
      className="field-input we-number"
      inputMode="decimal"
      autoComplete="off"
      placeholder="0"
      value={draft ?? (value === 0 ? "" : String(value))}
      onBlur={() => setDraft(null)}
      onChange={event => change(event.target.value)}
    />
  );
}
