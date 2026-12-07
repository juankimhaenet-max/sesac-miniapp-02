import MarkdownIt from 'markdown-it';

const markdown = new MarkdownIt({ html: false, breaks: true, linkify: false });
// 설명은 읽기 전용입니다. 모델이 반환한 링크나 이미지를 실행·요청하지 않습니다.
markdown.renderer.rules.link_open = () => '<span class="result-link">';
markdown.renderer.rules.link_close = () => '</span>';
markdown.renderer.rules.image = (tokens, index) => markdown.utils.escapeHtml(tokens[index].content);

export function renderExplanation(text: string): string {
    let fence: { character: string; length: number } | undefined;
    const lines = text.split('\n').map(line => {
        const delimiter = line.match(/^\s{0,3}(`{3,}|~{3,})/);
        if (delimiter) {
            if (!fence) fence = { character: delimiter[1][0], length: delimiter[1].length };
            else if (delimiter[1][0] === fence.character && delimiter[1].length >= fence.length) fence = undefined;
            return line;
        }
        if (fence || /^(?: {4}| {0,3}\t)/.test(line)) return line;
        const title = line.match(/^[ \t]*(?:#{1,6}[ \t]*)?(?:[1-4][.)][ \t]*)?(?:\*\*)?(오류 뜻|예상 원인|수정 방법|수정 예시|코드 예시)(?=\*\*|[ \t:：]|$)(?:\*\*)?[ \t]*[:：]?[ \t]*(.*)$/);
        return title ? `\n### ${title[1]}\n\n${title[2]}` : line;
    });
    return markdown.render(lines.join('\n'));
}

export function renderAnalysis(text: string): { explanationHtml: string; diagramSource: string; diagramError: string } {
    const diagrams = markdown.parse(text, {}).filter(token => token.type === 'fence' && token.info.trim().toLowerCase() === 'mermaid');
    if (!diagrams.length) return { explanationHtml: renderExplanation(text), diagramSource: '', diagramError: '' };
    const hiddenLines = new Set<number>();
    for (const diagram of diagrams) if (diagram.map) {
        for (let line = diagram.map[0]; line < diagram.map[1]; line++) hiddenLines.add(line);
    }
    const explanationHtml = renderExplanation(text.split('\n').filter((_line, index) => !hiddenLines.has(index)).join('\n'));
    const source = diagrams[0].content.trim();
    const blocked = source.length > 5000 || !/^flowchart\s+TD\b/.test(source)
        || /%%\{|^\s*---|\bclick\s|<\s*[a-z/!]|(?:https?|javascript|data|file):/im.test(source);
    return {
        explanationHtml,
        diagramSource: blocked ? '' : source,
        diagramError: blocked ? '다이어그램 형식을 확인하지 못했습니다. 기존 설명을 참고해 주세요.' : '',
    };
}
