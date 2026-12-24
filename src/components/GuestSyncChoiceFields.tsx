import type { GuestDataSummary, GuestSyncChoice } from "../api/guestSync";
import "../styles/auth.css";

const ITEMS: { key: keyof GuestSyncChoice; label: string; unit: string }[] = [
  { key: "daily", label: "오늘의 학습에서 푼 답", unit: "문제" },
  { key: "wrongNotes", label: "투자자산운용사 오답", unit: "문항" },
  { key: "unsureTerms", label: "단어 카드에서 헷갈린 말", unit: "개" },
  { key: "bookmarks", label: "책갈피", unit: "개" },
  { key: "holdings", label: "보유 자산(서버의 내 계정에 저장)", unit: "건" },
];

/** 이 브라우저에 비회원 기록이 있을 때만 보이는 선택. 자산 정보는 서버로 보내지 않는 것이 기본이라 꺼 둔다. */
export default function GuestSyncChoiceFields({ summary, value, onChange }: {
  summary: GuestDataSummary;
  value: GuestSyncChoice;
  onChange: (next: GuestSyncChoice) => void;
}) {
  const items = ITEMS.filter(item => summary[item.key] > 0);
  if (items.length === 0) return null;
  return (
    <fieldset className="guest-choice" aria-describedby="guest-choice-hint">
      <legend>이 브라우저에 남은 기록을 내 계정으로 옮기기(선택)</legend>
      {items.map(item => (
        <label key={item.key}>
          <input type="checkbox" checked={value[item.key]} onChange={e => onChange({ ...value, [item.key]: e.target.checked })} />
          <span>{item.label}</span>
          <span className="guest-choice-count">{summary[item.key]}{item.unit}</span>
        </label>
      ))}
      <p id="guest-choice-hint">옮긴 기록은 이 브라우저에서 지워요. 여러 사람이 쓰는 PC라면 내 기록이 맞을 때만 골라 주세요.</p>
    </fieldset>
  );
}
