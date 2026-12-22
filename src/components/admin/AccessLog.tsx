import { useState } from "react";
import { membersApi, type AccessLogRow } from "../../api/members";
import type { AdminMember } from "../../api/types";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import Notice from "../ui/Notice";
import Tag from "../ui/Tag";
import Loaded from "./Loaded";
import { stampLabel } from "./text";
import { useAddress } from "./useAddress";

const RESULTS: Record<number, string> = { 401: "로그인 안 됨", 403: "막음", 404: "없음", 409: "거절", 400: "거절" };

/** 운영진이 회원의 정보를 본 기록과 무언가를 바꾼 기록. 3년 동안 남고 화면에서 지울 수 없다. */
export default function AccessLog({ members }: { members: AdminMember[] | null }) {
  const { params, change } = useAddress();
  const actorId = params.get("actor") ?? undefined;
  const target = params.get("target") ?? undefined;
  const first = useLoad(`log-${actorId ?? ""}-${target ?? ""}`, () => membersApi.accessLog({ actorId, target }));
  return (
    <section className="section">
      <div className="section-head">
        <h2>접속 기록</h2>
        <p>운영진이 회원의 정보를 보거나 무언가를 바꾸면 저절로 남아요. 3년 동안 보관하고, 화면에서는 고치거나 지울 수 없어요.</p>
      </div>
      {(actorId || target) && (
        <div className="toolbar">
          <span>{actorId && "한 사람이 한 일만 보고 있어요."}{target && `${nameOf(target, members)}에 대한 기록만 보고 있어요.`}</span>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => change({ actor: null, target: null })}>모두 보기</button>
        </div>
      )}
      <Loaded from={first} what="접속 기록을" rows={6}>
        {page => <Rows key={page.items[0]?.id ?? 0} first={page.items} next={page.nextBefore} filter={{ actorId, target }} members={members} onActor={id => change({ actor: id, target: null })} />}
      </Loaded>
    </section>
  );
}

const nameOf = (id: string, members: AdminMember[] | null) => members?.find(member => member.id === id)?.name ?? id;

function Rows({ first, next, filter, members, onActor }: {
  first: AccessLogRow[];
  next: number | null;
  filter: { actorId?: string; target?: string };
  members: AdminMember[] | null;
  onActor: (id: string) => void;
}) {
  const [rows, setRows] = useState(first);
  const [before, setBefore] = useState(next);
  const { busy, error, run } = useAction();
  if (rows.length === 0) return <div className="empty"><p>아직 남은 기록이 없어요.</p></div>;

  const more = () => run(async () => {
    const page = await membersApi.accessLog({ ...filter, before: before ?? undefined });
    setRows([...rows, ...page.items]);
    setBefore(page.nextBefore);
  });

  return (
    <>
      <div className="table-wrap" tabIndex={0} role="region" aria-label="접속 기록 표">
        <table className="table ad-log">
          <thead>
            <tr>
              <th scope="col">시각</th>
              <th scope="col" className="ad-left">누가</th>
              <th scope="col" className="ad-left">한 일</th>
              <th scope="col" className="ad-left">대상과 내용</th>
              <th scope="col">결과</th>
              <th scope="col">접속 주소</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.id}>
                <td>{stampLabel(row.at)}</td>
                <td className="ad-left"><button type="button" className="ad-link" aria-label={`${row.actor}의 기록만 보기`} onClick={() => onActor(row.actorId)}>{row.actor}</button><span>{row.actorRole}</span></td>
                <td className="ad-left">{row.action}</td>
                <td className="ad-left ad-log-what">{row.target && <strong className="break-anywhere">{nameOf(row.target, members)}</strong>}{row.detail && <span>{row.detail}</span>}</td>
                <td>{row.status < 400 ? "완료" : <Tag tone="warn">{RESULTS[row.status] ?? "실패"}</Tag>}</td>
                <td>{row.ip ?? "없음"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {error && <div className="ad-notice"><Notice tone="danger">{error}</Notice></div>}
      {before !== null && <button type="button" className="btn btn-secondary btn-small btn-block ad-more" disabled={busy} onClick={() => void more()}>{busy ? "불러오는 중…" : "더 보기"}</button>}
    </>
  );
}
