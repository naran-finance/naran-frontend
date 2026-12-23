import { Link } from "react-router-dom";
import { isPublic, type Publishable } from "./publish";
import StateTags from "./StateTags";
import { stampLabel } from "./text";

/** 고치고 있는 항목의 이름과 지금 상태. 주소 이름은 서버가 오류를 알릴 때 쓰는 이름이라 함께 적는다. */
export default function EditorHead({ title, item, place, to }: {
  title: string;
  item: Publishable & { slug: string; updatedAt: string };
  /** 공개된 내용이 나오는 화면의 이름과 주소 */
  place: string;
  to: string;
}) {
  return (
    <header className="ad-head">
      <h2>{title}</h2>
      <StateTags item={item} full />
      <p className="ad-note">
        <span>주소 이름 <span className="break-anywhere">{item.slug}</span></span>
        <span>{stampLabel(item.updatedAt)}에 고침</span>
        {isPublic(item) && <Link to={to}>{place}에서 보기</Link>}
      </p>
    </header>
  );
}
