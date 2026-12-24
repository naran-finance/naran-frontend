import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { track } from "../../lib/usage";
import { defaultShare, shareCard, shareChoices, type ShareItem, type WeeklyReport } from "../../lib/weekly";
import Modal from "../ui/Modal";
import Notice from "../ui/Notice";
import { SHARE_SIZE, drawShareCard, toPng } from "./drawShareCard";

/** 자랑할 그림 한 장. 무엇을 넣을지 고르면 바로 다시 그린다. 맞힌 수와 비율은 넣을 수 없다. */
export default function ShareWeek({ report, onClose }: { report: WeeklyReport; onClose: () => void }) {
  const { user } = useAuth();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [picks, setPicks] = useState<ShareItem[]>(() => defaultShare(report));
  const [notice, setNotice] = useState<string | null>(null);
  const name = user?.name ?? "";
  const card = shareCard(report, picks, name);
  const key = JSON.stringify(card);
  const empty = card.figures.length === 0 && !card.days;

  useEffect(() => {
    let alive = true;
    if (canvas.current) void drawShareCard(canvas.current, JSON.parse(key), () => alive);
    return () => { alive = false; };
  }, [key]);

  const toggle = (item: ShareItem) => setPicks(now => (now.includes(item) ? now.filter(value => value !== item) : [...now, item]));
  const save = async () => {
    const blob = canvas.current && await toPng(canvas.current);
    if (!blob) return setNotice("그림을 만들지 못했어요. 다른 브라우저에서 해 보세요.");
    track("share", { kind: "me" });
    const file = new File([blob], `naran-week-${report.start}.png`, { type: "image/png" });
    if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (reason) {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
      }
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    setNotice("그림을 내려받았어요.");
  };

  return (
    <Modal labelledBy="wk-share-title" className="wk-share" onClose={onClose}>
      <form onSubmit={event => { event.preventDefault(); void save(); }}>
        <h2 id="wk-share-title">한 주를 그림으로</h2>
        <p>넣고 싶은 것만 고르세요. 맞힌 수는 들어가지 않아요.</p>
        <canvas ref={canvas} width={SHARE_SIZE} height={SHARE_SIZE} role="img" aria-label={[card.title, card.week, ...card.figures.map(figure => `${figure.label} ${figure.value}`), ...card.concepts].join(", ")} />
        <fieldset>
          <legend className="field-label">그림에 넣을 것</legend>
          {shareChoices(report).map(item => (
            <label key={item.value} className="check">
              <input type="checkbox" checked={picks.includes(item.value)} onChange={() => toggle(item.value)} />{item.label}
            </label>
          ))}
        </fieldset>
        {notice && <Notice tone="good">{notice}</Notice>}
        <div className="modal-actions">
          <button className="btn btn-primary" type="submit" disabled={empty}>그림 저장하기</button>
          <button className="btn btn-secondary" type="button" onClick={onClose}>닫기</button>
        </div>
      </form>
    </Modal>
  );
}
