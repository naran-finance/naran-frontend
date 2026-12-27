/** 도토리 그림. 도란이 들고 있는 도토리와 같은 색을 쓴다. 장식이라 화면 낭독기는 읽지 않는다. */
export default function Acorn({ size = 18 }: { size?: number }) {
  return (
    <svg className="acorn" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path d="M5.2 10.4c0 5.6 3.2 9.9 6.8 11.4 3.6-1.5 6.8-5.8 6.8-11.4z" fill="var(--doran-acorn)" />
      <path d="M3.4 9.9c0-4.2 3.8-6.5 8.6-6.5s8.6 2.3 8.6 6.5c0 .7-.5 1.2-1.2 1.2H4.6c-.7 0-1.2-.5-1.2-1.2z" fill="var(--doran-cap)" />
      <rect x="11" y="1" width="2" height="3.6" rx="1" fill="var(--doran-cap)" />
    </svg>
  );
}

/** 도토리 수. 그림과 숫자를 붙여 쓴다. 이름("도토리")은 앞뒤 글이나 label로 알려 준다. */
export function AcornCount({ value, size = 16, label }: { value: number; size?: number; label?: string }) {
  return (
    <span className="acorn-count">
      <Acorn size={size} />
      {label && <span className="sr-only">{label}</span>}
      {value.toLocaleString("ko-KR")}
    </span>
  );
}
