import type { CertTable } from "../../../api/certNotes";
import References from "../References";
import KeyText from "./KeyText";

/** 헷갈리는 것을 나란히 놓은 표. 좁은 화면에서는 옆으로 밀지 않게 줄 하나가 카드 하나로 바뀐다(cert-notes.css). */
export default function NoteTable({ table }: { table: CertTable }) {
  // 화면에 따라 표가 상자로 바뀌면 브라우저가 표로 읽어 주지 않아서 역할을 직접 적는다.
  return (
    <div className="cn-table-box">
      <h3>{table.title}</h3>
      <table className="cn-table" role="table" aria-label={table.title}>
        <thead role="rowgroup">
          <tr role="row">{table.head.map((cell, index) => <th key={index} scope="col" role="columnheader">{cell}</th>)}</tr>
        </thead>
        <tbody role="rowgroup">
          {table.rows.map((row, at) => (
            <tr key={at} role="row">
              {row.map((cell, index) => index === 0
                ? <th key={index} scope="row" role="rowheader"><KeyText text={cell} /></th>
                : <td key={index} role="cell" data-label={table.head[index]}><div><KeyText text={cell} /></div></td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <References items={table.basis} />
    </div>
  );
}
