import { Link } from "react-router-dom";
import type { ReplayReview } from "../../api/types";
import { pageLabel } from "../../content/nav";
import Reflection from "./Reflection";
import { plain } from "./words";

/** 끝난 뒤 근거를 돌아보는 자리. 결과가 좋았는지와 근거가 맞았는지를 섞지 않는다. */
export default function Review({ review, onChange }: { review: ReplayReview; onChange: (next: ReplayReview) => void }) {
  const { decisions, reproduction } = review;
  return (
    <>
      <section className="section" aria-labelledby="rp-review-title">
        <div className="section-head">
          <h2 id="rp-review-title">근거 돌아보기</h2>
          <p>결과가 좋았는지와 근거가 맞았는지는 다른 질문이에요. 판단마다 근거가 어땠는지 고르면 실력과 운을 나눠 볼 수 있어요.</p>
        </div>
        <div className="rp-lesson">
          <h3>이 시나리오에서 볼 점</h3>
          <p>{plain(review.lesson)}</p>
        </div>
        <Crossing decisions={decisions} />
        <div className="rp-reviews">
          {decisions.map(item => <Reflection key={item.decision.step} sessionId={review.sessionId} item={item} options={review.reflections} onChange={onChange} />)}
        </div>
      </section>
      <section className="section" aria-labelledby="rp-next-title">
        <div className="section-head"><h2 id="rp-next-title">다음에 할 것</h2></div>
        <ul className="rows">
          <li><Link to="/replay"><strong>다른 시나리오 하기</strong><span>차트 복기 목록에서 골라요.</span></Link></li>
          <li>
            <Link to="/me/bias-report">
              <strong>{pageLabel("/me/bias-report")}</strong>
              <span>{review.practice ? "전에 본 시나리오라 이번 판단은 들어가지 않아요. 처음 끝낸 복기만 모아요." : "이번 판단까지 모아 내 판단이 쏠리는 방향을 보여 드려요."}</span>
            </Link>
          </li>
        </ul>
      </section>
      <details className="fold rp-costs">
        <summary>다시 해도 같은 결과가 나오나요?</summary>
        <p>네. 시세가 정해져 있어서 {reproduction.decisionDays.map(day => `${day}일째`).join(", ")}에 똑같이 판단하면 언제나 같은 결과가 나와요.</p>
      </details>
    </>
  );
}

/** 근거와 결과를 겹쳐 센 표. 하나라도 돌아본 뒤에 보여 준다. */
function Crossing({ decisions }: { decisions: ReplayReview["decisions"] }) {
  const count = (quadrant: ReplayReview["decisions"][number]["quadrant"]) => decisions.filter(item => item.quadrant === quadrant).length;
  const judged = decisions.length - count("PENDING");
  if (judged === 0) return null;
  return (
    <div className="table-wrap rp-cross">
      <table className="table">
        <caption>근거를 평가한 판단 {judged}번</caption>
        <thead><tr><td /><th scope="col">결과가 좋음</th><th scope="col">결과가 나쁨</th></tr></thead>
        <tbody>
          <tr><th scope="row">근거가 맞음</th><td>{count("ALIGNED")}번</td><td>{count("UNLUCKY")}번</td></tr>
          <tr><th scope="row">근거가 틀림</th><td>{count("LUCKY")}번</td><td>{count("REVISIT")}번</td></tr>
        </tbody>
      </table>
    </div>
  );
}
