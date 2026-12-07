import * as vscode from 'vscode';
import { existsSync, mkdirSync } from 'node:fs';
import * as path from 'node:path';
import { homedir } from 'node:os';
import { CodeContext, diagnosticsFor, selectionContext, problemActions, problemContext } from './context';
import { ErrorPanel } from './panel';
import { TerminalCollector } from './terminal';
import { LocalServer } from './server';
import { ApiCredentials } from './credentials';

let managedServer: LocalServer | undefined;

export async function deactivate(): Promise<void> { await managedServer?.dispose(); managedServer = undefined; }

export function activate(context: vscode.ExtensionContext) {
    const settings = () => vscode.workspace.getConfiguration('sesacErrorHelper');
    const credentials = new ApiCredentials(context.secrets);
    const serverDirectory = async () => {
        const directory = settings().get<string>('serverDirectory', '').trim() || path.join(context.extensionPath, 'server');
        if (!['backend.py', 'solar.py', 'error_helper.py', 'pyproject.toml', 'uv.lock'].every(file => existsSync(path.join(directory, file)))) {
            throw new Error('내장 서버 파일을 찾지 못했습니다. 확장을 다시 설치하거나 설치 안내를 확인해 주세요.');
        }
        return directory;
    };
    const uvCommand = () => {
        const configured = settings().get<string>('uvPath', 'uv').trim() || 'uv';
        if (configured !== 'uv') return configured;
        const filename = process.platform === 'win32' ? 'uv.exe' : 'uv';
        return [...(process.env.PATH || '').split(path.delimiter), path.join(homedir(), '.local', 'bin'), path.join(homedir(), '.cargo', 'bin')]
            .map(directory => path.join(directory, filename)).find(candidate => existsSync(candidate)) || configured;
    };
    const createServer = (apiKey?: string) => new LocalServer({
        directory: serverDirectory, uvCommand, port: 8767, privateServer: true, startupTimeout: 180000,
        environment: async () => {
            if (!apiKey) throw new Error('Solar API 키를 먼저 설정해 주세요.');
            mkdirSync(context.globalStorageUri.fsPath, { recursive: true });
            return { ...process.env, UPSTAGE_API_KEY: apiKey, ERROR_HELPER_BUNDLED: '1',
                UV_PROJECT_ENVIRONMENT: path.join(context.globalStorageUri.fsPath, 'server-venv') };
        },
    });
    let server = createServer();
    let activeKey: string | undefined;
    let preparation: Promise<void> | undefined;
    let credentialVersion = 0;
    managedServer = server;
    context.subscriptions.push({ dispose: () => { void server.dispose(); } });
    const prepareServer = (): Promise<void> => {
        if (!settings().get<boolean>('autoStartServer', true)) return Promise.resolve();
        if (!preparation) preparation = (async () => {
            const version = credentialVersion;
            if (!vscode.workspace.isTrusted) throw new Error('분석 서버 자동 실행은 신뢰하는 작업 영역에서 사용할 수 있습니다.');
            const key = await credentials.get();
            if (version !== credentialVersion) throw new Error('API 키 설정이 변경되었습니다. 다시 분석해 주세요.');
            panel.setSetupNeeded(!key);
            if (!key) {
                await server.dispose();
                activeKey = undefined;
                throw new Error('처음 사용하려면 Solar API 키 설정 버튼을 눌러 주세요.');
            }
            if (activeKey !== key) {
                await server.dispose();
                if (version !== credentialVersion) throw new Error('API 키 설정이 변경되었습니다. 다시 분석해 주세요.');
                server = createServer(key); activeKey = key; managedServer = server;
            }
            await server.ensureRunning();
        })().finally(() => { preparation = undefined; });
        return preparation;
    };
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
    const panel = new ErrorPanel(async name => vscode.commands.executeCommand(`sesacErrorHelper.${name}`), prepareServer, context.extensionUri, () => settings().get<boolean>('autoStartServer', true) ? { url: server.url, headers: server.headers } : { url: 'http://127.0.0.1:8766', headers: {} });
    const startServer = () => {
        if (!vscode.workspace.isTrusted || !settings().get<boolean>('autoStartServer', true)) return;
        panel.notify('처음 실행 시 Python과 서버 패키지를 준비합니다. 잠시 기다려 주세요.');
        void prepareServer().then(() => {
            if (!panel.snapshot().busy && !panel.snapshot().origin) panel.notify('분석 서버가 준비되었습니다. 문제 창에서 오류를 우클릭해 AI로 해결을 눌러 주세요.');
        }).catch(error => { if (!panel.snapshot().busy) panel.notify(error instanceof Error ? error.message : '분석 서버를 시작하지 못했습니다.'); });
    };
    context.subscriptions.push(vscode.workspace.onDidGrantWorkspaceTrust(startServer));
    const terminal = new TerminalCollector(remember, message => panel.notify(message));
    context.subscriptions.push(terminal, vscode.window.registerWebviewViewProvider('sesacErrorHelper.panel', panel));
    context.subscriptions.push(vscode.languages.registerCodeActionsProvider('python', problemActions, {
        providedCodeActionKinds: [vscode.CodeActionKind.QuickFix],
    }));
    const command = (name: string, action: (...args: unknown[]) => Promise<void> | void) => context.subscriptions.push(
        vscode.commands.registerCommand(`sesacErrorHelper.${name}`, async (...args: unknown[]) => {
            try { await action(...args); }
            catch (error) { panel.notify(error instanceof Error ? error.message : '오류를 가져오지 못했습니다.'); await panel.show(); }
        }),
    );
    const resetPrivateServer = async () => {
        credentialVersion++;
        await server.dispose();
        await preparation?.catch(() => undefined);
        await server.dispose();
        server = createServer(); activeKey = undefined; managedServer = server;
    };
    command('configureApiKey', async () => {
        const value = await vscode.window.showInputBox({ title: 'Solar API 키 설정', password: true, ignoreFocusOut: true,
            prompt: 'Upstage Console에서 발급한 본인의 키를 입력하세요. 분석 시 코드와 오류가 Upstage에 전송됩니다.',
            validateInput: value => value.trim() ? undefined : 'API 키를 입력해 주세요.' });
        if (value === undefined) return;
        await credentials.save(value);
        await resetPrivateServer();
        panel.setSetupNeeded(false);
        await panel.show();
        startServer();
    });
    command('deleteApiKey', async () => {
        await credentials.clear();
        await resetPrivateServer();
        panel.setSetupNeeded(true);
        panel.notify('저장한 API 키를 삭제하고 개인 서버를 종료했습니다.');
        await panel.show();
    });
    command('openGuide', async () => { await vscode.commands.executeCommand('markdown.showPreview', vscode.Uri.joinPath(context.extensionUri, 'README.md')); });
    let solving = false;
    command('solveProblem', async target => {
        if (solving || panel.snapshot().busy) { panel.notify('현재 오류를 분석하고 있습니다. 완료된 뒤 다시 눌러 주세요.'); return; }
        solving = true;
        panel.setContext('', '', 'diagnostic', '');
        try {
            const selected = await problemContext(target);
            const origin = `${selected.file} · ${selected.startLine + 1}~${selected.endLine + 1}줄 · 문제 창에서 자동으로 가져옴`;
            panel.setContext(selected.code, selected.message, 'diagnostic', origin);
            await panel.show();
            await panel.analyze({ code: selected.code, error_message: selected.message, source: 'diagnostic' });
        } finally { solving = false; }
    });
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
    startServer();
    return { panel, terminal };
}
