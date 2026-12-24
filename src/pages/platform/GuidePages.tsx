import { useId, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import AdSlot from "../../components/platform/AdSlot";
import ShelfLayout from "../../components/platform/ShelfLayout";
import PageHead from "../../components/ui/PageHead";
import { findGuide, GUIDES } from "../../content/guides";
import { linkShown, pageLabel } from "../../content/nav";
import { useCapabilities } from "../../context/CapabilitiesContext";
import "../../styles/etf.css";

export function GuideListPage() {
  return (
    <ShelfLayout rail={false}>
      <PageHead title={pageLabel("/guide")} lead="ETF를 처음 고를 때 알아 두면 좋은 구조와 비용 이야기예요." />
      <ul className="rows ef-guides">
        {GUIDES.map(guide => (
          <li key={guide.slug}>
            <Link to={`/guide/${guide.slug}`}>
              <strong>{guide.title}</strong>
              <span>{guide.lead}</span>
              <span className="ef-minutes">{guide.tag}, {guide.minutes}분 읽기</span>
            </Link>
          </li>
        ))}
      </ul>
    </ShelfLayout>
  );
}

export function GuideArticlePage() {
  const { data } = useCapabilities();
  const { slug } = useParams();
  const guide = findGuide(slug);
  const back = { to: "/guide", label: pageLabel("/guide") };

  if (!guide) {
    return (
      <ShelfLayout rail={false}>
        <PageHead title="찾는 글이 없어요" back={back} />
        <div className="empty">
          <p>주소가 바뀌었거나 없는 글이에요. 목록에서 다시 골라 주세요.</p>
          <Link className="btn btn-primary" to="/guide">{pageLabel("/guide")}</Link>
        </div>
      </ShelfLayout>
    );
  }

  const next = GUIDES[(GUIDES.indexOf(guide) + 1) % GUIDES.length];
  return (
    <ShelfLayout rail={false}>
      <PageHead title={guide.title} lead={guide.lead} back={back} />
      <article className="ef-article">
        {guide.body.map(part => (
          <section key={part.p}>
            {part.h && <h2>{part.h}</h2>}
            <p>{part.p}</p>
          </section>
        ))}
      </article>
      <nav className="ef-pager" aria-label="이어서 볼 것">
        {guide.related && linkShown(guide.related.to, data) && <Link to={guide.related.to}><span>직접 찾아보기</span>{guide.related.label}</Link>}
        <Link to={`/guide/${next.slug}`}><span>다음 글</span>{next.title}</Link>
      </nav>
      <AdSlot id="article-bottom" />
    </ShelfLayout>
  );
}

const DOES: { title: string; text: string; pages: string[] }[] = [
  { title: "배우기", text: "날마다 다섯 문제를 풀고, 개념과 용어를 읽고 카드로 외워요.", pages: ["/today", "/courses", "/glossary", "/glossary/cards"] },
  { title: "투운사 시험 준비", text: "세 과목 문제를 해설과 함께 풀고, 외울 것은 가리고 외우고, 모의고사로 확인해요.", pages: ["/academy/cert-lab", "/academy/cert-lab/notes", "/academy/cert-lab/formulas"] },
  { title: "연습하기", text: "지나간 가격으로 판단해 보고, 내가 세운 규칙과 버릇을 숫자로 돌아봐요.", pages: ["/replay", "/predict", "/studio"] },
  { title: "계산하고 읽기", text: "이자와 대출을 계산하고, 읽던 기사의 용어를 풀고, 가진 자산의 쏠림을 봐요.", pages: ["/tools", "/reader", "/wealth"] },
  { title: "시장 보기", text: "환율, 금리, 물가의 흐름과 다음 발표가 언제인지 봐요.", pages: ["/market", "/market/calendar", "/guide"] },
  { title: "견줘 보기", text: "ETF의 보수, 크기, 구조를 같은 기준일 숫자로 나란히 놓고 봐요.", pages: ["/funds", "/compare"] },
  { title: "돌아보기", text: "가입하면 틀린 문제와 책갈피, 메모가 한곳에 모이고, 지난 한 주에 한 것을 볼 수 있어요.", pages: ["/me", "/me/weekly"] },
];

export function AboutPage() {
  const { data } = useCapabilities();
  // 실제 상품 자료가 없어 메뉴에서 뺀 화면을 가리키는 줄은 여기서도 뺀다.
  const does = DOES.filter(item => item.pages.every(to => linkShown(to, data)));
  return (
    <main className="page">
      <PageHead title={pageLabel("/about")} lead="나란은 금융을 배우고, 지나간 가격으로 판단을 연습하고, 내 판단을 돌아보는 교육 서비스예요." />
      <div className="ef-about">
        <Part title="할 수 있는 일">
          <dl>
            {does.map(item => (
              <div key={item.title}>
                <dt>{item.title}</dt>
                <dd>{item.text}</dd>
                <dd className="ef-links">{item.pages.map(to => <Link key={to} to={to}>{pageLabel(to)}</Link>)}</dd>
              </div>
            ))}
          </dl>
        </Part>
        <Part title="하지 않는 일">
          <ul>
            <li>매매 주문을 받지 않고, 증권 계좌와 연결하지도 않아요.</li>
            <li>어떤 종목이나 상품을 사거나 팔라고 권하지 않아요. 투자 자문과 일임도 하지 않아요.</li>
            <li>돈을 받는 회원방이나 종목을 알려 주는 방을 운영하지 않아요.</li>
          </ul>
        </Part>
        <Part title="실제 자료와 예시 자료">
          <dl>
            <div>
              <dt>실제 자료</dt>
              <dd>{pageLabel("/market")}의 환율, 금리, 물가는 미국 연준, 유럽중앙은행, 미국 노동통계국이 발표한 값이에요. {pageLabel("/predict")}와 {pageLabel("/replay")}의 실제 장면도 이 환율과 금리의 지난 기록을 써요. 미국 주식 차트는 TradingView가 보여 주는 화면이에요. {pageLabel("/market/calendar")}의 날짜는 기관마다 공개한 일정표에서 옮겼어요.</dd>
            </div>
            <div>
              <dt>예시 자료</dt>
              <dd>{pageLabel("/replay")}의 주식 시나리오, {pageLabel("/chart-lab")}, {pageLabel("/studio")}는 만든 가격으로 연습해요. {pageLabel("/predict")}도 실제 기록을 받지 못한 때에는 만든 가격을 써요.{!data.funds && " 아직 메뉴에 올리지 않은 ETF 화면의 이름, 가격, 보수도 만든 숫자예요."}</dd>
            </div>
            <div>
              <dt>준비 중</dt>
              <dd>한국은행 기준금리, 국내 주식 시세{!data.funds && ", 실제 ETF 자료"}는 연결을 준비하고 있어요.</dd>
            </div>
          </dl>
          <p>자료마다 출처와 기준일을 적고, 만든 숫자에는 예시라고 표시해요.</p>
        </Part>
        <Part title="무료 베타">
          <p>
            지금은 무료 베타라서 모든 기능을 무료로 쓸 수 있고 결제 기능이 없어요. 고치는 중이라 화면과 기능이 자주 바뀔 수 있어요.
            자세한 내용은 <Link to="/pricing">{pageLabel("/pricing")}</Link>에 있어요.
          </p>
          <p>지금은 광고도 없어요. 나중에 싣게 되면 광고라고 적은 자리에만 넣고, 상품 순서나 계산 결과에는 영향을 주지 않을 거예요.</p>
        </Part>
        <Part title="내가 적은 것">
          <p>
            {pageLabel("/wealth")}에 적은 내용은 이 브라우저에서만 계산하고, 저장을 직접 고른 때에만 계정에 남겨요.{" "}
            {pageLabel("/reader")}에 붙여 넣은 글은 서버로 보내지 않고, {pageLabel("/tools")}에 넣은 값도 계정에 남지 않아요.
            그 밖에 받는 정보는 <Link to="/privacy">{pageLabel("/privacy")}</Link>에 적어 두었어요.
          </p>
        </Part>
        <Part title="문의와 의견" id="contact">
          <p>잘못된 설명, 불편한 점, 바라는 기능을 알려 주세요. 학교나 동아리, 회사와 함께하고 싶은 일도 여기로 보내 주시면 돼요.</p>
          <Link className="btn btn-primary" to="/feedback">{pageLabel("/feedback")}</Link>
        </Part>
      </div>
    </main>
  );
}

function Part({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  const heading = useId();
  return (
    <section id={id} aria-labelledby={heading}>
      <h2 id={heading}>{title}</h2>
      <div>{children}</div>
    </section>
  );
}
