"""VSIX 안의 서버·아이콘·문서와 민감 파일 제외 여부를 확인합니다."""
import json
from pathlib import Path
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
version = json.loads((root / 'package.json').read_text(encoding='utf-8'))['version']
package = root / f'sesac-error-helper-win32-x64-{version}.vsix'
with ZipFile(package) as archive:
    names = set(archive.namelist())
    required = {f'extension/server/{file}' for file in ['backend.py', 'error_helper.py', 'solar.py', 'pyproject.toml', 'uv.lock']}
    required.update(f'extension/{file}' for file in ['LICENSE.txt', 'PRIVACY.md', 'readme.md', 'changelog.md', 'media/icon.png', 'out/extension.js', 'out/server.js'])
    assert required <= names, '필수 배포 파일이 빠졌습니다.'
    for name in names:
        parts = Path(name).parts
        assert not any(part == '.env' or part.startswith('.env.') or part == '.venv' or part == '__pycache__' or part.startswith('.test-') for part in parts), '배포하면 안 되는 파일이 포함됐습니다.'
    assert archive.read('extension/media/icon.png').startswith(b'\x89PNG\r\n\x1a\n'), '아이콘 형식이 PNG가 아닙니다.'
    manifest = json.loads(archive.read('extension/package.json'))
    assert manifest['license'] == 'MIT'
print('배포 파일 검사 통과: 내장 서버·문서·PNG 아이콘·MIT 포함, 환경·테스트 파일 제외')
print('게시자 ID 소유권과 포털 공개 상태는 별도로 확인해야 합니다.')
