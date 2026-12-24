import type { CSSProperties } from "react";

/** shimmer 스켈레톤 단일 바. 다크 모드와 prefers-reduced-motion을 자동 지원한다. */
export function Skeleton({
  width = "100%",
  height = 16,
  radius = 4,
  style,
  className = "",
}: {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <span
      className={`sk-bar ${className}`.trim()}
      aria-hidden="true"
      style={{
        width: typeof width === "number" ? `${width}px` : width,
        height: typeof height === "number" ? `${height}px` : height,
        borderRadius: typeof radius === "number" ? `${radius}px` : radius,
        ...style,
      }}
    />
  );
}

/** 목록/표/카드 공통 스켈레톤 레이아웃. */
export function PageSkeleton({
  rows = 5,
  variant = "list",
  label = "불러오는 중이에요",
}: {
  rows?: number;
  variant?: "list" | "cards" | "article" | "split";
  label?: string;
}) {
  if (variant === "cards") {
    return (
      <div className="sk-cards" role="status" aria-busy="true" aria-label={label}>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="sk-card">
            <Skeleton width="38%" height={12} />
            <Skeleton width="76%" height={20} />
            <Skeleton width="100%" height={14} />
            <Skeleton width="62%" height={14} />
          </div>
        ))}
      </div>
    );
  }

  if (variant === "article") {
    return (
      <div className="sk-article" role="status" aria-busy="true" aria-label={label}>
        <Skeleton width={96} height={14} />
        <Skeleton width="68%" height={30} />
        <Skeleton width="100%" height={15} />
        <Skeleton width="92%" height={15} />
        <Skeleton width="84%" height={15} />
        <div className="sk-spacer" />
        <Skeleton width="100%" height={140} radius={6} />
      </div>
    );
  }

  if (variant === "split") {
    return (
      <div className="sk-split" role="status" aria-busy="true" aria-label={label}>
        <div className="sk-stack">
          {Array.from({ length: rows }).map((_, i) => (
            <Skeleton key={i} width="100%" height={38} radius={4} />
          ))}
        </div>
        <div className="sk-article">
          <Skeleton width="52%" height={26} />
          <Skeleton width="100%" height={15} />
          <Skeleton width="88%" height={15} />
          <Skeleton width="100%" height={160} radius={6} />
        </div>
      </div>
    );
  }

  return (
    <div className="sk-list" role="status" aria-busy="true" aria-label={label}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="sk-row">
          <Skeleton width="28%" height={16} />
          <Skeleton width="44%" height={14} />
          <Skeleton width="16%" height={16} />
        </div>
      ))}
    </div>
  );
}
