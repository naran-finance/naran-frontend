import { useState } from "react";
import { oauthApi, type OAuthIdentities, type OAuthProviderItem } from "../../api/oauth";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import ProviderMark from "../auth/ProviderMark";
import Notice from "../ui/Notice";

interface Props {
  providers: OAuthProviderItem[];
  identities: OAuthIdentities;
  onChanged: () => void;
}

/** 간편 로그인 연결. 이메일이 같아도 저절로 연결하지 않고, 여기서 직접 연결할 때만 연결된다. */
export default function LinkedAccounts({ providers, identities, onChanged }: Props) {
  const { user } = useAuth();
  const { busy, error, run } = useAction();
  const [done, setDone] = useState<string | null>(null);

  const linkedAt = new Map(identities.items.map(item => [item.provider, item.linkedAt]));
  // 운영진은 비밀번호와 2단계 인증으로만 로그인한다. 서버도 연결을 거절한다.
  const isStaff = user?.role !== "USER";
  // 연결하거나 끊어도 줄의 자리가 바뀌지 않게 제공자 순서를 그대로 쓴다.
  const rows = [
    ...providers.filter(provider => linkedAt.has(provider.id) || (provider.status === "AVAILABLE" && !isStaff)),
    ...identities.items.filter(item => !providers.some(provider => provider.id === item.provider)).map(item => ({ id: item.provider, label: item.label })),
  ];
  if (rows.length === 0) return null;
  const isLastMethod = !identities.hasPassword && identities.items.length === 1;

  const unlink = (id: string, label: string) => {
    setDone(null);
    void run(async () => {
      await oauthApi.unlink(id);
      // 카카오는 서버가 카카오 쪽 연결까지 끊지만, 나머지는 끊는 주소가 없어 본인이 지워야 한다.
      setDone(id === "kakao" ? `${label} 연결을 끊었어요.` : `${label} 연결을 끊었어요. ${label} 계정의 설정에서도 나란을 지워야 완전히 끊겨요.`);
      onChanged();
    });
  };

  return (
    <section className="set-row" aria-busy={busy}>
      <h3>간편 로그인</h3>
      <div className="set-body">
        <ul className="set-links">
          {rows.map(({ id, label }) => {
            const since = linkedAt.get(id);
            return (
              <li key={id}>
                <ProviderMark id={id} />
                <div>
                  <strong>{label}</strong>
                  <span>{since ? `${new Date(since).toLocaleDateString("ko-KR")}에 연결했어요` : "연결하지 않음"}</span>
                </div>
                {since ? (
                  <button type="button" className="btn btn-secondary btn-small" disabled={busy || isLastMethod} aria-label={`${label} 연결 끊기`} onClick={() => unlink(id, label)}>연결 끊기</button>
                ) : (
                  <button type="button" className="btn btn-secondary btn-small" disabled={busy} aria-label={`${label} 연결하기`} onClick={() => void run(() => oauthApi.link(id))}>연결하기</button>
                )}
              </li>
            );
          })}
        </ul>
        {done && <Notice tone="good">{done}</Notice>}
        {isLastMethod && <Notice>로그인할 방법이 이것뿐이라 끊을 수 없어요. {user?.email ? "비밀번호를 만들거나 다른" : "다른"} 간편 로그인을 먼저 연결해 주세요.</Notice>}
        {error && <Notice tone="danger">{error}</Notice>}
        <p className="set-hint">회원 번호와 별명, 동의한 경우 이메일만 받아요.</p>
      </div>
    </section>
  );
}
