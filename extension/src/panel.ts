import * as vscode from 'vscode';
import { createPanelHtml } from './panel-view';
import { renderAnalysis } from './result';
import { validateInput } from './core';

interface PanelState {
    needsSetup?: boolean;
    code: string; error_message: string; source: 'diagnostic' | 'terminal';
    origin: string; notice: string; explanation: string; busy: boolean;
}

export class ErrorPanel implements vscode.WebviewViewProvider {
    private view?: vscode.WebviewView;
    private revision = 0;
    private state: PanelState = { code: '', error_message: '', source: 'diagnostic', origin: '', notice: '문제 창의 오류를 우클릭해 AI로 해결을 눌러 주세요.', explanation: '', busy: false };
    constructor(private readonly command: (name: string) => Promise<unknown>, private readonly prepareServer?: () => Promise<void>, private readonly extensionUri?: vscode.Uri, private readonly connection?: () => { url: string; headers: Record<string, string> }) {}

    snapshot(): Readonly<PanelState> { return { ...this.state }; }

    resolveWebviewView(view: vscode.WebviewView): void {
        this.view = view;
        const diagramRoot = this.extensionUri && vscode.Uri.joinPath(this.extensionUri, 'node_modules', '@mermaid-js', 'tiny', 'dist');
        view.webview.options = { enableScripts: true, localResourceRoots: diagramRoot ? [diagramRoot] : [] };
        const diagramUri = diagramRoot && view.webview.asWebviewUri(vscode.Uri.joinPath(diagramRoot, 'mermaid.tiny.js')).toString();
        view.webview.html = createPanelHtml(diagramUri);
        view.webview.onDidReceiveMessage(message => {
            if (!message || typeof message !== 'object') return;
            if (message.type === 'ready') this.render();
            else if (message.type === 'analyze') void this.analyze(message);
            else if (message.type === 'edit' && !this.state.busy && this.validFields(message)) {
                this.state = { ...this.state, code: message.code, error_message: message.error_message, source: message.source, explanation: '' };
                this.revision++;
            } else if (message.type === 'command' && ['collect', 'startTerminal', 'importTerminal', 'configureApiKey', 'deleteApiKey', 'openGuide'].includes(message.name)) {
                void this.command(message.name);
            }
        });
        view.onDidDispose(() => { if (this.view === view) this.view = undefined; });
    }

    private validFields(value: any): value is Pick<PanelState, 'code' | 'error_message' | 'source'> {
        return typeof value.code === 'string' && typeof value.error_message === 'string' && ['diagnostic', 'terminal'].includes(value.source);
    }

    setContext(code: string, error: string, source: 'diagnostic' | 'terminal', origin: string, notice = ''): void {
        this.revision++;
        this.state = { code, error_message: error, source, origin, notice, explanation: '', busy: false, needsSetup: this.state.needsSetup };
        this.render();
    }

    notify(message: string): void { this.state.notice = message; this.render(); }
    setSetupNeeded(value: boolean): void { this.state.needsSetup = value; this.render(); }

    async show(): Promise<void> { await vscode.commands.executeCommand('sesacErrorHelper.panel.focus'); this.render(); }

    async analyze(input: unknown): Promise<void> {
        if (this.state.busy) return;
        if (!this.validFields(input)) { this.notify('입력 형식을 확인해 주세요.'); return; }
        const revision = ++this.revision;
        this.state = { ...this.state, ...input, explanation: '', notice: '', busy: false };
        const invalid = validateInput(input.code, input.error_message);
        if (invalid) { this.notify(invalid); return; }
        this.state.busy = true;
        this.state.notice = '오류를 분석하고 있습니다…';
        this.render();
        try {
            await this.prepareServer?.();
            const connection = this.connection?.() ?? { url: 'http://127.0.0.1:8766', headers: {} };
            const response = await fetch(connection.url + '/analyze', {
                method: 'POST', headers: { 'Content-Type': 'application/json', ...connection.headers },
                body: JSON.stringify({ code: input.code, error_message: input.error_message, source: input.source }),
                signal: AbortSignal.timeout(65000),
            });
            const data = await response.json() as { detail?: unknown; explanation?: unknown };
            if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : '분석 요청에 실패했습니다. 다시 시도해 주세요.');
            if (typeof data.explanation !== 'string' || !data.explanation.trim()) throw new Error('분석 응답이 비어 있습니다. 다시 시도해 주세요.');
            if (revision === this.revision) { this.state.explanation = data.explanation; this.state.notice = '분석이 완료되었습니다.'; }
        } catch (error) {
            if (revision === this.revision) {
                this.state.notice = error instanceof TypeError ? '로컬 분석 서버에 연결하지 못했습니다. 다시 분석하면 서버 연결을 재시도합니다. 오류 도우미의 서버 폴더·uv 설정도 확인해 주세요.'
                    : error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name) ? '응답 시간이 초과되었습니다. 다시 시도해 주세요.'
                    : error instanceof Error ? error.message : '분석에 실패했습니다. 다시 시도해 주세요.';
            }
        } finally {
            if (revision === this.revision) { this.state.busy = false; this.render(); }
        }
    }

    private render(): void { void this.view?.webview.postMessage({ ...this.state, ...renderAnalysis(this.state.explanation) }); }

}
