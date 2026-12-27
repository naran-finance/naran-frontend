import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { officialApi, type OfficialPost, type OfficialPosts } from "../api/communityOfficial";
import ConfirmButton from "../components/admin/ConfirmButton";
import Loaded from "../components/admin/Loaded";
import OfficialEditor from "../components/admin/OfficialEditor";
import OfficialList from "../components/admin/OfficialList";
import StaffOnly from "../components/admin/StaffOnly";
import { useAddress } from "../components/admin/useAddress";
import Icon from "../components/Icon";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { useReadingScroll } from "../hooks/useReadingScroll";
import { useToast } from "../hooks/useToast";
import { pinnedIds, withOfficial } from "../lib/officialPosts";
import "../styles/admin.css";

export default function AdminCommunityPage() {
  return <StaffOnly need="COMMUNITY_MODERATE"><Official /></StaffOnly>;
}

/** 왼쪽에서 글을 고르고 고정한 순서를 바꾸고, 오른쪽에서 쓰고 고치고 내린다. 고른 글은 주소에 남는다. */
function Official() {
  const { params, urlWith } = useAddress();
  const navigate = useNavigate();
  const loaded = useLoad("official", officialApi.list);
  // 고친 뒤의 목록. 서버가 돌려준 내용으로 바로 맞춰 목록을 다시 받지 않는다.
  const [kept, setKept] = useState<OfficialPosts | null>(null);
  const { busy, error, setError, run } = useAction();
  const toast = useToast();
  const body = useRef<HTMLDivElement>(null);
  const id = params.get("post");
  const creating = id === null && params.has("new");
  const open = id !== null || creating;
  useReadingScroll(open, id, body);
  const urlOf = (post: string) => urlWith({ post, new: null });

  return (
    <main className="page">
      <PageHead
        title="운영팀 글"
        lead="커뮤니티에 운영팀 이름으로 보이는 글이에요. 고정한 글은 목록 맨 위에 보여요."
        actions={<Link className="btn btn-secondary" to={urlWith({ post: null, new: "1" })}>새 글 쓰기</Link>}
      />
      <Loaded from={{ ...loaded, data: kept ?? loaded.data }} what="운영팀 글을" rows={5} variant="split">
        {data => {
          const post = data.items.find(item => item.id === id);
          const put = (next: OfficialPost) => setKept({ ...data, items: withOfficial(data.items, next) });
          const pin = (ids: string[], done: string) => void run(async () => {
            setKept(await officialApi.pin(ids));
            toast.show(done);
          });
          const hide = (target: OfficialPost, hidden: boolean) => void run(async () => {
            put(await officialApi.hide(target.id, hidden));
            toast.show(hidden ? "글을 내렸어요." : "글을 다시 올렸어요.");
          });
          return (
            <>
              {error && <div className="ad-notice"><Notice tone="danger">{error}</Notice></div>}
              <div className={open ? "ad-two is-open" : "ad-two"}>
                <OfficialList items={data.items} maxPinned={data.maxPinned} picked={id} urlOf={urlOf} busy={busy} onOrder={ids => pin(ids, "순서를 바꿨어요.")} />
                <div ref={body} className="ad-work" tabIndex={-1}>
                  <Link className="page-back ad-back" to={urlWith({ post: null, new: null })}><Icon name="prev" size={18} />운영팀 글 목록</Link>
                  {creating ? (
                    <OfficialEditor key="new" onSaved={made => { setError(null); put(made); toast.show("글을 올렸어요."); void navigate(urlOf(made.id), { replace: true }); }} />
                  ) : post ? (
                    <OfficialEditor
                      key={post.id}
                      post={post}
                      onSaved={saved => { setError(null); put(saved); toast.show("고친 내용을 저장했어요."); }}
                      tools={<Tools post={post} pinned={pinnedIds(data.items)} maxPinned={data.maxPinned} busy={busy} onPin={pin} onHide={hidden => hide(post, hidden)} />}
                    />
                  ) : <div className="empty"><p>{id ? "이 번호의 운영팀 글이 없어요. 목록에서 골라 주세요." : "목록에서 고칠 글을 골라 주세요."}</p></div>}
                </div>
              </div>
            </>
          );
        }}
      </Loaded>
      {toast.node}
    </main>
  );
}

function Tools({ post, pinned, maxPinned, busy, onPin, onHide }: {
  post: OfficialPost;
  pinned: string[];
  maxPinned: number;
  busy: boolean;
  onPin: (ids: string[], done: string) => void;
  onHide: (hidden: boolean) => void;
}) {
  if (post.hidden) {
    return (
      <div className="ad-notice">
        <Notice tone="warn" action={<button type="button" className="btn btn-secondary btn-small" disabled={busy} onClick={() => onHide(false)}>다시 올리기</button>}>
          내린 글이에요. 커뮤니티에 보이지 않지만 댓글과 함께 남아 있어요.
        </Notice>
      </div>
    );
  }
  const full = !post.pinned && pinned.length >= maxPinned;
  return (
    <div className="ad-notice">
      <div className="ad-actions">
        {post.pinned
          ? <button type="button" className="btn btn-secondary btn-small" disabled={busy} onClick={() => onPin(pinned.filter(id => id !== post.id), "고정을 풀었어요.")}>고정 풀기</button>
          : <button type="button" className="btn btn-secondary btn-small" disabled={busy || full} onClick={() => onPin([...pinned, post.id], "맨 위에 고정했어요.")}>맨 위에 고정</button>}
        <Link className="btn btn-secondary btn-small" to={`/community/${post.id}`}>커뮤니티에서 보기</Link>
        <ConfirmButton label="글 내리기" question="내리면 커뮤니티에서 바로 사라지고 고정도 풀려요. 나중에 다시 올릴 수 있어요." confirm="내리기" disabled={busy} onConfirm={() => onHide(true)} />
      </div>
      {full && <p className="ad-note">고정은 {maxPinned}개까지예요. 다른 글의 고정을 먼저 풀어 주세요.</p>}
    </div>
  );
}
