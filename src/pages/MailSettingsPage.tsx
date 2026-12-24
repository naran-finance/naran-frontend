import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../api/client";
import { mailLinkApi, type MailLink } from "../api/mailLinks";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import NarrowPage from "../components/auth/NarrowPage";
import Notice from "../components/ui/Notice";
import Segmented from "../components/ui/Segmented";
import { useAction } from "../hooks/useAction";
import { useLinkToken } from "../lib/linkToken";
import { FREQUENCIES, scheduleLabel, type MailFrequency } from "../lib/mailFrequency";

const NAMES: Record<MailLink["kind"], string> = { STUDY_REMINDER: "학습 알림 메일", WEEKLY_REPORT: "주간 리포트 메일" };

/**
 * 메일의 "로그인 없이 끄기" 링크로 들어온 화면. 열기만 해서는 아무것도 바뀌지 않는다. 메일 검사기가 링크를 미리 열어 볼 수 있어서다.
 * 새로고침해도 이어지게 주소의 값은 지우지 않는다. 이 값으로는 이 알림을 끄고 되돌리는 일만 할 수 있다.
 */
export default function MailSettingsPage() {
  const { token } = useLinkToken();
  return token ? <MailSettings key={token} token={token} /> : <BadLink />;
}

function BadLink() {
  return (
    <NarrowPage title="메일의 링크를 다시 열어 주세요">
      <section className="panel narrow-card">
        <p role="alert">주소가 중간에 잘렸거나 쓸 수 없는 링크예요. 메일 맨 아래의 "로그인 없이 이 메일 끄기"를 눌러 주세요. 로그인하면 계정 설정에서도 끌 수 있어요.</p>
        <div className="narrow-actions"><Link className="btn btn-primary" to="/settings#more">계정 설정에서 끄기</Link></div>
      </section>
    </NarrowPage>
  );
}

function MailSettings({ token }: { token: string }) {
  const [link, setLink] = useState<MailLink | null>(null);
  const [problem, setProblem] = useState<"bad" | "network" | null>(null);
  const [round, setRound] = useState(0);
  const [saved, setSaved] = useState<string | null>(null);
  const { busy, error, run } = useAction();

  useEffect(() => {
    let alive = true;
    mailLinkApi.read(token).then(
      found => { if (alive) { setLink(found); setProblem(null); } },
      (e: unknown) => { if (alive) setProblem(e instanceof ApiError && e.status === 404 ? "bad" : "network"); },
    );
    return () => { alive = false; };
  }, [token, round]);

  if (problem === "bad") return <BadLink />;
  if (problem === "network") {
    return <NarrowPage title="알림 메일 설정"><LoadError message="지금 설정을 불러오지 못했어요." onRetry={() => { setProblem(null); setRound(value => value + 1); }} /></NarrowPage>;
  }
  if (!link) return <NarrowPage title="알림 메일 설정"><PageSkeleton rows={2} label="지금 설정을 불러오는 중이에요" /></NarrowPage>;

  const name = NAMES[link.kind];
  const change = (on: boolean, message: string | null, frequency?: MailFrequency) => {
    setSaved(null);
    void run(async () => {
      setLink(await mailLinkApi.change(token, on, frequency));
      setSaved(message);
    });
  };

  if (!link.on) {
    return (
      <NarrowPage title={`${name}을 껐어요`} lead="이제 이 메일은 보내지 않아요. 학습 기록은 그대로 있어요.">
        <section className="panel narrow-card" aria-busy={busy}>
          {link.resumable
            ? <p role="status">마음이 바뀌면 여기서 바로 되돌릴 수 있어요. 비밀번호 찾기처럼 꼭 필요한 메일은 계속 보내 드려요.</p>
            : <p role="status">이미 꺼져 있어요. 다시 받으려면 로그인한 뒤 계정 설정에서 켜 주세요.</p>}
          {error && <Notice tone="danger">{error}</Notice>}
          <div className="narrow-actions">
            {link.resumable
              ? <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => change(true, "다시 켰어요.")}>{busy ? "켜는 중…" : "다시 켜기"}</button>
              : <Link className="btn btn-secondary" to="/settings#more">계정 설정 열기</Link>}
            <Link className="btn btn-primary" to="/">나란으로 가기</Link>
          </div>
        </section>
        {link.resumable && link.frequency && (
          <section className="panel narrow-card mail-less">
            <h2>끄는 대신 덜 자주 받을 수도 있어요</h2>
            <div className="narrow-actions">
              {FREQUENCIES.filter(item => item.value !== "DAILY").map(item => (
                <button key={item.value} type="button" className="btn btn-secondary" disabled={busy}
                  onClick={() => change(true, `${item.days}에만 보낼게요.`, item.value)}>{item.label}만 받기</button>
              ))}
            </div>
          </section>
        )}
      </NarrowPage>
    );
  }

  return (
    <NarrowPage title={`${name}을 끌까요?`} lead={`지금은 ${scheduleLabel(link.frequency, link.hour)}에 받고 있어요.`}>
      <section className="panel narrow-card" aria-busy={busy}>
        {saved && <Notice tone="good">{saved}</Notice>}
        {link.frequency && (
          <div className="mail-frequency">
            <p id="mail-frequency">얼마나 자주 받을까요?</p>
            <Segmented label="받는 간격" options={FREQUENCIES} value={link.frequency} disabled={busy}
              onChange={frequency => change(true, `${FREQUENCIES.find(item => item.value === frequency)?.days}에 보낼게요.`, frequency)} />
          </div>
        )}
        {error && <Notice tone="danger">{error}</Notice>}
        <div className="narrow-actions">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => change(false, null)}>{busy ? "바꾸는 중…" : "이 메일 끄기"}</button>
          <Link className="btn btn-secondary" to="/">그대로 받기</Link>
        </div>
      </section>
    </NarrowPage>
  );
}
