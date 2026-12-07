# VS Code Marketplace 등록 가이드

작성일: 2026-12-07. 현재 준비한 파일은 **Windows x64용 0.6.0**입니다. 게시자 `kimjuan-develop`에 업로드가 접수되었고 Public 설정으로 Verifying(검증 중) 상태를 확인했습니다. 공개 완료는 아직 확인하지 않았습니다.

**현재 게시자 관리 화면에서 확인한 `publisher: kimjuan-develop`을 반영했습니다. 다른 게시자로 배포하는 경우에는 해당 ID로 바꾸고 배포 파일을 다시 만드세요.**

## 1. 게시자 만들기

1. [Marketplace 게시자 관리](https://marketplace.visualstudio.com/manage/publishers/)에 접속합니다.
2. 본인의 Microsoft 계정으로 로그인합니다.
3. 게시자 만들기(Create publisher)를 선택합니다.
4. ID와 표시 이름을 입력합니다. ID는 확장 주소와 업데이트의 식별자로 쓰이며 만든 뒤 바꿀 수 없으므로 신중하게 정합니다. 현재 임시 ID와 같을 필요는 없습니다. 포털에서 사용 가능한 ID를 선택합니다.
5. 게시자를 생성합니다.

계정 로그인과 계정 정보 입력은 본인이 진행합니다. 비밀번호나 인증 정보는 채팅이나 저장소에 적지 않습니다.

## 2. 확장의 게시자 ID 맞추기

프로젝트의 `extension` 폴더 터미널에서 다음 명령의 `YOUR_PUBLISHER_ID`를 방금 만든 ID로 바꿔 실행합니다.

```powershell
npm pkg set publisher=YOUR_PUBLISHER_ID
```

표시 이름은 `파이썬 AI 오류 해결 도우미`, 확장 이름은 `sesac-error-helper`입니다. 게시자와 확장 이름의 조합이 다른 확장과 겹치는지도 포털에서 확인합니다. 첫 공개 후 이름을 임의로 바꾸면 기존 사용자가 같은 확장으로 업데이트받지 못할 수 있습니다.

## 3. 배포 파일 만들고 검사하기

같은 `extension` 폴더에서 실행합니다. 제작용 컴퓨터에는 Node.js와 uv가 필요합니다.

```powershell
npm ci
npm test
npm run package
uv run --project server python -X utf8 scripts/check-package.py
```

마지막 명령은 프로젝트 루트에서 실행하는 경우 아래처럼 사용할 수도 있습니다.

```powershell
uv run python -X utf8 extension/scripts/check-package.py
```

생성 파일: `extension/sesac-error-helper-win32-x64-0.6.0.vsix`.

서버 코드는 허용된 파일 세 개만 빌드 때 복사합니다. 배포 파일에는 내장 서버·의존성 잠금 파일·아이콘·문서·필요한 JavaScript 라이브러리가 포함되며 환경 파일이나 개발용 Python 환경은 포함하지 않습니다.

## 4. 다른 사용자 환경에서 마지막으로 확인하기

1. 별도 VS Code 프로필에서 VSIX를 설치합니다.
2. 제작자의 저장소가 아닌 일반 파이썬 프로젝트를 엽니다.
3. **처음 설치 안내**에 따라 uv를 설치하고 **Solar API 키 설정**에 본인의 키를 넣습니다.
4. `print(message)`를 작성한 뒤 문제 창의 오류에서 **AI로 해결**을 실행합니다.
5. 기존 설명·코드 예시·Mermaid 그림, 키 삭제, 다시 실행했을 때 키 재사용을 확인합니다.

터미널 자동 수집은 셸 연동이 가능한 터미널이 필요합니다. 실제 Solar 호출은 각자의 유효한 키가 필요합니다. 제작자가 실행한 모의 테스트를 다른 사람의 실제 계정 검증으로 대신하지 않습니다. macOS·Linux용은 별도 실기 검증 후 추가 배포합니다.

## 5. 포털에 업로드하기

1. [Marketplace 게시자 관리](https://marketplace.visualstudio.com/manage/publishers/)에서 방금 만든 게시자를 엽니다.
2. 새 확장 추가에서 **Visual Studio Code**용 확장을 선택합니다.
3. 해당 게시자 ID로 다시 만든 `.vsix` 파일을 업로드합니다.
4. 소개, 아이콘, 저장소 링크, 설치 안내, MIT 라이선스와 개인정보 안내 링크가 올바른지 확인합니다.
5. 검증 결과나 오류가 있으면 수정한 뒤 업로드를 다시 진행합니다. 승인·공개까지의 시간은 보장하지 않습니다.
6. 공개되면 확장 페이지의 주소를 복사하고, VS Code 확장 검색에서도 표시되는지 확인합니다.

이 가이드는 포털에서 VSIX를 직접 업로드하는 방식입니다. 프로젝트 규칙에 따라 `.github`는 수정하지 않습니다. 오래된 전역 PAT 발급 안내를 따라 할 필요가 없습니다. 현재 공식 문서는 전역 PAT 종료와 OIDC 기반 자동 게시를 별도로 안내합니다.

## 6. 다음 버전 올리기

같은 게시자 ID와 확장 이름을 유지합니다. `extension`에서 `npm version patch --no-git-tag-version`으로 버전을 올리고 테스트·패키징·검사를 수행합니다. 기존 확장의 업데이트 기능으로 새 VSIX를 업로드합니다. 이미 게시한 버전 번호를 덮어쓰는 방식은 사용하지 않습니다.

## 공식 자료

- [VS Code 게시 공식 문서](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)
- [VS Code SecretStorage 안내](https://code.visualstudio.com/api/extension-capabilities/common-capabilities)
- [uv 설치 안내](https://docs.astral.sh/uv/getting-started/installation/)
