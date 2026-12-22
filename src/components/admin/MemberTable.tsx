import { useState } from "react";
import { api } from "../../api/client";
import type { AdminMember } from "../../api/types";
import { useAction } from "../../hooks/useAction";
import Notice from "../ui/Notice";
import Tag from "../ui/Tag";
import { count } from "./text";
import { useAddress } from "./useAddress";

const STEP = 50;

const PLANS: Record<AdminMember["planTier"], string> = { FREE: "기본", PRO_QA_SANDBOX: "시험용 확장" };
const otherPlan = (plan: AdminMember["planTier"]): AdminMember["planTier"] => (plan === "FREE" ? "PRO_QA_SANDBOX" : "FREE");

const joined = (instant: string) => new Date(instant).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });

/** 회원 목록. 등급은 베타 동안 쓰이지 않아 표 끝에 작게 둔다. */
export default function MemberTable({ items, onChanged }: { items: AdminMember[]; onChanged: () => void }) {
  const { params, change } = useAddress();
  const [word, setWord] = useState("");
  const [limit, setLimit] = useState(STEP);
  const [done, setDone] = useState<string | null>(null);
  const { busy, error, run } = useAction();

  const role = params.get("role") === "ADMIN" ? "ADMIN" : params.get("role") === "USER" ? "USER" : "";
  const q = word.trim().toLocaleLowerCase();
  const found = items.filter(item => (!role || item.role === role) && `${item.name} ${item.email ?? ""}`.toLocaleLowerCase().includes(q));
  const left = found.length - limit;

  const changePlan = (item: AdminMember) => {
    const plan = otherPlan(item.planTier);
    setDone(null);
    void run(async () => {
      await api.setAdminMemberPlan(item.id, plan);
      setDone(`${item.name} 님의 등급을 ${PLANS[plan]}으로 바꿨어요.`);
      onChanged();
    });
  };

  return (
    <>
      <div className="toolbar">
        <input className="field-input" type="search" aria-label="회원 찾기" placeholder="이름이나 이메일" value={word} onChange={event => { setWord(event.target.value); setLimit(STEP); }} />
        <select className="field-input" aria-label="권한" value={role} onChange={event => { change({ role: event.target.value }); setLimit(STEP); }}>
          <option value="">모든 권한</option>
          <option value="USER">회원</option>
          <option value="ADMIN">관리자</option>
        </select>
        <span className="ad-count" role="status">{count(found.length, "명")}</span>
      </div>
      <p className="ad-note ad-plan-note">베타 동안에는 모두에게 전체 기능이 열려 있어서, 등급을 바꿔도 달라지는 것이 없어요.</p>
      {error && <div className="ad-notice"><Notice tone="danger">{error}</Notice></div>}
      {done && <div className="ad-notice"><Notice tone="good">{done}</Notice></div>}
      {found.length === 0 ? (
        <div className="empty"><p>{items.length === 0 ? "아직 가입한 회원이 없어요." : "조건에 맞는 회원이 없어요. 찾는 말이나 권한을 바꿔 보세요."}</p></div>
      ) : (
        <div className="table-wrap" tabIndex={0} role="region" aria-label="회원 표">
          <table className="table ad-members" aria-busy={busy}>
            <thead>
              <tr>
                <th scope="col">이름</th>
                <th scope="col" className="ad-left">이메일</th>
                <th scope="col">가입일</th>
                <th scope="col">문제 풀이</th>
                <th scope="col">성향 진단</th>
                <th scope="col">등급</th>
              </tr>
            </thead>
            <tbody>
              {found.slice(0, limit).map(item => (
                <tr key={item.id}>
                  <th scope="row">{item.name} {item.role === "ADMIN" && <Tag>관리자</Tag>}</th>
                  <td className="ad-left">{item.email ?? "없음"}</td>
                  <td>{joined(item.createdAt)}</td>
                  <td>{count(item.quizCount, "회")}</td>
                  <td>{count(item.assessmentCount, "회")}</td>
                  <td>
                    {PLANS[item.planTier]}
                    <button type="button" className="ad-link" disabled={busy} aria-label={`${item.name} 님의 등급을 ${PLANS[otherPlan(item.planTier)]}으로 바꾸기`} onClick={() => changePlan(item)}>바꾸기</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {left > 0 && <button type="button" className="btn btn-secondary btn-small btn-block ad-more" onClick={() => setLimit(limit + STEP)}>{count(Math.min(left, STEP), "명")} 더 보기</button>}
    </>
  );
}
