import type { ReactNode } from "react";

/** 이름과 도움말이 붙은 입력칸. 단추 묶음처럼 칸이 여럿이면 group을 줘서 이름을 눌러도 아무 단추나 눌리지 않게 한다. */
export default function Field({ label, help, wide, group, children }: {
  label: string;
  help?: string;
  /** 두 칸 자리를 모두 쓴다 */
  wide?: boolean;
  group?: boolean;
  children: ReactNode;
}) {
  const Box = group ? "div" : "label";
  return (
    <Box className={wide ? "is-wide" : undefined}>
      <span className="field-label">{label}</span>
      {children}
      {help && <span className="ad-note">{help}</span>}
    </Box>
  );
}
