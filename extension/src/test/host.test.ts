import * as vscode from 'vscode';
import { strict as assert } from 'node:assert';
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import * as path from 'node:path';
import { createServer } from 'node:http';
import { ErrorPanel } from '../panel';
import { TerminalCollector } from '../terminal';
import { diagnosticsFor, selectionContext } from '../context';

const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
async function until(check: () => boolean, timeout = 15000): Promise<void> {
    const deadline = Date.now() + timeout;
    while (!check()) { if (Date.now() > deadline) throw new Error('테스트 대기 시간 초과'); await pause(100); }
}

export async function run(): Promise<void> {
    const manifest = JSON.parse(readFileSync(path.resolve(__dirname, '..', '..', 'package.json'), 'utf8'));
    const extension = vscode.extensions.getExtension<{ panel: ErrorPanel; terminal: TerminalCollector }>(`${manifest.publisher}.${manifest.name}`);
    assert.ok(extension);
    const { panel, terminal: collector } = await extension.activate();
    const fixtures = path.join(extension.extensionPath, '.test-profile', 'fixtures');
    mkdirSync(fixtures, { recursive: true });
    const filename = path.join(fixtures, 'example.py');
    writeFileSync(filename, 'print(message)\nnumber = int("abc")\n');
    const doc = await vscode.workspace.openTextDocument(filename);
    let editor = await vscode.window.showTextDocument(doc);
    editor.selection = new vscode.Selection(0, 0, 0, 14);
    const diagnostics = vscode.languages.createDiagnosticCollection('오류 도우미 검증');
    const other = vscode.Uri.file(path.join(fixtures, 'other.py'));
    diagnostics.set(other, [new vscode.Diagnostic(new vscode.Range(0, 0, 0, 5), '다른 파일 오류')]);
    diagnostics.set(doc.uri, [new vscode.Diagnostic(new vscode.Range(0, 6, 0, 13), 'message가 정의되지 않았습니다.')]);
    try {
        await until(() => diagnosticsFor(selectionContext(editor)).length === 1);
        await vscode.commands.executeCommand('sesacErrorHelper.collect');
        assert.equal(panel.snapshot().code, 'print(message)');
        assert.equal(panel.snapshot().error_message, 'message가 정의되지 않았습니다.');
        assert.ok(!panel.snapshot().error_message.includes('다른 파일'));
        console.log('통과: 실제 VS Code 편집기 선택 코드·진단 수집과 패널 열기');

        const server = createServer((request, response) => {
            let body = '';
            request.on('data', chunk => { body += chunk; });
            request.on('end', () => {
                const input = JSON.parse(body);
                response.setHeader('Content-Type', 'application/json');
                if (input.error_message === '빈 응답') response.end(JSON.stringify({ explanation: '' }));
                else response.end(JSON.stringify({ explanation: '오류 뜻: 변환 실패\n예상 원인: abc는 숫자가 아닙니다.\n수정 방법: 숫자를 사용하세요.\n수정 예시: number = int("123")' }));
            });
        });
        await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(8766, '127.0.0.1', resolve); });
        try {
            const input = { code: 'number = int("abc")', error_message: 'ValueError', source: 'terminal' };
            await panel.analyze(input);
            assert.match(panel.snapshot().explanation, /예상 원인/);
            await panel.analyze({ ...input, code: '' });
            assert.match(panel.snapshot().notice, /코드/);
            assert.equal(panel.snapshot().explanation, '');
            await panel.analyze({ ...input, error_message: '' });
            assert.match(panel.snapshot().notice, /오류/);
            await panel.analyze({ ...input, error_message: '빈 응답' });
            assert.match(panel.snapshot().notice, /비어/);
            console.log('통과: 실제 확장 호스트의 HTTP 요청·모의 응답·빈 입력·이전 결과 제거');
        } finally { await new Promise<void>(resolve => server.close(() => resolve())); }
        await panel.analyze({ code: 'print(x)', error_message: 'NameError', source: 'terminal' });
        assert.match(panel.snapshot().notice, /서버에 연결하지 못/);
        console.log('통과: 로컬 서버 연결 실패 안내');

        editor = await vscode.window.showTextDocument(doc);
        editor.selection = new vscode.Selection(0, 0, 0, 14);
        const pwsh = process.env.ERROR_HELPER_TEST_PWSH || path.join(process.env.ProgramFiles || '', 'PowerShell', '7', 'pwsh.exe');
        assert.ok(existsSync(pwsh), '터미널 검증에 PowerShell 7이 필요합니다.');
        const integration = path.join(vscode.env.appRoot, 'out', 'vs', 'workbench', 'contrib', 'terminal', 'common', 'scripts', 'shellIntegration.ps1').replace(/'/g, "''");
        const terminal = vscode.window.createTerminal({ name: '오류 도우미 검증', shellPath: pwsh, shellArgs: ['-NoLogo', '-NoExit', '-NoProfile', '-Command', `. '${integration}'`] });
        terminal.show(true);
        try {
            await until(() => !!terminal.shellIntegration, 45000);
            await vscode.commands.executeCommand('sesacErrorHelper.startTerminal');
            const python = path.resolve(extension.extensionPath, '..', '.venv', 'Scripts', 'python.exe').replace(/'/g, "''");
            terminal.shellIntegration!.executeCommand(`& '${python}' -c 'print(message)'`);
            await until(() => collector.history.items.some(item => item.output.includes('NameError')), 30000);
            const record = collector.history.items.find(item => item.output.includes('NameError'))!;
            assert.equal(record.code, 'print(message)');
            assert.match(record.output, /NameError/);
            const choose = vscode.commands.executeCommand('sesacErrorHelper.importTerminal');
            await pause(700);
            const commands = await vscode.commands.getCommands(true);
            const accept = commands.find(name => /acceptSelectedQuickOpenItem$|quickInput\.accept$|quickInputAccept$/.test(name));
            assert.ok(accept, `오류 선택 명령을 찾지 못했습니다: ${commands.filter(name => /accept/i.test(name) && /quick/i.test(name)).join(', ')}`);
            await vscode.commands.executeCommand(accept);
            await choose;
            assert.equal(panel.snapshot().source, 'terminal');
            assert.match(panel.snapshot().error_message, /NameError/);
            console.log('통과: 실제 PowerShell 셸 연동·Python NameError 수집·패널 가져오기');
            const second = vscode.window.createTerminal({ name: '두 번째 수집 검증', shellPath: pwsh, shellArgs: ['-NoLogo', '-NoExit', '-NoProfile', '-Command', `. '${integration}'`] });
            second.show(true);
            try {
                await until(() => !!second.shellIntegration, 45000);
                await vscode.commands.executeCommand('sesacErrorHelper.startTerminal');
                second.shellIntegration!.executeCommand(`& '${python}' -c 'raise RuntimeError("SECOND_TERMINAL")'`);
                await until(() => collector.history.items.some(item => item.output.includes('RuntimeError')), 30000);
                terminal.shellIntegration!.executeCommand(`& '${python}' -c 'raise ValueError("OLD_TERMINAL")'`);
                await pause(1500);
                assert.ok(!collector.history.items.some(item => item.output.includes('OLD_TERMINAL')));
                console.log('통과: 수집 대상 터미널 전환, 이전 대상의 출력 제외');
            } finally { second.dispose(); }
        } finally { terminal.dispose(); }
    } finally { diagnostics.dispose(); }
    console.log('VS Code 통합 테스트 완료');
}
