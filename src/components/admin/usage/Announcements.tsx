import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { announcementsApi, type Announcement } from "../../../api/announcements";
import { useAction } from "../../../hooks/useAction";
import { useReadingScroll } from "../../../hooks/useReadingScroll";
import { bannerId, standing, type AnnouncementForm, type Standing } from "../../../lib/announcementForm";
import { ANNOUNCEMENT_LEVELS } from "../../../lib/announcements";
import Icon from "../../Icon";
import Notice from "../../ui/Notice";
import Tag from "../../ui/Tag";
import ConfirmButton from "../ConfirmButton";
import Loaded, { type Source } from "../Loaded";
import { stampLabel } from "../text";
import { useAddress } from "../useAddress";
import AnnouncementEditor from "./AnnouncementEditor";
import "../../../styles/admin-usage.css";

const STANDINGS: Record<Standing, { label: string; tone?: "good"; note?: string }> = {
  ON_BAND: { label: "맨 위 띠에 보이는 중", tone: "good" },
  BEHIND: { label: "가려짐", note: "더 새 공지가 띠에 올라가 있어 지금은 보이지 않아요" },
  OFF_BAND: { label: "띠에 올리지 않음", note: "지금은 방문자 화면에 나오지 않아요" },
  SCHEDULED: { label: "예약" },
  ENDED: { label: "끝남" },
};

function periodLabel(item: Announcement): string {
  const from = item.startsAt ? `${stampLabel(item.startsAt)}부터` : "올린 때부터";
  const to = item.endsAt ? `${stampLabel(item.endsAt)}까지` : "내릴 때까지";
  return `${from} ${to}`;
}

/** 쓰다 만 공지. 새 공지는 "new", 고치던 공지는 그 번호가 이름이다. */
export type NoticeDrafts = Record<string, AnnouncementForm | undefined>;

/** 공지를 올리고 고치고 내린다. 하나를 고르면 같은 자리에서 양식이 열린다. 쓰던 내용(drafts)은 위에서 들고 있어 다른 탭을 보고 와도 남는다. */
export default function Announcements({ source, drafts, onDrafts }: {
  source: Source<Announcement[]>;
  drafts: NoticeDrafts;
  onDrafts: (change: (before: NoticeDrafts) => NoticeDrafts) => void;
}) {
  const { params, urlWith, change } = useAddress();
  const [done, setDone] = useState<string | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const picked = params.get("notice");
  useReadingScroll(picked !== null, picked, body);

  const finish = (message: string) => {
    setDone(message);
    change({ notice: null });
    source.reload();
  };
  const editor = (item: Announcement | null) => {
    const name = item ? String(item.id) : "new";
    return <AnnouncementEditor key={name} item={item} draft={drafts[name]} onDraft={draft => onDrafts(before => ({ ...before, [name]: draft }))} onSaved={finish} />;
  };

  if (picked !== null) {
    return (
      <div ref={body} className="ad-read" tabIndex={-1}>
        <Link className="page-back" to={urlWith({ notice: null })}><Icon name="prev" size={18} />공지 목록</Link>
        {picked === "new" ? editor(null) : (
          <Loaded from={source} what="공지를" rows={3}>
            {items => {
              const item = items.find(other => String(other.id) === picked);
              return item ? editor(item) : <div className="empty"><p>찾는 공지가 없어요. 이미 내렸을 수 있어요.</p></div>;
            }}
          </Loaded>
        )}
      </div>
    );
  }

  return (
    <section className="section">
      <div className="section-head">
        <h2>공지</h2>
        <Link className="btn btn-primary btn-small" to={urlWith({ notice: "new" })} onClick={() => setDone(null)}>{drafts.new ? "쓰던 공지 이어 쓰기" : "새 공지"}</Link>
        <p>맨 위 띠에 올린 공지 가운데 가장 최근 것 하나가 모든 화면 위에 보여요. 방문자가 닫으면 그 브라우저에서는 다시 보이지 않아요.</p>
      </div>
      {done && <div className="ad-notice"><Notice tone="good">{done}</Notice></div>}
      <Loaded from={source} what="공지를" rows={3}>
        {items => <Rows items={items} drafts={drafts} editUrl={id => urlWith({ notice: String(id) })} onRemoved={() => finish("공지를 내렸어요.")} />}
      </Loaded>
    </section>
  );
}

function Rows({ items, drafts, editUrl, onRemoved }: {
  items: Announcement[];
  drafts: NoticeDrafts;
  editUrl: (id: number) => string;
  onRemoved: () => void;
}) {
  // 목록을 그린 때를 기준으로 보이는지 가른다. 그리는 동안 값이 바뀌지 않게 한 번만 읽는다.
  const [now] = useState(() => Date.now());
  const { busy, error, run } = useAction();
  if (items.length === 0) return <div className="empty"><p>아직 올린 공지가 없어요. 새 공지를 눌러 첫 공지를 올려 보세요.</p></div>;

  const onBand = bannerId(items, now);
  const remove = (id: number) => void run(() => announcementsApi.remove(id)).then(ok => { if (ok) onRemoved(); });

  return (
    <>
      {error && <div className="ad-notice"><Notice tone="danger">{error}</Notice></div>}
      <ul className="rows us-notices">
        {items.map(item => {
          const stand = STANDINGS[standing(item, now, onBand)];
          const level = ANNOUNCEMENT_LEVELS[item.level] ?? ANNOUNCEMENT_LEVELS.INFO;
          return (
            <li key={item.id}>
              <div>
                <h3>{item.title}</h3>
                <p className="us-notice-tags">
                  <Tag tone={stand.tone}>{stand.label}</Tag>
                  <Tag tone={level.tone}>{level.label}</Tag>
                  {drafts[item.id] && <Tag tone="warn">고치던 내용 있음</Tag>}
                </p>
                <p>{periodLabel(item)}{stand.note && `. ${stand.note}`}</p>
              </div>
              <Link className="btn btn-secondary btn-small" to={editUrl(item.id)}>고치기</Link>
              <ConfirmButton label="내리기" question={`"${item.title}" 공지를 내릴까요? 내린 공지는 되살릴 수 없어요.`} confirm="내리기" disabled={busy} onConfirm={() => remove(item.id)} />
            </li>
          );
        })}
      </ul>
    </>
  );
}
