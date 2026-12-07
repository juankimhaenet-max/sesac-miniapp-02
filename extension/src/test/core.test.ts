import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { preferredDiagnostics, OutputBuffer, TerminalHistory, validateInput, terminalCodeContext } from '../core';

test('선택 영역과 겹치는 진단 우선, 없으면 현재 파일 진단 유지', () => {
    const near = { startLine: 2, endLine: 2, message: '가까운 오류' };
    const far = { startLine: 8, endLine: 8, message: '다른 줄 오류' };
    assert.deepEqual(preferredDiagnostics([near, far], 1, 3), [near]);
    assert.deepEqual(preferredDiagnostics([near, far], 4, 5), [near, far]);
    assert.deepEqual(preferredDiagnostics([], 0, 1), []);
});

test('터미널 제어문자 제거, 출력 길이 제한 및 생략 표시', () => {
    const output = new OutputBuffer(20);
    output.append('\u001b[31mName');
    output.append('Error\u001b[0m\r\n');
    assert.equal(output.text, 'NameError\n');
    assert.equal(output.truncated, false);
    output.append('x'.repeat(30));
    assert.equal(output.text.length, 20);
    assert.equal(output.truncated, true);
    const split = new OutputBuffer();
    split.append('\u001b[3');
    split.append('1m오류\u001b[0m');
    assert.equal(split.text, '오류');
});

test('최근 실행 다섯 개를 분리하고 다른 실행과 합치지 않음', () => {
    const history = new TerminalHistory();
    for (let i = 0; i < 6; i++) history.add({ id: i, output: String(i), code: `print(${i})`, label: `실행 ${i}`, truncated: false });
    assert.equal(history.items.length, 5);
    assert.equal(history.items[0].id, 5);
    assert.equal(history.items[4].id, 1);
    assert.equal(history.items[0].code, 'print(5)');
});

test('빈 입력과 길이 초과를 요청 전에 안내', () => {
    assert.match(validateInput('', '오류')!, /코드/);
    assert.match(validateInput('print(x)', '')!, /오류/);
    assert.match(validateInput('x'.repeat(20001), '오류')!, /20,000/);
    assert.equal(validateInput('print(x)', 'NameError'), undefined);
});

test('실행한 파일과 선택한 파일이 다르면 코드를 섞지 않음', () => {
    const selected = { code: 'print(message)', path: 'C:\\work\\a.py' };
    const mismatch = terminalCodeContext(selected, 'python b.py', 'File "C:\\work\\b.py", line 1\nNameError', 'C:\\work');
    assert.equal(mismatch.code, '');
    assert.match(mismatch.notice, /다릅니다/);
    const same = terminalCodeContext(selected, 'python a.py', 'File "C:\\work\\a.py", line 1\nNameError', 'C:\\work');
    assert.equal(same.code, selected.code);
    const inline = terminalCodeContext(selected, 'python -c "print(message)"', 'File "<string>", line 1\nNameError');
    assert.equal(inline.code, selected.code);
    assert.match(inline.notice, /확인/);
});
