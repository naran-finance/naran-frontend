import Notice from "./ui/Notice";

/** 불러오지 못했을 때. 다시 해 볼 수 있으면 단추를 붙인다. */
export default function LoadError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Notice tone="danger" action={onRetry && <button type="button" className="btn btn-secondary btn-small" onClick={onRetry}>다시 시도</button>}>
      {message}
    </Notice>
  );
}
