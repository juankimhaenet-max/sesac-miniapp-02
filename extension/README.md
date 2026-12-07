# 파이썬 AI 오류 해결 도우미 · Python AI Error Helper

[한국어](#한국어) | [English](#english)

## 한국어

VS Code에서 파이썬을 공부하는 초보 개발자를 위한 **AI 오류 해설 확장 프로그램**입니다. 오류 메시지가 어렵거나 AI에게 질문하려고 코드와 오류를 따로 복사하는 과정이 번거로울 때 사용할 수 있습니다.

문제 창의 오류에서 **AI로 해결**을 누르면 해당 오류와 주변 코드를 자동으로 가져와 옆 패널에서 분석합니다. 한국어 설명과 수정 예시, Mermaid 흐름도로 오류의 원리와 해결 방법을 함께 이해할 수 있습니다.

## 주요 기능

- **문제 창에서 바로 분석**: 선택한 오류와 앞뒤 5줄의 코드를 자동으로 가져옵니다.
- **터미널 오류 분석**: 수집을 시작한 뒤 발생한 실행별 오류를 가져오거나 직접 입력합니다.
- **초보자를 위한 한국어 설명**: 오류 뜻, 예상 원인, 수정 방법, 수정 코드 예시를 보여 줍니다.
- **보조 다이어그램**: 기존 설명과 함께 Mermaid 흐름도를 표시합니다.
- **분석 서버 자동 실행**: 확장에 포함된 서버가 백그라운드에서 실행되어 매번 실행 명령을 입력할 필요가 없습니다.

현재 **Windows x64용 데스크톱 VS Code**를 지원합니다. uv 설치와 본인의 Upstage Solar API 키가 필요하며, AI 이용 요금은 본인 계정에 적용됩니다. 분석을 요청하면 코드와 오류가 Upstage로 전송됩니다. 코드를 자동으로 수정하거나 실행하지 않으며, AI가 제안한 수정 내용은 직접 확인해 적용합니다.

## 처음 설치하기

1. **Windows x64용 VS Code 데스크톱**과 [uv](https://docs.astral.sh/uv/getting-started/installation/)를 준비합니다. Windows에서는 `winget install --id=astral-sh.uv -e`로 설치할 수 있습니다. 설치 후 VS Code를 다시 엽니다.
2. [Upstage Console](https://console.upstage.ai/)에서 본인의 Solar API 키를 준비합니다.
3. 확장을 설치하고 신뢰하는 파이썬 프로젝트 폴더를 엽니다. 이 확장의 개발 저장소를 받을 필요는 없습니다.
4. **AI 오류 해결 도우미**의 **Solar API 키 설정**을 눌러 키를 입력합니다. 명령 팔레트의 **오류 도우미: Solar API 키 설정**으로도 설정할 수 있습니다.
5. 처음에는 uv가 Python 3.12와 서버 패키지를 준비합니다. 인터넷 연결 상태에 따라 몇 분 걸릴 수 있습니다. 이후 서버는 자동으로 시작합니다.

키는 VS Code 비밀 저장소에 보관합니다. 코드와 오류 메시지는 **분석을 요청할 때만 Upstage로 전송**되며 이용 요금은 본인 계정에 적용됩니다. 제작자의 키는 제공하지 않습니다. 자세한 내용은 [개인정보·API 키 안내](PRIVACY.md)를 확인하세요.

## 한 번 테스트하기

파이썬 파일에 아래 코드를 작성하고 저장합니다.

```python
print(message)
```

`Ctrl+Shift+M`으로 문제 창을 열고 정의되지 않은 변수 오류를 우클릭해 **AI로 해결**을 선택합니다. 코드를 미리 선택하거나 서버 실행 명령을 입력할 필요가 없습니다. 오류 뜻·예상 원인·수정 방법·수정 예시가 설명되고, 아래 **흐름으로 이해하기**에 보조 그림이 나타납니다.

오류 항목이 없으면 Microsoft Python·Pylance 확장과 파일 언어가 Python인지 확인합니다. AI 설명은 틀릴 수 있으며 원본 코드를 자동 수정하거나 실행하지 않습니다.

## 다른 방법으로 사용하기

- **가져온 내용 확인 · 직접 입력**: 수집한 코드와 오류를 확인하거나 직접 수정합니다.
- **코드·터미널에서 가져오기**: 선택 코드 가져오기, 터미널 수집 시작, 실행별 오류 가져오기를 사용합니다.
- 터미널 자동 수집은 셸 연동이 가능한 터미널에서 수집을 시작한 이후의 실행을 대상으로 합니다. 이전 출력은 자동으로 가져오지 않습니다.
- Mermaid 그림을 그리지 못해도 기존 설명과 코드 예시는 유지합니다.
- **Solar API 키 변경·삭제** 명령으로 저장한 키를 관리합니다. 삭제하면 개인 분석 서버도 종료합니다.

## 설치와 연결 문제

- uv를 찾지 못하면 uv 설치 후 VS Code를 다시 열거나 `sesacErrorHelper.uvPath`에 실행 파일 경로를 지정합니다.
- 키 오류가 나면 본인의 키·권한·Upstage 사용량을 확인하고 키를 다시 설정합니다.
- 자동 실행은 신뢰하는 작업 영역에서 동작합니다. 내장 서버는 127.0.0.1에만 열리고 개인 인증 토큰으로 보호됩니다. 다른 프로그램의 포트는 피합니다.
- Python 환경은 VS Code 확장 저장 공간에 만들어집니다. 프로젝트의 환경 파일을 만들거나 읽을 필요가 없습니다.
- 개발용 수동 서버를 사용하려면 `sesacErrorHelper.autoStartServer`를 끄고 기존 8766 포트 서버를 사용할 수 있습니다. 일반 사용자는 기본값을 유지합니다.

## 지원 범위

첫 배포 파일은 **Windows x64용**입니다. macOS·Linux 및 웹 VS Code는 이 배포의 검증·지원 대상에 포함하지 않습니다. Python 확장이 제공하는 진단과 터미널 셸 연동의 지원 범위에 따라 오류 수집 결과가 달라질 수 있습니다.

## 라이선스와 소스

MIT 라이선스입니다. [변경 이력](CHANGELOG.md), [개인정보 안내](PRIVACY.md), [소스 저장소](https://github.com/juankimhaenet-max/sesac-miniapp-02)를 참고하세요.

## English

**Python AI Error Helper** is a VS Code extension for developers learning Python. Understand errors without copying code and error messages into a separate AI chat.

Choose **AI로 해결** (Solve with AI) on a diagnostic in the Problems panel. The extension collects the error and nearby code, then shows an explanation, suggested fixes, Python examples, and a supporting Mermaid flowchart in the side panel.

**The extension UI and AI explanations are currently in Korean.** This English guide does not enable an English interface or English AI responses.

### Features

- **Analyze a problem directly:** collect the affected line and up to five lines before and after it, then start analysis automatically.
- **Analyze terminal errors:** start capture, run your code, and select an execution to collect its output. Manual input is also available.
- **Understand the cause:** read the error meaning, likely cause, suggested fix, and example code.
- **Follow the flow:** view a Mermaid diagram alongside the explanation. If a diagram cannot render, the explanation remains available.
- **Automatic server startup:** the bundled Python server runs in the background. No repository clone or manual server command is required.

### Requirements and setup

1. Use **desktop VS Code on Windows x64** and install [uv](https://docs.astral.sh/uv/getting-started/installation/). On Windows, run `winget install --id=astral-sh.uv -e`, then restart VS Code.
2. Get your own Solar API key from [Upstage Console](https://console.upstage.ai/).
3. Install this extension and open a trusted Python project folder.
4. Open **AI 오류 해결 도우미** and click **Solar API 키 설정** (Set Solar API key). This command is also available in the Command Palette.
5. On first use, uv downloads Python 3.12 and server dependencies. Setup requires internet access and may take a few minutes.

Your key is stored in VS Code SecretStorage. Analysis sends your code and error messages to Upstage, and API charges apply to your own account. The author does not provide a shared key. **Solve with AI sends the collected content immediately.** To review it first, use the collection/manual input tools, then click **오류 분석하기** (Analyze error). See the [privacy notice](PRIVACY.md) (Korean).

### Try it

Save a Python file containing:

```python
print(message)
```

Open Problems with `Ctrl+Shift+M`, right-click the undefined-variable diagnostic, and choose **AI로 해결**. If no diagnostic appears, check that Microsoft Python and Pylance are installed and the file language is Python.

For terminal errors, click **터미널 오류 수집 시작** (Start terminal error capture), run the code, then click **터미널 오류 가져오기** (Get terminal error). Capture requires shell integration and only includes executions started after capture begins.

### Settings and support

- If uv cannot be found, restart VS Code after installing it or set `sesacErrorHelper.uvPath` to its executable path.
- Use the API key configuration/deletion commands to replace or remove your key. Deleting it also stops this window's private server.
- Automatic startup requires a trusted workspace. The server listens on `127.0.0.1`, uses a private authentication token, and avoids occupied ports.
- The Python environment is stored in VS Code extension storage. No project environment file is needed.
- This release supports **Windows x64**. macOS, Linux, and browser-based VS Code are outside this release's tested support scope.
- Review AI suggestions before applying them. The extension does not automatically edit or execute your code.

### License and source

Released under the MIT license. See the [changelog](CHANGELOG.md), [privacy notice](PRIVACY.md), and [source repository](https://github.com/juankimhaenet-max/sesac-miniapp-02).
