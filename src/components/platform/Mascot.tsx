import { useCallback, useEffect, useRef, useState } from "react";
import "../../styles/doran.css";

export type MascotPose =
  | "hero"
  | "hello"
  | "thinking"
  | "empty"
  | "inspect"
  | "reading"
  | "quant"
  | "portfolio";

const POSE_HINTS: Record<MascotPose, string> = {
  hero: "도토리 저울질!",
  hello: "반가워요!",
  thinking: "이쪽일까, 저쪽일까?",
  empty: "어라, 어디 갔지?",
  inspect: "돋보기로 꼼꼼히!",
  reading: "열심히 읽는 중!",
  quant: "차트 분석 집중 모드!",
  portfolio: "균형 맞추는 중!",
};

/**
 * 나란(naran) 마스코트 청설모 "도란" — 포즈별 고유 인터랙티브 SVG 애니메이션.
 * 클릭 시 단순 점프가 아니라, 각 화면 성격에 맞는 반응(노트북 열중 타이핑+땀방울, 돋보기 스캔,
 * 책장 넘기기, 도토리 비교 물음표, 자산 저울 수평 맞추기 등)을 보여준다.
 */
export default function Mascot({ pose, width = 148 }: { pose: MascotPose; width?: number }) {
  const [acting, setActing] = useState(false);
  const timerRef = useRef<number | null>(null);

  const onClick = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setActing(false);
    window.requestAnimationFrame(() => {
      setActing(true);
      timerRef.current = window.setTimeout(() => setActing(false), 1250);
    });
  }, []);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const isEmpty = pose === "empty";
  const isThinking = pose === "thinking";
  const isReading = pose === "reading";
  const isInspect = pose === "inspect";
  const isHello = pose === "hello";
  const isHero = pose === "hero";
  const isQuant = pose === "quant";
  const isPortfolio = pose === "portfolio";

  const showHappyEyes = acting && (isHero || isHello || isInspect || isPortfolio);
  const showScanEyes = isThinking || isQuant || (acting && isReading);

  return (
    <span
      className={`mascot doran-wrap doran-${pose}${acting ? " is-acting" : ""}`}
      style={{ width }}
      onClick={onClick}
      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") onClick(); }}
      role="button"
      tabIndex={0}
      aria-label={`도란 - ${POSE_HINTS[pose]}`}
      title={POSE_HINTS[pose]}
    >
      <svg viewBox="0 0 180 180" width="100%" height="100%" fill="none" className="doran-svg">
        {/* 바닥 그림자 */}
        <ellipse className="doran-shadow" cx="84" cy="166" rx="40" ry="6" fill="var(--doran-shadow)" />

        {/* 큰 꼬리 */}
        <g className="doran-tail">
          <path
            d="M112 134 C146 130 166 96 156 64 C150 45 128 38 112 50 C102 58 104 76 112 90 C118 100 112 118 102 126 Z"
            fill="var(--doran-body)"
          />
          <path
            d="M120 124 C142 116 152 88 144 66 C140 55 130 52 122 57 C134 68 134 94 114 118 Z"
            fill="var(--doran-dark)"
          />
        </g>

        <g className="doran-body">
          {/* 발 */}
          <rect x="56" y="142" width="22" height="22" rx="11" fill="var(--doran-body)" />
          <rect x="90" y="142" width="22" height="22" rx="11" fill="var(--doran-body)" />

          {/* 몸통 */}
          <path
            d="M44 108 C42 86 58 78 84 78 C110 78 126 86 124 108 C123 136 110 156 84 156 C58 156 45 136 44 108 Z"
            fill="var(--doran-body)"
          />
          <ellipse cx="84" cy="126" rx="25" ry="24" fill="var(--doran-ivory)" />

          {/* 머리 + 귀 그룹 */}
          <g className="doran-head">
            <g className={`doran-ear-l${isEmpty ? " is-droop" : ""}`}>
              <ellipse cx="52" cy="40" rx="13" ry="17" transform="rotate(-14 52 40)" fill="var(--doran-body)" />
              <path d="M40 28 L38 12 L47 22 L50 10 L55 24 Z" fill="var(--doran-dark)" />
            </g>
            <g className={`doran-ear-r${isEmpty ? " is-droop" : ""}`}>
              <ellipse cx="116" cy="40" rx="13" ry="17" transform="rotate(14 116 40)" fill="var(--doran-body)" />
              <path d="M113 24 L118 10 L121 22 L130 12 L128 28 Z" fill="var(--doran-dark)" />
            </g>

            {/* 얼굴 */}
            <path
              d="M32 68 C32 42 52 32 84 32 C116 32 136 42 136 68 C136 92 116 106 84 106 C52 106 32 92 32 68 Z"
              fill="var(--doran-body)"
            />
            <path
              d="M36 77 C44 69 58 67 84 67 C110 67 124 69 132 77 C127 96 110 106 84 106 C58 106 41 96 36 77 Z"
              fill="var(--doran-ivory)"
            />

            {/* 볼 */}
            <ellipse cx="54" cy="83" rx={acting ? 9.6 : 8.5} ry={acting ? 6.2 : 5.5} fill="var(--doran-cheek)" />
            <ellipse cx="114" cy="83" rx={acting ? 9.6 : 8.5} ry={acting ? 6.2 : 5.5} fill="var(--doran-cheek)" />

            {/* 눈 (흰자 노출 없는 순수 라인리스 스타일) */}
            <g className={`doran-eyes${showScanEyes ? " is-scan" : ""}`}>
              {isEmpty && !acting ? (
                <>
                  <path d="M60 66 Q66 72 72 66" stroke="var(--doran-ink)" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                  <path d="M96 66 Q102 72 108 66" stroke="var(--doran-ink)" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                </>
              ) : isEmpty && acting ? (
                <>
                  <circle cx="66" cy="66" r="4.6" fill="var(--doran-ink)" />
                  <circle cx="64.5" cy="64" r="1.4" fill="var(--doran-ivory)" />
                  <circle cx="102" cy="66" r="4.6" fill="var(--doran-ink)" />
                  <circle cx="100.5" cy="64" r="1.4" fill="var(--doran-ivory)" />
                </>
              ) : showHappyEyes ? (
                <>
                  <path d="M60 68 Q66 59 72 68" stroke="var(--doran-ink)" strokeWidth="3.8" strokeLinecap="round" fill="none" />
                  <path d="M96 68 Q102 59 108 68" stroke="var(--doran-ink)" strokeWidth="3.8" strokeLinecap="round" fill="none" />
                </>
              ) : (
                <>
                  <ellipse cx="66" cy="65" rx="4.6" ry="7.2" fill="var(--doran-ink)" />
                  <ellipse cx="102" cy="65" rx="4.6" ry="7.2" fill="var(--doran-ink)" />
                  <circle cx="67.5" cy="62.2" r="1.6" fill="var(--doran-ivory)" opacity="0.85" />
                  <circle cx="103.5" cy="62.2" r="1.6" fill="var(--doran-ivory)" opacity="0.85" />
                </>
              )}
            </g>

            {/* 코 & 입 */}
            <ellipse cx="84" cy="76" rx="4.2" ry="2.8" fill="var(--doran-ink)" />
            {isEmpty && acting ? (
              <path d="M77 88 Q81 84 84 88 Q87 84 91 88" stroke="var(--doran-ink)" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            ) : isThinking || isInspect || isQuant ? (
              <line x1="78" y1="86" x2="90" y2="86" stroke="var(--doran-ink)" strokeWidth="2.8" strokeLinecap="round" />
            ) : isEmpty ? (
              <path d="M77 88 Q84 84 91 88" stroke="var(--doran-ink)" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            ) : (
              <path d="M76 84 Q84 92 92 84" stroke="var(--doran-ink)" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            )}

            {/* 퀀트/빈 화면 클릭 시 귀여운 땀방울 */}
            {(isQuant || isEmpty) && acting && (
              <g className="doran-fx-sweat">
                <path d="M126 42 C126 42 132 51 132 55 C132 58.6 129.3 61.5 126 61.5 C122.7 61.5 120 58.6 120 55 C120 51 126 42 126 42 Z" fill="#78c2f8" />
                <ellipse cx="124" cy="54" rx="1.4" ry="2.6" fill="#ffffff" opacity="0.72" />
              </g>
            )}
          </g>

          {/* 클릭 시 포즈별 작은 리액션 배지 (물음표 / 전구 / 반짝이) */}
          {acting && isThinking && (
            <g className="doran-fx-pop">
              <circle cx="136" cy="30" r="11" fill="var(--doran-acorn)" />
              <text x="136" y="35" textAnchor="middle" fontSize="14" fontWeight="800" fill="var(--doran-ivory)">?</text>
            </g>
          )}
          {acting && isReading && (
            <g className="doran-fx-pop">
              <circle cx="138" cy="28" r="9" fill="var(--doran-acorn)" />
              <rect x="134.5" y="34" width="7" height="5" rx="2" fill="var(--doran-cap)" />
              <path d="M138 14 V10 M151 22 L155 19 M125 22 L121 19" stroke="var(--doran-acorn)" strokeWidth="2.6" strokeLinecap="round" />
            </g>
          )}
          {acting && isInspect && (
            <g className="doran-fx-pop">
              <path d="M136 16 L138.5 24 L146 26.5 L138.5 29 L136 37 L133.5 29 L126 26.5 L133.5 24 Z" fill="var(--doran-acorn)" />
            </g>
          )}
          {acting && isHero && (
            <g className="doran-fx-pop">
              <path d="M36 22 L38 28 L44 30 L38 32 L36 38 L34 32 L28 30 L34 28 Z" fill="var(--doran-acorn)" />
              <path d="M134 18 L136 23 L141 25 L136 27 L134 32 L132 27 L127 25 L132 23 Z" fill="var(--doran-acorn)" />
            </g>
          )}

          {/* 포즈별 소품 */}
          {(isHero || isThinking) && (
            <>
              <g className="doran-acorn-l">
                <ellipse cx="48" cy="116" rx="11" ry="12" transform="rotate(-10 48 116)" fill="var(--doran-body)" />
                <path d="M51 116 C51 108 69 108 69 116 C69 127 64 134 60 136 C56 134 51 127 51 116 Z" fill="var(--doran-acorn)" />
                <path d="M49 116 C49 108 71 108 71 116 Z" fill="var(--doran-cap)" />
                <rect x="58.5" y="105" width="3" height="5" rx="1.5" fill="var(--doran-cap)" />
              </g>
              <g className="doran-acorn-r">
                <ellipse cx="120" cy="114" rx="11" ry="12" transform="rotate(10 120 114)" fill="var(--doran-body)" />
                <path d="M96 113 C96 103 118 103 118 113 C118 126 112 135 107 137 C102 135 96 126 96 113 Z" fill="var(--doran-acorn)" />
                <path d="M94 113 C94 103 120 103 120 113 Z" fill="var(--doran-cap)" />
                <rect x="105.5" y="100" width="3" height="5" rx="1.5" fill="var(--doran-cap)" />
              </g>
            </>
          )}

          {isHello && (
            <>
              <g className="doran-wave">
                <ellipse cx="38" cy="100" rx="10" ry="14" transform="rotate(-38 38 100)" fill="var(--doran-body)" />
              </g>
              <ellipse cx="114" cy="120" rx="11" ry="11" fill="var(--doran-body)" />
              <path d="M94 118 C94 108 114 108 114 118 C114 130 108 137 104 139 C100 137 94 130 94 118 Z" fill="var(--doran-acorn)" />
              <path d="M92 118 C92 108 116 108 116 118 Z" fill="var(--doran-cap)" />
            </>
          )}

          {isReading && (
            <g className="doran-book">
              <path d="M52 108 L84 115 L116 108 L116 138 L84 145 L52 138 Z" fill="var(--doran-dark)" />
              <path d="M56 111 L83 117 L83 141 L56 135 Z" fill="var(--doran-ivory)" />
              <path d="M112 111 L85 117 L85 141 L112 135 Z" fill="var(--doran-ivory)" />
              {/* 넘어가는 책장 */}
              <path className="doran-page-flip" d="M84 116 L109 111 L109 135 L84 140 Z" fill="var(--doran-ivory)" opacity="0.92" />
              <line x1="62" y1="121" x2="78" y2="124" stroke="var(--doran-acorn)" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="90" y1="124" x2="106" y2="121" stroke="var(--doran-body)" strokeWidth="2" strokeLinecap="round" />
              <ellipse cx="49" cy="124" rx="9" ry="10" fill="var(--doran-body)" />
              <ellipse cx="119" cy="124" rx="9" ry="10" fill="var(--doran-body)" />
            </g>
          )}

          {isInspect && (
            <>
              <ellipse cx="52" cy="118" rx="10" ry="11" fill="var(--doran-body)" />
              {/* 작은 미니 책/카드 */}
              <rect x="57" y="114" width="24" height="28" rx="4" fill="var(--doran-ivory)" />
              <line x1="62" y1="122" x2="75" y2="122" stroke="var(--doran-body)" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M62 133 L67 128 L71 131 L76 125" stroke="var(--doran-acorn)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              <g className="doran-magnifier">
                <line x1="98" y1="130" x2="114" y2="146" stroke="var(--doran-cap)" strokeWidth="5.5" strokeLinecap="round" />
                <circle cx="88" cy="120" r="14" fill="var(--doran-lens)" fillOpacity="0.52" stroke="var(--doran-dark)" strokeWidth="4" />
                <ellipse cx="116" cy="128" rx="9.5" ry="10.5" fill="var(--doran-body)" />
              </g>
            </>
          )}

          {isQuant && (
            <>
              {/* 미니 노트북 화면 + 차트 바 + 열중 타이핑하는 앞발 */}
              <g>
                <rect x="48" y="106" width="72" height="38" rx="6" fill="var(--doran-dark)" />
                <rect x="53" y="111" width="62" height="28" rx="3" fill="var(--doran-ivory)" />
                <rect className="doran-qbar-1" x="62" y="124" width="8" height="11" rx="2" fill="var(--doran-body)" opacity="0.6" />
                <rect className="doran-qbar-2" x="74" y="119" width="8" height="16" rx="2" fill="var(--doran-body)" />
                <rect className="doran-qbar-3" x="86" y="116" width="8" height="19" rx="2" fill="var(--doran-acorn)" />
                <rect className="doran-qbar-4" x="98" y="121" width="8" height="14" rx="2" fill="var(--doran-acorn)" opacity="0.7" />
                <rect x="42" y="142" width="84" height="6" rx="3" fill="var(--doran-dark)" />
              </g>
              <ellipse className="doran-paw-l" cx="56" cy="140" rx="8.5" ry="7.5" fill="var(--doran-body)" />
              <ellipse className="doran-paw-r" cx="112" cy="140" rx="8.5" ry="7.5" fill="var(--doran-body)" />
            </>
          )}

          {isPortfolio && (
            <>
              {/* 자산 배분 미니 저울 (기울어졌다 수평 회복) */}
              <rect x="81" y="112" width="6" height="34" rx="3" fill="var(--doran-dark)" />
              <rect x="69" y="143" width="30" height="5" rx="2.5" fill="var(--doran-dark)" />
              <g className="doran-scale-beam">
                <rect x="48" y="112" width="72" height="5" rx="2.5" fill="var(--doran-cap)" />
                {/* 왼쪽 접시 + 도토리 */}
                <path d="M52 117 L46 130 H62 Z" fill="var(--doran-dark)" opacity="0.35" />
                <ellipse cx="54" cy="131" rx="11" ry="4" fill="var(--doran-cap)" />
                <circle cx="54" cy="124" r="6" fill="var(--doran-acorn)" />
                {/* 오른쪽 접시 + 안전 채권 블록 */}
                <path d="M116 117 L108 130 H124 Z" fill="var(--doran-dark)" opacity="0.35" />
                <ellipse cx="116" cy="131" rx="11" ry="4" fill="var(--doran-cap)" />
                <rect x="110" y="119" width="12" height="9" rx="3" fill="var(--doran-body)" />
              </g>
              <ellipse cx="48" cy="118" rx="8.5" ry="9" fill="var(--doran-body)" />
              <ellipse cx="120" cy="118" rx="8.5" ry="9" fill="var(--doran-body)" />
            </>
          )}

          {isEmpty && (
            <>
              <ellipse cx="54" cy="122" rx="10" ry="11" fill="var(--doran-body)" />
              <ellipse cx="116" cy="122" rx="10" ry="11" fill="var(--doran-body)" />
              <path d="M126 156 C126 147 146 147 146 156 Z" fill="var(--doran-cap)" transform="rotate(-12 136 154)" />
              <rect x="134" y="144" width="3" height="5" rx="1.5" fill="var(--doran-cap)" transform="rotate(-12 136 154)" />
            </>
          )}
        </g>
      </svg>
    </span>
  );
}
