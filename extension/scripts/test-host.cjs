const { spawn, execFileSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '..');
const problemTest = process.argv[2] === 'problem';
const executable = process.env.VSCODE_EXECUTABLE || path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Microsoft VS Code', 'Code.exe');
if (!fs.existsSync(executable)) throw new Error('VS Code 실행 파일을 찾지 못했습니다. VSCODE_EXECUTABLE 환경 변수에 경로를 지정해 주세요.');
const env = { ...process.env };
const profile = path.join(root, '.test-profile', problemTest ? 'problem-run' : '');
const settingsFile = path.join(profile, 'User', 'settings.json');
fs.mkdirSync(path.dirname(settingsFile), { recursive: true });
const settings = fs.existsSync(settingsFile) ? JSON.parse(fs.readFileSync(settingsFile, 'utf8')) : {};
// 기존 UI·수집 테스트는 실제 서버나 실행 중인 사용자의 서버에 영향을 주지 않습니다.
settings['sesacErrorHelper.autoStartServer'] = false;
fs.writeFileSync(settingsFile, JSON.stringify(settings));
delete env.ELECTRON_RUN_AS_NODE;
if (!env.ERROR_HELPER_TEST_PWSH) {
    try { env.ERROR_HELPER_TEST_PWSH = execFileSync('where.exe', ['pwsh'], { encoding: 'utf8', windowsHide: true }).trim().split(/\r?\n/)[0]; }
    catch { /* 통합 테스트에서 셸 설치 여부를 안내합니다. */ }
}
const child = spawn(executable, [
    `--extensionDevelopmentPath=${root}`,
    `--extensionTestsPath=${path.join(root, 'out', 'test', problemTest ? 'problem.test.js' : 'host.test.js')}`,
    `--user-data-dir=${profile}`,
    `--extensions-dir=${path.join(root, '.test-extensions')}`,
    '--disable-workspace-trust', '--skip-welcome', '--skip-release-notes', '--disable-updates',
], { stdio: 'inherit', env, windowsHide: true });
const timer = setTimeout(() => { child.kill(); process.exitCode = 1; console.error('VS Code 통합 테스트 제한 시간 초과'); }, 180000);
child.on('error', error => { clearTimeout(timer); console.error(error.message); process.exitCode = 1; });
child.on('exit', code => { clearTimeout(timer); process.exitCode = code ?? 1; });
