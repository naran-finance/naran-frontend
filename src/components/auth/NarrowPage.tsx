import type { ReactNode } from "react";
import Header from "../Header";
import PageHead from "../ui/PageHead";
import "../../styles/auth.css";

/** 비밀번호 찾기, 가입 동의처럼 한 가지 일만 하는 화면의 좁은 한 단. */
export default function NarrowPage({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <div className="app-page">
      <Header />
      <main className="page narrow-page">
        <PageHead title={title} lead={lead} />
        {children}
      </main>
    </div>
  );
}
