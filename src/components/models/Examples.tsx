export interface Example { text: string; hint?: string }

/** 누르면 입력칸을 채우고 바로 결과를 보여 주는 예시 문장 */
export default function Examples({ items, disabled, onPick }: { items: Example[]; disabled: boolean; onPick: (text: string) => void }) {
  return (
    <div className="ml-examples">
      <p>예시를 누르면 바로 해 볼 수 있어요.</p>
      <ul>
        {items.map(({ text, hint }) => (
          <li key={text}>
            <button type="button" disabled={disabled} onClick={() => onPick(text)}>{text}{hint && <small>{hint}</small>}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
