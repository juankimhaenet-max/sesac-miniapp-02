import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { renderExplanation } from '../result';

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
