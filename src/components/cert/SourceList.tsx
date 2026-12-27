import { api } from "../../api/client";
import type { CertSourceItem } from "../../api/types";
import { useLoad } from "../../hooks/useLoad";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import { dayOf, isLaw } from "./certText";
import "../../styles/references.css";

/** 문제를 만들 때 쓴 자료 전부. 어느 문제의 근거인지는 정답을 짐작하게 해서 해설에서만 보여 준다. */
export default function SourceList() {
  const { data, failed, reload } = useLoad("cert-sources", api.getCertSources);
  if (failed) return <div className="ct-tab"><LoadError message="근거 자료를 불러오지 못했어요." onRetry={reload} /></div>;
  if (!data) return <div className="ct-tab"><PageSkeleton rows={6} label="근거 자료를 불러오는 중이에요" /></div>;

  const total = data.groups.reduce((sum, group) => sum + group.items.length, 0);
  return (
    <section className="ct-tab" aria-labelledby="ct-sources">
      <div className="section-head">
        <h2 id="ct-sources">문제를 만들 때 쓴 자료 {total}가지</h2>
        <p>문제 {data.questions}개에 모두 근거가 있어요. 풀고 나면 해설 아래에 그 문제의 조문이나 쪽이 나와요. {dayOf(data.checkedOn)}에 마지막으로 확인했어요.</p>
      </div>
      {data.groups.map((group, index) => (
        <details key={group.kind} className="fold" open={index === 0}>
          <summary>{group.name} {group.items.length}가지</summary>
          <ul className="source-list">
            {group.items.map(item => (
              <li key={`${item.fullTitle}${item.url}`}>
                <div>
                  <a href={item.url} target="_blank" rel="noreferrer">{isLaw(group) ? item.fullTitle : item.title}<span className="sr-only">(새 창)</span></a>
                  <small>{isLaw(group) ? `${item.edition}, ${dayOf(item.effective)} 시행` : about(item)}</small>
                </div>
                <span>{item.questions}문제</span>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  );
}

/** 우리말로 줄인 이름만으로는 원문을 찾기 어려워 정식 이름을 함께 적는다. */
const about = ({ title, fullTitle, publisher, edition }: CertSourceItem) =>
  [fullTitle !== title && fullTitle, publisher, edition].filter(Boolean).join(", ");
