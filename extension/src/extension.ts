import * as vscode from 'vscode';
import { CodeContext, diagnosticsFor, selectionContext } from './context';
import { ErrorPanel } from './panel';
import { TerminalCollector } from './terminal';

export function activate(context: vscode.ExtensionContext) {
    let lastSelection: CodeContext | undefined;
    const remember = () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) return lastSelection;
        try { lastSelection = selectionContext(editor); }
        catch { lastSelection = undefined; }
        return lastSelection;
    };
    context.subscriptions.push(vscode.window.onDidChangeTextEditorSelection(() => { remember(); }));
    context.subscriptions.push(vscode.window.onDidChangeActiveTextEditor(() => { remember(); }));
    context.subscriptions.push(vscode.workspace.onDidCloseTextDocument(document => {
        if (lastSelection?.uri.toString() === document.uri.toString()) lastSelection = undefined;
    }));
    const panel = new ErrorPanel(async name => vscode.commands.executeCommand(`sesacErrorHelper.${name}`));
    const terminal = new TerminalCollector(remember, message => panel.notify(message));
    context.subscriptions.push(terminal, vscode.window.registerWebviewViewProvider('sesacErrorHelper.panel', panel));
    const command = (name: string, action: () => Promise<void> | void) => context.subscriptions.push(
        vscode.commands.registerCommand(`sesacErrorHelper.${name}`, async () => {
            try { await action(); }
            catch (error) { panel.notify(error instanceof Error ? error.message : '오류를 가져오지 못했습니다.'); await panel.show(); }
        }),
    );
    command('collect', async () => {
        const selected = remember();
        if (!selected) throw new Error('파이썬 파일에서 가져올 코드를 먼저 선택해 주세요.');
        const diagnostics = diagnosticsFor(selected);
        const origin = `${selected.file} · ${selected.startLine + 1}~${selected.endLine + 1}줄 · 문제 창`;
        // 선택 취소나 오류 없음 상태에서도 이전 파일의 결과를 남기지 않습니다.
        panel.setContext(selected.code, '', 'diagnostic', origin);
        const diagnostic = diagnostics.length === 0 ? undefined : diagnostics.length === 1 ? diagnostics[0] : await vscode.window.showQuickPick(
            diagnostics.map(d => ({ label: `${d.startLine + 1}줄: ${d.message}`, diagnostic: d })),
            { title: '현재 파일의 오류 선택', placeHolder: '가져올 오류 또는 경고를 선택해 주세요.' },
        ).then(item => item?.diagnostic);
        if (!diagnostic) panel.notify(diagnostics.length ? '오류 선택을 취소했습니다.' : '현재 파일에 오류가 없습니다. 터미널 오류를 가져오거나 직접 입력해 주세요.');
        else panel.setContext(selected.code, diagnostic.message, 'diagnostic', origin);
        await panel.show();
    });
    command('startTerminal', async () => { terminal.start(); await panel.show(); });
    command('importTerminal', async () => {
        const records = terminal.history.items;
        if (!records.length) throw new Error('수집된 출력이 없습니다. 수집을 시작한 뒤 대상 터미널에서 실행해 주세요.');
        const record = await vscode.window.showQuickPick(records.map(record => ({ label: record.label, description: record.output.slice(-120), record })), { title: '분석할 터미널 실행 선택' });
        if (!record) return;
        const item = record.record;
        panel.setContext(item.code, item.output, 'terminal', item.label, [item.notice, item.truncated ? '출력이 길어 마지막 20,000자만 가져왔습니다.' : ''].filter(Boolean).join(' '));
        await panel.show();
    });
    return { panel, terminal };
}
