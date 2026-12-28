// AWS 배포에서 S3에 올린 다음 부른다. 빌드에서 HTML을 만든 주소를 CloudFront KeyValueStore에 적는다.
//
//   PAGES_KVS_ARN=<naran-infra terraform 출력 pages_kvs_arn> node scripts/cloudfront-pages.mjs [dist 폴더]
//
// 적지 않은 주소는 앱의 틀(index.html)로 나가 화면은 열리지만, 검색 엔진에는 빈 화면이 보인다.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pageKeys, planBatches } from "../src/lib/prerender/cloudfrontPages.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.resolve(root, process.argv[2] || "dist");
const store = process.env.PAGES_KVS_ARN?.trim();

function aws(command, ...args) {
  const run = spawnSync("aws", ["cloudfront-keyvaluestore", command, "--kvs-arn", store, "--output", "json", ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (run.error) throw run.error;
  if (run.status !== 0) throw new Error(`aws cloudfront-keyvaluestore ${command} 실패: ${run.stderr.trim()}`);
  return JSON.parse(run.stdout || "{}");
}

if (!store) throw new Error("PAGES_KVS_ARN이 없다. 저장소 변수 AWS_PAGES_KVS_ARN에 terraform 출력 pages_kvs_arn을 넣는다.");
if (!fs.existsSync(path.join(dist, "index.html"))) throw new Error(`${dist}에 빌드 결과가 없다.`);

const wanted = pageKeys(fs.readdirSync(dist, { recursive: true }));
const batches = planBatches(wanted, (aws("list-keys").Items ?? []).map(item => item.Key));
const folder = fs.mkdtempSync(path.join(os.tmpdir(), "pages-"));
try {
  for (const [index, batch] of batches.entries()) {
    const file = path.join(folder, `${index}.json`);
    fs.writeFileSync(file, JSON.stringify(batch));
    // 앞의 변경이 ETag를 바꾸므로 매번 다시 읽는다.
    aws("update-keys", "--if-match", aws("describe-key-value-store").ETag, "--cli-input-json", `file://${file}`);
  }
} finally {
  fs.rmSync(folder, { recursive: true, force: true });
}
const count = kind => batches.reduce((sum, batch) => sum + batch[kind].length, 0);
console.log(`[pages] 정적 HTML 주소 ${wanted.length}개. 더한 것 ${count("Puts")}, 뺀 것 ${count("Deletes")}.`);
