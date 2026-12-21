import type { ReactNode } from "react";
import "../styles/doran-emoticon.css";

export type DoranEmoticonCode =
  | "acorn-up"
  | "chart-focus"
  | "sweat-calm"
  | "think-hmm"
  | "magnifier-check"
  | "balance-ok"
  | "cheer-gg"
  | "sleepy-hold";

export interface DoranEmoticonMeta {
  code: DoranEmoticonCode;
  label: string;
  hint: string;
}

export const DORAN_EMOTICONS: DoranEmoticonMeta[] = [
  { code: "acorn-up", label: "도토리 줍줍", hint: "유익함 공감" },
  { code: "chart-focus", label: "차트 열공", hint: "분석 인사이트" },
  { code: "sweat-calm", label: "침착 땀땀", hint: "변동성 주의" },
  { code: "think-hmm", label: "글쎄요", hint: "질문 토론" },
  { code: "magnifier-check", label: "팩트 체크", hint: "근거 확인" },
  { code: "balance-ok", label: "균형 잡힘", hint: "리스크 관리" },
  { code: "cheer-gg", label: "응원 박수", hint: "응원 축하" },
  { code: "sleepy-hold", label: "관망 낮잠", hint: "관망 휴식" },
];

export function getDoranEmoticonMeta(code: string): DoranEmoticonMeta | undefined {
  return DORAN_EMOTICONS.find(e => e.code === code);
}

