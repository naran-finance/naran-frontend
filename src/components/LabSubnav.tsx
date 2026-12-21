import { Link } from "react-router-dom";
import "../styles/studio.css";

export type LabStationKey = "quant" | "studio" | "chart-lab" | "predict" | "replay";

export interface LabFlowAction {
  label: string;
  to: string;
  tone?: "primary" | "secondary";
}

export interface LabSubnavProps {
  active: LabStationKey;
  symbol?: string;
  flowHint?: string;
  nextCta?: LabFlowAction;
  secondaryCta?: LabFlowAction;
}

interface LabStation {
  key: LabStationKey;
  num: string;
  to: string;
  title: string;
  role: string;
  supportsSymbol: boolean;
}

const LAB_STATIONS: readonly LabStation[] = [
  { key: "quant", num: "01", to: "/quant", title: "Quant Lab", role: "레짐 및 드리프트", supportsSymbol: false },
  { key: "studio", num: "02", to: "/studio", title: "전략 스튜디오", role: "전략 백테스트", supportsSymbol: true },
  { key: "chart-lab", num: "03", to: "/chart-lab", title: "차트 작도 랩", role: "차트 작도 검증", supportsSymbol: true },
  { key: "predict", num: "04", to: "/predict", title: "예측 챌린지", role: "예측 편향 실험", supportsSymbol: false },
  { key: "replay", num: "05", to: "/replay", title: "차트 복기", role: "블라인드 복기", supportsSymbol: false },
];

const DEFAULT_FLOW_HINTS: Record<LabStationKey, string> = {
  quant: "1단계 시장 레짐과 피처 드리프트를 점검한 뒤 전략 백테스트로 규칙을 검증하세요.",
  studio: "2단계 전략 백테스트로 과적합과 거래비용을 확인한 뒤 차트 작도 검증으로 이어가세요.",
  "chart-lab": "3단계 차트 작도 검증으로 내 기준선과 과거 유사 패턴의 괴리를 측정하세요.",
  predict: "4단계 예측 편향 실험으로 직관적 방향 베팅과 상품 구조별 손익 차이를 확인하세요.",
  replay: "5단계 블라인드 복기로 사후 편향 없이 실제 매매 판단과 회고 습관을 완성하세요.",
};

function buildDefaultNext(active: LabStationKey, symbol?: string): LabFlowAction {
  const cleanSymbol = symbol?.trim();
  const q = cleanSymbol ? `?symbol=${encodeURIComponent(cleanSymbol)}` : "";
  switch (active) {
    case "quant":
      return { label: "02 전략 스튜디오로 이동 →", to: `/studio${q}`, tone: "primary" };
    case "studio":
      return { label: "03 차트 작도 검증 →", to: `/chart-lab${q}`, tone: "primary" };
    case "chart-lab":
      return { label: "04 예측 편향 실험 →", to: "/predict", tone: "primary" };
    case "predict":
      return { label: "05 블라인드 차트 복기 →", to: "/replay", tone: "primary" };
    case "replay":
      return { label: "01 시장 레짐 다시 점검 →", to: "/quant", tone: "primary" };
  }
}

/** 투자 실험실 5개 스테이션 공통 내비게이션 및 매매 전 검증 실험실 흐름 안내 바. */
export default function LabSubnav({
  active,
  symbol,
  flowHint,
  nextCta,
  secondaryCta,
}: LabSubnavProps) {
  const cleanSymbol = symbol?.trim() ?? "";
  const resolvedHint = flowHint ?? DEFAULT_FLOW_HINTS[active];
  const resolvedNext = nextCta ?? buildDefaultNext(active, cleanSymbol);

  return (
    <>
      <nav className="qt-subnav" aria-label="투자 실험실 5개 스테이션">
        {LAB_STATIONS.map(station => {
          const isActive = station.key === active;
          const target =
            station.supportsSymbol && cleanSymbol
              ? `${station.to}?symbol=${encodeURIComponent(cleanSymbol)}`
              : station.to;
          return (
            <Link
              key={station.key}
              to={target}
              aria-current={isActive ? "page" : undefined}
              className={`qt-subnav-link${isActive ? " is-active" : ""}`}
            >
              <span className="qt-subnav-num">{station.num}</span>
              <span className="qt-subnav-copy">
                <strong className="qt-subnav-title">{station.title}</strong>
                <span className="qt-subnav-role">{station.role}</span>
              </span>
            </Link>
          );
        })}
      </nav>
      <div className="qt-flow-bar" role="region" aria-label="매매 전 검증 실험실 흐름 안내">
        <div className="qt-flow-lead">
          <span className="qt-flow-badge">매매 전 검증 실험실</span>
          <p className="qt-flow-text">{resolvedHint}</p>
        </div>
        <div className="qt-flow-actions">
          {secondaryCta && (
            <Link
              to={secondaryCta.to}
              className={`qt-flow-btn${secondaryCta.tone === "primary" ? " is-primary" : ""}`}
            >
              {secondaryCta.label}
            </Link>
          )}
          <Link
            to={resolvedNext.to}
            className={`qt-flow-btn${resolvedNext.tone === "secondary" ? "" : " is-primary"}`}
          >
            {resolvedNext.label}
          </Link>
        </div>
      </div>
    </>
  );
}
