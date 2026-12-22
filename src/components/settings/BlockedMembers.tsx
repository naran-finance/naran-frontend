import { useState } from "react";
import { safetyApi, type BlockedMember } from "../../api/communitySafety";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import Notice from "../ui/Notice";
import SettingRow from "./SettingRow";

/** 커뮤니티에서 차단한 사람. 차단은 글 옆에서 하고, 푸는 것은 여기서 한다. */
export default function BlockedMembers() {
  const { data, reload } = useLoad("blocks", safetyApi.blocks);
  const [open, setOpen] = useState(false);
  const { busy, error, run } = useAction();
  if (!data) return null;

  const unblock = async (member: BlockedMember) => {
    if (await run(() => safetyApi.unblock(member.id))) reload();
  };

  return (
    <SettingRow
      title="차단한 사람"
      value={data.items.length === 0 ? "없음" : `${data.items.length}명`}
      note="커뮤니티의 글이나 댓글에서 차단하면 그 사람이 쓴 것이 보이지 않아요. 상대에게는 알리지 않아요."
      action={data.items.length > 0 && (
        <button type="button" className="btn btn-secondary btn-small" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "접기" : "보기"}</button>
      )}
    >
      {error && <Notice tone="danger">{error}</Notice>}
      {open && data.items.length > 0 && (
        <ul className="set-links">
          {data.items.map(member => (
            <li key={member.id}>
              <div><strong className="break-anywhere">{member.name}</strong><span>{new Date(member.createdAt).toLocaleDateString("ko-KR")}에 차단</span></div>
              <button type="button" className="btn btn-secondary btn-small" disabled={busy} aria-label={`${member.name} 차단 풀기`} onClick={() => void unblock(member)}>풀기</button>
            </li>
          ))}
        </ul>
      )}
    </SettingRow>
  );
}
