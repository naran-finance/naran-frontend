/** 0에서 1 사이 값을 길이로 비교한다. 눈여겨볼 한 줄만 진하게 칠하고 값은 늘 숫자로 적는다. */
export default function ShareBars({ label, items }: { label: string; items: { name: string; value: number; main?: boolean }[] }) {
  return (
    <ul className="ml-bars" aria-label={label}>
      {items.map(({ name, value, main }) => (
        <li key={name} className={main ? "is-main" : undefined}>
          <span>{name}</span>
          <div className="bar-track" aria-hidden="true"><i style={{ width: `${value * 100}%` }} /></div>
          <strong>{Math.round(value * 100)}%</strong>
        </li>
      ))}
    </ul>
  );
}
