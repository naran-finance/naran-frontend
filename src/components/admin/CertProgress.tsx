import { Link } from "react-router-dom";
import type { ReviewPage } from "../../api/certReview";
import { count } from "./text";
import { useAddress } from "./useAddress";

/** 문항을 고르기 전에 보는 검수 현황. 덜 끝난 단원을 눌러 바로 시작한다. */
export default function CertProgress({ page }: { page: ReviewPage }) {
  const { urlWith } = useAddress();
  const { summary } = page;
  return (
    <>
      <dl className="stats">
        <div><dt>확인 끝</dt><dd>{count(summary.approved, "개")}</dd><dd>전체 {count(summary.total, "개")}</dd></div>
        <div><dt>확인 전</dt><dd>{count(summary.waiting, "개")}</dd></div>
        <div><dt>내용이 바뀜</dt><dd>{count(summary.changed, "개")}</dd><dd>확인한 뒤에 고친 문항</dd></div>
        <div><dt>고쳐야 함</dt><dd>{count(summary.needsFix, "개")}</dd><dd>지금은 새로 나오지 않음</dd></div>
      </dl>
      <section className="section">
        <div className="section-head"><h2>단원별 진행</h2></div>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="단원별 검수 진행 표">
          <table className="table">
            <thead><tr><th scope="col">단원</th><th scope="col">확인 끝</th><th scope="col">남음</th></tr></thead>
            <tbody>
              {page.units.map(unit => (
                <tr key={unit.code}>
                  <th scope="row"><Link to={urlWith({ unit: unit.code, page: null })}>{unit.name}</Link></th>
                  <td>{unit.approved} / {unit.total}</td>
                  <td>{count(unit.total - unit.approved, "개")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
