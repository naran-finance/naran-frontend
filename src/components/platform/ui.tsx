import type { ReactNode } from "react";
import { date, signedPct, tone } from "../../lib/format";

/** 꽉 찬 등락률 배지 (상승 빨강, 하락 파랑). */
export function RateBadge({ value, digits = 2 }: { value: number | null | undefined; digits?: number }) {
  return <span className={`rate-badge ${tone(value)}`}>{signedPct(value, digits)}</span>;
}

/** 글자색만 바뀌는 등락 표시. */
export function ChangeText({ value, digits = 2, children }: { value: number | null | undefined; digits?: number; children?: ReactNode }) {
  return <span className={`chg ${tone(value)}`}>{children ?? signedPct(value, digits)}</span>;
}

export function HeartButton({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      className={`heart ${on ? "on" : ""}`}
      aria-pressed={on}
      aria-label={on ? `${label} 관심 해제` : `${label} 관심 추가`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.7 3.9 4.5 7.3 4.5c2 0 3.6 1.1 4.7 2.7 1.1-1.6 2.7-2.7 4.7-2.7 3.4 0 5.7 3.2 4.5 6.6-1.7 4.8-9.2 9.4-9.2 9.4z" />
      </svg>
    </button>
  );
}

export function SampleBanner({ asOf }: { asOf?: string }) {
  return (
    <div className="sample-banner" role="note">
      <strong>예시 데이터</strong>
      <span>
        지금 보이는 상품과 숫자는 화면 확인용으로 만든 가상 데이터입니다. 실존 상품이 아닙니다.
        {asOf ? ` 기준일 ${date(asOf)}.` : ""}
      </span>
    </div>
  );
}

export function Disclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <p className={`disclaimer ${compact ? "compact" : ""}`}>
      나란은 정보 제공 서비스이며 투자 권유나 매매 추천을 하지 않습니다. 과거 수익률은 미래 수익을 보장하지 않고,
      ETF, 펀드는 원금 손실이 날 수 있습니다. 투자 전 운용사의 투자설명서와 집합투자규약을 확인하세요.
    </p>
  );
}

export function Skeleton({ h = 16, w = "100%", r = 8 }: { h?: number; w?: number | string; r?: number }) {
  return <span className="skeleton" style={{ height: h, width: w, borderRadius: r }} aria-hidden="true" />;
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="error-box" role="alert">
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="text-btn" onClick={onRetry}>
          다시 시도
        </button>
      )}
    </div>
  );
}

export function SectionHead({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="section-head">
      <div>
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {action}
    </div>
  );
}
