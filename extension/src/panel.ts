import * as vscode from 'vscode';
import { randomBytes } from 'node:crypto';
import { validateInput } from './core';

interface PanelState {
    code: string; error_message: string; source: 'diagnostic' | 'terminal';
    origin: string; notice: string; explanation: string; busy: boolean;
}

export class ErrorPanel implements vscode.WebviewViewProvider {
    private view?: vscode.WebviewView;
    private revision = 0;
    private state: PanelState = { code: '', error_message: '', source: 'diagnostic', origin: '', notice: '코드를 선택한 뒤 코드와 오류를 가져와 주세요.', explanation: '', busy: false };
    constructor(private readonly command: (name: string) => Promise<unknown>) {}

    snapshot(): Readonly<PanelState> { return { ...this.state }; }

    resolveWebviewView(view: vscode.WebviewView): void {
        this.view = view;
        view.webview.options = { enableScripts: true, localResourceRoots: [] };
        view.webview.html = this.html();
        view.webview.onDidReceiveMessage(message => {
            if (!message || typeof message !== 'object') return;
            if (message.type === 'ready') this.render();
            else if (message.type === 'analyze') void this.analyze(message);
            else if (message.type === 'edit' && !this.state.busy && this.validFields(message)) {
                this.state = { ...this.state, code: message.code, error_message: message.error_message, source: message.source, explanation: '' };
                this.revision++;
            } else if (message.type === 'command' && ['collect', 'startTerminal', 'importTerminal'].includes(message.name)) {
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
        this.state = { code, error_message: error, source, origin, notice, explanation: '', busy: false };
        this.render();
    }

    notify(message: string): void { this.state.notice = message; this.render(); }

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
            const response = await fetch('http://127.0.0.1:8766/analyze', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code: input.code, error_message: input.error_message, source: input.source }),
                signal: AbortSignal.timeout(65000),
            });
            const data = await response.json() as { detail?: unknown; explanation?: unknown };
            if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : '분석 요청에 실패했습니다. 다시 시도해 주세요.');
            if (typeof data.explanation !== 'string' || !data.explanation.trim()) throw new Error('분석 응답이 비어 있습니다. 다시 시도해 주세요.');
            if (revision === this.revision) { this.state.explanation = data.explanation; this.state.notice = '분석이 완료되었습니다.'; }
        } catch (error) {
            if (revision === this.revision) {
                this.state.notice = error instanceof TypeError ? '로컬 분석 서버에 연결하지 못했습니다. README의 서버 실행 방법을 확인하고 다시 시도해 주세요.'
                    : error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name) ? '응답 시간이 초과되었습니다. 다시 시도해 주세요.'
                    : error instanceof Error ? error.message : '분석에 실패했습니다. 다시 시도해 주세요.';
            }
        } finally {
            if (revision === this.revision) { this.state.busy = false; this.render(); }
        }
    }

    private render(): void { void this.view?.webview.postMessage(this.state); }

    private html(): string {
        const nonce = randomBytes(16).toString('hex');
        return `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
<style nonce="${nonce}">
body{font-family:var(--vscode-font-family);color:var(--vscode-foreground);padding:12px;line-height:1.6}
h2{font-size:18px}button,textarea,select{font:inherit;box-sizing:border-box;width:100%;margin:4px 0 10px}
button{padding:7px;border:0;background:var(--vscode-button-background);color:var(--vscode-button-foreground);cursor:pointer}
button:disabled{opacity:.55;cursor:wait}textarea,select{color:var(--vscode-input-foreground);background:var(--vscode-input-background);border:1px solid var(--vscode-input-border,transparent);padding:7px}
textarea{resize:vertical;font-family:var(--vscode-editor-font-family)}label{display:block;margin-top:8px}
pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}#notice,#origin{overflow-wrap:anywhere}small{color:var(--vscode-descriptionForeground)}
</style></head><body><h2>AI 오류 해결 도우미</h2>
<small>파이썬 코드를 선택하고 오류를 가져와 주세요. 직접 입력할 수도 있습니다.</small>
<button data-command="collect">코드와 문제 창 오류 가져오기</button>
<button data-command="startTerminal">터미널 오류 수집 시작</button>
<button data-command="importTerminal">터미널 오류 가져오기</button>
<p id="origin"></p><label for="code">선택한 코드</label><textarea id="code" rows="7" spellcheck="false"></textarea>
<label for="source">오류 출처</label><select id="source"><option value="diagnostic">문제 창</option><option value="terminal">터미널</option></select>
<label for="error">오류 메시지</label><textarea id="error" rows="5" spellcheck="false"></textarea>
<button id="analyze">오류 분석하기</button><p id="notice" role="status" aria-live="polite"></p>
<h3>분석 결과</h3><pre id="result" aria-live="polite"></pre>
<script nonce="${nonce}">
const api=acquireVsCodeApi();const el=id=>document.getElementById(id);
const fields=()=>({code:el('code').value,error_message:el('error').value,source:el('source').value});
document.querySelectorAll('[data-command]').forEach(button=>button.addEventListener('click',()=>api.postMessage({type:'command',name:button.dataset.command})));
el('analyze').addEventListener('click',()=>{el('result').textContent='';api.postMessage({type:'analyze',...fields()})});
['code','error','source'].forEach(id=>el(id).addEventListener('input',()=>{el('result').textContent='';el('notice').textContent='';api.postMessage({type:'edit',...fields()})}));
window.addEventListener('message',event=>{const s=event.data;el('code').value=s.code;el('error').value=s.error_message;el('source').value=s.source;el('origin').textContent=s.origin;el('notice').textContent=s.notice;el('result').textContent=s.explanation;document.querySelectorAll('button,textarea,select').forEach(e=>e.disabled=s.busy)});
api.postMessage({type:'ready'});
</script></body></html>`;
    }
}
