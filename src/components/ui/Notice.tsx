import type { ReactNode } from "react";
import Icon from "../Icon";

/** 알림 상자. 오류는 화면 낭독기가 바로 읽고 나머지는 차례를 기다린다. */
export default function Notice({ tone = "info", action, children }: {
  tone?: "info" | "good" | "warn" | "danger";
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={`notice is-${tone}`} role={tone === "danger" ? "alert" : "status"}>
      <Icon name={tone === "good" ? "check" : "alert"} size={18} />
      <div className="notice-body">{children}</div>
      {action}
    </div>
  );
}
