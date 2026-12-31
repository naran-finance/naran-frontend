// 빌드가 끝난 dist에 검색 엔진이 읽을 정적 HTML과 sitemap.xml을 만든다. `npm run build`의 마지막 단계다.
//
//   node scripts/prerender.mjs [dist 폴더]
//
// 환경 변수
//   PRERENDER_API       공개 API 주소(예: https://<사이트>/api). 용어, 개념, 과정을 여기서 읽는다.
//   PRERENDER_FIXTURES  응답 JSON이 든 폴더(guest/GET/<경로>.json). 둘 다 있으면 이 폴더를 쓴다.
//   SITE_URL            사이트 주소(예: https://<사이트>). 있어야 대표 주소(canonical)와 sitemap.xml을 만든다.
//   PRERENDER_DIST      dist 폴더(기본 dist). 인자로 줘도 된다.
//   PRERENDER_STRICT    1이면 만들지 못한 것이 있을 때 실패로 끝낸다(기본은 알리고 넘어간다).
//
// 응답을 읽을 곳이 없거나 닿지 않으면 응답 없이 만들 수 있는 화면(계산기, 가이드, 소개, 약관 등)만 만들고, 한 줄로 알린 뒤 성공으로 끝난다.
// 무엇을 만들지는 src/lib/prerender/가 정하고, 이 파일은 읽고 쓰는 일만 한다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.resolve(root, process.argv[2] || process.env.PRERENDER_DIST || "dist");
const say = message => console.log(`[prerender] ${message}`);

/** 잠든 서버가 깨어나는 데 10~20초가 걸릴 수 있어 넉넉히 기다리고, 연결 실패와 일시적인 오류는 두 번 더 해 본다. */
async function fetchJson(base, apiPath) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt > 0) await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
    try {
      const response = await fetch(base + apiPath, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(30_000) });
      if (response.ok) return await response.json();
      if (![429, 500, 502, 503, 504].includes(response.status)) return null;
    } catch {
      // 연결 실패나 시간 초과. 다시 해 본다.
    }
  }
  return null;
}

/** 다 만들었으면 "done", 일부만 만들었거나 못 만들었으면 "partial", 만들 까닭이 없었으면 "skipped" */
async function main() {
  // src의 .ts를 바로 읽는다(.nvmrc의 Node가 타입을 떼고 읽는다). 그러지 못하는 Node에서는 아래 catch가 알리고 넘어간다.
  const { SHARE_IMAGE, siteOrigin } = await import("../src/lib/pageMeta.ts");
  const { chooseSource, fixtureBody, fixtureFile, prerender } = await import("../src/lib/prerender/run.ts");

  const source = chooseSource(process.env);
  const templateFile = path.join(dist, "index.html");
  if (!fs.existsSync(templateFile)) {
    say(`${templateFile}이 없어 정적 HTML을 만들지 않았어요. 먼저 빌드해 주세요.`);
    return "partial";
  }
  const site = siteOrigin(process.env.SITE_URL);
  if (process.env.SITE_URL && !site) say("SITE_URL이 http(s) 주소가 아니라서 쓰지 않았어요.");
  const robotsFile = path.join(dist, "robots.txt");

  const readFixture = apiPath => {
    const base = path.resolve(source.dir);
    const file = path.resolve(base, fixtureFile(apiPath));
    return file.startsWith(base + path.sep) && fs.existsSync(file) ? fixtureBody(fs.readFileSync(file, "utf8")) : null;
  };
  const output = await prerender({
    template: fs.readFileSync(templateFile, "utf8"),
    // 읽을 곳이 없으면 모든 응답이 없는 것으로 본다. 그러면 응답 없이 만드는 화면만 나온다.
    load: source.kind === "none" ? async () => null : source.kind === "fixtures" ? async apiPath => readFixture(apiPath) : apiPath => fetchJson(source.base, apiPath),
    site,
    image: fs.existsSync(path.join(dist, SHARE_IMAGE.path)) ? SHARE_IMAGE.path : null,
    robots: fs.existsSync(robotsFile) ? fs.readFileSync(robotsFile, "utf8") : null,
  });
  for (const file of output.files) {
    const target = path.resolve(dist, file.path);
    if (!target.startsWith(dist + path.sep)) throw new Error(`dist 밖에는 쓰지 않아요: ${file.path}`);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, file.content);
  }
  const under = prefix => output.routes.filter(route => route.startsWith(prefix)).length;
  if (output.stopped) {
    // 응답으로 만드는 화면은 못 만들었다. 틀까지 읽지 못했으면 아무 파일도 쓰지 않은 것이다.
    // routes에는 틀(/)도 들어 있어 하나를 뺀다.
    const made = output.routes.length > 0 ? `계산기, 가이드, 소개, 약관처럼 응답 없이 만드는 화면 ${output.routes.length - 1}개만 정적 HTML로 만들었어요` : "정적 HTML을 만들지 않았어요";
    if (source.kind === "none" && output.routes.length > 0) {
      say(`PRERENDER_API와 PRERENDER_FIXTURES가 없어 ${made}.`);
      if (site) say(`sitemap.xml에 주소 ${output.routes.length}개를 적었어요(${site}).`);
      return "skipped";
    }
    say(`${output.stopped}. ${made}${source.kind === "none" ? "" : `(${source.kind === "api" ? source.base : source.dir})`}.`);
    return "partial";
  }
  say(`정적 HTML ${output.routes.length}개를 만들었어요(용어 ${under("/glossary/")}, 개념 ${under("/learn/")}, 과정 ${under("/courses/")}, 가이드 ${under("/guide/")}, 계산기 ${under("/tools")}).`);
  say(site ? `sitemap.xml에 주소 ${output.routes.length}개를 적었어요(${site}).` : "SITE_URL이 없어 대표 주소와 sitemap.xml은 만들지 않았어요.");
  if (output.skipped.length > 0) {
    say(`만들지 못한 것 ${output.skipped.length}개: ${output.skipped.slice(0, 8).map(item => `${item.what}(${item.why})`).join(", ")}${output.skipped.length > 8 ? " 등" : ""}`);
  }
  return output.skipped.length === 0 ? "done" : "partial";
}

let result = "partial";
try {
  result = await main();
} catch (error) {
  say(`정적 HTML을 만들다가 멈췄어요: ${error instanceof Error ? error.message : String(error)}`);
}
// 기본은 빌드를 막지 않는다. PRERENDER_STRICT=1을 켰을 때만, 만들려다 다 만들지 못하면 실패로 끝낸다.
if (result === "partial" && process.env.PRERENDER_STRICT === "1") process.exitCode = 1;
