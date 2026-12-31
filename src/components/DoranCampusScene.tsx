import { useCallback, useEffect, useRef, useState } from "react";
import "../styles/doran-scene.css";

export type DoranMood = "idle" | "curious" | "shy" | "surprised" | "cheer";

interface Props {
  mood?: "idle" | "curious" | "shy" | "error";
}

/**
 * 원본 도란(mascot-hero.png)의 라인리스 비율과 표정을 그대로 살린 반응형 애니메이션 SVG 디오라마.
 * - 도란 클릭: 깜짝 놀라며 점프 + 눈 확대 + `!` 버스트 + 미니 도토리 홉
 * - 차트 카드 클릭: 기뻐하며 `^ ^` 눈웃음 + 막대 차트 파동 + 빠른 꼬리 흔들림
 * - 미니 도토리 클릭: 빙글 점프
 * - 비밀번호 입력: 수줍게 눈 감음(`u u`) / 이메일 입력: 살짝 고개 기울여 호기심
 */
export default function DoranCampusScene({ mood = "idle" }: Props) {
  const [overrideMood, setOverrideMood] = useState<DoranMood | null>(null);
  const [acornHopping, setAcornHopping] = useState(false);
  const [caption, setCaption] = useState("도란이나 차트 카드를 눌러 보세요");
  const timerRef = useRef<number | null>(null);
  const acornTimerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const trigger = useCallback((next: DoranMood, text: string, ms: number, bounceAcorn = false) => {
    clearTimer();
    setOverrideMood(null);
    setCaption(text);
    window.requestAnimationFrame(() => {
      setOverrideMood(next);
      if (bounceAcorn) {
        setAcornHopping(false);
        window.requestAnimationFrame(() => setAcornHopping(true));
        if (acornTimerRef.current !== null) window.clearTimeout(acornTimerRef.current);
        acornTimerRef.current = window.setTimeout(() => setAcornHopping(false), 800);
      }
      timerRef.current = window.setTimeout(() => {
        setOverrideMood(null);
        setCaption("도란이나 차트 카드를 눌러 보세요");
      }, ms);
    });
  }, []);

  useEffect(() => {
    if (mood === "error") {
      trigger("surprised", "앗, 다시 한 번 확인해 볼까요?", 1200, true);
    }
  }, [mood, trigger]);

  useEffect(() => () => {
    clearTimer();
    if (acornTimerRef.current !== null) window.clearTimeout(acornTimerRef.current);
  }, []);

  const activeMood: DoranMood = overrideMood ?? (mood === "error" ? "idle" : mood);
  const isSurprised = activeMood === "surprised";
  const isCheer = activeMood === "cheer";
  const isShy = activeMood === "shy";

  return (
    <div className={`doran-scene-wrap is-${activeMood}`}>
      <svg
        className="doran-scene-svg"
        viewBox="0 0 560 490"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        // 안에 누르는 것이 있어 그림(img)이 아니라 묶음(group)으로 알린다. 그림으로 알리면 안의 단추가 가려진다.
        role="group"
        aria-label="나란 마스코트 도란이 도토리를 안고 차트와 책 옆에 서 있는 반응형 일러스트"
      >
        {/* 은은한 원형 배경 헤일로 */}
        <circle cx="280" cy="248" r="192" fill="var(--ds-halo)" />

        {/* 바닥 원형 플랫폼 */}
        <ellipse cx="280" cy="434" rx="205" ry="34" fill="var(--ds-stage-side)" />
        <rect x="75" y="420" width="410" height="14" fill="var(--ds-stage-side)" />
        <ellipse cx="280" cy="420" rx="205" ry="34" fill="var(--ds-stage-top)" />

        {/* 그림자 */}
        <ellipse className="ds-shadow-floor" cx="276" cy="420" rx="108" ry="18" fill="var(--ds-shadow)" />
        <ellipse cx="136" cy="414" rx="48" ry="10" fill="var(--ds-shadow)" />
        <ellipse cx="424" cy="418" rx="26" ry="7" fill="var(--ds-shadow)" />

        {/* 좌측 책 더미 + 새싹 */}
        <g transform="translate(92, 344)">
          <rect x="0" y="46" width="84" height="22" rx="6" fill="var(--ds-book-a)" />
          <rect x="8" y="51" width="68" height="12" rx="3" fill="var(--ds-book-c)" />
          <rect x="8" y="26" width="70" height="20" rx="6" fill="var(--ds-book-b)" />
          <rect x="16" y="31" width="54" height="10" rx="3" fill="var(--ds-book-c)" />
          <rect x="16" y="10" width="56" height="16" rx="5" fill="var(--ds-book-c)" />
          <path d="M35 -4 H55 L52 12 H38 Z" fill="var(--ds-book-b)" opacity="0.92" />
          <rect x="33" y="-7" width="24" height="5" rx="2.5" fill="var(--ds-cap)" />
          <g className="ds-leaf">
            <path d="M45 -7 C45 -22 33 -28 28 -22 C24 -16 37 -9 45 -7 Z" fill="var(--ds-leaf)" />
            <path d="M45 -7 C45 -24 58 -31 64 -23 C68 -16 54 -9 45 -7 Z" fill="var(--ds-leaf-lt)" />
          </g>
        </g>

        {/* 우상단 인터랙티브 막대 차트 카드 */}
        <g
          transform="translate(416, 108)"
          className="ds-hit"
          onClick={() => trigger("cheer", "차트가 쑥쑥 올라가요!", 1500)}
          role="button"
          tabIndex={0}
          aria-label="차트 카드 눌러서 도란 응원하기"
          onKeyDown={e => { if (e.key === "Enter" || e.key === " ") trigger("cheer", "차트가 쑥쑥 올라가요!", 1500); }}
        >
          <g className="ds-float-a">
            <rect x="4" y="8" width="112" height="80" rx="18" fill="var(--ds-shadow)" />
            <rect x="0" y="0" width="112" height="80" rx="18" fill="var(--ds-card-bg)" />
            <rect className="ds-bar ds-bar-1" x="18" y="44" width="12" height="20" rx="4" fill="var(--ds-card-bar-1)" />
            <rect className="ds-bar ds-bar-2" x="38" y="34" width="12" height="30" rx="4" fill="var(--ds-card-bar-2)" />
            <rect className="ds-bar ds-bar-3" x="58" y="25" width="12" height="39" rx="4" fill="var(--ds-card-bar-2)" />
            <rect className="ds-bar ds-bar-4" x="78" y="15" width="12" height="49" rx="4" fill="var(--ds-card-bar-3)" />
            <circle cx="84" cy="9.5" r="3" fill="var(--ds-card-bar-3)" opacity="0.55" />
          </g>
        </g>

        {/* 좌상단 인터랙티브 상승 라인 배지 카드 */}
        <g
          transform="translate(56, 158)"
          className="ds-hit"
          onClick={() => trigger("cheer", "꾸준히 우상향 중!", 1500)}
          role="button"
          tabIndex={0}
          aria-label="상승 선형 카드 눌러서 도란 기쁘게 하기"
          onKeyDown={e => { if (e.key === "Enter" || e.key === " ") trigger("cheer", "꾸준히 우상향 중!", 1500); }}
        >
          <g className="ds-float-b">
            <rect x="3" y="6" width="88" height="58" rx="16" fill="var(--ds-shadow)" />
            <rect x="0" y="0" width="88" height="58" rx="16" fill="var(--ds-card-bg)" />
            <path d="M18 39 L33 27 L46 33 L68 18" stroke="var(--ds-acorn)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="68" cy="18" r="5" fill="var(--ds-acorn)" />
          </g>
        </g>

        {/* 놀랐을 때 팡 터지는 `!` + 방사선 (외부 translate로 귀 털뭉치와 겹침 방지) */}
        <g transform="translate(-28, -26)">
          <g className="ds-pop">
            <circle cx="152" cy="84" r="21" fill="var(--ds-acorn)" />
            <rect x="148" y="70" width="8" height="17" rx="4" fill="var(--ds-ivory)" />
            <circle cx="152" cy="95" r="4" fill="var(--ds-ivory)" />
            <path d="M118 68 L108 60" stroke="var(--ds-acorn)" strokeWidth="4" strokeLinecap="round" />
            <path d="M132 50 L128 38" stroke="var(--ds-acorn)" strokeWidth="4" strokeLinecap="round" />
            <path d="M174 52 L182 40" stroke="var(--ds-acorn)" strokeWidth="4" strokeLinecap="round" />
          </g>
        </g>

        {/* 도란 본체 (클릭 시 깜짝 놀라는 반응!) */}
        <g
          transform="translate(10, 8)"
          className="ds-hit"
          onClick={() => trigger("surprised", "깜짝이야!", 1150, true)}
          role="button"
          tabIndex={0}
          aria-label="도란을 눌러 깜짝 놀라게 하기"
          onKeyDown={e => { if (e.key === "Enter" || e.key === " ") trigger("surprised", "깜짝이야!", 1150, true); }}
        >
          {/* 폭신 꼬리 */}
          <g className="ds-tail">
            <path
              d="M308 386 C374 378 428 326 428 248 C428 190 398 154 352 162 C312 169 294 202 302 250 C308 286 312 324 294 362 Z"
              fill="var(--ds-body)"
            />
            <path
              d="M318 358 C366 334 398 290 396 234 C394 198 378 176 350 174 C368 202 368 244 348 286 C335 314 322 336 306 354 Z"
              fill="var(--ds-dark)"
            />
          </g>

          <g className="ds-body">
            {/* 짧은 발 */}
            <rect x="206" y="384" width="44" height="36" rx="18" fill="var(--ds-body)" />
            <rect x="282" y="384" width="44" height="36" rx="18" fill="var(--ds-body)" />

            {/* 통통 몸통 + 배 패치 */}
            <path
              d="M180 318 C176 266 210 242 266 242 C322 242 356 266 352 318 C349 376 318 408 266 408 C214 408 183 376 180 318 Z"
              fill="var(--ds-body)"
            />
            <ellipse cx="266" cy="346" rx="64" ry="56" fill="var(--ds-ivory)" />

            {/* 오렌지 목도리 */}
            <path
              d="M196 278 C218 294 314 294 336 278 L338 302 C314 318 218 318 194 302 Z"
              fill="var(--ds-scarf)"
            />
            <rect x="292" y="294" width="24" height="38" rx="9" fill="var(--ds-scarf-dark)" />
            <rect x="292" y="294" width="20" height="34" rx="8" fill="var(--ds-scarf)" />

            {/* 머리 그룹 */}
            <g className="ds-head">
              {/* 귀 + 3갈래 시그니처 털뭉치 */}
              <g className="ds-ears">
                <path d="M170 156 C156 122 178 96 206 106 C222 112 228 128 224 148 Z" fill="var(--ds-body)" />
                <path d="M168 128 L148 112 L162 108 L150 92 L170 102 L166 86 L186 108 Z" fill="var(--ds-dark)" />
                <path d="M308 148 C304 128 310 112 326 106 C354 96 376 122 362 156 Z" fill="var(--ds-body)" />
                <path d="M342 108 L360 84 L358 102 L378 92 L366 108 L382 114 L362 128 Z" fill="var(--ds-dark)" />
              </g>

              {/* 폭신 모찌 와이드 얼굴 */}
              <path
                d="M148 214 C146 150 192 124 266 124 C340 124 386 150 384 214 C382 272 336 298 266 298 C196 298 150 272 148 214 Z"
                fill="var(--ds-body)"
              />
              {/* 아이보리 볼살 패치 */}
              <path
                d="M156 226 C164 202 198 198 228 212 C244 219 256 218 266 218 C276 218 288 219 304 212 C334 198 368 202 376 226 C368 274 328 298 266 298 C204 298 164 274 156 226 Z"
                fill="var(--ds-ivory)"
              />

              {/* 발그레 핑크 볼 + 놀랐을 때 수줍은/당황한 사선 홍조 */}
              <ellipse cx="198" cy="244" rx={isCheer || isShy || isSurprised ? 20 : 18} ry={isCheer || isShy || isSurprised ? 14.5 : 13.5} fill="var(--ds-cheek)" opacity={isCheer || isShy || isSurprised ? 0.96 : 0.88} />
              <ellipse cx="334" cy="244" rx={isCheer || isShy || isSurprised ? 20 : 18} ry={isCheer || isShy || isSurprised ? 14.5 : 13.5} fill="var(--ds-cheek)" opacity={isCheer || isShy || isSurprised ? 0.96 : 0.88} />
              {isSurprised && (
                <g stroke="var(--ds-blush-line)" strokeWidth="2.4" strokeLinecap="round" opacity="0.65">
                  <path d="M189 248 L193 240" />
                  <path d="M198 249 L202 241" />
                  <path d="M326 248 L330 240" />
                  <path d="M335 249 L339 241" />
                </g>
              )}

              {/* 표정별 눈 (흰자 노출 없이 라인리스 콩눈 유지 → 불쾌한 골짜기 제거) */}
              <g className="ds-eyes">
                {isSurprised ? (
                  <>
                    {/* 귀엽게 쫑긋 올라간 팔자 눈썹 */}
                    <path d="M214 191 Q224 185 234 191" stroke="var(--ds-dark)" strokeWidth="3.6" strokeLinecap="round" fill="none" />
                    <path d="M298 191 Q308 185 318 191" stroke="var(--ds-dark)" strokeWidth="3.6" strokeLinecap="round" fill="none" />
                    {/* 작고 땡그란 순수 콩눈 (흰자위 없음) */}
                    <circle cx="225" cy="212" r="8.8" fill="var(--ds-ink)" />
                    <circle cx="222" cy="209" r="2.8" fill="var(--ds-ivory)" opacity="0.95" />
                    <circle cx="307" cy="212" r="8.8" fill="var(--ds-ink)" />
                    <circle cx="304" cy="209" r="2.8" fill="var(--ds-ivory)" opacity="0.95" />
                  </>
                ) : isCheer ? (
                  <>
                    <path d="M214 218 Q226 202 238 218" stroke="var(--ds-ink)" strokeWidth="5.2" strokeLinecap="round" fill="none" />
                    <path d="M294 218 Q306 202 318 218" stroke="var(--ds-ink)" strokeWidth="5.2" strokeLinecap="round" fill="none" />
                  </>
                ) : isShy ? (
                  <>
                    <path d="M214 213 Q226 225 238 213" stroke="var(--ds-ink)" strokeWidth="4.8" strokeLinecap="round" fill="none" />
                    <path d="M294 213 Q306 225 318 213" stroke="var(--ds-ink)" strokeWidth="4.8" strokeLinecap="round" fill="none" />
                  </>
                ) : (
                  <>
                    <rect x={activeMood === "curious" ? 219 : 216} y="198" width="20" height="31" rx="10" fill="var(--ds-ink)" />
                    <circle cx={activeMood === "curious" ? 225 : 222} cy="207" r="3.6" fill="var(--ds-ivory)" opacity="0.92" />
                    <rect x={activeMood === "curious" ? 299 : 296} y="198" width="20" height="31" rx="10" fill="var(--ds-ink)" />
                    <circle cx={activeMood === "curious" ? 305 : 302} cy="207" r="3.6" fill="var(--ds-ivory)" opacity="0.92" />
                  </>
                )}
              </g>

              {/* 코 + 표정별 입 */}
              <ellipse cx="266" cy="233" rx="8.5" ry="5.5" fill="var(--ds-ink)" />
              {isSurprised ? (
                <path d="M254 250 Q260 244 266 250 Q272 244 278 250" stroke="var(--ds-ink)" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              ) : isCheer ? (
                <path d="M248 245 Q266 268 284 245 Z" fill="var(--ds-ink)" />
              ) : isShy ? (
                <path d="M256 248 Q266 254 276 248" stroke="var(--ds-ink)" strokeWidth="4.2" strokeLinecap="round" fill="none" />
              ) : (
                <path d="M251 247 Q266 260 281 247" stroke="var(--ds-ink)" strokeWidth="4.6" strokeLinecap="round" fill="none" />
              )}

              {/* 놀랐을 때 송글송글 흐르는 귀여운 땀방울 (우상단 관자놀이) */}
              <g className="ds-sweat">
                <path
                  d="M352 156 C352 156 364 176 364 185 C364 192.5 358.6 198 352 198 C345.4 198 340 192.5 340 185 C340 176 352 156 352 156 Z"
                  fill="var(--ds-sweat)"
                />
                <ellipse cx="348" cy="183" rx="2.8" ry="5.5" transform="rotate(-10 348 183)" fill="#ffffff" opacity="0.72" />
              </g>
            </g>

            {/* 빅 도토리 + 감싼 팔 */}
            <g transform="translate(0, 14)">
              <path
                d="M230 330 C230 310 302 310 302 330 C302 364 282 384 266 390 C250 384 230 364 230 330 Z"
                fill="var(--ds-acorn)"
              />
              <ellipse cx="249" cy="346" rx="7" ry="15" transform="rotate(-14 249 346)" fill="var(--ds-acorn-hi)" opacity="0.55" />
              <path d="M222 332 C222 304 310 304 310 332 C292 338 240 338 222 332 Z" fill="var(--ds-cap)" />
              <rect x="260" y="301" width="12" height="12" rx="6" fill="var(--ds-cap)" />
              <path d="M236 321 Q252 311 268 313" stroke="var(--ds-cap-hi)" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
              <ellipse cx="220" cy="336" rx="22" ry="20" transform="rotate(24 220 336)" fill="var(--ds-body)" />
              <ellipse cx="312" cy="336" rx="22" ry="20" transform="rotate(-24 312 336)" fill="var(--ds-body)" />
            </g>
          </g>
        </g>

        {/* 우측 바닥 미니 도토리 (클릭 시 빙글 점프!) */}
        <g
          className={`ds-hit ds-mini-acorn${acornHopping ? " is-hopping" : ""}`}
          onClick={() => {
            setAcornHopping(false);
            window.requestAnimationFrame(() => setAcornHopping(true));
            setCaption("도토리가 통통!");
            if (acornTimerRef.current !== null) window.clearTimeout(acornTimerRef.current);
            acornTimerRef.current = window.setTimeout(() => {
              setAcornHopping(false);
              setCaption("도란이나 차트 카드를 눌러 보세요");
            }, 820);
          }}
          role="button"
          tabIndex={0}
          aria-label="바닥 도토리 눌러 튕기기"
          onKeyDown={e => { if (e.key === "Enter" || e.key === " ") setAcornHopping(true); }}
        >
          <g transform="translate(402, 378)">
            <path d="M0 16 C0 4 36 4 36 16 C36 34 26 44 18 47 C10 44 0 34 0 16 Z" fill="var(--ds-acorn)" />
            <ellipse cx="10" cy="24" rx="3.5" ry="7" transform="rotate(-12 10 24)" fill="var(--ds-acorn-hi)" opacity="0.55" />
            <path d="M-4 16 C-4 2 40 2 40 16 C30 20 6 20 -4 16 Z" fill="var(--ds-cap)" />
            <rect x="15" y="-3" width="6" height="9" rx="3" fill="var(--ds-cap)" />
          </g>
        </g>
      </svg>
      <p className="ds-hint" aria-live="polite">{caption}</p>
    </div>
  );
}
