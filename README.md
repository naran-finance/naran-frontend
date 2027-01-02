# omf-frontend

금융 학습 서비스 나란(naran)의 화면입니다. React 19, TypeScript, Vite를 씁니다.

- 화면을 만들거나 고칠 때: [화면을 만드는 규칙](docs/ui-guide.md)
- 어떤 화면이 있는지: omf-docs의 [화면 지도](https://github.com/naran-finance/naran-docs/blob/main/product/screens.md)
- 2026년 10월 디자인 작업의 기록: [프런트 고도화 문서](docs/frontend-upgrade.md)

## 개발

Node.js는 `.nvmrc` 기준입니다. API는 `omf-backend` 저장소에서 따로 실행합니다.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

기본 API는 `http://localhost:8080/api`, 화면은 `http://localhost:5173`입니다. 다른 API를 사용할 때 `.env.local`의 `VITE_API_BASE_URL`을 변경합니다. 배포처럼 같은 origin의 `/api`로 부르려면 `API_PROXY_TARGET=http://localhost:8080 VITE_API_BASE_URL=/api npm run dev`로 띄웁니다(개발 서버와 `vite preview`가 `/api`를 백엔드로 넘깁니다). omf-e2e가 이 방식을 씁니다. 인증은 Spring API의 DB 해시 세션을 사용하며, 진단 이력·학습 기록도 API로 조회합니다. 세션 값은 스크립트가 읽을 수 없는 HttpOnly 쿠키로만 오가고, 브라우저 저장소에는 넣지 않습니다.

```powershell
npm run lint
npm run build
```

메신저 미리 보기에 나오는 공유 그림(`public/images/share.png`)은 `scripts/share-image.html`을 찍은 것입니다. 문구나 색을 바꾸면 `node scripts/share-image.mjs <omf-e2e 폴더>`로 다시 만듭니다.

## 배포

배포는 사람이 GitHub Actions의 **Deploy frontend**를 `main`에서 실행하고 대상(`ec2`/`aws`/`gcp`)을 고릅니다(장기 키 없이 OIDC). 지금 쓰는 대상은 `ec2`입니다. 모든 대상이 같은 origin의 `/api`를 쓰므로 `VITE_API_BASE_URL=/api`로 빌드합니다.

| 대상 | 호스팅 | `/api` | 저장소 변수 |
|---|---|---|---|
| E (AWS 서버 한 대) | 서버의 Caddy(설정은 naran-infra `terraform/aws-single/server/Caddyfile`) | Caddy → 같은 서버의 앱 | `AWS_DEPLOY_FRONTEND_ROLE_ARN`, `AWS_BUCKET`, `AWS_INSTANCE_ID` |
| A (GCP) | Firebase Hosting, 설정은 `firebase.json`(rewrite·SPA 폴백·보안 헤더·캐시) | rewrite → Cloud Run `naran-backend` | `GCP_WIF_PROVIDER`, `GCP_DEPLOY_FRONTEND_SA`, `GCP_PROJECT_ID` |
| C (AWS) | S3 + CloudFront(보안 헤더는 CloudFront 정책) | CloudFront behavior → ALB | `AWS_DEPLOY_FRONTEND_ROLE_ARN`, `AWS_FRONTEND_BUCKET`, `AWS_CLOUDFRONT_DISTRIBUTION_ID`, `AWS_PAGES_KVS_ARN` |

변수 값은 omf-infra Terraform 출력입니다. `VITE_` 변수는 브라우저 번들에 들어가므로 비밀값을 넣지 않습니다. `netlify.toml`은 채택하지 않은 대안 D의 기록입니다(ADR-020).

**운영 빌드는 빠진 값이 있으면 멈춥니다.** 배포 워크플로는 `SITE_RELEASE=1`로 빌드합니다. 운영자 이름, 문의 메일, 보호책임자 이름과 직책, 시행일(`VITE_LEGAL_EFFECTIVE_DATE`, `YYYY-MM-DD`), `SITE_URL`이 비었거나 약관과 처리방침에 `[대괄호]` 자리가 남았으면 빠진 변수의 이름을 적고 빌드하지 않습니다(`scripts/site-info.mjs`, `src/content/release.ts`). 이메일 가입을 받지 않는 배포(`VITE_EMAIL_SIGNUP=false`)는 메일 업체 값이 없어도 됩니다. 값을 비운 채 내보내려면 워크플로를 실행할 때 **draft**를 고릅니다. 그러면 문서에 자리표시와 초안 안내가 보입니다.

**시행일이 곧 약관과 처리방침의 버전입니다.** 빌드는 끝에 `dist/site-info.txt`를 씁니다(문서 버전 둘, 이메일 가입을 받는지). 대상 E의 서버는 화면을 바꿀 때 이 파일을 읽어 앱에 같은 버전을 넘기고, 이메일 가입 설정이 서버와 다르면 화면을 바꾸지 않습니다. 시행일을 넣지 않은 빌드의 버전은 초안(`draft-…`)입니다.

## 경계

- 이 저장소는 화면·상호작용·API 호출·프런트 빌드 설정을 소유합니다.
- DB 접근과 업무 규칙은 `omf-backend`, 배포 운영은 `omf-infra`, 요구사항과 계약은 `omf-docs`가 소유합니다.

함께 쓰는 저장소: [omf-backend](https://github.com/naran-finance/naran-backend), [omf-infra](https://github.com/naran-finance/naran-infra), [omf-docs](https://github.com/naran-finance/naran-docs), [omf-e2e](https://github.com/naran-finance/naran-e2e).
