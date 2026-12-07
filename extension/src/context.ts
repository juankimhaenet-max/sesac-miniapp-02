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
