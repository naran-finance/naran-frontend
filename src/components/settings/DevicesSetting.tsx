import { useState } from "react";
import { securityApi, type DeviceItem } from "../../api/security";
import { useAction } from "../../hooks/useAction";
import { whenLabel } from "../../lib/day";
import Notice from "../ui/Notice";
import Tag from "../ui/Tag";

/** 로그인한 기기. 모르는 기기가 있으면 여기서 끊는다. */
export default function DevicesSetting({ devices, hasPassword, onChanged }: { devices: DeviceItem[]; hasPassword: boolean; onChanged: () => void }) {
  const [done, setDone] = useState<string | null>(null);
  const { busy, error, run } = useAction();
  // 지금 쓰는 기기를 맨 위에 둔다.
  const rows = [...devices].sort((a, b) => Number(b.current) - Number(a.current));
  const others = rows.filter(device => !device.current).length;

  const signOut = (action: () => Promise<string>) => {
    setDone(null);
    void run(async () => {
      setDone(await action());
      onChanged();
    });
  };

  return (
    <section className="set-row" aria-busy={busy}>
      <h3>로그인한 기기</h3>
      <div className="set-body">
        <ul className="set-links">
          {rows.map(device => (
            <li key={device.id}>
              <div>
                <strong>{device.device} {device.current && <Tag tone="good">지금 이 기기</Tag>}</strong>
                <span>{device.method} 로그인, 마지막 사용 {whenLabel(device.lastUsedAt)}</span>
              </div>
              {!device.current && (
                <button
                  type="button"
                  className="btn btn-secondary btn-small"
                  disabled={busy}
                  aria-label={`${device.device} 로그아웃`}
                  onClick={() => signOut(async () => {
                    await securityApi.signOutDevice(device.id);
                    return `${device.device}에서 로그아웃했어요.`;
                  })}
                >
                  로그아웃
                </button>
              )}
            </li>
          ))}
        </ul>
        {others > 1 && (
          <div className="set-actions">
            <button
              type="button"
              className="btn btn-secondary btn-small"
              disabled={busy}
              onClick={() => signOut(async () => `다른 기기 ${(await securityApi.signOutOthers()).count}대에서 로그아웃했어요.`)}
            >
              다른 기기 모두 로그아웃
            </button>
          </div>
        )}
        {done && <Notice tone="good">{done}</Notice>}
        {error && <Notice tone="danger">{error}</Notice>}
        <p className="set-hint">모르는 기기가 있으면 로그아웃하고 {hasPassword ? "비밀번호를" : "연결한 간편 로그인 계정의 비밀번호를"} 바꿔 주세요. 기기 종류와 마지막으로 쓴 때만 남기고 접속 주소는 남기지 않아요.</p>
      </div>
    </section>
  );
}
