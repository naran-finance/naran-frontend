// 운영 빌드에 빠진 값이 없는지 보고, 빌드가 끝난 dist에 site-info.txt를 싣는다. `npm run build`가 앞뒤로 한 번씩 부른다.
//
//   node scripts/site-info.mjs check        운영 빌드인데 빠진 값이 있으면 실패로 끝낸다(빌드하기 전)
//   node scripts/site-info.mjs [dist 폴더]   site-info.txt를 쓴다(빌드한 뒤)
//
// 환경 변수
//   SITE_RELEASE  1이면 운영 빌드다. 운영자 정보, 시행일, SITE_URL이 비었거나 문서에 [대괄호] 자리가 남았으면 멈춘다.
//                 배포 워크플로는 초안으로 내보낸다고 고르지 않으면 1을 준다. 주지 않으면 보지 않는다.
//
// site-info.txt는 서버가 화면을 바꿀 때 읽는다. 없는 빌드는 서버가 받지 않는다.
// 무엇을 적고 무엇이 빠졌는지는 src/content/release.ts가 정한다. 값은 찍지 않고 변수 이름만 찍는다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const say = message => console.log(`[site-info] ${message}`);
// src의 .ts를 바로 읽는다(.nvmrc의 Node가 타입을 떼고 읽는다).
const legal = await import("../src/content/legal.ts");
const { releaseProblems, siteInfo } = await import("../src/content/release.ts");

if (process.argv[2] === "check") {
  const problems = process.env.SITE_RELEASE === "1" ? releaseProblems(process.env, legal) : [];
  if (problems.length > 0) {
    say("운영 빌드에 빠진 것이 있어 멈춰요. 저장소 변수를 채우거나, 초안으로 내보내려면 배포할 때 draft를 고르세요.");
    for (const problem of problems) say(`- ${problem}`);
    process.exitCode = 1;
  }
} else {
  const dist = path.resolve(root, process.argv[2] || "dist");
  fs.writeFileSync(path.join(dist, "site-info.txt"), siteInfo(process.env, legal));
  say(`site-info.txt를 썼어요(약관 ${legal.TERMS_VERSION}, 처리방침 ${legal.PRIVACY_VERSION}).`);
}