/** 라인리스 청설모 도란 얼굴 기반 커스텀 이모티콘/스티커 8종 (라이트/다크 토큰 자동 연동). */
export function DoranEmoticon({
  code,
  size = 24,
  sticker = false,
}: {
  code: string;
  size?: number;
  sticker?: boolean;
}) {
  const safeCode = (DORAN_EMOTICONS.some(e => e.code === code) ? code : "acorn-up") as DoranEmoticonCode;
  const meta = getDoranEmoticonMeta(safeCode)!;

  let eyes: ReactNode;
  let mouth: ReactNode;
  let prop: ReactNode = null;

  switch (safeCode) {
    case "acorn-up":
      eyes = (
        <>
          <circle cx="24" cy="30" r="3.4" fill="var(--doran-ink)" />
          <circle cx="25" cy="28.6" r="1.2" fill="var(--doran-ivory)" />
          <circle cx="40" cy="30" r="3.4" fill="var(--doran-ink)" />
          <circle cx="41" cy="28.6" r="1.2" fill="var(--doran-ivory)" />
        </>
      );
      mouth = <path d="M27.5 39.5 Q32 44 36.5 39.5" stroke="var(--doran-ink)" strokeWidth="2.2" strokeLinecap="round" fill="none" />;
      prop = (
        <g transform="translate(46, 36)">
          <path d="M0 7 C0 1 12 1 12 7 C12 15 8.5 19 6 20 C3.5 19 0 15 0 7 Z" fill="var(--doran-acorn)" />
          <path d="M-1 7 C-1 1 13 1 13 7 Z" fill="var(--doran-cap)" />
          <rect x="5" y="-1" width="2" height="3.5" rx="1" fill="var(--doran-cap)" />
        </g>
      );
      break;

    case "chart-focus":
      eyes = (
        <>
          <ellipse cx="24" cy="30" rx="2.6" ry="4" fill="var(--doran-ink)" />
          <ellipse cx="40" cy="30" rx="2.6" ry="4" fill="var(--doran-ink)" />
          <path d="M19 24 L27 26 M45 24 L37 26" stroke="var(--doran-dark)" strokeWidth="2" strokeLinecap="round" />
        </>
      );
      mouth = <line x1="28" y1="40.5" x2="36" y2="40.5" stroke="var(--doran-ink)" strokeWidth="2.2" strokeLinecap="round" />;
      prop = (
        <g transform="translate(40, 39)">
          <rect x="0" y="0" width="20" height="15" rx="3" fill="var(--doran-dark)" />
          <rect x="2" y="2" width="16" height="11" rx="1.5" fill="var(--doran-ivory)" />
          <rect x="4" y="8" width="3" height="4" rx="0.8" fill="var(--doran-body)" />
          <rect x="8.5" y="5" width="3" height="7" rx="0.8" fill="var(--doran-acorn)" />
          <rect x="13" y="3.5" width="3" height="8.5" rx="0.8" fill="var(--doran-acorn)" opacity="0.75" />
        </g>
      );
      break;

    case "sweat-calm":
      eyes = (
        <>
          <circle cx="24" cy="30.5" r="3.9" fill="var(--doran-ink)" />
          <circle cx="25.2" cy="29" r="1.2" fill="var(--doran-ivory)" />
          <circle cx="40" cy="30.5" r="3.9" fill="var(--doran-ink)" />
          <circle cx="41.2" cy="29" r="1.2" fill="var(--doran-ivory)" />
        </>
      );
      mouth = <path d="M27 41 Q29.5 38.5 32 41 Q34.5 38.5 37 41" stroke="var(--doran-ink)" strokeWidth="2" strokeLinecap="round" fill="none" />;
      prop = (
        <g className="de-sweat">
          <path d="M51 11 C51 11 56 19 56 22.5 C56 25.5 53.7 28 51 28 C48.3 28 46 25.5 46 22.5 C46 19 51 11 51 11 Z" fill="#78c2f8" />
          <ellipse cx="49.6" cy="21.5" rx="1.1" ry="2" fill="#ffffff" opacity="0.75" />
        </g>
      );
      break;

    case "think-hmm":
      eyes = (
        <>
          <ellipse cx="23" cy="29" rx="2.6" ry="3.6" fill="var(--doran-ink)" />
          <ellipse cx="39" cy="29" rx="2.6" ry="3.6" fill="var(--doran-ink)" />
        </>
      );
      mouth = <path d="M28 41 Q32 39 36 41" stroke="var(--doran-ink)" strokeWidth="2.1" strokeLinecap="round" fill="none" />;
      prop = (
        <g transform="translate(49, 10)">
          <circle cx="5" cy="8" r="8" fill="var(--doran-acorn)" />
          <text x="5" y="12.5" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="var(--doran-ivory)">?</text>
        </g>
      );
      break;

    case "magnifier-check":
      eyes = (
        <>
          <ellipse cx="24" cy="30" rx="2.5" ry="3.8" fill="var(--doran-ink)" />
          <ellipse cx="40" cy="30" rx="2.5" ry="3.8" fill="var(--doran-ink)" />
        </>
      );
      mouth = <line x1="28.5" y1="40.5" x2="35.5" y2="40.5" stroke="var(--doran-ink)" strokeWidth="2.1" strokeLinecap="round" />;
      prop = (
        <g transform="translate(36, 30)">
          <line x1="12" y1="12" x2="21" y2="21" stroke="var(--doran-cap)" strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="7" cy="7" r="8.5" fill="var(--doran-lens)" fillOpacity="0.65" stroke="var(--doran-dark)" strokeWidth="3" />
          <path d="M3 5 L5.5 7.5 L10 3" stroke="var(--doran-acorn)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );
      break;

    case "balance-ok":
      eyes = (
        <>
          <path d="M20 30 Q24 25.5 28 30" stroke="var(--doran-ink)" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <path d="M36 30 Q40 25.5 44 30" stroke="var(--doran-ink)" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </>
      );
      mouth = <path d="M28 40 Q32 43 36 40" stroke="var(--doran-ink)" strokeWidth="2.1" strokeLinecap="round" fill="none" />;
      prop = (
        <g transform="translate(12, 46)">
          <rect x="0" y="3" width="40" height="3.5" rx="1.75" fill="var(--doran-cap)" />
          <circle cx="6" cy="5" r="4" fill="var(--doran-acorn)" />
          <rect x="30" y="1" width="8" height="7" rx="2" fill="var(--doran-body)" />
        </g>
      );
      break;

    case "cheer-gg":
      eyes = (
        <>
          <path d="M20 31 Q24 25 28 31" stroke="var(--doran-ink)" strokeWidth="2.7" strokeLinecap="round" fill="none" />
          <path d="M36 31 Q40 25 44 31" stroke="var(--doran-ink)" strokeWidth="2.7" strokeLinecap="round" fill="none" />
        </>
      );
      mouth = <path d="M26.5 39 Q32 46 37.5 39" stroke="var(--doran-ink)" strokeWidth="2.3" strokeLinecap="round" fill="none" />;
      prop = (
        <g className="de-spark">
          <path d="M52 10 L54 15 L59 17 L54 19 L52 24 L50 19 L45 17 L50 15 Z" fill="var(--doran-acorn)" />
          <path d="M10 13 L11.5 16.5 L15 18 L11.5 19.5 L10 23 L8.5 19.5 L5 18 L8.5 16.5 Z" fill="var(--doran-acorn)" opacity="0.8" />
        </g>
      );
      break;

    case "sleepy-hold":
      eyes = (
        <>
          <path d="M20 31 Q24 35 28 31" stroke="var(--doran-ink)" strokeWidth="2.3" strokeLinecap="round" fill="none" />
          <path d="M36 31 Q40 35 44 31" stroke="var(--doran-ink)" strokeWidth="2.3" strokeLinecap="round" fill="none" />
        </>
      );
      mouth = <circle cx="32" cy="40.5" r="2.2" fill="var(--doran-ink)" opacity="0.72" />;
      prop = (
        <g fill="var(--doran-body)" fontSize="9.5" fontWeight="800" className="de-zzz">
          <text x="46" y="18">z</text>
          <text x="52" y="12" fontSize="11.5">Z</text>
        </g>
      );
      break;
  }

  return (
    <span
      className={`doran-emo${sticker ? " is-sticker" : ""} de-${safeCode}`}
      style={{ width: size, height: size }}
      title={`${meta.label} (${meta.hint})`}
      aria-label={`도란 ${meta.label}`}
    >
      <svg viewBox="0 0 64 60" width={size} height={size} fill="none" aria-hidden="true">
        {/* 귀 + 귀끝 털 */}
        <ellipse cx="18" cy="18" rx="6.5" ry="8.5" transform="rotate(-14 18 18)" fill="var(--doran-body)" />
        <path d="M12 13 L11 4.5 L16 10 L18 4 L20.5 11.5 Z" fill="var(--doran-dark)" />
        <ellipse cx="46" cy="18" rx="6.5" ry="8.5" transform="rotate(14 46 18)" fill="var(--doran-body)" />
        <path d="M43.5 11.5 L46 4 L48 10 L53 4.5 L52 13 Z" fill="var(--doran-dark)" />

        {/* 머리 (라인리스 청설모 실루엣) */}
        <path
          d="M9 32 C9 18 19 13 32 13 C45 13 55 18 55 32 C55 45 45 51 32 51 C19 51 9 45 9 32 Z"
          fill="var(--doran-body)"
        />
        <path
          d="M12 36 C16 32 22 31 32 31 C42 31 48 32 52 36 C49 46 42 51 32 51 C22 51 15 46 12 36 Z"
          fill="var(--doran-ivory)"
        />

        {/* 볼 */}
        <ellipse cx="18.5" cy="37.5" rx="4.6" ry="2.8" fill="var(--doran-cheek)" />
        <ellipse cx="45.5" cy="37.5" rx="4.6" ry="2.8" fill="var(--doran-cheek)" />

        {eyes}

        {/* 코 & 입 */}
        <ellipse cx="32" cy="35.2" rx="2.4" ry="1.6" fill="var(--doran-ink)" />
        {mouth}

        {prop}
      </svg>
    </span>
  );
}

export function DoranStickerPicker({
  selected,
  onSelect,
  allowClear = true,
  compact = false,
}: {
  selected: string | null;
  onSelect: (code: DoranEmoticonCode | null) => void;
  allowClear?: boolean;
  compact?: boolean;
}) {
  return (
    <div className={`de-picker${compact ? " is-compact" : ""}`} role="group" aria-label="도란 이모티콘 선택">
      {DORAN_EMOTICONS.map(item => {
        const active = selected === item.code;
        return (
          <button
            key={item.code}
            type="button"
            className={`de-pick-btn${active ? " is-active" : ""}`}
            onClick={() => onSelect(active && allowClear ? null : item.code)}
            title={`${item.label} (${item.hint})`}
          >
            <DoranEmoticon code={item.code} size={compact ? 26 : 34} />
            {!compact && <span className="de-pick-label">{item.label}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function DoranReactionBar({
  reactions,
  onToggle,
  disabled = false,
}: {
  reactions: { code: string; count: number; mine: boolean }[];
  onToggle: (code: DoranEmoticonCode) => void;
  disabled?: boolean;
}) {
  const byCode = new Map(reactions.map(r => [r.code, r]));
  return (
    <div className="de-react-bar" role="group" aria-label="도란 반응">
      {DORAN_EMOTICONS.map(item => {
        const row = byCode.get(item.code);
        const count = row?.count ?? 0;
        const mine = row?.mine ?? false;
        return (
          <button
            key={item.code}
            type="button"
            className={`de-react-btn${mine ? " is-mine" : ""}${count > 0 ? " has-count" : ""}`}
            disabled={disabled}
            onClick={() => onToggle(item.code)}
            title={`${item.label} (${item.hint})`}
          >
            <DoranEmoticon code={item.code} size={18} />
            {count > 0 && <span className="de-react-cnt">{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
