import Icon from "../Icon";

/** 간편 로그인 제공자의 표식. 모양과 색은 각 회사의 로그인 단추 안내를 따르고, 바탕색은 auth.css가 넣는다. */
export default function ProviderMark({ id }: { id: string }) {
  const box = { className: "provider-mark", "data-provider": id, width: 20, height: 20, "aria-hidden": true };
  if (id === "kakao") {
    return (
      <svg {...box} viewBox="0 0 20 20" fill="#000">
        <path d="M10 3C5.8 3 2.5 5.6 2.5 8.8c0 2.1 1.4 3.9 3.5 4.9l-.9 3.1c-.1.3.2.5.5.4l3.6-2.4c.3 0 .5.1.8.1 4.2 0 7.5-2.6 7.5-5.9S14.2 3 10 3Z" />
      </svg>
    );
  }
  if (id === "naver") {
    return (
      <svg {...box} viewBox="0 0 20 20" fill="#fff">
        <path d="M12.2 10.6 7.6 4H4v12h3.8V9.4l4.6 6.6H16V4h-3.8z" />
      </svg>
    );
  }
  if (id === "google") {
    return (
      <svg {...box} viewBox="0 0 48 48">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
    );
  }
  return <Icon name="user" size={20} />;
}
