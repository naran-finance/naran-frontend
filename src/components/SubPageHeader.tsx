import { useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import "../styles/lab.css";

const SECTIONS = {
  learning: {
    label: "금융 학습",
    links: [
      { to: "/roadmap", label: "학습 로드맵" },
      { to: "/investing-roadmap", label: "투자 로드맵" },
      { to: "/course", label: "입문 과정" },
      { to: "/learn", label: "개념 학습" },
      { to: "/glossary", label: "용어 사전" },
    ],
  },
  practice: {
    label: "실습",
    links: [
      { to: "/practice", label: "모의투자" },
      { to: "/replay", label: "차트 복기" },
      { to: "/market", label: "시장 관찰" },
    ],
  },
  legal: {
    label: "약관, 정책",
    links: [
      { to: "/terms", label: "이용약관" },
      { to: "/privacy", label: "개인정보 처리방침" },
    ],
  },
};

export interface SubPageHelp {
  what: string;
  steps: string[];
  note: string;
}

type Props = {
  section: keyof typeof SECTIONS;
  current: string;
  title: string;
  description?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  detail?: string;
  help?: SubPageHelp;
};

/** 하위 화면 머리: 현재 위치, 화면 제목, 같은 묶음 탭, 선택형 `? 도움말` 안내 드로어. */
export default function SubPageHeader({ section, current, title, description, meta, actions, detail, help }: Props) {
  const group = SECTIONS[section];
  const currentLabel = group.links.find(link => link.to === current)?.label ?? title;
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <div className="subpage-head">
      <div className="subpage-inner">
        <nav className="breadcrumb-trail" aria-label="현재 위치">
          <ol>
            <li><Link to="/">홈</Link></li>
            <li>{group.label}</li>
            {detail ? <><li><Link to={current}>{currentLabel}</Link></li><li aria-current="page">{detail}</li></> : <li aria-current="page">{currentLabel}</li>}
          </ol>
        </nav>
        {!detail && (
          <div className="subpage-title">
            <div>
              <h1>{title}</h1>
              {description && <p className="subpage-description">{description}</p>}
              {meta && <p className="subpage-meta">{meta}</p>}
            </div>
            <div className="subpage-actions">
              {help && (
                <button
                  type="button"
                  className="subpage-help-toggle"
                  aria-expanded={helpOpen}
                  onClick={() => setHelpOpen(v => !v)}
                >
                  {helpOpen ? "도움말 닫기" : "? 이 화면 안내"}
                </button>
              )}
              {actions}
            </div>
          </div>
        )}
      </div>
      <nav className="subpage-tabs" aria-label={`${group.label} 메뉴`}>
        <div className="subpage-inner">
          {group.links.map(link => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => (isActive ? "is-active" : undefined)}>{link.label}</NavLink>
          ))}
        </div>
      </nav>
      {help && helpOpen && (
        <div className="subpage-help-drawer" role="region" aria-label={`${currentLabel} 도움말`}>
          <div className="subpage-help-inner">
            <div className="subpage-help-col">
              <h3>이게 뭔가요?</h3>
              <p>{help.what}</p>
            </div>
            <div className="subpage-help-col">
              <h3>사용 순서</h3>
              <ol>{help.steps.map(s => <li key={s}>{s}</li>)}</ol>
            </div>
            <div className="subpage-help-col">
              <h3>참고 / 데이터 기준</h3>
              <p>{help.note}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
