import { useState } from "react";
import type { BadgeView, FreshBadge, ProgressDay, ProgressSummary } from "../../api/progress";
import { addDays, todayKst, weekdayIndex } from "../../lib/day";
import type { Celebration } from "../../lib/progress";
import { AcornCount } from "./Acorn";
import AcornToast, { type AcornGain } from "./AcornToast";
import BadgeTile from "./BadgeTile";
import CelebrationHost from "./CelebrationHost";
import LevelRing from "./LevelRing";
import ProgressBand from "./ProgressBand";
import StudyHeatmap from "./StudyHeatmap";

const TODAY = todayKst();
const MONDAY = addDays(TODAY, -weekdayIndex(TODAY));

function week(points: number[]): ProgressSummary["week"]["days"] {
  return points.map((value, index) => ({ date: addDays(MONDAY, index), points: addDays(MONDAY, index) > TODAY ? 0 : value }));
}

const ACTIVE: ProgressSummary = {
  points: 876,
  level: { number: 5, title: "새싹", floor: 700, next: 1000 },
  today: { points: 70 },
  streak: { current: 5, longest: 9, doneToday: true },
  week: { goalDays: 5, doneDays: Math.min(4, weekdayIndex(TODAY) + 1), met: false, days: week([56, 83, 63, 70, 40, 30, 30]) },
  goal: { weeklyDays: 5, focus: "BASICS", chosen: true },
  badges: { earned: 7, total: 30, fresh: [] },
  recent: [],
};

const FRESH: ProgressSummary = {
  points: 0,
  level: { number: 1, title: "씨앗", floor: 0, next: 100 },
  today: { points: 0 },
  streak: { current: 0, longest: 0, doneToday: false },
  week: { goalDays: 5, doneDays: 0, met: false, days: week([0, 0, 0, 0, 0, 0, 0]) },
  goal: { weeklyDays: 5, focus: "BASICS", chosen: false },
  badges: { earned: 0, total: 30, fresh: [] },
  recent: [],
};

/** 날짜만으로 정해지는 보기용 기록. 열 때마다 같은 그림이 나온다. */
const HISTORY: ProgressDay[] = Array.from({ length: 84 }, (_, index) => {
  const seed = (index * 37 + 11) % 17;
  return { date: addDays(TODAY, index - 83), points: seed < 6 ? 0 : seed < 11 ? 23 : seed < 15 ? 70 : 146 };
}).filter(day => day.points > 0);

const badge = (code: string, title: string, description: string): FreshBadge => ({ code, title, description, earnedAt: `${TODAY}T09:00:00+09:00` });
const DAILY_1 = badge("DAILY_1", "오늘의 학습 1번", "오늘의 학습을 처음 마쳤어요");
const FIRST_ACORN = badge("FIRST_ACORN", "첫 도토리", "도토리를 처음 얻었어요");
const PERFECT = badge("PERFECT_DAY", "다섯 문제 모두 정답", "오늘의 학습 한 묶음을 모두 맞혔어요");

const BADGES: BadgeView[] = [
  { ...DAILY_1, earned: true, progress: { current: 1, target: 1 } },
  { code: "STREAK_7", title: "이레 연속", description: "이레 이어서 학습했어요", earned: false, earnedAt: null, progress: { current: 5, target: 7 } },
  { code: "CONCEPT_10", title: "개념 10개 통과", description: "개념 10개의 확인 문제를 통과했어요", earned: false, earnedAt: null, progress: { current: 5, target: 10 } },
  { code: "EXAM_PASS", title: "합격선 통과", description: "투운사 모의고사에서 합격선을 넘었어요", earned: false, earnedAt: null, progress: { current: 0, target: 1 } },
];

const CELEBRATIONS: { label: string; item: Celebration }[] = [
  { label: "레벨 오름", item: { kind: "level", level: 5, title: "새싹", badges: [badge("LEVEL_5", "레벨 5", "레벨 5가 됐어요")] } },
  { label: "연속 7일", item: { kind: "streak", days: 7, badges: [badge("STREAK_7", "이레 연속", "이레 이어서 학습했어요")] } },
  { label: "주간 목표", item: { kind: "week", goalDays: 5, badges: [] } },
  { label: "배지 하나", item: { kind: "badges", badges: [DAILY_1] } },
  { label: "배지 여러 개", item: { kind: "badges", badges: [FIRST_ACORN, DAILY_1, PERFECT] } },
];

/** 부품 안내 화면에 놓는 진도 부품 보기. 실제 화면은 ProgressProvider가 서버 값으로 같은 부품을 띄운다. */
export default function ProgressSamples() {
  const [gain, setGain] = useState<AcornGain | null>(null);
  const [item, setItem] = useState<Celebration | null>(null);
  return (
    <div className="sg-stack">
      <ProgressBand summary={ACTIVE} today={TODAY} />
      <ProgressBand summary={FRESH} today={TODAY} />
      <div className="sg-row">
        <LevelRing summary={ACTIVE} />
        <LevelRing summary={ACTIVE} size={30} />
        <AcornCount value={876} label="도토리" />
        <AcornCount value={12400} size={22} label="도토리" />
      </div>
      <div className="panel"><StudyHeatmap days={HISTORY} today={TODAY} /></div>
      <div className="panel"><StudyHeatmap days={HISTORY} today={TODAY} compact /></div>
      <ul className="badge-grid">{BADGES.map(one => <BadgeTile key={one.code} badge={one} />)}</ul>
      <div className="btn-row">
        <button type="button" className="btn btn-secondary btn-small" onClick={() => setGain(before => ({ amount: (before?.amount ?? 0) + 30, turn: (before?.turn ?? 0) + 1 }))}>
          도토리 얻음
        </button>
        {CELEBRATIONS.map(one => (
          <button key={one.label} type="button" className="btn btn-secondary btn-small" onClick={() => setItem(one.item)}>{one.label}</button>
        ))}
      </div>
      <AcornToast gain={gain} onDone={() => setGain(null)} />
      <CelebrationHost item={item} summary={ACTIVE} onClose={() => setItem(null)} />
    </div>
  );
}
