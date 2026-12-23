import { useState } from "react";
import { OFFER_CARDS } from "../../content/securitiesAcademy";
import { useMembership } from "../../context/MembershipContext";
import Question from "./Question";
import Score from "./Score";
import { countCorrect } from "./format";

const POINTS = 20;
const OPTIONS = ["괜찮아요", "피해야 해요"];

/** 실제로 받을 법한 투자 제안을 읽고 믿어도 되는지 고르는 게임 */
export default function OfferGame() {
  const { offers, recordOfferAnswer } = useMembership();
  const [round, setRound] = useState(0);
  return (
    <>
      <Score correct={countCorrect(OFFER_CARDS, offers)} total={OFFER_CARDS.length} onReset={() => setRound(value => value + 1)} />
      <section className="ac-offers" aria-labelledby="ac-offers-title">
        <div className="section-head">
          <h2 id="ac-offers-title">이 제안, 믿어도 될까요?</h2>
          <p>메신저나 전화, 창구에서 받을 법한 제안 {OFFER_CARDS.length}개예요. 괜찮은 제안과 피해야 할 제안을 가려 보세요.</p>
        </div>
        <ol key={round} className="ac-questions">
          {OFFER_CARDS.map((card, index) => (
            <Question
              key={card.id}
              number={index + 1}
              prompt={card.offer}
              options={OPTIONS}
              answer={card.safe ? 0 : 1}
              points={POINTS}
              before={offers[card.id]}
              basis={`주제: ${card.topic}`}
              onAnswer={correct => recordOfferAnswer(card.id, correct, POINTS)}
            >
              <p>{card.verdict}</p>
              <p>{card.reason}</p>
            </Question>
          ))}
        </ol>
        <p className="ac-basis">
          회사가 등록된 곳인지는 <a href="https://fine.fss.or.kr" target="_blank" rel="noopener noreferrer">금융감독원 파인</a>에서 찾아볼 수 있어요.
          의심스러우면 돈을 보내기 전에 금융감독원(1332)에 물어보세요. 이미 보냈다면 대화와 이체 기록을 모아 경찰(112)에 신고하세요.
        </p>
      </section>
    </>
  );
}
