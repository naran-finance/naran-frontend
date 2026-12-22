import { useState } from "react";
import type { StudioSimulateRequest } from "../../api/client";
import Segmented from "../ui/Segmented";
import { toPython } from "./config";

type Format = "json" | "python";
const FORMATS: { value: Format; label: string }[] = [{ value: "json", label: "JSON" }, { value: "python", label: "Python" }];

/** 계산한 설정을 파일이나 코드로 가져간다. */
export default function ExportBox({ setup, onDone }: { setup: StudioSimulateRequest; onDone: (message: string) => void }) {
  const [format, setFormat] = useState<Format>("json");
  const text = format === "json" ? JSON.stringify(setup, null, 2) : toPython(setup);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      onDone("설정을 복사했어요.");
    } catch {
      onDone("브라우저가 복사를 막았어요. 아래 글자를 직접 골라 복사해 주세요.");
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([text], { type: format === "json" ? "application/json" : "text/x-python" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `naran-strategy-${setup.symbol}.${format === "json" ? "json" : "py"}`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <details className="fold">
      <summary>설정을 JSON이나 Python으로 내보내기</summary>
      <div>
        <div className="bt-acts">
          <Segmented label="내보낼 형식" options={FORMATS} value={format} onChange={setFormat} />
          <button type="button" className="btn btn-secondary btn-small" onClick={() => void copy()}>복사하기</button>
          <button type="button" className="btn btn-secondary btn-small" onClick={download}>파일로 받기</button>
        </div>
        <pre className="bt-code" tabIndex={0} aria-label="내보낼 설정">{text}</pre>
      </div>
    </details>
  );
}
