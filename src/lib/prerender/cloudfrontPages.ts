/**
 * AWS로 배포할 때, 빌드에서 HTML을 만든 주소를 CloudFront 함수에 알린다.
 * 함수는 S3에 파일이 있는지 볼 수 없어 CloudFront KeyValueStore에 적힌 주소만 그 파일로 보낸다(naran-infra spa-rewrite.js).
 * 여기서는 무엇을 넣고 뺄지만 정한다. AWS를 부르는 일은 scripts/cloudfront-pages.mjs가 한다.
 */

/** 한 번에 바꿀 수 있는 키의 수(CloudFront KeyValueStore 한도) */
export const BATCH = 50;

export interface Batch {
  Puts: { Key: string; Value: string }[];
  Deletes: { Key: string }[];
}

/** dist 아래 파일 경로에서 화면 주소를 뽑는다. 맨 위 index.html은 앱의 틀이라 뺀다. 브라우저가 보내는 꼴로 적는다. */
export function pageKeys(files: string[]): string[] {
  return files
    .map(file => file.replaceAll("\\", "/"))
    .filter(file => file.endsWith("/index.html"))
    .map(file => encodeURI(`/${file.slice(0, -"/index.html".length)}`))
    .sort();
}

/** 지금 적힌 주소를 만든 주소와 같게 하는 데 필요한 변경. 바꿀 것이 없으면 빈 배열이다. */
export function planBatches(wanted: string[], current: string[]): Batch[] {
  const have = new Set(current);
  const want = new Set(wanted);
  const changes = [
    ...[...want].filter(key => !have.has(key)).map(key => ({ put: true, key })),
    ...[...have].filter(key => !want.has(key)).map(key => ({ put: false, key })),
  ];
  const batches: Batch[] = [];
  for (let at = 0; at < changes.length; at += BATCH) {
    const part = changes.slice(at, at + BATCH);
    batches.push({
      Puts: part.filter(change => change.put).map(change => ({ Key: change.key, Value: "1" })),
      Deletes: part.filter(change => !change.put).map(change => ({ Key: change.key })),
    });
  }
  return batches;
}
