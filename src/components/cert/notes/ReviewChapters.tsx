import { useId } from "react";
import { Link } from "react-router-dom";
import { chapterPracticePath, chaptersToReview, notePath } from "../../../lib/certNotes";
import { useChapterMap } from "./useNotes";

const MAX = 5;

/** 틀린 문제가 몰린 단원의 정리로 보낸다. 문제 묶음의 결과, 오답 복습, 모의고사 성적표가 함께 쓴다. */
export default function ReviewChapters({ wrongIds }: { wrongIds: string[] }) {
  const title = useId();
  const found = chaptersToReview(wrongIds, useChapterMap());
  if (found.length === 0) return null;
  return (
    <section className="section" aria-labelledby={title}>
      <div className="section-head">
        <h2 id={title}>다시 볼 단원</h2>
        <p>틀린 문제가 많은 단원부터예요. 정리를 읽고 다시 풀면 어디서 헷갈렸는지 보여요.</p>
      </div>
      <ul className="rows ct-units">
        {found.slice(0, MAX).map(({ chapter, wrong }) => (
          <li key={chapter.slug}>
            <div>
              <h3>{chapter.name}</h3>
              <p>틀린 문제 {wrong}개</p>
            </div>
            <div className="btn-row">
              <Link className="btn btn-secondary btn-small" to={notePath(chapter.slug)} aria-label={`${chapter.name} 정리 보기`}>정리 보기</Link>
              <Link className="btn btn-secondary btn-small" to={chapterPracticePath(chapter.slug)} aria-label={`${chapter.name} 문제 풀기`}>문제 풀기</Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
