// 메신저와 검색 결과의 미리 보기에 나오는 공유 그림을 다시 만든다. 서버도 인터넷도 필요 없다.
//
//   node scripts/share-image.mjs [omf-e2e 폴더]
//
// share-image.html을 머리 없는 Chrome으로 열어 public/images/share.png로 찍는다.
// 브라우저를 다루는 도구(@playwright/test)는 이 저장소에 없어서 omf-e2e에 설치된 것을 빌려 쓴다(기본 ../omf-e2e).
// 문구나 색, 도란을 바꾸면 다시 찍고, 원본과 가로 300px로 줄인 그림을 직접 열어 본다.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { HOME_TITLE, SHARE_IMAGE } from "../src/lib/pageMeta.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tools = path.resolve(process.argv[2] ?? path.join(root, "../omf-e2e"));
const { chromium } = createRequire(path.join(tools, "package.json"))("@playwright/test");
const out = path.join(root, "public", SHARE_IMAGE.path);

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-lcd-text"] });
const page = await browser.newPage({ viewport: { width: SHARE_IMAGE.width, height: SHARE_IMAGE.height }, deviceScaleFactor: 1, colorScheme: "light" });
await page.goto(pathToFileURL(path.join(root, "scripts/share-image.html")).href);
const words = await page.evaluate(() => `${document.querySelector("#name").textContent}, ${document.querySelector("#line").textContent}`);
if (words !== HOME_TITLE) throw new Error(`그림의 문구(${words})가 홈의 제목(${HOME_TITLE})과 달라요.`);
await page.screenshot({ path: out });
console.log(`${out} ${Math.round(fs.statSync(out).size / 1024)}KB`);
// 브라우저가 닫히지 않고 멈추는 일이 있어 5초만 기다린다.
await Promise.race([browser.close(), new Promise(resolve => setTimeout(resolve, 5000))]);
process.exit(0);
