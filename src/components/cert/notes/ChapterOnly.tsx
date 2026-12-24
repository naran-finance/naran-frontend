import { Link } from "react-router-dom";
import { certNotesApi } from "../../../api/certNotes";
import { useLoad } from "../../../hooks/useLoad";
import { notePath } from "../../../lib/certNotes";
import Notice from "../../ui/Notice";

/** 핵심 정리에서 넘어와 한 단원의 문제만 풀고 있다는 안내 */
export default function ChapterOnly({ slug, onClear }: { slug: string; onClear: () => void }) {
  const { data } = useLoad("cert-notes", certNotesApi.index);
  const chapter = data?.subjects.flatMap(subject => subject.chapters).find(item => item.slug === slug);
  return (
    <Notice action={<button type="button" className="btn btn-secondary btn-small" onClick={onClear}>전체 단원 풀기</button>}>
      {chapter ? <><Link to={notePath(slug)}>{chapter.name}</Link> 단원의 문제만 나와요.</> : "고른 단원의 문제만 나와요."}
    </Notice>
  );
}
