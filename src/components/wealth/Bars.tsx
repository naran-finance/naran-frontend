/** 이름, 막대, 값이 한 줄인 비중 목록. 막대는 전체를 100%로 본 길이다. */
export default function Bars({ label, items }: { label: string; items: { key: string; name: string; value: string; percent: number }[] }) {
  return (
    <ul className="we-bars" aria-label={label}>
      {items.map(item => (
        <li key={item.key}>
          <span>{item.name}</span>
          <div className="bar-track" aria-hidden="true"><i style={{ width: `${item.percent}%` }} /></div>
          <span className="we-bar-value">{item.value}</span>
        </li>
      ))}
    </ul>
  );
}
