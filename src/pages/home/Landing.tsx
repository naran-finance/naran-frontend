import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/Icon";
import TryToday from "../../components/landing/TryToday";
import LiveChart from "../../components/LiveChart";
import { useInView } from "../../hooks/useInView";
import "../../styles/landing.css";

// 첫 화면에 꼭 필요한 것만 바로 싣고, 도란 그림과 아래 구역은 따로 불러온다.
const DoranCampusScene = lazy(() => import("../../components/DoranCampusScene"));
const LandingMore = lazy(() => import("../../components/landing/LandingMore"));

const POINTS = [
  "가입하지 않아도 오늘 문제를 바로 풀 수 있어요.",
  "베타 동안 모든 기능이 무료예요.",
  "종목을 추천하거나 매매를 권하지 않아요.",
];

/** 처음 온 사람의 홈. 첫 화면에서 무엇을 하는 곳인지 보여 주고 오늘의 문제를 바로 풀게 한다. */
export default function Landing() {
  const [more, near] = useInView<HTMLDivElement>("600px");
  return (
    <main className="landing">
      <section className="lp-band lp-hero" aria-labelledby="lp-title">
        <div className="lp-wrap lp-hero-grid">
          <div className="lp-hero-copy">
            <h1 id="lp-title">하루 5문제로<br />배우는 금융</h1>
            <p className="lp-lead">용어 하나에서 시작해 투자자산운용사 시험과 차트 읽는 연습까지 이어져요. 오늘 풀 문제는 나란이 골라 드려요.</p>
            <div className="lp-actions">
              <Link className="btn btn-primary btn-large" to="/login" state={{ tab: "signup" }}>무료로 시작하기</Link>
              <Link className="btn btn-secondary btn-large" to="/course">처음부터 배우기</Link>
            </div>
          </div>

          <div className="lp-stage">
            <div className="lp-stage-bg" />
            <div className="lp-stage-top ink" aria-hidden="true">
              <div className="lp-charts">
                <span><LiveChart /></span>
                <span><LiveChart /></span>
                <span><LiveChart /></span>
              </div>
              <p className="lp-stage-note">움직이는 차트는 꾸민 그림이에요. 실제 시세가 아니에요.</p>
            </div>
            <div className="lp-try"><TryToday /></div>
          </div>

          <div className="lp-hero-extra">
            <ul className="lp-points">
              {POINTS.map(point => <li key={point}><Icon name="check" size={18} />{point}</li>)}
            </ul>
            <div className="lp-doran"><Suspense fallback={null}><DoranCampusScene /></Suspense></div>
          </div>
        </div>
      </section>

      <div ref={more} className="lp-more">
        {near && <Suspense fallback={null}><LandingMore /></Suspense>}
      </div>
    </main>
  );
}
