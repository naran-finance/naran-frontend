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
  { title: "배우기", text: "금융 개념과 용어를 읽고, 짧은 문제로 이해했는지 확인해요.", pages: ["/today", "/courses", "/glossary"] },
  { title: "연습하기", text: "지나간 가격으로 판단해 보고, 내가 세운 규칙과 버릇을 숫자로 돌아봐요.", pages: ["/predict", "/replay", "/studio"] },
  { title: "견줘 보기", text: "ETF의 보수, 크기, 구조를 같은 기준일 숫자로 나란히 놓고 봐요.", pages: ["/funds", "/compare", "/market"] },
];
/** 실제 상품 자료가 없어 상품 찾기와 비교를 메뉴에서 뺀 동안에는 견줘 보기 대신 이것을 보여 준다. */
const LOOKS = { title: "살펴보기", text: "금리와 환율 같은 시장 지표를 보고, 가진 자산의 쏠림과 보수를 계산해요.", pages: ["/market", "/wealth", "/guide"] };

export function AboutPage() {
  const { data } = useCapabilities();
  const does = DOES.map(item => (item.pages.every(to => linkShown(to, data)) ? item : LOOKS));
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
              <dd>{pageLabel("/market")}의 환율, 금리, 물가는 미국 연준, 유럽중앙은행, 미국 노동통계국이 발표한 값이에요. {pageLabel("/predict")}와 {pageLabel("/replay")}의 실제 장면도 이 환율과 금리의 지난 기록을 써요. 미국 주식 차트는 TradingView가 보여 주는 화면이에요.</dd>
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
        <Part title="내 자산 정보">
          <p>
            {pageLabel("/wealth")}에 적은 내용은 이 브라우저에서만 계산하고, 저장을 직접 고른 때에만 계정에 남겨요.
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
