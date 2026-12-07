// 저장소 밖의 임시 폴더에 배포 파일을 풀어 내장 서버만으로 실행되는지 확인합니다.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const archive = path.join(root, `sesac-error-helper-win32-x64-${version}.vsix`);
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'sesac-marketplace-'));
execFileSync('uv', ['run', '--project', path.join(root, 'server'), 'python', '-c',
    'import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); assert all(not n.startswith("/") and ".." not in n.replace("\\\\","/").split("/") for n in z.namelist()); z.extractall(sys.argv[2])', archive, temporary], { windowsHide: true, stdio: 'pipe' });
const installed = path.join(temporary, 'extension');
const { LocalServer, probeServer } = require(path.join(installed, 'out', 'server'));
const manager = new LocalServer({ port: 8780, privateServer: true, startupTimeout: 180000,
    directory: async () => path.join(installed, 'server'),
    environment: async () => ({ ...process.env, UPSTAGE_API_KEY: 'test-only', ERROR_HELPER_BUNDLED: '1', UV_PROJECT_ENVIRONMENT: path.join(temporary, 'python-environment') }),
});
(async () => {
    try {
        await manager.ensureRunning();
        if ((await fetch(manager.url + '/health')).status !== 403) throw new Error('인증 없는 요청이 차단되지 않습니다.');
        const health = await fetch(manager.url + '/health', { headers: manager.headers });
        if (!health.ok || !(await health.json()).managed) throw new Error('내장 서버 시작 실패');
        const response = await fetch(manager.url + '/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json', ...manager.headers }, body: JSON.stringify({ code: '', error_message: '', source: 'diagnostic' }) });
        if (response.status !== 400) throw new Error('내장 분석 API 입력 검증 실패');
        const { renderAnalysis } = require(path.join(installed, 'out', 'result'));
        if (!renderAnalysis('오류 뜻: 확인').explanationHtml.includes('오류 뜻')) throw new Error('포함된 렌더러 실행 실패');
        console.log('통과: 저장소 밖 VSIX 설치 폴더에서 Python·의존성 준비와 인증된 내장 서버 실행');
        console.log('통과: 인증 없는 요청 차단, 분석 API 입력 검증, 포함된 설명 렌더러 실행');
        console.log('실제 Solar 호출 및 사용자 API 키 입력은 수행하지 않았습니다.');
    } finally { await manager.dispose(); }
    if (await probeServer(Number(new URL(manager.url).port)) !== 'offline') throw new Error('테스트 서버 종료 실패');
    console.log('통과: 배포 파일에서 시작한 테스트 서버 종료');
})().catch(error => { console.error(error.message); process.exitCode = 1; });
