import type { CSSProperties } from "react";
import type { Scene } from "../../lib/figures/types.ts";

/** 낱알 칸. 알 하나가 같은 크기의 몫이라 비율이 넓이로 보인다. 묶음은 색과 무늬(찬 알, 빈 알)를 함께 달리한다. */
export default function DotsFigure({ scene, width }: { scene: Scene; width: number }) {
  if (scene.kind !== "dots") return null;
  const gap = 4;
  const size = Math.max(8, Math.min(20, Math.floor((width - gap * (scene.cols - 1)) / scene.cols)));
  const dots = scene.groups.flatMap((group, groupIndex) => Array.from({ length: Math.max(0, Math.round(group.count)) }, () => ({ tone: group.tone, groupIndex })));
  return (
    <div className="fo">
      <div className="fo-grid" style={{ gridTemplateColumns: `repeat(${scene.cols}, ${size}px)`, gap } as CSSProperties}>
        {dots.map((dot, index) => <i key={index} className="fo-dot fg-m" data-tone={dot.tone} data-group={dot.groupIndex % 3} style={{ width: size, height: size, ["--i" as string]: index % scene.cols }} />)}
      </div>
      <ul className="fg-keys">
        {scene.groups.map((group, index) => (
          <li key={group.name}><i className="fo-dot is-key" data-tone={group.tone} data-group={index % 3} />{group.name}{group.value ? ` ${group.value}` : ""}</li>
        ))}
      </ul>
      <p className="fd-note">{scene.unit}</p>
    </div>
  );
}
