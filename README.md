# portfolio-site

GitHub Pages(`<아이디>.github.io`)용 개인 포트폴리오 사이트입니다. 화이트 모노크롬 스위스 미니멀리즘 스타일이며, 외부 애니메이션 라이브러리 없이 순수 JS 스프링 물리로 인터랙션을 구현합니다. 의존성 패키지는 없고 Node.js만 있으면 됩니다.

## 실행

```powershell
npm run dev
```

`src/`를 `dist/`로 빌드한 뒤 http://localhost:4173 에서 미리보기를 엽니다. 서버가 켜져 있는 동안 `src/`의 파일이나 `build.mjs`를 저장하면 자동으로 다시 빌드하고, 열려 있는 페이지를 새로고침합니다. 빌드가 실패하면 터미널에 오류만 표시하고 페이지는 새로고침하지 않습니다. 끄려면 Ctrl+C를 누릅니다.

자동 새로고침 스크립트는 미리보기 서버가 응답할 때만 끼워 넣으며, `dist/`와 배포된 사이트에는 들어가지 않습니다. 자동 새로고침 없이 보려면 `npm run preview`를, 빌드만 하려면 `npm run build`를 실행합니다.

## 구조

```text
portfolio-site/
├─ build.mjs                 # 파셜 치환, 빌드 타임 코드 하이라이팅, JS 경량 압축, 용량 검사
├─ serve.mjs                 # 미리보기용 정적 서버
├─ .github/workflows/deploy.yml
└─ src/
   ├─ index.html             # 홈: 소개 → 프로젝트 → 글 → 일하는 방식 → 기술 스택
   ├─ projects/*.html        # 프로젝트 상세
   ├─ writing/template.html  # 글 페이지 예시(자리표시)
   └─ assets/
      ├─ css/site.css        # 디자인 토큰과 전체 스타일
      └─ js/
         ├─ motion.js        # 스프링 엔진 + Dock + 리스트 하이라이트 + 눈금자 목차 + 코드 복사 + Islands 로더
         └─ seg.js           # 세그먼트 컨트롤(Island, 화면에 가까워질 때 지연 로드)
```

## 내용 수정

- 이름·직군·GitHub 주소·메일은 `build.mjs` 맨 위의 `SITE` 객체에서 바꿉니다. 페이지의 `{{name}}`, `{{role}}`이 이 값으로 치환됩니다.
- 홈의 소개 문구와 "일하는 방식"은 자리표시 문구이므로 직접 채웁니다.
- 프로젝트를 추가하려면 `src/projects/`의 파일 하나를 복사해 고치고, `src/index.html`의 프로젝트 목록에 행을 추가합니다. 홈 목록 제목과 상세 `h1`에 같은 `view-transition-name: case-title-<id>`를 지정해야 제목 모핑이 동작합니다.
- 상세 페이지의 `section[data-toc="라벨"]`은 우측 눈금자 목차에 자동으로 추가됩니다.
- 코드 블록은 `<pre data-lang="js">…</pre>`로 적고, `<`와 `&`는 `&lt;`, `&amp;`로 씁니다. 빌드할 때 줄 번호·언어 배지·복사 버튼이 붙습니다.
- `portfolio-db`를 바탕으로 프로젝트를 작성·보완하는 작업 절차와 규칙은 [AGENTS.md](AGENTS.md)에 정리되어 있습니다.

## 디자인 규칙

- 글자 크기는 `--text-display`, `--text-heading`, `--text-body`, `--text-meta` 네 토큰만 사용합니다.
- 글자 굵기는 400, 500, 600만 사용합니다.
- 유채색은 코드 하이라이팅에만 사용합니다.
- `motion.js`는 빌드 후 gzip 3KB 이하여야 합니다. 넘으면 빌드가 실패합니다.

## 배포

1. GitHub에 `<아이디>.github.io` 이름의 public 저장소를 만들고 이 폴더를 push합니다.
2. 저장소 Settings → Pages → Build and deployment → Source를 **GitHub Actions**로 바꿉니다.
3. `main` 브랜치에 push할 때마다 `deploy.yml`이 빌드하고 배포합니다.
