import type { ReactNode } from "react";

/** 계정 설정의 한 줄. 항목 이름, 지금 상태, 바꾸기 단추. 바꾸는 칸은 단추를 눌렀을 때만 아래에 펼친다. */
export default function SettingRow({ title, value, note, action, children }: {
  title: string;
  value: ReactNode;
  note?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="set-row">
      <h3>{title}</h3>
      <div className="set-body">
        <div className="set-now">
          <div>
            <strong className="break-anywhere">{value}</strong>
            {note && <p>{note}</p>}
          </div>
          {action}
        </div>
        {children}
      </div>
    </section>
  );
}
