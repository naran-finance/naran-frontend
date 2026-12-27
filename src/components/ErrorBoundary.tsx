import { Component, type ErrorInfo, type ReactNode } from "react";
import { reportBoundaryError } from "../lib/clientErrors";

type Props = {
  children: ReactNode;
  /** 화면의 한 조각만 감쌀 때 대신 보여 줄 것. null이면 그 조각만 빠지고 나머지는 그대로 쓴다. */
  fallback?: ReactNode;
};
type State = { failed: boolean };

/**
 * 최상위 오류 경계. 화면을 그리다 예외가 나도 흰 화면 대신 안내와 복구 방법(새로고침, 홈)을 보여 준다.
 * 이용자에게는 오류 메시지나 스택을 보여 주지 않는다. 운영진이 볼 수 있게 서버에 알리고, 개발 중에는 콘솔에도 남긴다.
 * 라우터 상태가 깨졌을 수 있으므로 링크 대신 전체 페이지 이동으로 복구한다.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportBoundaryError(error, info.componentStack);
    if (import.meta.env.DEV) console.error("화면 렌더링 오류", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;
    return (
      <main className="page lost" role="alert">
        <h1>화면을 보여 드리지 못했어요</h1>
        <p>새로고침하면 대부분 다시 볼 수 있어요. 그래도 안 되면 홈에서 다시 시작해 주세요. 입력하던 내용은 저장되지 않았을 수 있어요.</p>
        <div className="btn-row">
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>새로고침</button>
          <a className="btn btn-secondary" href="/">홈으로</a>
        </div>
      </main>
    );
  }
}
