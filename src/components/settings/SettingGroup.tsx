import type { ReactNode } from "react";

/** 계정 설정의 한 묶음. id를 주면 메일이나 다른 화면에서 바로 이 자리로 올 수 있다. */
export default function SettingGroup({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="set-group" id={id} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      {children}
    </section>
  );
}
