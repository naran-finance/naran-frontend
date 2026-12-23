import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { membersApi, type RoleItem } from "../../api/members";
import type { AdminMember, UserRole } from "../../api/types";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import Modal from "../ui/Modal";
import Notice from "../ui/Notice";
import { PERMISSION_LABELS } from "./roles";
import { useAddress } from "./useAddress";

type Task = "role" | "sign-out" | "mfa";

/** 한 사람의 역할과 로그인을 바꾸는 창. 이유를 적어야 하고, 이유는 접속 기록에 남는다. */
export default function MemberDialog({ member, roles, onClose, onDone }: {
  member: AdminMember;
  roles: RoleItem[];
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const { user, can } = useAuth();
  const { urlWith } = useAddress();
  const [task, setTask] = useState<Task>("role");
  const [role, setRole] = useState<UserRole>(member.role);
  const [reason, setReason] = useState("");
  const { busy, error, run } = useAction();

  const closed = member.role === "ADMIN" ? "관리자 계정은 화면에서 바꿀 수 없어요. 서버 설정으로만 정해요."
    : member.id === user?.id ? "자기 계정은 여기서 바꿀 수 없어요. 로그인과 보안은 계정 설정에서 바꿔 주세요." : null;
  const picked = roles.find(item => item.id === role);
  const tasks: { value: Task; label: string }[] = [
    { value: "role", label: "역할 바꾸기" },
    { value: "sign-out", label: "모든 기기에서 로그아웃" },
    ...(member.mfaEnabled ? [{ value: "mfa" as const, label: "2단계 인증 풀기" }] : []),
  ];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      const why = reason.trim();
      if (task === "role") {
        await membersApi.setRole(member.id, role, why);
        onDone(`${member.name} 님은 이제 ${picked?.label ?? role} 역할이에요. 모든 기기에서 로그아웃했어요.`);
      } else if (task === "sign-out") {
        await membersApi.signOut(member.id, why);
        onDone(`${member.name} 님을 모든 기기에서 로그아웃했어요.`);
      } else {
        await membersApi.resetMfa(member.id, why);
        onDone(`${member.name} 님의 2단계 인증을 풀고 모든 기기에서 로그아웃했어요.`);
      }
    });
  };

  return (
    <Modal labelledBy="member-title" className="ad-member" onClose={onClose}>
      <form onSubmit={submit} aria-busy={busy}>
        <h2 id="member-title">{member.name} 님</h2>
        <p className="break-anywhere">{member.email ?? "등록한 이메일 없음"}</p>
        {can("AUDIT_READ") && <Link className="ad-member-log" to={urlWith({ tab: "log", target: member.id, actor: null })}>이 회원에 대한 접속 기록 보기</Link>}
        {closed ? <Notice>{closed}</Notice> : (
          <>
            <label>
              <span className="field-label">할 일</span>
              <select className="field-input" value={task} onChange={event => setTask(event.target.value as Task)}>
                {tasks.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            {task === "role" && (
              <label>
                <span className="field-label">새 역할</span>
                <select className="field-input" value={role} onChange={event => setRole(event.target.value as UserRole)}>
                  {roles.filter(item => item.assignable).map(item => <option key={item.id} value={item.id}>{item.label}{item.id === member.role ? "(지금)" : ""}</option>)}
                </select>
                {picked && <span className="ad-note">{picked.permissions.length === 0 ? "운영 화면에 들어올 수 없어요." : `할 수 있는 일: ${picked.permissions.map(item => PERMISSION_LABELS[item]).join(", ")}`}</span>}
              </label>
            )}
            {task === "mfa" && <Notice tone="warn">휴대폰과 복구 코드를 모두 잃어버린 회원에게만 써 주세요. 정말 본인인지 가입한 이메일로 먼저 확인해야 해요.</Notice>}
            <label>
              <span className="field-label">이유</span>
              <input className="field-input" value={reason} maxLength={200} placeholder={task === "role" ? "예: 문항 검수를 맡음" : "예: 본인이 메일로 요청함"} onChange={event => setReason(event.target.value)} required />
              <span className="ad-note">접속 기록에 남고 회원에게는 보이지 않아요.</span>
            </label>
          </>
        )}
        {error && <Notice tone="danger">{error}</Notice>}
        <div className="modal-actions">
          {!closed && <button type="submit" className="btn btn-primary btn-small" disabled={busy || !reason.trim() || (task === "role" && role === member.role)}>{busy ? "바꾸는 중…" : tasks.find(item => item.value === task)?.label}</button>}
          <button type="button" className="btn btn-secondary btn-small" onClick={onClose}>닫기</button>
        </div>
      </form>
    </Modal>
  );
}
