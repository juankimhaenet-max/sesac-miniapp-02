# VS Code AI 오류 해결 도우미

VS Code로 파이썬을 공부하는 초보자를 위한 오류 해결 도우미입니다.
선택한 코드와 문제 창·터미널 오류를 가져와 예상 원인과 수정 방법을 한국어로 설명합니다.

미니 앱 스타터 템플릿으로 만든 공개 저장소입니다. 만드는 순서는 강의 사이트의 문서 "4일차 미니 프로젝트 1 가이드"와 "5일차 미니 프로젝트 1 가이드"에 있습니다. 확장 사용자의 API 키는 VS Code SecretStorage에 저장합니다. 개발용 웹 앱의 키는 `.env` 또는 Streamlit Secrets, AI 코드 리뷰의 키는 GitHub Secrets로 관리합니다.

## 공개 URL

(배포한 뒤 앱 주소를 적습니다)

## 실행 방법

핵심 기능 1·2는 VS Code 확장으로 사용합니다. 기존 `app.py`는 다섯 줄 요약 예제로 유지합니다.

1. Windows x64의 데스크톱 VS Code와 [uv](https://docs.astral.sh/uv/getting-started/installation/)를 준비합니다. 저장소 복제는 필요하지 않습니다.
2. `code --install-extension extension/sesac-error-helper-win32-x64-0.6.0.vsix`로 확장을 설치하고 VS Code 창을 다시 로드합니다. 패널의 **Solar API 키 설정**에서 본인의 Upstage API 키를 입력합니다. 키는 SecretStorage에 저장되며 분석 요청에는 코드·오류가 Upstage로 전송됩니다.
3. 신뢰하는 작업 영역에서 내장 서버가 자동으로 실행됩니다. 처음에는 uv가 Python 3.12와 의존성을 설치하므로 인터넷 연결이 필요하고 수 분 걸릴 수 있습니다. 창마다 인증된 별도 서버를 실행합니다.
4. 파이썬 파일을 열고 문제 창(`Ctrl+Shift+M`)의 오류를 우클릭해 **AI로 해결**을 누릅니다. 오류 줄과 앞뒤 5줄을 자동으로 가져와 바로 분석합니다. 코드를 미리 선택하거나 복사할 필요가 없습니다. 파이썬 확장 등이 문제 창에 보고한 오류·경고에 사용할 수 있습니다.
5. 터미널 오류는 셸 연동이 활성화된 터미널에서 **터미널 오류 수집 시작**을 누른 다음 코드를 실행하고 **터미널 오류 가져오기**로 해당 실행을 선택합니다.
6. 터미널 오류나 직접 입력한 내용은 **오류 분석하기**를 누릅니다. 문제 창의 **AI로 해결**은 이 버튼을 누르지 않아도 됩니다. 원본 코드를 자동으로 고치거나 실행하지 않습니다.

분석 결과가 패널 위쪽에 표시됩니다. **가져온 내용 확인 · 직접 입력**을 펼치면 코드와 오류를 확인·수정할 수 있고, **코드·터미널에서 가져오기**를 펼치면 기존 수집 버튼을 사용할 수 있습니다. 오류 뜻·예상 원인·수정 방법·수정 예시는 제목으로 구분하며 코드 예시는 코드 블록으로 표시합니다. 색상은 VS Code 테마를 따릅니다.

0.5.0부터 기존 설명 아래 **흐름으로 이해하기**에 Mermaid 보조 다이어그램을 표시합니다. 오류가 발생하는 과정과 수정 후 정상 처리 과정을 함께 볼 수 있습니다. 설명과 그림은 한 번의 AI 응답으로 생성하며, 그림 라이브러리는 확장에 포함되어 외부 사이트에서 불러오지 않습니다. 그림이 없는 기존 답변도 표시할 수 있습니다. 문법 오류나 지원하지 않는 그림은 해당 영역에만 안내하고 기존 설명과 Python 예시는 유지합니다. **Mermaid 코드 보기**를 펼치면 그림의 원문을 확인할 수 있습니다.

서버는 확장에 포함된 파일을 사용합니다. 개발용 서버를 쓰려면 **Sesac Error Helper: Server Directory**를 지정할 수 있습니다. uv를 찾지 못하면 **Sesac Error Helper: Uv Path**를 지정합니다. 자동 실행을 끄면 개발용 서버를 `uv run uvicorn backend:app --host 127.0.0.1 --port 8766`으로 직접 실행할 수 있습니다.

확장이 정상 종료되면 직접 시작한 서버만 정리합니다. 다른 프로그램이 개인 서버 포트를 사용하면 다음 포트를 시도합니다. 기존 프로세스는 종료하지 않습니다.

배포 파일은 `extension/`에서 `npm ci`, `npm run package`로 만듭니다. MIT 라이선스·개인정보 안내·내장 서버를 포함합니다. 게시자 관리 화면에서 확인한 `kimjuan-develop` ID로 패키지를 준비합니다. [Marketplace 등록 절차](docs/marketplace-publishing.md), [사용자 설치 안내](extension/README.md), [개인정보 안내](extension/PRIVACY.md)를 참고하세요. Marketplace에 0.6.0을 Public 설정으로 업로드했으며 현재 Verifying(검증 중)입니다. 공개 완료는 아직 확인하지 않았습니다.

터미널 수집은 시작할 때 활성화된 터미널의 이후 출력만 대상으로 합니다. 다른 터미널에서 다시 시작하면 수집 대상이 바뀝니다. 최근 실행 5개를 따로 보관하고, 실행당 마지막 20,000자까지만 가져옵니다. 셸 연동을 지원하지 않거나 과거 출력만 있는 경우 오류를 직접 입력합니다. 실행 파일이 선택한 파일과 다르면 코드를 비우고 다시 입력하도록 안내합니다.

## 파일 안내

| 시간 | 파일 또는 폴더 | 하는 일 |
|---|---|---|
| 4일차 오전 | `.env.example` | 키 이름만 적힌 본보기 파일입니다. 복사해 `.env` 를 만들고, 키는 `.env` 에만 적습니다. 이 파일의 키 값은 비워 둡니다 |
| 4일차 오전 | `AGENTS.md` | 맨 아래에 README 자동 기록 규칙을 붙입니다 |
| 4일차 오전 | `requirements.md` | 기획 정리, 요구사항 체크리스트, 테스트 입력 4개를 적습니다 |
| 4일차 오전, 오후 | `app.py` | Codex 에 요청해 핵심 기능 2개를 만들고, "바꿀 자리" 주석 세 곳을 내 주제에 맞게 바꿉니다 |
| AI 호출 | `solar.py` | 기존 chat 함수이며 오류 분석 요청에는 HTTP 제한 시간 60초를 전달합니다 |
| 핵심 기능 1·2 | `extension/` | 선택 코드·진단·터미널 출력 수집과 VS Code 옆 패널을 담당합니다 |
| 로컬 서버 | `backend.py` | 입력 검증과 한국어 오류 응답을 처리합니다 |
| AI 분석 | `error_helper.py` | 오류 설명 지시문을 만들고 Solar를 호출합니다 |
| 읽기만 | `.github/workflows/ai-review.yml`, `.github/scripts/ai_review.py` | push 할 때마다 바뀐 .py 파일과 `requirements.md` 를 Solar 에 보내 AI 코드 리뷰 댓글을 답니다. 고치지 않습니다 |

## 제출할 내용

아래 칸을 내 말로 채웁니다. 12-07(월) 마감 점검 전에 채워 push 하고, 12-08(화)까지 보완합니다.

### 주요 기능

- 문제 창의 오류를 우클릭해 **AI로 해결**을 누르면 해당 파일의 오류와 주변 코드를 자동으로 가져와 분석합니다.
- 셸 연동이 활성화된 터미널의 실행별 오류 출력을 가져옵니다.
- 오류 뜻, 예상 원인, 수정 방법, 수정 코드 예시를 옆 패널에 표시합니다.
- 빈 입력과 잘못된 응답, 연결 실패는 한국어로 안내합니다.

### 시스템 구조

`VS Code 확장 → 로컬 Python 서버(backend.py) → 오류 분석(error_helper.py) → solar.py의 chat → Solar → 옆 패널` 순서로 동작합니다. 분석 버튼을 눌렀을 때 선택한 코드와 고른 오류를 전송합니다. 코드와 AI 답변은 패널에서 텍스트로 표시하며 실행하지 않습니다.

### 핵심 AI 코드

(이 서비스의 핵심 AI 코드를 골라 붙이고 설명합니다. 시스템 프롬프트에 적은 역할과 규칙, Solar 에 무엇을 보내고 받은 답을 어떻게 쓰는지 적습니다)

### 테스트 결과

2026-12-07 검증 결과입니다. 아래 결과는 실제 VS Code 확장 호스트 테스트, Python API 테스트와 실제 Solar 응답을 구분해 기록했습니다. 화면에서 버튼을 직접 눌러 확인하는 최종 검수는 아직 하지 않았습니다. 문제 창 검증은 VS Code 진단 API에 테스트 진단을 등록해 수행했으며 Pylance 자체를 검사한 것은 아닙니다.

| 번호 | 입력 | 확인할 점 | 결과(예, 아니요) |
|---|---|---|---|
| 1 | `print(message)`와 정의되지 않은 변수 진단·터미널 `NameError` | ① 선택 코드 그대로 수집 ② 선택 진단 수집 ③ 터미널 오류 수집 ④ 다른 파일·실행 혼합 방지 | ① 예: 실제 편집기와 패널 상태 확인 ② 예: 실제 진단 API와 패널 상태 확인 ③ 예: 실제 PowerShell 실행·수집 확인 ④ 예: 다른 파일 진단 제외, 터미널 전환 통합 테스트와 실행 파일 불일치 단위 테스트 통과 |
| 2 | `number = int("abc")`와 `ValueError` | ① 변환 실패 원인 설명 ② 수정 방법 ③ 수정 코드 예시 ④ 한국어 설명 | ① 예 ② 예 ③ 예 ④ 예: 실제 Solar API 200 응답에서 확인. 패널 응답 전달은 별도로 모의 HTTP 서버로 확인 |
| 3 | 둘 다 빈 입력·코드만 빈 입력·오류만 빈 입력 | ① 누락 안내 ② Solar 호출 없음 ③ 이전 결과 제거 | ① 예: API·패널 상태 테스트 ② 예: API 호출 모의 객체로 미호출 확인 ③ 예: 확장 호스트의 이전 결과 제거 확인 |
| 4 | 점심 메뉴 추천 요청과 파스타 관련 문장 | ① 파이썬 코드·오류 입력 안내 ② 음식 추천 없음 ③ 오류 원인·수정 코드 지어내지 않음 | ① 예 ② 예 ③ 예: API가 400 안내 응답을 반환하고 Solar를 호출하지 않음 |

관련 테스트 명령:

- 저장소 루트: `uv run python -m unittest discover -s tests -v` — Python 테스트 12개 통과
- `extension/`: `npm test` — TypeScript 빌드와 수집·설명 및 그림 분리·서버 관리 테스트 22개 통과
- `extension/`: `npm run test:problem` — 코드 선택 없는 빠른 수정 자동 분석, 다른 파일 혼합 방지, 사라진 오류·변경된 코드·잘못된 호출 안내를 확장 호스트에서 확인(HTTP 모의 응답 사용, 실제 우클릭 메뉴의 마우스 조작은 미확인)
- 자동 서버 검증: 동시 요청 시 한 번만 실행, 기존 서버 재사용·보존, 종료 후 재시작, 포트 충돌·uv 실행 실패·시작 시간 초과 안내를 확인했습니다. 실제 uv/Python 서버는 별도 8769 포트에서 시작·API 연결·재사용·프로세스 정리까지 확인했으며 Solar는 호출하지 않았습니다. 확장 호스트에서는 서버 준비 확인 후 분석 요청이 전달되는 순서를 검증했습니다.
- Mermaid 검증: 실제 Solar의 NameError 응답에서 기존 설명 네 항목과 Mermaid 코드를 확인했습니다. 이 응답을 실제 브라우저의 패널 HTML에서 6개 노드 그림으로 표시했습니다. 그림 문법 오류·차단된 소스·그림 없는 기존 답변, 새 분석·입력 수정 시 이전 그림 제거, 밝은·어두운 테마와 240~520px 너비를 확인했습니다. VS Code 내부의 실제 메뉴 클릭·그림 표시는 별도 수동 검수 대상입니다.
- `extension/`: `npm run test:host` — 실제 VS Code 편집기·진단·패널 상태·PowerShell 터미널 수집·대상 전환 통과

확장 호스트 테스트는 VS Code와 PowerShell 7이 필요합니다. 테스트 전에 8766 포트의 분석 서버와 테스트용 개발 호스트를 종료합니다. VS Code 시작 과정의 mutex·기본 확장 로그는 관찰됐지만 통합 테스트는 종료 코드 0으로 통과했습니다.

배포판 0.6.0은 저장소 밖에 VSIX를 풀어 내장 서버의 의존성 설치·인증·입력 검증·종료와 포함된 렌더러 실행을 확인했습니다. 새 사용자의 유효한 키로 실제 Solar를 호출하는 설치 후 검수는 남아 있습니다. 키 저장은 모의 저장소 테스트, 키가 없을 때의 설정 안내는 실제 확장 호스트로 검증했습니다.

### 자가 채점

- 기존 자동·통합 테스트 기준으로 요구사항 체크리스트 10개 중 10개가 예입니다.
- 안 된 항목: 테스트에서 발견된 실패 항목은 없습니다. 다만 실제 앱에서 각 항목을 직접 눌러 보는 최종 확인은 남아 있습니다.

### AI 코드 리뷰로 고친 점

- 지적: AI 응답이 비어 있으면 결과와 오류 안내가 모두 표시되지 않습니다.
- 고친 점: 빈 문자열, 공백, 문자열이 아닌 응답을 검사해 오류 안내를 표시하도록 수정했습니다.
- 반영한 commit 메시지: 리뷰 반영: 빈 요약 응답에 오류 안내 추가

## 제출 전 확인

마친 항목은 `[ ]` 안에 알파벳 `v` 를 적어 `[v]` 로 바꿉니다.

- [v] `requirements.md` 에 기획 정리, 요구사항 체크리스트, 테스트 입력 4개를 적었습니다
- [v] 핵심 기능 2개가 앱에서 동작합니다
- [v] 테스트 입력 4개의 결과를 "테스트 결과"에 적었습니다
- [v] 요구사항 체크리스트로 자가 채점해 몇 개 중 몇 개가 예인지와 안 된 항목을 적었습니다
- [v] AI 코드 리뷰의 지적 하나 이상을 반영하고 "AI 코드 리뷰로 고친 점"에 적었습니다
- [v] 주요 기능, 시스템 구조, 핵심 AI 코드를 적었습니다
- [v] 아래 "프롬프트와 수정 이력" 표에 기록이 쌓였습니다
- [v] 저장소에 API 키가 없습니다

## 프롬프트와 수정 이력

Codex 가 파일을 바꿀 때마다 아래 표에 한 줄씩 더합니다(AGENTS.md 의 README 자동 기록 규칙).

| 날짜 | 받은 요청 | 바꾼 파일 | 바꾼 내용 |
|---|---|---|---|
| 2026-12-07 | 3줄 요약 AI 기능을 5줄 요약으로 수정 | app.py, README.md | AI 요약 지시문과 화면 제목·설명을 다섯 줄 요약으로 변경하고 수정 이력 추가 |
| 2026-12-07 | AI 코드 리뷰에서 필요한 부분 수정 | app.py | 빈 문자열·공백 또는 문자열이 아닌 요약 응답을 검사해 오류 안내 표시 |
| 2026-12-07 | 핵심 기능 1·2 구현 계획 작성 | docs/superpowers/plans/2026-12-07-vscode-error-helper.md | VS Code 코드·문제 창·터미널 오류 수집과 AI 옆 패널 설명 기능의 구현 순서·검증 기준 정리 |
| 2026-12-07 | 기획 정리에 맞춰 요구사항 체크리스트와 테스트 입력 4개 작성, 앱 코드 변경 금지 | requirements.md | 예·아니요로 확인할 체크리스트 10개와 테스트 입력 4개 및 확인할 점 작성 |
| 2026-12-07 | 요구사항과 계획에 맞춰 핵심 기능 1·2 구현 | extension/, backend.py, error_helper.py, solar.py, tests/, pyproject.toml, uv.lock, .gitignore, docs/superpowers/plans/2026-12-07-vscode-error-helper.md | VS Code 코드·오류 수집, 로컬 서버와 Solar 분석, 옆 패널 및 관련 테스트 구현 |
| 2026-12-07 | 문제 창 오류 우클릭 후 AI로 해결로 자동 수집·분석 | extension/package.json, extension/package-lock.json, extension/src/context.ts, extension/src/extension.ts, extension/src/panel.ts, extension/src/test/problem.test.ts, extension/scripts/test-host.cjs, extension/README.md, requirements.md | 문제별 빠른 수정 명령, 오류 주변 코드 자동 수집·분석, 관련 검증 및 0.2.0 설치 파일 생성 |
| 2026-12-07 | 기존 기능을 유지하며 분석 결과 중심 UI로 수정 | extension/src/panel.ts, extension/src/panel-view.ts, extension/src/result.ts, extension/src/test/result.test.ts, extension/package.json, extension/package-lock.json, extension/.vscodeignore, extension/README.md | 결과 상단 배치, 입력·수집 도구 접기, 제목·코드 블록 표시, 테마·좁은 화면·기존 명령 검증 및 0.3.0 확장 생성 |
| 2026-12-07 | 확장 활성화 시 분석 서버 자동 실행, 완료 후 한국어 커밋·푸시 | backend.py, tests/test_error_helper.py, extension/src/server.ts, extension/src/extension.ts, extension/src/panel.ts, extension/src/test/server.test.ts, extension/src/test/problem.test.ts, extension/scripts/test-host.cjs, extension/package.json, extension/package-lock.json, extension/README.md, requirements.md | 서버 자동 시작·재연결·기존 서버 재사용·종료 정리, 경로·uv 설정 및 관련 검증 구현, 0.4.0 확장 생성 |
| 2026-12-07 | 기존 설명을 유지하고 Mermaid 보조 다이어그램으로 원리 시각화 | error_helper.py, tests/test_error_helper.py, extension/src/result.ts, extension/src/test/result.test.ts, extension/src/panel.ts, extension/src/panel-view.ts, extension/src/extension.ts, extension/package.json, extension/package-lock.json, extension/README.md, requirements.md | 한 번의 AI 응답으로 설명과 흐름도 생성, 로컬 Mermaid 표시·실패 안내·기존 설명 보존 및 0.5.0 확장 생성 |
| 2026-12-07 | 다른 사람도 설치할 수 있는 Marketplace 배포용 준비와 등록 안내, MIT 선택 | extension/, backend.py, tests/test_error_helper.py, LICENSE, .gitignore, requirements.md, docs/marketplace-publishing.md | Windows x64 0.6.0 패키지, 내장 서버·SecretStorage·개인 서버 인증, MIT·아이콘·개인정보 안내와 게시자 생성·등록 절차 준비 |
| 2026-12-07 | 생성한 게시자 확인 후 Marketplace 직접 업로드 | extension/package.json, docs/marketplace-publishing.md | 게시자 관리 화면에서 확인한 kimjuan-develop ID 반영, 패키지 재생성·검사 및 Marketplace 업로드 접수(Verifying) |
| 2026-12-07 | 어떤 확장 프로그램인지 설명 추가 | extension/README.md | 대상 사용자·해결하는 문제·주요 기능·지원 환경과 사용 준비 사항을 Marketplace 소개글에 보강 |
| 2026-12-07 | 한국어·영어 설명을 추가하고 Marketplace에 반영 | extension/README.md, extension/CHANGELOG.md, extension/package.json, extension/package-lock.json | 언어별 소개·기능·설치 안내 작성 및 0.6.1 배포 파일 준비 |
| 2026-12-07 | 한국어·영어 소개 Marketplace 반영 결과 | extension/README.md, extension/CHANGELOG.md, extension/package.json, extension/package-lock.json | 0.6.1 업데이트 업로드 접수(Verifying), 기존 확장의 공개 페이지와 설치 버튼 확인 |
| 2026-12-07 | README 자가 채점·AI 리뷰 반영 내용을 작성하고 한국어 커밋·푸시 | README.md | 테스트 기준 채점과 직접 조작 확인의 한계, 빈 응답 처리 리뷰와 실제 커밋 메시지 기록 |
| 2026-12-08 | 폴더 자료·디자인 레퍼런스 기반 7장 프로젝트 소개 HTML 슬라이드 제작 | presentation/ai-error-helper-slides/ | 페이퍼로지·직접 생성 이미지·Chart.js, 마우스 반응·키보드 탐색·기능 예시를 포함한 반응형 발표 자료와 출처·검증 기록 작성 |
| 2026-12-08 | 개인 Upstage API 키 안내·최초 입력 가이드와 모션 강화 | presentation/ai-error-helper-slides/dist/ | 사용자별 개인 키 발급·최초 설정·재사용·요금 안내와 단계별 등장·신호 흐름·강조 효과 적용 |
| 2026-12-08 | 문제 창 단축키와 AI로 해결 사용 순서 첨삭 | presentation/ai-error-helper-slides/dist/index.html | Ctrl+Shift+M으로 문제 창 열기 → 오류 우클릭 → AI로 해결 선택 순서를 기능·설치 안내에 명시 |
| 2026-12-08 | 모션그래픽이 체감되도록 보강 | presentation/ai-error-helper-slides/dist/app.js, presentation/ai-error-helper-slides/dist/styles.css | 모든 장에 단계별 펄스·이동 입자·신호 흐름이 반복되는 모션 그래픽과 일시정지 버튼 추가 |
| 2026-12-08 | 슬라이드 전반 모션·자동 발표와 Vercel miniapp02_ppt 배포 | presentation/ai-error-helper-slides/dist/ | 표지 궤도·코드 스캔·단계 강조·입자 효과와 장당 시간 선택·자동 진행·일시정지·종료 구현 |
| 2026-12-08 | 화면 전체를 활용하는 역동적인 버전으로 재배포 | presentation/ai-error-helper-slides/dist/ | 장별 대형 키네틱 타이포·3D 도형·전체 화면 와이프·본문 모션으로 재구성하고 자동 발표 유지 |
| 2026-12-08 | 모션이 멈춰 보이는 현상 보완 | presentation/ai-error-helper-slides/dist/app.js, presentation/ai-error-helper-slides/dist/index.html | 장면 모션을 10초마다 반복하고 모션 ON/OFF·기기 동작 감소 상태 표시 |
| 2026-12-08 | 슬라이드 모션·자동 발표 구현 및 Vercel 배포 | presentation-export/ | 7장 발표 자료에 단계별 모션·자동 재생·시간 선택·일시정지·종료 기능을 넣고 정적 배포 파일 구성 |
| 2026-12-08 | 역동적인 모션그래픽 버전 재배포 | presentation-export/ | 장별 전체 화면 키네틱 타이포·도형·와이프와 본문 모션, 재생·정지 제어 추가 |
| 2026-12-08 | 모션 반복과 상태 표시 보완 | presentation-export/app.js, presentation-export/index.html | 10초 주기 장면 모션 반복과 ON/OFF 표시 추가 |
| 2026-12-08 | 수정 슬라이드를 한국어 커밋 후 main 병합·푸시 | presentation/ai-error-helper-slides/, presentation-export/ | 역동적 모션·반복 재생·자동 발표 수정본과 실제 원본 파일을 함께 저장하고 배포 기록 보존 |
| 2026-12-08 | 브라우저별 모션 설정 불일치 수정 | presentation-export/, presentation/ai-error-helper-slides/dist/ | 기기 동작 감소를 존중하되 사용자 재생 선택으로 활성화하고 선택·상태 표시 동기화 |
