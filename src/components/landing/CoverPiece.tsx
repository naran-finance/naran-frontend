import { useState } from "react";
import { Link } from "react-router-dom";
import { certNotesApi } from "../../api/certNotes";
import { useLoad } from "../../hooks/useLoad";
import { todayKst } from "../../lib/day";
import { notePath, splitKeys } from "../../lib/certNotes";
import KeyText from "../cert/notes/KeyText";
import { CoverContext } from "../cert/notes/cover";
import "../../styles/cert-notes.css";

/** 날마다 하나씩 돌아가며 보여 줄 단원. 처음 보는 사람도 읽을 만한 것만 골랐다. */
const CHAPTERS = ["tax-strategy", "product-fund", "analysis-statements"];

const slugOfToday = () => CHAPTERS[Math.floor(Date.parse(`${todayKst()}T00:00:00Z`) / 86_400_000) % CHAPTERS.length];

/** 투운사 핵심 정리의 "가리고 외우기" 한 줄. 받지 못하면 자리를 차지하지 않는다. */
export default function CoverPiece() {
  const [slug] = useState(slugOfToday);
  const [cover, setCover] = useState({ on: true, shown: false, round: 0 });
  const { data } = useLoad(slug, () => certNotesApi.chapter(slug));
  const point = data?.points.find(item => !item.change && splitKeys(item.text).filter(part => part.key).length >= 2);
  if (!data || !point) return null;
  return (
    <article className="lp-cover">
      <h3>투운사 시험은 가리고 외워요</h3>
      <CoverContext value={cover}><p className="lp-cover-line"><KeyText text={point.text} /></p></CoverContext>
      <div className="lp-cover-act">
        <button type="button" className="btn btn-secondary" onClick={() => setCover(before => ({ on: true, shown: !before.shown, round: before.round + 1 }))}>
          {cover.shown ? "다시 가리기" : "가린 말 모두 보기"}
        </button>
        <Link className="lp-go" to={notePath(data.slug)}>{data.name} 이어서 외우기</Link>
      </div>
    </article>
  );
}
