import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { FundDetail } from "../../api/funds";
import { bigWon, leverageLabel, pct, RISK_LABELS, signedPct, won } from "../../lib/format";
import Icon from "../Icon";
import type { LineTone } from "./lines";
import { LineKey } from "./PriceChart";
import { ChangeText, Term } from "./ui";

const structure = (fund: FundDetail) => fund.leverage === null
  ? "확인 필요"
  : (leverageLabel(fund.leverage) ?? "일반(1배)") + (fund.classificationInferred ? ", 추정" : "");

interface Row {
  label: string;
  /** 용어 사전에 풀이가 있으면 그 주소 */
  term?: string;
  value: (fund: FundDetail) => ReactNode;
}

const GROUPS: { title: string; rows: Row[] }[] = [
  {
    title: "비용과 크기",
    rows: [
      { label: "총보수(연)", term: "total-expense-ratio", value: fund => (fund.totalExpenseRatio === null ? "공시 확인" : pct(fund.totalExpenseRatio, 3)) },
      { label: "순자산", value: fund => bigWon(fund.latest?.netAssets) },
    ],
  },
  {
    title: "어떤 상품인지",
    rows: [
      { label: "기초지수", value: fund => fund.underlyingIndex ?? "-" },
      { label: "구조", value: structure },
      { label: "분배 주기", term: "distribution", value: fund => fund.distribution ?? "-" },
      { label: "위험등급", term: "fund-risk-grade", value: fund => (fund.riskGrade ? `${fund.riskGrade}등급, ${RISK_LABELS[fund.riskGrade]}` : "공시 확인") },
      { label: "운용사", value: fund => fund.manager ?? "-" },
    ],
  },
  {
    title: "가격과 등락",
    rows: [
      { label: "종가", value: fund => won(fund.latest?.close) },
      { label: "기준일 등락", value: fund => <ChangeText value={fund.latest?.changeRate} /> },
      { label: "1개월", value: fund => <ChangeText value={fund.returns.m1} /> },
      { label: "3개월", value: fund => <ChangeText value={fund.returns.m3} /> },
      { label: "6개월", value: fund => <ChangeText value={fund.returns.m6} /> },
      { label: "1년", value: fund => <ChangeText value={fund.returns.y1} /> },
      { label: "괴리율", term: "premium-discount", value: fund => signedPct(fund.latest?.premiumPct) },
    ],
  },
];

/** 상품을 세로 칸에 하나씩 놓은 비교표. 상품 이름 아래 선은 가격 그래프의 선과 같다. */
export default function CompareTable({ funds, tones, onRemove }: {
  funds: FundDetail[];
  tones: Record<string, LineTone>;
  onRemove: (code: string) => void;
}) {
  return (
    <div className="table-wrap">
      <table className="table ef-compare" aria-label="상품 비교표">
        <thead>
          <tr>
            <th scope="col"><span className="sr-only">항목</span></th>
            {funds.map(fund => (
              <th key={fund.code} scope="col">
                <Link to={`/funds/${fund.code}`}>{fund.name}</Link>
                <div>
                  <LineKey tone={tones[fund.code]} />
                  <button type="button" className="ef-x" aria-label={`${fund.name} 비교에서 빼기`} onClick={() => onRemove(fund.code)}><Icon name="close" size={18} /></button>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        {GROUPS.map(group => (
          <tbody key={group.title}>
            <tr className="ef-group"><th scope="rowgroup" colSpan={funds.length + 1}><span>{group.title}</span></th></tr>
            {group.rows.map(row => (
              <tr key={row.label}>
                <th scope="row">{row.term ? <Term slug={row.term}>{row.label}</Term> : row.label}</th>
                {funds.map(fund => <td key={fund.code}>{row.value(fund)}</td>)}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
