import { Link } from "react-router-dom";
import type { EconCoverage } from "../../api/econCalendar";
import { coverageWarning } from "../../lib/econCalendar";
import { dayFull } from "../../lib/marketSeries";
import Notice from "../ui/Notice";
import Loaded, { type Source } from "./Loaded";
import { count } from "./text";

/** 남은 경제 일정이 얼마 없을 때 운영 현황 맨 위에 띄우는 알림. 넉넉하면 아무것도 그리지 않는다. */
export function EconWarning({ source }: { source: Source<EconCoverage> }) {
  const warning = source.data ? coverageWarning(source.data) : null;
  if (!warning) return null;
  return (
    <div className="ad-notice">
      <Notice tone="warn">{warning} 기관의 공식 화면에서 새 일정을 확인해 일정 파일에 실어 주세요. <Link to="/admin?tab=upkeep">남은 일정 보기</Link></Notice>
    </div>
  );
}

/** 경제 일정이 종류마다 얼마나 남았는지와, 싣지 못한 종류 */
export default function EconCoverageSection({ source }: { source: Source<EconCoverage> }) {
  return (
    <section className="section">
      <div className="section-head">
        <h2>경제 일정</h2>
        <p>일정은 서버에 실은 일정 파일에서 읽어요. 기관이 새 일정을 발표하면 공식 화면에서 확인한 날짜만 파일에 더하고 서버를 다시 배포해 주세요.</p>
      </div>
      <Loaded from={source} what="경제 일정 현황을" rows={3}>
        {data => <>
          <dl className="facts ad-facts">
            <div><dt>앞으로의 일정</dt><dd>{count(data.upcoming, "건")}</dd></div>
            <div>
              <dt>마지막 일정</dt>
              <dd>{data.lastDate === null ? "없음" : `${dayFull(data.lastDate)}${data.daysLeft !== null && data.daysLeft >= 0 ? `, ${count(data.daysLeft, "일")} 남음` : ", 지남"}`}</dd>
            </div>
            <div><dt>알리는 기준</dt><dd>{count(data.warnBelowDays, "일")} 아래로 남으면</dd></div>
            <div><dt>가장 오래전에 확인한 날</dt><dd>{data.oldestVerifiedOn === null ? "없음" : dayFull(data.oldestVerifiedOn)}</dd></div>
            <div><dt>일정 파일</dt><dd className="break-anywhere">{data.files.length === 0 ? "없음" : data.files.join(", ")}</dd></div>
          </dl>
          <div className="table-wrap ad-econ">
            <table className="table">
              <thead><tr><th scope="col">종류</th><th scope="col" className="ad-left">발표하는 곳</th><th scope="col">남은 일정</th><th scope="col">마지막 일정</th></tr></thead>
              <tbody>
                {data.kinds.map(kind => (
                  <tr key={kind.kind}>
                    <th scope="row">{kind.title}</th>
                    <td className="ad-left">{kind.agency}</td>
                    <td>{count(kind.upcoming, "건")}</td>
                    <td>{kind.lastDate === null ? "없음" : dayFull(kind.lastDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.gaps.length > 0 && <>
            <p className="ad-note ad-econ-note">아래 종류는 앞으로의 일정이 하나도 없어요. 날짜를 짐작해서 넣지 말고 공식 화면에서 확인해 주세요.</p>
            <ul className="ad-econ-gaps">
              {data.gaps.map(gap => (
                <li key={gap.kind}>
                  <strong>{gap.title}</strong> {gap.message}{" "}
                  <a href={gap.officialUrl} target="_blank" rel="noopener noreferrer">{gap.agency} 일정 화면</a>
                </li>
              ))}
            </ul>
          </>}
        </>}
      </Loaded>
    </section>
  );
}
