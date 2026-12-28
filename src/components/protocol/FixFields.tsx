import type { FixField } from "../../api/protocol";

/** 전문의 필드를 온 차례대로 풀이한 표 */
export default function FixFields({ fields, caption }: { fields: FixField[]; caption: string }) {
  return (
    <div className="table-wrap pt-fields" tabIndex={0} role="region" aria-label={caption}>
      <table className="table">
        <caption className="sr-only">{caption}</caption>
        <thead><tr><th scope="col">태그</th><th scope="col">이름</th><th scope="col">값</th></tr></thead>
        <tbody>
          {fields.map((field, index) => (
            <tr key={index}>
              <td className="pt-tag">{field.tag}</td>
              <th scope="row">{field.meaning ?? "풀이에 없는 태그"}{field.name && <small>{field.name}</small>}</th>
              <td><code>{field.value}</code>{field.valueMeaning && <small>{field.valueMeaning}</small>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
