import * as vscode from 'vscode';
import { OutputBuffer, TerminalHistory, terminalCodeContext } from './core';
import { CodeContext } from './context';

export class TerminalCollector implements vscode.Disposable {
    readonly history = new TerminalHistory();
    private subscriptions: vscode.Disposable[] = [];
    private enabled = false;
    private sequence = 0;
    private generation = 0;
    private target?: vscode.Terminal;

    constructor(private readonly context: () => CodeContext | undefined, private readonly notify: (message: string) => void) {}

    start(): void {
        const terminal = vscode.window.activeTerminal;
        if (!terminal?.shellIntegration) {
            throw new Error('셸 연동이 활성화된 터미널을 열고 다시 눌러 주세요. 자동 수집이 어려우면 패널에 오류 메시지를 직접 입력할 수 있습니다.');
        }
        if (this.enabled && this.target === terminal) { this.notify('이 터미널의 오류 수집 중입니다. 코드를 선택하고 실행해 주세요.'); return; }
        this.dispose();
        this.target = terminal;
        this.enabled = true;
        const generation = this.generation;
        this.subscriptions.push(vscode.window.onDidStartTerminalShellExecution(event => {
            if (event.terminal !== terminal) return;
            const context = this.context();
            const command = event.execution.commandLine.value;
            const cwd = event.terminal.shellIntegration?.cwd?.fsPath;
            // read는 시작 이벤트 안에서 즉시 호출해야 첫 출력을 놓치지 않습니다.
            const stream = event.execution.read();
            const id = ++this.sequence;
            const output = new OutputBuffer();
            void (async () => {
                try {
                    for await (const chunk of stream) {
                        if (generation !== this.generation) break;
                        output.append(chunk);
                    }
                    if (generation !== this.generation) return;
                    const text = output.text;
                    if (!text.trim()) return;
                    const paired = terminalCodeContext(context ? { code: context.code, path: context.uri.fsPath } : undefined, command, text, cwd);
                    this.history.add({ id, label: `수집 ${generation} · 실행 ${id} · 선택 코드: ${context?.file || '없음'}`, output: text, code: paired.code, truncated: output.truncated, notice: paired.notice });
                    this.notify('터미널 출력을 수집했습니다. ‘터미널 오류 가져오기’에서 해당 실행을 선택해 주세요.');
                } catch {
                    if (generation === this.generation) this.notify('터미널 출력을 수집하지 못했습니다. 다시 실행하거나 오류를 직접 입력해 주세요.');
                }
            })();
        }));
        this.subscriptions.push(vscode.window.onDidCloseTerminal(closed => {
            if (closed === terminal) {
                this.dispose();
                this.notify('수집 대상 터미널이 닫혔습니다. 새 터미널에서 수집을 다시 시작해 주세요.');
            }
        }));
        this.notify('수집을 시작했습니다. 파이썬 코드를 선택하고 이 터미널에서 실행해 주세요.');
    }

    dispose(): void {
        this.generation++;
        this.enabled = false;
        this.target = undefined;
        for (const sub of this.subscriptions.splice(0)) sub.dispose();
    }
}
