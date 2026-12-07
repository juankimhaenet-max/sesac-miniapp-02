import { randomBytes } from 'node:crypto';

export function createPanelHtml(mermaidUri?: string): string {
    const nonce = randomBytes(16).toString('hex');
    const diagramScript = mermaidUri ? `<script nonce="${nonce}" src="${mermaidUri.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></script>` : '';
    return `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
<style nonce="${nonce}">
:root{color-scheme:light dark;--ink:var(--vscode-foreground,#ddd);--muted:var(--vscode-descriptionForeground,#a6a6a6);--line:var(--vscode-widget-border,#454545);--accent:var(--vscode-textLink-foreground,#75beff)}
*{box-sizing:border-box}body{margin:0;padding:20px 16px 24px;background:var(--vscode-sideBar-background,#252526);color:var(--ink);font:13px/1.7 var(--vscode-font-family,system-ui,sans-serif)}
h1,h2,h3,p{margin:0}button,textarea,select{font:inherit}button,summary{touch-action:manipulation}button{cursor:pointer;border:1px solid transparent;border-radius:4px;padding:6px 10px;line-height:1.5}
button:focus-visible,summary:focus-visible,textarea:focus-visible,select:focus-visible{outline:2px solid var(--vscode-focusBorder,#007fd4);outline-offset:2px}button:disabled{opacity:.5;cursor:wait}[hidden]{display:none!important}
.header-row{display:flex;align-items:center;justify-content:space-between;gap:8px}h1{font-size:17px;font-weight:600;letter-spacing:-.3px}.subtitle{color:var(--muted);font-size:12px;margin-top:5px}
.badge{flex-shrink:0;color:var(--muted);font-size:11px;border:1px solid var(--line);padding:1px 7px;border-radius:4px}.badge.busy{color:var(--accent);border-color:var(--accent)}
.analysis{margin:23px 0 20px}.section-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}h2{font-size:13px;font-weight:600}.quiet-button{background:transparent;border-color:var(--line);color:var(--ink);font-size:12px;padding:4px 9px}.quiet-button:hover{background:var(--vscode-toolbar-hoverBackground,#ffffff12)}
.origin{color:var(--muted);font-size:11px;overflow-wrap:anywhere;margin-bottom:10px}.notice{font-size:12px;color:var(--muted);overflow-wrap:anywhere;margin-bottom:14px;border-left:2px solid var(--accent);padding-left:10px}.notice:empty{display:none}
.empty{padding:16px 0 24px}.empty-title{font-size:15px;font-weight:500;margin-bottom:9px}.empty p+p{color:var(--muted);font-size:12px}.instruction{display:block;margin-top:9px;color:var(--ink)}
.result{overflow-wrap:anywhere}.result h3{font-size:14px;line-height:1.5;margin:24px 0 9px;font-weight:600}.result h3:first-child{margin-top:4px}.result h3:not(:first-child){border-top:1px solid var(--line);padding-top:18px}.result h1,.result h2,.result h4{font-size:14px;margin:18px 0 8px}.result p{margin:9px 0}.result ul,.result ol{padding-left:22px;margin:8px 0}.result li{margin:5px 0}.result blockquote{margin:12px 0;padding-left:12px;border-left:2px solid var(--line);color:var(--muted)}
.result code{font:12px/1.65 var(--vscode-editor-font-family,monospace);background:var(--vscode-textCodeBlock-background,#ffffff0a);padding:1px 4px;border-radius:3px}.result pre{overflow-x:auto;max-width:100%;margin:12px 0;padding:12px;border:1px solid var(--line);border-radius:5px;background:var(--vscode-textCodeBlock-background,#1b1b1b);white-space:pre}.result pre code{padding:0;background:none;border-radius:0}.result table{display:block;overflow-x:auto;border-collapse:collapse;max-width:100%}.result th,.result td{border:1px solid var(--line);padding:5px 8px}.result-link{color:var(--accent)}
.diagram-section{border-top:1px solid var(--line);padding-top:18px;margin-top:22px}.diagram-section h3{font-size:14px;font-weight:600}.diagram-section .helper{margin:5px 0 12px}.diagram-canvas{overflow-x:auto;max-width:100%;padding:10px 2px}.diagram-canvas svg{display:block;max-width:100%;height:auto;margin:auto}.diagram-status{font-size:12px;color:var(--muted)}.diagram-source{white-space:pre;overflow:auto;font:11px/1.6 var(--vscode-editor-font-family,monospace);max-height:220px}
.setup{margin-top:18px;border:1px solid var(--line);border-radius:5px;padding:12px}.setup p{font-size:12px;color:var(--muted);margin-top:6px}
details{border-top:1px solid var(--line)}summary{cursor:pointer;padding:13px 0;font-size:12px;font-weight:500;list-style-position:inside}summary::marker{color:var(--muted)}.detail-body{padding:0 0 16px}.helper{font-size:11px;color:var(--muted);margin-bottom:12px}
label{display:block;font-size:12px;margin:12px 0 5px}textarea,select{width:100%;border:1px solid var(--vscode-input-border,var(--line));border-radius:4px;color:var(--vscode-input-foreground,var(--ink));background:var(--vscode-input-background,#313131);padding:7px 8px}textarea{resize:vertical;min-height:70px;font:12px/1.65 var(--vscode-editor-font-family,monospace)}select{font-size:12px}.primary{background:var(--vscode-button-background,#0e639c);color:var(--vscode-button-foreground,#fff);margin-top:12px;width:100%}.primary:hover{background:var(--vscode-button-hoverBackground,#1177bb)}.tool{display:block;width:100%;text-align:left;background:var(--vscode-button-secondaryBackground,#3a3d41);color:var(--vscode-button-secondaryForeground,var(--ink));margin-top:8px;font-size:12px}.tool:hover{background:var(--vscode-button-secondaryHoverBackground,#45494e)}
@media(max-width:260px){body{padding:14px 10px}h1{font-size:15px}.header-row{flex-wrap:wrap}.section-heading{flex-wrap:wrap}}
</style></head><body>
<header><div class="header-row"><h1>오류 분석</h1><span id="badge" class="badge">대기 중</span></div><p class="subtitle">오류를 이해하고, 한 단계씩 고쳐 보세요.</p></header>
<section id="setup" class="setup" hidden><h2>처음 사용하시나요?</h2><p>본인의 Solar API 키를 한 번 설정해 주세요. 키는 VS Code 비밀 저장소에 보관합니다.</p><p>분석을 누르면 코드와 오류 메시지가 Upstage로 전송되며, 사용량은 본인 계정에 적용됩니다.</p><button class="primary" type="button" data-command="configureApiKey">Solar API 키 설정</button><button class="tool" type="button" data-command="openGuide">처음 설치 안내</button></section>
<main><section class="analysis" aria-labelledby="result-title" id="analysis">
<div class="section-heading"><h2 id="result-title">분석 결과</h2><button class="quiet-button" id="analyze" type="button">분석하기</button></div>
<p id="origin" class="origin" hidden></p><p id="notice" class="notice" role="status" aria-live="polite"></p>
<div id="empty" class="empty"><p class="empty-title">어떤 오류가 생겼나요?</p><p>문제 창에서 오류를 우클릭하면<br>코드와 오류를 자동으로 가져옵니다.<span class="instruction">오류 우클릭 → AI로 해결</span></p></div>
<article id="result" class="result" aria-label="오류 분석 설명" aria-live="polite" hidden></article>
<section id="diagram-section" class="diagram-section" aria-labelledby="diagram-title" hidden>
<h3 id="diagram-title">흐름으로 이해하기</h3><p class="helper">위 설명을 보조하는 그림입니다. 오류와 수정 후 흐름을 함께 확인해 보세요.</p>
<p id="diagram-status" class="diagram-status" role="status"></p><div id="diagram" class="diagram-canvas" aria-label="오류와 수정 흐름 다이어그램"></div>
<details id="diagram-code"><summary>Mermaid 코드 보기</summary><pre id="diagram-source" class="diagram-source"></pre></details>
</section>
</section>
<details id="input-details"><summary>가져온 내용 확인 · 직접 입력</summary><div class="detail-body">
<p class="helper">분석에 사용한 내용을 확인하거나 직접 수정할 수 있습니다.</p>
<label for="code">분석할 코드</label><textarea id="code" rows="5" spellcheck="false"></textarea>
<label for="source">오류 출처</label><select id="source"><option value="diagnostic">문제 창</option><option value="terminal">터미널</option></select>
<label for="error">오류 메시지</label><textarea id="error" rows="4" spellcheck="false"></textarea>
<button id="analyze-input" class="primary" type="button">오류 분석하기</button>
</div></details>
<details id="tools-details"><summary>코드·터미널에서 가져오기</summary><div class="detail-body">
<p class="helper">선택한 코드나 터미널 오류도 가져올 수 있습니다.</p>
<button class="tool" data-command="collect" type="button">선택 코드와 문제 창 오류 가져오기</button>
<button class="tool" data-command="startTerminal" type="button">터미널 오류 수집 시작</button>
<button class="tool" data-command="importTerminal" type="button">수집한 터미널 오류 가져오기</button>
<button class="tool" data-command="configureApiKey" type="button">Solar API 키 변경</button>
<button class="tool" data-command="deleteApiKey" type="button">저장한 API 키 삭제</button>
<button class="tool" data-command="openGuide" type="button">설치·사용 안내</button>
</div></details></main>
${diagramScript}<script nonce="${nonce}">
const api=acquireVsCodeApi();const el=id=>document.getElementById(id);
const fields=()=>({code:el('code').value,error_message:el('error').value,source:el('source').value});
let lastExplanation='',wasBusy=false;
let diagramVersion=0,lastDiagramKey='',lastDiagramState=null,diagramQueue=Promise.resolve();
function clearDiagram(){diagramVersion++;lastDiagramKey='';lastDiagramState=null;el('diagram').replaceChildren();el('diagram-section').hidden=true;el('diagram-source').textContent='';el('diagram-status').textContent='';}
function drawDiagram(source,error){
 lastDiagramState={source,error};
 if(!source&&!error){clearDiagram();return;}
 const background=getComputedStyle(document.body).backgroundColor.match(/[0-9.]+/g)||['0','0','0'];
 const dark=background.slice(0,3).reduce((sum,n)=>sum+Number(n),0)<384;
 const key=source+'|'+error+'|'+dark;if(key===lastDiagramKey)return;lastDiagramKey=key;
 const version=++diagramVersion;el('diagram-section').hidden=false;el('diagram').replaceChildren();el('diagram-source').textContent=source;el('diagram-code').hidden=!source;
 el('diagram-status').textContent=error||'다이어그램을 그리고 있습니다…';if(error)return;
 diagramQueue=diagramQueue.catch(()=>{}).then(async()=>{
  if(version!==diagramVersion)return;
  try{
   if(typeof mermaid==='undefined')throw new Error('Mermaid를 불러오지 못했습니다.');
   mermaid.initialize({startOnLoad:false,securityLevel:'strict',suppressErrorRendering:true,maxTextSize:5000,maxEdges:30,htmlLabels:false,theme:dark?'dark':'default',fontFamily:getComputedStyle(document.body).fontFamily,flowchart:{htmlLabels:false,useMaxWidth:true},secure:['secure','securityLevel','startOnLoad','maxTextSize','maxEdges','suppressErrorRendering','htmlLabels','flowchart','theme']});
   const valid=await mermaid.parse(source,{suppressErrors:true});if(!valid)throw new Error('잘못된 다이어그램 문법');
   const rendered=await mermaid.render('error-flow-'+version,source);
   if(version!==diagramVersion)return;
   el('diagram').innerHTML=rendered.svg;el('diagram-status').textContent='';
  }catch{
   if(version===diagramVersion){el('diagram').replaceChildren();el('diagram-status').textContent='다이어그램을 그리지 못했습니다. 위 설명은 계속 확인할 수 있습니다.';}
  }
 });
}
new MutationObserver(()=>{if(lastDiagramState)drawDiagram(lastDiagramState.source,lastDiagramState.error);}).observe(document.body,{attributes:true,attributeFilter:['class','data-vscode-theme-id']});
function clearResult(){clearDiagram();el('result').replaceChildren();el('result').hidden=true;el('empty').hidden=false;el('badge').textContent='입력 중';}
function analyze(){clearResult();el('notice').textContent='';const input=fields();if(!input.code.trim()||!input.error_message.trim())el('input-details').open=true;api.postMessage({type:'analyze',...input});}
document.querySelectorAll('[data-command]').forEach(button=>button.addEventListener('click',()=>api.postMessage({type:'command',name:button.dataset.command})));
el('analyze').addEventListener('click',analyze);el('analyze-input').addEventListener('click',analyze);
['code','error','source'].forEach(id=>el(id).addEventListener('input',()=>{clearResult();el('notice').textContent='';api.postMessage({type:'edit',...fields()});}));
window.addEventListener('message',event=>{
 const s=event.data;const hasResult=Boolean(s.explanation&&s.explanation.trim());
 el('setup').hidden=!s.needsSetup;
 el('code').value=s.code;el('error').value=s.error_message;el('source').value=s.source;
 el('origin').textContent=s.origin;el('origin').hidden=!s.origin;el('notice').textContent=s.notice;
 if(s.explanationHtml)el('result').innerHTML=s.explanationHtml;else el('result').textContent=s.explanation;
 el('result').hidden=!hasResult;el('empty').hidden=hasResult||s.busy;
 if(hasResult&&!s.busy)drawDiagram(s.diagramSource||'',s.diagramError||'');else clearDiagram();
 el('badge').textContent=s.busy?'분석 중':hasResult?'완료':s.code||s.error_message?'분석 준비':'대기 중';
 el('badge').classList.toggle('busy',s.busy);el('analysis').setAttribute('aria-busy',String(s.busy));
 el('analyze').textContent=hasResult?'다시 분석':'분석하기';document.querySelectorAll('button,textarea,select').forEach(e=>e.disabled=s.busy);
 if((s.busy&&!wasBusy)||(hasResult&&s.explanation!==lastExplanation)){el('input-details').open=false;window.scrollTo(0,0);}
 wasBusy=s.busy;lastExplanation=s.explanation;
});
api.postMessage({type:'ready'});
</script></body></html>`;
}
