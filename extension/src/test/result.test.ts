import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { renderExplanation, renderAnalysis } from '../result';

test('분석의 네 항목과 수정 코드를 구분해 표시', () => {
    const result = renderExplanation('1. **오류 뜻**\n변수를 찾을 수 없습니다.\n\n2. **예상 원인**\n정의하지 않았습니다.\n\n3. **수정 방법**\n먼저 값을 넣으세요.\n\n4. **수정 예시**\n```python\nmessage = "안녕"\nprint(message)\n```');
    for (const title of ['오류 뜻', '예상 원인', '수정 방법', '수정 예시']) assert.ok(result.includes(`<h3>${title}</h3>`));
    assert.match(result, /<pre><code class="language-python">/);
    assert.ok(result.includes('print(message)'));
});

test('AI 답변의 HTML·이미지·실행 링크를 실행 가능한 요소로 만들지 않음', () => {
    const result = renderExplanation('<script>alert(1)</script>\n<img src=x onerror=alert(1)>\n[실행](command:evil)\n![이미지](https://example.com/image.png)');
    assert.ok(!result.includes('<script'));
    assert.ok(!result.includes('<img'));
    assert.ok(!result.includes('href='));
    assert.ok(result.includes('&lt;script&gt;'));
});

test('제목처럼 보이는 코드와 일반 답변도 그대로 보존', () => {
    const result = renderExplanation('```python\n# 수정 방법\nprint("예상 원인")\n```\n추가 코드가 필요합니다.');
    assert.ok(result.includes('# 수정 방법'));
    assert.ok(!result.includes('<h3>수정 방법'));
    assert.ok(result.includes('추가 코드가 필요합니다.'));
    assert.equal(renderExplanation(''), '');
});

test('들여쓰기 코드 블록의 주석을 설명 제목으로 바꾸지 않음', () => {
    for (const indent of ['    ', '\t']) {
        const result = renderExplanation(`수정 예시\n\n${indent}# 수정 방법\n${indent}message = 1\n${indent}print(message)`);
        assert.ok(result.includes('<pre><code># 수정 방법\n'));
        assert.ok(!result.includes('<h3>수정 방법</h3>'));
    }
});

test('설명과 Python 예시는 유지하고 Mermaid만 보조 그림으로 분리', () => {
    const text = '오류 뜻: 변수가 없습니다.\n\n수정 예시\n```python\nmessage = "안녕"\n```\n\n```mermaid\nflowchart TD\n A["변수 사용"] --> B["정의되지 않아 오류"]\n```';
    const result = renderAnalysis(text);
    assert.ok(result.explanationHtml.includes('변수가 없습니다.'));
    assert.ok(result.explanationHtml.includes('language-python'));
    assert.ok(!result.explanationHtml.includes('language-mermaid'));
    assert.ok(result.diagramSource.startsWith('flowchart TD'));
    assert.equal(result.diagramError, '');
});

test('그림이 없는 기존 답변과 코드 속 Mermaid 문자열 보존', () => {
    const text = '정보가 부족합니다. 코드를 더 보여 주세요.';
    assert.equal(renderAnalysis(text).explanationHtml, renderExplanation(text));
    assert.equal(renderAnalysis(text).diagramSource, '');
    const nested = '````python\n# 예시 문자열\n```mermaid\nflowchart TD\n A --> B\n```\n````';
    assert.equal(renderAnalysis(nested).diagramSource, '');
    assert.ok(renderAnalysis(nested).explanationHtml.includes('flowchart TD'));
});

test('설정 지시·클릭·외부 자료가 포함된 그림은 차단하고 설명 유지', () => {
    for (const source of ['%%{init: {"securityLevel":"loose"}}%%\nflowchart TD\nA --> B', 'flowchart TD\nA --> B\nclick A "https://example.com"', 'sequenceDiagram\n A->>B: 안녕', 'flowchart TD\nA["<img src=x onerror=alert(1)>"]', 'flowchart TD\n' + 'A --> B\n'.repeat(800)]) {
        const result = renderAnalysis('원래 설명입니다.\n```mermaid\n' + source + '\n```');
        assert.ok(result.explanationHtml.includes('원래 설명입니다.'));
        assert.ok(result.diagramError);
        assert.equal(result.diagramSource, '');
    }
});
