import { useMemo } from "react";
import { qrGrid } from "../../lib/qr";

/** 카메라가 읽어야 하므로 화면 테마와 상관없이 흰 바탕에 검은 칸으로 그린다. 둘레에 네 칸을 비운다. */
export default function QrCode({ text, label }: { text: string; label: string }) {
  const { size, path } = useMemo(() => {
    const grid = qrGrid(text);
    return {
      size: grid.length + 8,
      path: grid.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + 4} ${y + 4}h1v1h-1z` : ""))).join(""),
    };
  }, [text]);
  return (
    <svg className="qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}
