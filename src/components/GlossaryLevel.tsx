const META: Record<string, { label: string; rank: number; cls: string }> = {
  BASIC: { label: "기초", rank: 1, cls: "is-basic" },
  INTERMEDIATE: { label: "중급", rank: 2, cls: "is-intermediate" },
  ADVANCED: { label: "심화", rank: 3, cls: "is-advanced" },
};

/**
 * 둥근 알약 배지·각진 사각 박스 대신 쓰는 Linear/블룸버그 스타일 3단 난이도 신호 막대 + 텍스트.
 * - 기초: 1칸 / 중급: 2칸 / 심화: 3칸 (색 과다 없이 0.2초 만에 스캔)
 */
export default function GlossaryLevel({ level }: { level: string }) {
  const info = META[level] ?? { label: level, rank: 0, cls: "" };
  return (
    <span className={`dict-lv ${info.cls}`} aria-label={`난이도 ${info.label}`}>
      <span className="dict-lv-bars" aria-hidden="true">
        <i className={info.rank >= 1 ? "is-on" : ""} style={{ height: "5px" }} />
        <i className={info.rank >= 2 ? "is-on" : ""} style={{ height: "8px" }} />
        <i className={info.rank >= 3 ? "is-on" : ""} style={{ height: "11px" }} />
      </span>
      <span className="dict-lv-text">{info.label}</span>
    </span>
  );
}
