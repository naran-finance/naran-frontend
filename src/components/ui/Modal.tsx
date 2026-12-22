import { useEffect, useRef, type ReactNode } from "react";

/**
 * 하던 일을 잠깐 멈추고 묻는 창. 그려지면 열리고, 부모가 지우면 닫힌다. Esc를 누르면 onClose만 부른다.
 * close 이벤트에 onClose를 걸면 개발 모드의 이중 실행 때 열리자마자 닫힌다.
 */
export default function Modal({ labelledBy, className, onClose, children }: {
  /** 제목 요소의 id */
  labelledBy: string;
  className?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog ref={dialog} className={className ? `modal ${className}` : "modal"} aria-labelledby={labelledBy} onCancel={event => { event.preventDefault(); onClose(); }}>
      {children}
    </dialog>
  );
}
