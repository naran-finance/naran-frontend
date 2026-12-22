import type { GuestDataSummary, GuestSyncChoice } from "../api/guestSync";
import "../styles/oauth-auth.css";

/** 이 브라우저에 비회원 기록이 있을 때만 보이는 선택. 자산 정보는 서버로 보내지 않는 것이 기본이라 꺼 둔다. */
export default function GuestSyncChoiceFields({ summary, value, onChange }: {
  summary: GuestDataSummary;
  value: GuestSyncChoice;
  onChange: (next: GuestSyncChoice) => void;
}) {
  if (summary.daily === 0 && summary.wrongNotes === 0 && summary.holdings === 0) return null;
  return (
    <fieldset className="guest-sync-choice" aria-describedby="guest-sync-hint">
      <legend className="guest-sync-legend">
        <span>이 브라우저에 남은 기록을 내 계정으로 옮기기</span>
        <span className="oauth-badge">선택</span>
      </legend>
      <div className="guest-sync-options">
        {summary.daily > 0 && (
          <label className={`guest-sync-option${value.daily ? " is-checked" : ""}`}>
            <input type="checkbox" checked={value.daily} onChange={e => onChange({ ...value, daily: e.target.checked })} />
            <span className="guest-sync-option-body">
              <span className="guest-sync-option-top">
                <span>오늘의 학습에서 푼 답</span>
                <span className="guest-sync-count">{summary.daily}문제</span>
              </span>
            </span>
          </label>
        )}
        {summary.wrongNotes > 0 && (
          <label className={`guest-sync-option${value.wrongNotes ? " is-checked" : ""}`}>
            <input type="checkbox" checked={value.wrongNotes} onChange={e => onChange({ ...value, wrongNotes: e.target.checked })} />
            <span className="guest-sync-option-body">
              <span className="guest-sync-option-top">
                <span>투자자산운용사 오답</span>
                <span className="guest-sync-count">{summary.wrongNotes}문항</span>
              </span>
            </span>
          </label>
        )}
        {summary.holdings > 0 && (
          <label className={`guest-sync-option${value.holdings ? " is-checked" : ""}`}>
            <input type="checkbox" checked={value.holdings} onChange={e => onChange({ ...value, holdings: e.target.checked })} />
            <span className="guest-sync-option-body">
              <span className="guest-sync-option-top">
                <span>보유 자산</span>
                <span className="guest-sync-count">{summary.holdings}건</span>
              </span>
              <span className="guest-sync-option-sub">고르면 서버의 내 계정에 저장해요</span>
            </span>
          </label>
        )}
      </div>
      <p id="guest-sync-hint" className="consent-hint">
        옮긴 기록은 이 브라우저에서 지워요. 여러 사람이 쓰는 PC라면 내 기록이 맞을 때만 골라 주세요.
      </p>
    </fieldset>
  );
}
