import { useId, useState } from "react";
import { Link } from "react-router-dom";
import type { Announcement } from "../../api/announcements";
import { ANNOUNCEMENT_LEVELS, insideLink } from "../../lib/announcements";
import Icon from "../Icon";
import Tag from "../ui/Tag";
import "../../styles/announcement.css";

/**
 * 공지 띠의 모양. 화면 맨 위의 띠와 운영 화면의 미리 보기가 함께 쓴다.
 * onClose를 주지 않으면 미리 보기다. 닫기 단추는 눌리지 않고 바로 가기는 화면을 옮기지 않는다.
 */
export default function AnnouncementStrip({ item, onClose }: {
  item: Pick<Announcement, "title" | "body" | "level" | "linkTo">;
  onClose?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const level = ANNOUNCEMENT_LEVELS[item.level] ?? ANNOUNCEMENT_LEVELS.INFO;
  const link = insideLink(item.linkTo);

  return (
    <aside className={item.level === "URGENT" ? "ann ink" : "ann"} aria-label={onClose ? "공지" : "공지 미리 보기"}>
      <div className="ann-in">
        <Tag tone={level.tone}>{level.label}</Tag>
        <p className="ann-title">{item.title}</p>
        {(item.body || link) && (
          <div className="ann-actions">
            {item.body && (
              <button type="button" className="ann-go" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)}>
                {open ? "접기" : "자세히"}
              </button>
            )}
            {link && onClose && <Link className="ann-go" to={link}>바로 가기<Icon name="next" size={16} /></Link>}
            {link && !onClose && <span className="ann-go">바로 가기<Icon name="next" size={16} /></span>}
          </div>
        )}
        <button type="button" className="gnb-icon ann-close" aria-label="공지 닫기" disabled={!onClose} onClick={onClose}><Icon name="close" size={18} /></button>
      </div>
      {item.body && <div className="ann-body" id={bodyId} hidden={!open}><p>{item.body}</p></div>}
    </aside>
  );
}
