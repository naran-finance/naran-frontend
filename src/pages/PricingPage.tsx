import { Link, useLocation } from "react-router-dom";
import PageHead from "../components/ui/PageHead";
import { pageLabel } from "../content/nav";
import "../styles/pricing.css";

const FAQS = [
  {
    question: "쓸 수 있는 횟수가 정해져 있나요?",
    answer: "아니요. 기능마다 정해 둔 횟수가 없어요. 다만 짧은 시간에 같은 요청을 너무 많이 보내면 잠시 막힐 수 있어요.",
  },
  {
    question: "로그인해야 쓸 수 있나요?",
    answer: "개념과 용어, 문제 풀기, 단어 카드, 계산기, 기사 읽기, 예측 챌린지, 백테스트는 로그인 없이 써요. 차트 복기, 차트 작도, 메모, 주간 리포트, 커뮤니티 글쓰기처럼 내 기록을 계정에 남기는 기능만 로그인이 필요해요. 가입도 무료예요.",
  },
  {
    question: "나중에 유료로 바뀌나요?",
    answer: "가격도 시기도 정해진 것이 없어요.",
  },
  {
    question: "학교나 동아리에서 함께 써도 되나요?",
    answer: "네. 인원과 상관없이 무료예요. 수업이나 모임에서 함께 해 보고 싶은 일이 있으면 의견을 보낼 때 ‘제휴’를 골라 알려 주세요.",
  },
];

/** 이용 요금. 베타 동안 모두 무료라 요금표 없이 사실과 자주 묻는 질문만 둔다. */
export default function PricingPage() {
  const { pathname } = useLocation();
  return (
    <main className="page">
      <PageHead title="이용 요금" lead="지금은 베타라서 나란의 모든 기능이 무료예요." />
      <div className="pc-body">
        <p>카드나 계좌 정보를 받는 곳이 없어서, 쓰는 동안 자동으로 결제되는 일도 없어요.</p>
        <section className="section" aria-labelledby="pc-faq-title">
          <div className="section-head"><h2 id="pc-faq-title">자주 묻는 질문</h2></div>
          <ul className="pc-faq">
            {FAQS.map(item => <li key={item.question}><h3>{item.question}</h3><p>{item.answer}</p></li>)}
          </ul>
        </section>
        <p className="pc-more">더 궁금한 점이나 요금에 대한 생각은 <Link to="/feedback" state={{ from: pathname }}>{pageLabel("/feedback")}</Link>로 알려 주세요.</p>
      </div>
    </main>
  );
}
