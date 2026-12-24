import { useState } from "react";
import { Link } from "react-router-dom";
import { useInView } from "../../hooks/useInView";
import { useLoad } from "../../hooks/useLoad";
import { loadTerm } from "../glossary/terms";
import { Skeleton } from "../Skeleton";
import Tag from "../ui/Tag";

/** 용어는 [말, 용어 사전의 이름]으로 적는다. 나란이 연습용으로 쓴 글이고 실제 기사가 아니다. */
const TEXT: (string | [string, string])[] = [
  ["환율", "exchange-rate"], "이 오르자 수입 물가가 함께 뛰었다. 지난달 ",
  ["소비자물가지수", "cpi"], "는 예상보다 높았고 ",
  ["인플레이션", "inflation"], " 걱정도 다시 커졌다. 한국은행은 ",
  ["기준금리", "base-rate"], "를 그대로 두고 조금 더 지켜보기로 했다.",
];

/** 기사 읽기를 줄인 것. 화면에 들어오면 밑줄이 그어지고, 밑줄 친 말을 누르면 글 아래에 뜻이 열린다. */
export default function ReadPiece() {
  const [ref, seen] = useInView<HTMLElement>("0px 0px -20% 0px");
  const [slug, setSlug] = useState("base-rate");
  const { data, failed } = useLoad(seen ? slug : null, () => loadTerm(slug));
  const term = data && data !== "missing" ? data : null;
  const word = TEXT.find(part => typeof part !== "string" && part[1] === slug)?.[0] ?? "";
  let order = 0;

  return (
    <article ref={ref} className={`lp-read${seen ? " is-in" : ""}`}>
      <h3>기사 속 모르는 말, 누르면 바로 풀려요</h3>
      <p className="lp-read-text">
        {TEXT.map((part, index) => typeof part === "string" ? part : (
          <button
            key={index}
            type="button"
            aria-pressed={slug === part[1]}
            aria-controls="lp-read-term"
            style={{ transitionDelay: `${order++ * 180}ms` }}
            onClick={() => setSlug(part[1])}
          >{part[0]}</button>
        ))}
      </p>
      <div id="lp-read-term" className="lp-read-term" aria-live="polite">
        <strong>{term?.term ?? word}</strong>
        {term ? <p>{term.definition}</p>
          : failed || data === "missing" ? <p>뜻을 불러오지 못했어요. <Link to={`/glossary/${slug}`}>용어 사전에서 보기</Link></p>
            : <Skeleton width="80%" height={18} />}
      </div>
      <p className="lp-read-foot"><Tag>예시</Tag> 연습용으로 쓴 글이에요.</p>
      <Link className="lp-go" to="/reader">내가 읽던 기사 붙여 넣기</Link>
    </article>
  );
}
