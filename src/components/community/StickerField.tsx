import { useState } from "react";
import { DoranEmoticon, DoranStickerPicker, getDoranEmoticonMeta, type DoranEmoticonCode } from "../DoranEmoticon";

/** 스티커 하나를 골라 붙이는 칸. 고른 스티커를 다시 누르면 빠진다. */
export default function StickerField({ value, onChange }: { value: DoranEmoticonCode | null; onChange: (code: DoranEmoticonCode | null) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-secondary btn-small" aria-expanded={open} onClick={() => setOpen(before => !before)}>
        {value ? <><DoranEmoticon code={value} size={22} />{getDoranEmoticonMeta(value)?.label}</> : "스티커"}
      </button>
      {value && <button type="button" className="cm-quiet" onClick={() => onChange(null)}>스티커 빼기</button>}
      {open && <DoranStickerPicker selected={value} onSelect={code => { onChange(code); setOpen(false); }} />}
    </>
  );
}
