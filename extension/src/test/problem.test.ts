import * as vscode from 'vscode';
import { strict as assert } from 'node:assert';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import * as path from 'node:path';
import { ErrorPanel } from '../panel';

export async function run(): Promise<void> {
    const manifest = JSON.parse(readFileSync(path.resolve(__dirname, '..', '..', 'package.json'), 'utf8'));
    const extension = vscode.extensions.getExtension<{ panel: ErrorPanel }>(`${manifest.publisher}.${manifest.name}`);
    assert.ok(extension);
    const { panel } = await extension.activate();
    const fixtures = path.join(extension.extensionPath, '.test-profile', 'problem-fixtures');
    mkdirSync(fixtures, { recursive: true });
    const target = path.join(fixtures, 'target.py');
    const unrelated = path.join(fixtures, 'unrelated.py');
    const lines = Array.from({ length: 20 }, (_, i) => i === 10 ? 'print(message)' : `# 주변 코드 ${i + 1}`);
    writeFileSync(target, lines.join('\n'));
    writeFileSync(unrelated, 'print("다른 파일")');
    const doc = await vscode.workspace.openTextDocument(target);
    const unrelatedDoc = await vscode.workspace.openTextDocument(unrelated);
    const editor = await vscode.window.showTextDocument(unrelatedDoc);
    editor.selection = new vscode.Selection(0, 0, 0, 0);
    const range = new vscode.Range(10, 6, 10, 13);
    const diagnostic = new vscode.Diagnostic(range, 'message가 정의되지 않았습니다.');
    const collection = vscode.languages.createDiagnosticCollection('문제 항목 자동 분석 검증');
    collection.set(doc.uri, [diagnostic]);
    const originalFetch = globalThis.fetch;
    const requests: any[] = [];
    globalThis.fetch = async (_input, init) => {
        if (!String(_input).startsWith('http://127.0.0.1:')) return new Response('{}');
        requests.push(JSON.parse(init!.body as string));
        return new Response(JSON.stringify({ explanation: '예상 원인: message를 정의하지 않았습니다.\n수정 방법: message에 값을 넣으세요.\n수정 예시: message = "안녕"' }), { headers: { 'Content-Type': 'application/json' } });
    };
    try {
        // 코드 선택·현재 편집기에 의존하지 않고, 문제 항목의 빠른 수정 명령을 사용합니다.
        const actions = await vscode.commands.executeCommand<vscode.CodeAction[]>('vscode.executeCodeActionProvider', doc.uri, range, vscode.CodeActionKind.QuickFix.value);
        const action = actions.find(item => item.title === 'AI로 해결');
        assert.ok(action?.command, '문제 창에서 사용할 AI로 해결 빠른 수정이 없습니다.');
        assert.equal(requests.length, 0, '메뉴를 표시할 때는 AI를 호출하면 안 됩니다.');
        await vscode.commands.executeCommand(action.command.command, ...action.command.arguments!);
        assert.equal(requests.length, 1);
        assert.equal(requests[0].error_message, diagnostic.message);
        assert.equal(requests[0].source, 'diagnostic');
        assert.equal(requests[0].code, lines.slice(5, 16).join('\n'));
        assert.ok(!requests[0].code.includes('다른 파일'));
        assert.match(panel.snapshot().explanation, /예상 원인/);
        console.log('통과: 코드 선택 없이 문제의 파일·오류·앞뒤 5줄을 가져와 자동 분석');

        // 같은 줄의 다른 범위 오류와 섞이지 않습니다.
        const otherDiagnostic = new vscode.Diagnostic(new vscode.Range(0, 0, 0, 3), '다른 오류');
        collection.set(doc.uri, [otherDiagnostic, diagnostic]);
        const again = await vscode.commands.executeCommand<vscode.CodeAction[]>('vscode.executeCodeActionProvider', doc.uri, range, vscode.CodeActionKind.QuickFix.value);
        const chosen = again.find(item => item.title === 'AI로 해결')!;
        assert.equal(chosen.command!.arguments![0].message, diagnostic.message);
        const refactor = await vscode.commands.executeCommand<vscode.CodeAction[]>('vscode.executeCodeActionProvider', doc.uri, range, vscode.CodeActionKind.Refactor.value);
        assert.ok(!refactor.some(item => item.title.startsWith('AI로 해결')));
        console.log('통과: 클릭한 오류만 연결하며 리팩토링 목록에는 표시하지 않음');

        collection.set(doc.uri, []);
        await vscode.commands.executeCommand(action.command.command, ...action.command.arguments!);
        assert.equal(requests.length, 1);
        assert.match(panel.snapshot().notice, /다시/);
        assert.equal(panel.snapshot().explanation, '');
        console.log('통과: 사라진 오류는 재선택 안내, 이전 분석 결과 제거, AI 호출 없음');

        collection.set(doc.uri, [diagnostic]);
        const edit = new vscode.WorkspaceEdit();
        edit.insert(doc.uri, new vscode.Position(0, 0), '# 변경된 코드\n');
        await vscode.workspace.applyEdit(edit);
        await vscode.commands.executeCommand(action.command.command, ...action.command.arguments!);
        assert.equal(requests.length, 1);
        assert.match(panel.snapshot().notice, /변경/);
        console.log('통과: 메뉴를 연 뒤 변경된 문서는 이전 위치로 분석하지 않음');

        await vscode.commands.executeCommand('sesacErrorHelper.solveProblem');
        assert.equal(requests.length, 1);
        assert.match(panel.snapshot().notice, /문제/);
        console.log('통과: 오류 항목 없이 실행하면 안내하고 AI 호출 없음');

        const urls: string[] = [];
        const config = vscode.workspace.getConfiguration('sesacErrorHelper');
        globalThis.fetch = async input => {
            const url = String(input);
            if (url.startsWith('http://127.0.0.1:')) urls.push(url);
            return new Response(JSON.stringify(url.endsWith('/health')
                ? { status: 'ok', service: 'sesac-error-helper' }
                : { explanation: '예상 원인: message를 정의하지 않았습니다.' }), { headers: { 'Content-Type': 'application/json' } });
        };
        try {
            await config.update('autoStartServer', true, vscode.ConfigurationTarget.Global);
            await panel.analyze({ code: 'print(message)', error_message: 'NameError', source: 'diagnostic' });
            assert.deepEqual(urls, []);
            assert.ok(panel.snapshot().needsSetup);
            assert.match(panel.snapshot().notice, /API 키/);
            console.log('통과: API 키가 없는 새 사용자는 설정 안내만 표시하고 전송하지 않음');
        } finally { await config.update('autoStartServer', false, vscode.ConfigurationTarget.Global); }
    } finally {
        globalThis.fetch = originalFetch;
        collection.dispose();
        // 테스트에서 편집한 문서는 디스크 원본으로 되돌리고 종료합니다.
        await vscode.window.showTextDocument(doc);
        await vscode.commands.executeCommand('workbench.action.files.revert');
    }
    console.log('문제 창 자동 분석 통합 테스트 완료');
}
