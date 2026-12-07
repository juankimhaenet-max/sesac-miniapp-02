import * as vscode from 'vscode';
import { preferredDiagnostics } from './core';

export interface CodeContext { code: string; file: string; startLine: number; endLine: number; uri: vscode.Uri }

export function selectionContext(editor: vscode.TextEditor | undefined): CodeContext {
    if (!editor || editor.document.languageId !== 'python') throw new Error('파이썬 파일을 열어 주세요.');
    if (editor.selection.isEmpty) throw new Error('가져올 파이썬 코드를 먼저 선택해 주세요.');
    const { start, end } = editor.selection;
    return {
        code: editor.document.getText(editor.selection), uri: editor.document.uri,
        file: editor.document.uri.path.split('/').pop() || '파이썬 코드',
        startLine: start.line, endLine: end.character === 0 && end.line > start.line ? end.line - 1 : end.line,
    };
}

export function diagnosticsFor(context: CodeContext) {
    const items = vscode.languages.getDiagnostics(context.uri)
        .filter(d => d.severity === vscode.DiagnosticSeverity.Error || d.severity === vscode.DiagnosticSeverity.Warning)
        .map(d => ({ startLine: d.range.start.line, endLine: d.range.end.line, message: d.message, source: d.source }));
    return preferredDiagnostics(items, context.startLine, context.endLine);
}

interface ProblemTarget {
    uri: string; version: number; message: string;
    startLine: number; startCharacter: number; endLine: number; endCharacter: number;
}

export const problemActions: vscode.CodeActionProvider = {
    provideCodeActions(document, range, context) {
        if (context.only && !context.only.contains(vscode.CodeActionKind.QuickFix)) return [];
        const overlapping = context.diagnostics.filter(d =>
            d.severity <= vscode.DiagnosticSeverity.Warning && !!d.range.intersection(range));
        const exact = overlapping.filter(d => d.range.isEqual(range));
        const diagnostics = exact.length ? exact : overlapping;
        return diagnostics.map(diagnostic => {
            const title = diagnostics.length === 1 ? 'AI로 해결' : `AI로 해결: ${diagnostic.message.slice(0, 60)}`;
            const action = new vscode.CodeAction(title, vscode.CodeActionKind.QuickFix);
            action.diagnostics = [diagnostic];
            const target: ProblemTarget = {
                uri: document.uri.toString(), version: document.version, message: diagnostic.message,
                startLine: diagnostic.range.start.line, startCharacter: diagnostic.range.start.character,
                endLine: diagnostic.range.end.line, endCharacter: diagnostic.range.end.character,
            };
            action.command = { title, command: 'sesacErrorHelper.solveProblem', arguments: [target] };
            return action;
        });
    },
};

export async function problemContext(value: unknown): Promise<CodeContext & { message: string }> {
    const target = value as Partial<ProblemTarget> | undefined;
    const coordinates = [target?.startLine, target?.startCharacter, target?.endLine, target?.endCharacter];
    if (!target || typeof target.uri !== 'string' || typeof target.message !== 'string' || !target.message.trim()
        || !Number.isInteger(target.version) || !coordinates.every(n => Number.isInteger(n) && Number(n) >= 0)) {
        throw new Error('문제 창의 파이썬 오류를 우클릭한 뒤 AI로 해결을 눌러 주세요.');
    }
    const uri = vscode.Uri.parse(target.uri, true);
    const document = await vscode.workspace.openTextDocument(uri);
    if (document.languageId !== 'python') throw new Error('파이썬 파일의 오류를 선택해 주세요.');
    if (document.version !== target.version) throw new Error('코드가 변경되었습니다. 문제 창에서 오류를 다시 선택해 주세요.');
    const range = new vscode.Range(target.startLine!, target.startCharacter!, target.endLine!, target.endCharacter!);
    const diagnostic = vscode.languages.getDiagnostics(uri).find(d => d.message === target.message && d.range.isEqual(range));
    if (!diagnostic) throw new Error('문제 항목이 변경되거나 사라졌습니다. 문제 창에서 오류를 다시 선택해 주세요.');
    const startLine = Math.max(0, diagnostic.range.start.line - 5);
    const endLine = Math.min(document.lineCount - 1, diagnostic.range.end.line + 5);
    const code = document.getText(new vscode.Range(startLine, 0, endLine, document.lineAt(endLine).text.length));
    if (!code.trim()) throw new Error('오류 주변에 분석할 코드가 없습니다. 코드를 확인해 주세요.');
    return { code, file: uri.path.split('/').pop() || '파이썬 코드', uri, startLine, endLine, message: diagnostic.message };
}
