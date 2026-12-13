# AGENTS.md — 포트폴리오 사이트 작성·보완 가이드

이 문서는 `portfolio-site`의 프로젝트 상세 페이지를 `portfolio-db`와 사용자 보충설명을 바탕으로 작성·수정할 때, 어떤 AI 에이전트(Antigravity, Codex, Claude, ChatGPT 등)라도 동일한 기준과 절차로 작업을 이어갈 수 있도록 정리한 지침서다.

---

## 1. 저장소 구조와 현재 상태

### 두 저장소의 역할
- **`portfolio-site`** (현재 저장소): GitHub Pages용 정적 포트폴리오 사이트 (`src/projects/*.html`, `src/assets/css/site.css`, `src/assets/js/*.js`)
- **`portfolio-db`** (`E:\portfolio-db`): 프로젝트별 사실·근거·이력서 원문·추가 확인 기록 원본
  - 프로젝트 원본: `portfolio-db/projects/<project-id>.md`
  - 이력서 원문: `portfolio-db/assets/<project-id>/resume-text-*.md`
  - 사용자 추가 확인·정정: `portfolio-db/assets/<project-id>/user-clarifications-*.md`
  - 발표자료·저장소 검토·기존 시각화 등: `portfolio-db/assets/<project-id>/`

> `portfolio-db`를 함께 수정할 때는 `E:\portfolio-db\AGENTS.md`의 규칙(사실·수치 창작 금지, 기존 원문 보존, 미측정·미검증 한계 구분, 기존 보류 항목 유지)을 반드시 함께 적용한다.

### 프로젝트별 진행 현황 (2026-12-13 기준)
- `src/projects/robotics-unmanned-store.html`: 이력서 요약에서 확장 완료 (`#overview`, `#system`, `#regrip`, `#scan-angle`, `#scanner-bridge` + `seg.js`, `grip.js`)
- `src/projects/poker-chip-manager.html`: 이력서 기반 요약 + `seg` 인터랙티브 예시 1개 포함 (추가 보충설명 확장 가능)
- `src/projects/ssutudy.html`: 이력서 요약 수준 (보충설명 확장 대기)
- `reconfigurable-fir-filter`: `portfolio-db/projects/reconfigurable-fir-filter.md`는 있으나 `portfolio-site`에는 페이지 미생성 (추가 여부는 사용자 선택)
- `src/index.html`: 소개(`bio`)와 `일하는 방식`(`#principles`)이 자리표시 문구 상태

---

## 2. 표준 작업 절차 (이력서 → 포트폴리오 확장)

새 프로젝트 페이지를 다듬을 때는 처음부터 전체 본문을 한꺼번에 써서 밀어 넣지 말고 아래 5단계를 따른다.

### Step 1. 자료 대조 및 보충 후보 추천
1. 대상 프로젝트의 `src/projects/<id>.html`, `portfolio-db/projects/<id>.md`, `portfolio-db/assets/<id>/resume-text-*.md`, 기타 `assets/<id>/` 자료를 먼저 읽는다.
2. 이력서에는 분량·핵심 임팩트 때문에 빠졌지만 포트폴리오에서 풀면 좋은 항목을 추려 사용자에게 **추천 목록**으로 제안한다.
   - 예: 전체 시스템 흐름과 협업·기여 경계, 기술 선택 이유, 비교 실험의 트레이드오프와 실패/한계, 구현·검증 디테일, 기존 시각화 자료 활용
   - **주의**: DB에 근거가 있는 내용만 추천하고, 없는 수치·결과를 지어내지 않는다.

### Step 2. 큰 항목 자리 배치 (골격 초안)
1. 사용자가 넣을 항목과 뺄 항목을 정하면, 먼저 `src/projects/<id>.html`에 큰 섹션(`section[data-toc="..."]`)과 그림/코드 자리를 배치한 골격 초안을 만든다.
2. `#overview`의 `담당`, `기술`, `하드웨어` 요약도 확정된 역할 경계에 맞게 맞춘다.

### Step 3. 한 항목(섹션)씩 반복 정제
섹션을 한 번에 하나씩 다루며 사용자 구두 보충설명과 첨부 자료를 반영한다.
- **맥락과 역할 경계**: 전체 파이프라인(팀 작업)을 간략히 보여 주되, 본인이 전담한 구간과 공동 작업·팀원 담당 구간이 시각적·문장적으로 명확히 구분되게 쓴다.
- **시각화·코드 블록 사용 기준**:
  - **넣어야 할 때**: 로봇 관절 간섭, 4단계 파이프라인, 실험 트레이드오프, 정상/예외 분기처럼 **글만으로 직관적 이해가 어려운 구조**.
  - **넣지 않을 때**: 몇 줄짜리 단순 정규표현식 코드 블록이나 글만으로 1초 만에 이해되는 내용(예: 부분 문자열 인식 차단). 억지로 애니메이션이나 코드 블록을 추가해 페이지 호흡을 늘리지 않는다.
  - **수치 미보관 시**: 실제 측정값이 DB에 없으면 가짜 수치를 그래프에 그리지 말고, 수학적으로 확실한 값(예: 회전 정지 횟수)이나 상대 경향 개념도로 표현한 뒤 한계를 밝힌다.
