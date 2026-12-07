import { stripVTControlCharacters } from 'node:util';
import * as path from 'node:path';

export interface DiagnosticInfo { startLine: number; endLine: number; message: string }
export function preferredDiagnostics<T extends DiagnosticInfo>(items: T[], start: number, end: number): T[] {
    const nearby = items.filter(d => d.startLine <= end && d.endLine >= start);
    return nearby.length ? nearby : items;
}

export function validateInput(code: string, error: string): string | undefined {
    if (!code.trim()) return '코드를 입력하거나 VS Code에서 선택해 가져와 주세요.';
    if (!error.trim()) return '오류 메시지를 입력하거나 가져와 주세요.';
    if (code.length > 20000 || error.length > 20000) return '코드와 오류 메시지는 각각 20,000자 이하로 입력해 주세요.';
    return undefined;
}

export class OutputBuffer {
    private raw = '';
    truncated = false;
    constructor(private readonly limit = 20000) {}
    append(chunk: string): void {
        this.raw += chunk;
        if (this.raw.length > this.limit + 1024) {
            this.raw = this.raw.slice(-(this.limit + 1024));
            this.truncated = true;
        }
    }
    get text(): string {
        const clean = stripVTControlCharacters(this.raw).replace(/\r\n/g, '\n').replace(/\r/g, '');
        if (clean.length > this.limit) this.truncated = true;
        return clean.slice(-this.limit);
    }
}

export function terminalCodeContext(selected: { code: string; path: string } | undefined, command: string, output: string, cwd?: string): { code: string; notice: string } {
    if (!selected) return { code: '', notice: '실행 당시 선택한 코드가 없습니다. 해당 코드를 입력해 주세요.' };
    const fromCommand = command.match(/(?:^|\s)(?:"([^"\r\n]+\.py)"|'([^'\r\n]+\.py)'|([^\s"']+\.py))(?=\s|$)/);
    const script = fromCommand ? fromCommand[1] || fromCommand[2] || fromCommand[3]
        : output.match(/File ["']([^"'\r\n]+\.py)["']/)?.[1];
    if (script) {
        const knownPath = path.isAbsolute(script) || cwd;
        const same = knownPath ? path.resolve(cwd || '', script).toLowerCase() === path.resolve(selected.path).toLowerCase()
            : path.basename(script).toLowerCase() === path.basename(selected.path).toLowerCase();
        if (!same) return { code: '', notice: '실행한 파일과 편집기에서 선택한 파일이 다릅니다. 오류가 난 파일의 코드를 입력해 주세요.' };
    }
    return { code: selected.code, notice: '편집기에서 선택한 코드입니다. 실제 실행한 코드와 같은지 분석 전에 확인해 주세요.' };
}

export interface TerminalRecord { id: number; label: string; output: string; code: string; truncated: boolean; notice?: string }
export class TerminalHistory {
    readonly items: TerminalRecord[] = [];
    add(item: TerminalRecord): void {
        this.items.unshift(item);
        this.items.splice(5);
    }
}
