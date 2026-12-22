import type { PracticeComparison } from "../../api/types";
import { pct, signedWon, tone } from "../../lib/format";
import { plain } from "../diagnosis/plain";
import { byAsset, shareOf } from "./model";

/** 같은 충격에서 바꾸기 전과 바꾼 뒤 배분의 손익을 나란히 놓는다. */
export default function MixComparison({ comparison: { before, after, profitLossDifference, interpretation }, shock }: { comparison: PracticeComparison; shock: string }) {
  const was = byAsset(before);
  const now = byAsset(after);
  const assets = [...new Set([...was, ...now].map(share => share.assetClass))];
  const cells = (shares: typeof was, assetClass: string) => shares.find(share => share.assetClass === assetClass) ?? { weight: 0, profitLoss: 0 };

  return (
    <>
      <p className="px-basis">적용한 충격: {shock}</p>
      <dl className="stats">
        <div>
          <dt>바꾸기 전 손익</dt>
          <dd className={`chg ${tone(Math.round(before.profitLoss))}`}>{signedWon(before.profitLoss)}</dd>
          <dd>총 예산의 {shareOf(before.profitLoss, before.budget)}</dd>
        </div>
        <div>
          <dt>바꾼 뒤 손익</dt>
          <dd className={`chg ${tone(Math.round(after.profitLoss))}`}>{signedWon(after.profitLoss)}</dd>
          <dd>총 예산의 {shareOf(after.profitLoss, after.budget)}</dd>
        </div>
        <div>
          <dt>손익 차이</dt>
          <dd className={`chg ${tone(Math.round(profitLossDifference))}`}>{signedWon(profitLossDifference)}</dd>
          <dd>바꾼 뒤에서 바꾸기 전을 뺀 값이에요.</dd>
        </div>
      </dl>
      <p>{plain(interpretation)}</p>
      <div className="table-wrap">
        <table className="table">
          <caption className="sr-only">자산군마다 바꾸기 전과 바꾼 뒤의 비중과 손익</caption>
          <thead>
            <tr><th scope="col">자산군</th><th scope="col">비중(전)</th><th scope="col">비중(뒤)</th><th scope="col">손익(전)</th><th scope="col">손익(뒤)</th></tr>
          </thead>
          <tbody>
            {assets.map(assetClass => {
              const old = cells(was, assetClass);
              const next = cells(now, assetClass);
              return (
                <tr key={assetClass}>
                  <th scope="row">{assetClass}</th>
                  <td>{pct(old.weight, 1)}</td>
                  <td>{pct(next.weight, 1)}</td>
                  <td>{signedWon(old.profitLoss)}</td>
                  <td>{signedWon(next.profitLoss)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
