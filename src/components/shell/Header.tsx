import { Link, useLocation } from "react-router-dom";
import { SECTIONS, locate } from "../../content/nav";
import Brand from "../Brand";
import Icon from "../Icon";
import ProgressChip from "../progress/ProgressChip";
import Tag from "../ui/Tag";
import AccountMenu from "./AccountMenu";
import NotificationBell from "./NotificationBell";
import SearchBox from "./SearchBox";
import ThemeButton from "./ThemeButton";
import { openMenu } from "./openers";

/** 한 줄 머리글. 구역 안의 화면은 바로 아래 SectionTabs가, 모든 기능은 전체 메뉴(AllMenu)가 보여 준다. */
export default function Header() {
  const here = locate(useLocation().pathname);
  return (
    <header className="gnb">
      <div className="gnb-in">
        <div className="gnb-brand"><Brand /><Tag>베타</Tag></div>
        <nav className="gnb-nav" aria-label="주요 메뉴">
          {SECTIONS.map(section => (
            <Link key={section.id} to={section.pages[0].to} aria-current={here?.section === section ? "true" : undefined}>
              {section.short}
            </Link>
          ))}
        </nav>
        <div className="gnb-side">
          <SearchBox />
          <button type="button" className="gnb-icon gnb-all" aria-haspopup="dialog" aria-label="전체 메뉴" title="전체 메뉴" onClick={openMenu}><Icon name="grid" size={20} /></button>
          <ThemeButton />
          <NotificationBell />
          <ProgressChip />
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
