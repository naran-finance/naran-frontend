import { signedWon, tone } from "../../lib/format";
import { shareOf, type Impact } from "./model";

/** 손익을 가운데 선 양쪽으로 뻗는 막대로 비교한다. 왼쪽이 손실, 오른쪽이 이익이고 숫자는 늘 함께 적는다. */
export default function ImpactList({ items, budget }: { items: Impact[]; budget: number }) {
  const largest = Math.max(...items.map(item => Math.abs(item.amount)), 1);
  return (
    <ul className="px-impact">
      {items.map(({ label, note, amount }) => (
        <li key={label}>
          <span>{label}{note && <small>{note}</small>}</span>
          <div aria-hidden="true">
            <i className={amount < 0 ? "is-loss" : "is-gain"} style={{ width: `${(Math.abs(amount) / largest) * 50}%` }} />
          </div>
          <strong className={`chg ${tone(Math.round(amount))}`}>{signedWon(amount)}<small>{shareOf(amount, budget)}</small></strong>
        </li>
      ))}
    </ul>
  );
}