- **기존/첨부 시각자료 변환**: 사용자가 첨부한 이미지나 `assets/`의 시각화 HTML은 사이트 디자인 톤에 맞춰 재구성하고, 사용자 피드백에 따라 불필요한 버튼·라벨·중복 설명·과한 캡션을 덜어낸다.

### Step 4. `portfolio-db` 동기화 (필수)
포트폴리오를 다듬는 과정에서 사용자가 **DB에 없던 부연설명**을 하거나 **기존 DB의 사실·기여 구분 오류를 정정**하면, 사이트만 고치고 끝내지 말고 `portfolio-db`도 함께 갱신한다.
1. `portfolio-db/assets/<id>/user-clarifications-YYYY-MM-DD.md`에 사용자 원문과 반영 내용을 기록한다.
2. `portfolio-db/projects/<id>.md`의 `source_refs`, 역할/경계 표, 해당 `EXPERIENCE`를 정정·보완한다. (요약이 상충하면 `portfolio-db/README.md`도 함께 수정)
3. 기존 확인 기록과 최초 원문(`source-user-notes.md` 등)은 삭제하거나 덮어쓰지 않고 보존한다.

### Step 5. 빌드 및 문법 검증
수정 후 `E:\portfolio-site`에서 반드시 아래를 확인한다.
1. `npm run build` 실행 → `Built dist/` 성공 및 `motion.js` gzip `3072 B` 이하 유지 확인.
2. JS Island(`src/assets/js/*.js`)를 추가·수정했다면 `node --check dist/assets/js/<파일명>.js`로 경량 압축 후 구문 오류 여부를 확인한다.
3. 가능하면 `npm run dev`(http://localhost:4173)에서 실제 화면·줄바꿈·모바일 폭(520px 이하)을 확인한다.

---

## 3. 디자인 및 구현 규칙 (`portfolio-site`)

`README.md`와 `src/assets/css/site.css`의 원칙을 따른다.

- **기본 톤**: 화이트 모노크롬 스위스 미니멀리즘 (`--bg: #ffffff`, `--surface: #fafafa`, `--fill: #f4f4f5`, `--ink: #111111`, `--ink-2: #666666`, `--ink-3: #8c8c8c`, `--line: rgba(0, 0, 0, 0.08)`).
- **타이포그래피 제약**: 글자 크기는 `--text-display`, `--text-heading`, `--text-body`, `--text-meta` 4개 토큰만, 굵기는 `400`, `500`, `600`만 사용한다.
- **색상 예외 원칙**: 유채색은 코드 하이라이팅(`.t-*`)에만 쓰는 것이 기본이다. 단, 3D 장면이나 복합 도해(`grip.js` 등)에서 흑백만으로 대상·상태 구분이 어렵고 사용자가 명시적으로 요청한 경우에 한해 도해 내부에 기능적 색상을 제한적으로 사용한다.
- **레이아웃과 목차**:
  - 본문은 `main.page.prose`(640px 단일 축) 안에 배치한다.
  - 각 주요 `section`에 `data-toc="짧은 라벨"`을 달면 우측 눈금자 목차가 자동 생성된다.
  - 상단 제목 `h1`의 `style="view-transition-name: case-title-<id>"`는 `src/index.html` 목록과 일치해야 페이지 전환 모핑이 유지된다.
- **재사용 가능한 UI 컴포넌트**:
  - `.points`: 번호 매긴 핵심 포인트 목록
  - `figure.fig[data-island="seg"]`: `seg.js` 스프링 세그먼트 컨트롤 탭 (`.pipe`, `.trace`, `.dots`, `.trade-table`, SVG 도해 등 조합 가능)
  - `<pre data-lang="js">…</pre>`: 빌드 타임 코드 하이라이팅 (`<`는 `&lt;`, `&`는 `&amp;`로 이스케이프)
- **`build.mjs` JS 압축 주의점**: `minifyJs`는 `/* ... */` 제거 후 줄마다 `trim()`하고 `//`로 시작하는 줄을 제거한다. 새 Island JS를 작성할 때 세미콜론을 생략해 ASI 오류가 나지 않도록 주의하고, 문자열 안에 `/*`가 들어가지 않게 쓴다.

---

## 4. 다른 AI(ChatGPT·Claude 등)로 이어갈 때

로컬 파일에 직접 접근할 수 없는 웹 채팅형 AI를 사용할 때는, 작업할 프로젝트에 맞춰 아래 파일들을 함께 첨부(또는 붙여넣기)한 뒤 시작하면 된다.

### 준비 파일 체크리스트
1. `portfolio-site/AGENTS.md` (이 파일)
2. `portfolio-site/src/projects/<project-id>.html`
3. `portfolio-site/src/assets/css/site.css` (새 UI 컴포넌트나 시각화 스타일이 필요할 때)
4. `portfolio-db/projects/<project-id>.md`
5. `portfolio-db/assets/<project-id>/resume-text-*.md` (및 활용할 `assets` 자료)

### 시작 프롬프트 예시
> 첨부한 `portfolio-site/AGENTS.md` 절차와 디자인 규칙에 따라 `<project-id>` 프로젝트를 이력서 요약에서 포트폴리오 상세 페이지로 확장하려고 해. 먼저 DB와 현재 HTML을 대조해서 포폴에 보충 설명하면 좋을 항목들을 추천해 줘.
