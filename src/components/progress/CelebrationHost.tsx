import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import type { ProgressSummary } from "../../api/progress";
import { withJosa } from "../../lib/josa";
import { levelProgress, type Celebration } from "../../lib/progress";
import Mascot from "../platform/Mascot";
import Modal from "../ui/Modal";
import { BadgeMark } from "./BadgeTile";
import "../../styles/progress.css";

/** 채점 결과를 먼저 볼 수 있게 조금 뒤에 연다. 이어지는 창 사이에도 같은 틈을 둔다. */
const OPEN_DELAY_MS = 450;

const STREAK_LINES: Record<number, string> = {
  3: "사흘을 이어 왔어요. 습관이 되기 시작하는 때예요.",
  7: "한 주를 하루도 빠짐없이 이어 왔어요.",
  30: "한 달을 이어 왔어요. 이제 금융 용어가 낯설지 않을 거예요.",
  100: "백 일을 이어 왔어요. 도란도 깜짝 놀랐어요.",
};

interface Wording {
  kicker: string;
  title: string;
  body: string;
}

function wordingOf(item: Celebration, summary: ProgressSummary | null): Wording {
  switch (item.kind) {
    case "level": {
      const left = summary && summary.level.number === item.level ? levelProgress(summary).left : null;
      return {
        kicker: "레벨이 올랐어요",
        title: `${withJosa(`레벨 ${item.level}`, "이/가")} 됐어요`,
        body: left === null ? `‘${item.title}’ 단계예요.` : `‘${item.title}’ 단계예요. 다음 레벨까지 도토리 ${left.toLocaleString("ko-KR")}개 남았어요.`,
      };
    }
    case "streak":
      return {
        kicker: "연속 학습",
        title: `${item.days}일 연속으로 학습했어요`,
        body: STREAK_LINES[item.days] ?? "하루도 빠짐없이 이어 왔어요.",
      };
    case "week":
      return {
        kicker: "주간 목표",
        title: "이번 주 목표를 채웠어요",
        body: `한 주에 ${item.goalDays}일 하기로 한 목표를 지켰어요. 남은 날은 가볍게 이어 가요.`,
      };
    case "badges":
      return item.badges.length === 1
        ? { kicker: "새 배지", title: `‘${item.badges[0].title}’ 배지를 받았어요`, body: item.badges[0].description }
        : { kicker: "새 배지", title: `배지 ${item.badges.length}개를 받았어요`, body: "방금 한 학습으로 한꺼번에 받았어요." };
  }
}

/**
 * 레벨 오름, 연속 학습 고비, 주간 목표 달성, 새 배지를 한 번에 하나씩 작은 창으로 알린다.
 * item은 지금 보여 줄 축하다. 닫으면 onClose로 알리고, 부모가 다음 것을 주면 조금 뒤에 다시 연다.
 */
export default function CelebrationHost({ item, summary, onClose }: {
  item: Celebration | null;
  summary: ProgressSummary | null;
  onClose: (item: Celebration) => void;
}) {
  const [ready, setReady] = useState<Celebration | null>(null);
  useEffect(() => {
    if (!item) return;
    const timer = window.setTimeout(() => setReady(item), OPEN_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [item]);

  if (!item || ready !== item) return null;
  return <CelebrationModal item={item} summary={summary} onClose={() => onClose(item)} />;
}

function CelebrationModal({ item, summary, onClose }: { item: Celebration; summary: ProgressSummary | null; onClose: () => void }) {
  const confirm = useRef<HTMLButtonElement>(null);
  // 모의고사 성적표는 떠나면 다시 볼 수 없다. 그 위에 뜬 창에는 다른 화면으로 가는 링크를 두지 않는다.
  const onReport = useLocation().pathname.startsWith("/academy/cert-lab");
  // 창은 첫 번째로 누를 수 있는 것(도란)에 초점을 둔다. 바로 닫을 수 있게 확인 단추로 옮긴다.
  useEffect(() => { confirm.current?.focus(); }, []);
  const { kicker, title, body } = wordingOf(item, summary);
  // 배지 하나만 알리는 창은 제목과 본문이 곧 그 배지라 목록을 다시 적지 않는다.
  const listed = item.kind === "badges" && item.badges.length === 1 ? [] : item.badges;
  // 레벨이나 연속 학습을 알리는 창에 딸린 배지는 무엇인지 한 줄로 밝힌다.
  const together = item.kind !== "badges";

  return (
    <Modal labelledBy="celebrate-title" className="celebrate" onClose={onClose}>
      <form method="dialog" onSubmit={onClose}>
        <div className="celebrate-art"><Mascot pose="hello" width={104} /></div>
        <p className="celebrate-kicker">{kicker}</p>
        <h2 id="celebrate-title">{title}</h2>
        <p>{body}</p>
        {listed.length > 0 && <>
          {together && <p className="celebrate-with" id="celebrate-with">함께 받은 배지</p>}
          <ul className="celebrate-badges" aria-label={together ? undefined : "받은 배지"} aria-labelledby={together ? "celebrate-with" : undefined}>
            {listed.map(badge => (
              <li key={badge.code}>
                <BadgeMark code={badge.code} size={36} />
                <div><strong>{badge.title}</strong><span>{badge.description}</span></div>
              </li>
            ))}
          </ul>
        </>}
        <div className="modal-actions">
          <button ref={confirm} type="submit" className="btn btn-primary">확인</button>
          {item.badges.length > 0 && !onReport && <Link className="btn btn-secondary" to="/me?tab=badges" onClick={onClose}>배지 모두 보기</Link>}
        </div>
      </form>
    </Modal>
  );
}
