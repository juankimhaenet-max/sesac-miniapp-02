'use strict';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const slides = $$('.slide');
const deviceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let motionChoice = 'system';
try { const saved=localStorage.getItem('ppt-motion-choice'); if(saved==='on'||saved==='off')motionChoice=saved; } catch {}
const reduceMotion = { get matches(){return motionChoice==='off'||(motionChoice==='system'&&deviceMotion.matches);} };
let current = 0;
let chart;

function showSlide(index, focus = false) {
  current = Math.max(0, Math.min(slides.length - 1, index));
  slides.forEach((slide, i) => { slide.hidden = i !== current; });
  $$('.rail button').forEach((button, i) => {
    if (i === current) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
  $('#page-count').innerHTML = `${String(current + 1).padStart(2, '0')} <span>/ 07</span>`;
  $('#slide-name').textContent = slides[current].dataset.title;
  $('#progress-fill').style.width = `${(current + 1) / slides.length * 100}%`;
  $('.progress-track').setAttribute('aria-valuenow', String(current + 1));
  $('#previous').disabled = current === 0;
  $('#next').disabled = current === slides.length - 1;
  $('#slide-announcement').textContent = `${current + 1} / ${slides.length}장. ${slides[current].dataset.title}`;
  history.replaceState(null, '', `#${current + 1}`);
  if (focus) slides[current].querySelector('h1, h2').focus({ preventScroll: true });
  if (current === 5) requestAnimationFrame(initChart);
  document.dispatchEvent(new Event('slidechange'));
}
$$('[data-slide]').forEach(button => button.addEventListener('click', () => showSlide(Number(button.dataset.slide), true)));
$$('[data-go]').forEach(button => button.addEventListener('click', () => showSlide(Number(button.dataset.go), true)));
$('.brand').addEventListener('click', event => { event.preventDefault(); showSlide(0, true); });
$('#previous').addEventListener('click', () => showSlide(current - 1, true));
$('#next').addEventListener('click', () => showSlide(current + 1, true));
document.addEventListener('keydown', event => {
  if ($('#sources-dialog').open || event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input, textarea, select, [contenteditable]')) return;
  let destination;
  if (event.key === 'ArrowRight' || event.key === 'PageDown') destination = current + 1;
  if (event.key === 'ArrowLeft' || event.key === 'PageUp') destination = current - 1;
  if (event.key === 'Home') destination = 0;
  if (event.key === 'End') destination = slides.length - 1;
  if (/^[1-7]$/.test(event.key)) destination = Number(event.key) - 1;
  if (destination !== undefined) { event.preventDefault(); showSlide(destination, true); }
});
window.addEventListener('hashchange', () => { if (/^#[1-7]$/.test(location.hash)) showSlide(Number(location.hash.slice(1)) - 1); });
let touchStart;
$('#presentation').addEventListener('touchstart', e => {
  if (e.target.closest('button, a, canvas, pre')) return;
  touchStart = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
}, { passive: true });
$('#presentation').addEventListener('touchend', e => {
  if (!touchStart) return;
  const dx = e.changedTouches[0].clientX - touchStart.x;
  const dy = e.changedTouches[0].clientY - touchStart.y;
  if (Math.abs(dx) > 85 && Math.abs(dx) > Math.abs(dy) * 1.7) showSlide(current + (dx < 0 ? 1 : -1), true);
  touchStart = undefined;
}, { passive: true });
$$('.tilt').forEach(element => {
  element.addEventListener('pointermove', event => {
    if (reduceMotion.matches || event.pointerType === 'touch') return;
    const rect = element.getBoundingClientRect();
    element.style.setProperty('--rx', `${-(event.clientY - rect.top - rect.height / 2) / rect.height * 5}deg`);
    element.style.setProperty('--ry', `${(event.clientX - rect.left - rect.width / 2) / rect.width * 7}deg`);
  });
  element.addEventListener('pointerleave', () => { element.style.setProperty('--rx', '0deg'); element.style.setProperty('--ry', '0deg'); });
});
$('#fullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else $('#slide-announcement').textContent = '이 브라우저에서는 전체 화면을 지원하지 않습니다.';
  } catch { $('#slide-announcement').textContent = '브라우저에서 전체 화면을 허용하지 않았습니다.'; }
});
document.addEventListener('fullscreenchange', () => {
  $('#fullscreen').setAttribute('aria-label', document.fullscreenElement ? '전체 화면 종료' : '전체 화면으로 보기');
});
$('#sources-open').addEventListener('click', () => $('#sources-dialog').showModal());
$('#sources-close').addEventListener('click', () => $('#sources-dialog').close());
$('#sources-dialog').addEventListener('click', e => { if (e.target === e.currentTarget) { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.currentTarget.close(); } });

const examples = {
  name: { line: '3줄', error: "NameError: name 'message' is not defined", selected: 2 },
  value: { line: '6줄', error: "ValueError: invalid literal for int() with base 10: 'abc'", selected: 5 }
};
const codeLines = ['# example.py', '', 'print(message)', '', '# 숫자로 변환하기', 'number = int("abc")'];
let selectedError = 'name';
function renderCode() {
  $('#demo-code').replaceChildren();
  codeLines.forEach((line, i) => {
    const span = document.createElement('span');
    span.textContent = `${String(i + 1).padStart(2, ' ')}  ${line}`;
    if (i === examples[selectedError].selected) span.className = 'code-selected';
    else span.style.display = 'block';
    $('#demo-code').append(span);
  });
}
$$('[data-error]').forEach(button => button.addEventListener('click', () => {
  selectedError = button.dataset.error;
  $$('[data-error]').forEach(b => { b.classList.toggle('selected', b === button); b.setAttribute('aria-pressed', String(b === button)); });
  renderCode();
  $('#capture-status').textContent = `${examples[selectedError].line} 오류 선택됨`;
  $('#capture-text').textContent = 'AI로 해결을 누르면 선택한 오류의 파일과 메시지를 가져옵니다.';
}));
$('#collect-demo').addEventListener('click', () => {
  $('#capture-status').textContent = `example.py · ${examples[selectedError].line} 수집 완료`;
  $('#capture-text').textContent = examples[selectedError].error;
  $('.capture-result').classList.remove('captured');
  requestAnimationFrame(() => $('.capture-result').classList.add('captured'));
});
$$('[data-flow]').forEach(button => button.addEventListener('click', () => {
  const success = button.dataset.flow === 'after';
  $$('[data-flow]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  $('#flow-code').textContent = success ? 'number = int("123")' : 'number = int("abc")';
  $('#flow-start').textContent = success ? '숫자 문자열 "123"' : '문자열 "abc"';
  $('#flow-end').textContent = success ? '정수 123 · 정상 처리' : 'ValueError 발생';
  $('.flow-graphic').classList.toggle('success', success);
  $('.flow-graphic').setAttribute('aria-label', success ? '숫자 문자열 123을 정수로 변환하여 정상 처리합니다.' : '문자열 abc를 정수로 변환하려 하면 ValueError가 발생합니다.');
}));
const stages = [
  ['선택한 문제의 코드와 오류를 수집합니다.', '문제 창의 진단 위치를 기준으로 주변 코드를 가져옵니다. 터미널 실행별 오류나 직접 입력도 사용할 수 있습니다.'],
  ['로컬에서 입력을 검증하고 분석 요청을 준비합니다.', 'backend.py가 빈 입력과 주제 외 입력 등을 검사하고, error_helper.py가 지시문을 구성합니다. 내장 서버는 인증된 루프백 연결을 사용합니다.'],
  ['solar.py의 chat 함수로 Solar에 요청합니다.', '사용자의 API 키로 코드와 오류를 보내 한국어 설명과 Mermaid 코드를 함께 받습니다. 요금은 사용자 계정에 적용됩니다.'],
  ['기존 설명과 보조 그림을 함께 표시합니다.', '오류 뜻·예상 원인·수정 방법·수정 예시를 구분해 보여 줍니다. 다이어그램 문법에 문제가 있어도 설명은 유지합니다.']
];
$$('[data-stage]').forEach(button => button.addEventListener('click', () => {
  $$('[data-stage]').forEach(b => { b.classList.toggle('selected', b === button); b.setAttribute('aria-pressed', String(b === button)); });
  [$('#stage-title').textContent, $('#stage-text').textContent] = stages[Number(button.dataset.stage)];
}));
function initChart() {
  if (chart) { chart.resize(); return; }
  if (!window.Chart) { $('#tests-chart').setAttribute('aria-label', '차트를 불러오지 못했습니다. 아래 텍스트에서 확장 22개, Python 12개 결과를 확인하세요.'); return; }
  chart = new Chart($('#tests-chart'), {
    type: 'bar',
    data: { labels: ['확장 TypeScript', 'Python API'], datasets: [{ label: '통과한 테스트', data: [22, 12], backgroundColor: ['#1439b0', '#91a5da'], borderRadius: 5, barThickness: 39 }] },
    options: {
      indexAxis: 'y', responsive: true, maintainAspectRatio: false,
      animation: reduceMotion.matches ? false : { duration: 1000 },
      plugins: { legend: { display: false }, tooltip: { displayColors: false, callbacks: { label: c => ` ${c.parsed.x}개 통과` }, bodyFont: { family: 'Paperlogy', size: 14 }, titleFont: { family: 'Paperlogy', size: 14 } } },
      scales: { x: { min: 0, max: 25, ticks: { stepSize: 5, color: '#66718b', font: { family: 'Paperlogy', size: 12 } }, grid: { color: '#e9edf7' }, border: { display: false } }, y: { ticks: { color: '#18213a', font: { family: 'Paperlogy', size: 13 } }, grid: { display: false }, border: { display: false } } }
    }
  });
}
$('#chart-replay').addEventListener('click', () => { if (chart) { chart.reset(); chart.update(); } else initChart(); });
$('#copy-command').addEventListener('click', async () => {
  const command = 'winget install --id=astral-sh.uv -e';
  try {
    await navigator.clipboard.writeText(command);
    $('#copy-command').textContent = '복사됨';
    $('#copy-status').textContent = 'uv 설치 명령을 복사했습니다.';
    setTimeout(() => { $('#copy-command').textContent = '복사'; }, 2200);
  } catch { $('#copy-status').textContent = '자동 복사가 지원되지 않습니다. 표시된 명령을 선택해 복사해 주세요.'; }
});
renderCode();
showSlide(/^#[1-7]$/.test(location.hash) ? Number(location.hash.slice(1)) - 1 : 0);
document.fonts.ready.then(() => { if (chart) chart.update('none'); });

// A visible, narrated motion graphic on every slide.
const motionScenes = [
 ['ERROR','CONTEXT','UNDERSTAND'],['막힌 코드','맥락 수집','이해로 연결'],['오류 선택','주변 코드','자동 수집'],['오류 발생','원인 분석','수정 흐름'],['VS Code','Solar AI','설명과 그림'],['입력 검증','테스트 실행','결과 확인'],['개인 API 키','최초 입력','AI로 해결']
];
const motionLabels = ['오류를 이해로 바꾸는 과정','질문을 준비하는 과정','선택한 오류를 수집하는 과정','오류의 원리를 설명하는 과정','분석 요청이 이동하는 과정','기능을 확인하는 과정','처음 사용하는 순서'];
slides.forEach((slide,i)=>{
 const graphic=document.createElement('div');graphic.className='motion-story';
 graphic.setAttribute('aria-label',motionLabels[i]);
 graphic.innerHTML='<div class="motion-head"><span>FLOW IN MOTION</span><button class="motion-toggle" type="button">모션 일시정지</button></div><div class="motion-track">'+motionScenes[i].map((label,n)=>'<div class="motion-step" style="--step:'+n+'"><span class="motion-orb">'+['!','{ }','✓'][n]+'</span><strong>'+label+'</strong></div>').join('<div class="motion-wire"><i></i></div>')+'</div><div class="motion-caption">'+motionLabels[i]+' · 설명용 시각화</div>';
 slide.append(graphic);
 graphic.querySelector('button').addEventListener('click',e=>{const paused=graphic.classList.toggle('paused');slide.classList.toggle('paused',paused);e.currentTarget.textContent=paused?'모션 재생':'모션 일시정지';});
});

// Timed presenter: opt-in, stoppable, and suspended in background tabs.
let presenting=false, presentationElapsed=0, lastFrame=performance.now(), visualElapsed=0;
const presenter=$('#autoplay'), duration=$('#slide-duration');
function setPresenting(value){
 presenting=value;presenter.textContent=value?'자동 발표 일시정지':'자동 발표 시작';presenter.setAttribute('aria-pressed',String(value));
 $('#autoplay-status').textContent=value?'자동 진행 중':(presentationElapsed?'일시정지':'수동 발표');
}
presenter.addEventListener('click',()=>{if(!presenting&&current===6){showSlide(0,true);}setPresenting(!presenting);});
duration.addEventListener('change',()=>{presentationElapsed=0;});
document.addEventListener('slidechange',()=>{presentationElapsed=0;visualElapsed=0;});
$('#sources-open').addEventListener('click',()=>{if(presenting)setPresenting(false);});
const originalGraphicLabels=['오류 감지','맥락 수집','원인 분석','해결 안내'];
slides.forEach((slide,i)=>{
 const layer=document.createElement('div');layer.className='ambient-motion';layer.setAttribute('aria-hidden','true');
 layer.innerHTML=Array.from({length:6},(_,n)=>'<i style="--n:'+n+'"></i>').join('');slide.prepend(layer);
 if(i===0){const orbit=document.createElement('div');orbit.className='hero-orbit';orbit.setAttribute('aria-hidden','true');orbit.innerHTML='<span>ERROR</span><span>AI</span><span>FIX</span>';$('.hero-art',slide).append(orbit);}
});
function presentationFrame(now){
 const delta=Math.min(now-lastFrame,100);lastFrame=now;
 if(!document.hidden){
  visualElapsed+=delta;
  const scene=slides[current];
  if(!reduceMotion.matches&&!scene.classList.contains('paused')&&!document.body.classList.contains('paused')){
   if(visualElapsed>=10000){visualElapsed=0;replayScene();}
   const phase=Math.floor(visualElapsed/1800)%3;
   $$('.motion-step',scene).forEach((el,n)=>el.classList.toggle('lit',n===phase));
   if(current===4){$$('.pipeline-node',scene).forEach((el,n)=>el.classList.toggle('signal-active',n===Math.floor(visualElapsed/1500)%4));}
   if(current===3){$$('.answer-list p',scene).forEach((el,n)=>el.classList.toggle('signal-active',n===Math.floor(visualElapsed/1700)%4));}
  }
  if(presenting){
   presentationElapsed+=delta;
   const total=Number(duration.value)*1000;
   $('#autoplay-progress').style.width=Math.min(100,presentationElapsed/total*100)+'%';
   $('#autoplay-status').textContent=(current+1)+'/7 · '+Math.max(0,Math.ceil((total-presentationElapsed)/1000))+'초';
   if(presentationElapsed>=total){if(current<6)showSlide(current+1);else{setPresenting(false);presentationElapsed=0;$('#autoplay-status').textContent='발표 완료';$('#slide-announcement').textContent='자동 발표가 끝났습니다.';}}
  }
 }
 requestAnimationFrame(presentationFrame);
}
requestAnimationFrame(presentationFrame);
document.addEventListener('visibilitychange',()=>{lastFrame=performance.now();});

// Cinematic scene changes occupy the whole slide, then reveal the explanation.
const sceneWords=[['ERROR','UNDERSTAND','오류를 이해로.'],['STUCK?','UNLOCK.','막힌 순간을 넘어서.'],['SELECT.','CAPTURE.','선택하면, 맥락까지.'],['WHY?','NOW I SEE.','이유가 보이는 순간.'],['CONTEXT','INTELLIGENCE','흩어진 정보를 연결.'],['CHECK.','CONFIRM.','확인하고, 기록하다.'],['YOUR KEY.','YOUR START.','나의 키로 시작하기.']];
slides.forEach((slide,i)=>{
 slide.dataset.scene=String(i);
 const intro=document.createElement('div');intro.className='cinematic-intro';intro.setAttribute('aria-hidden','true');
 intro.innerHTML='<div class="intro-grid"></div><div class="intro-ring ring-one"></div><div class="intro-ring ring-two"></div><div class="intro-block block-a"></div><div class="intro-block block-b"></div><div class="kinetic-word first-word">'+sceneWords[i][0]+'</div><div class="kinetic-word second-word">'+sceneWords[i][1]+'</div><div class="intro-korean">'+sceneWords[i][2]+'</div><div class="intro-cut"></div>';
 slide.prepend(intro);
 const ribbon=document.createElement('div');ribbon.className='kinetic-ribbon';ribbon.setAttribute('aria-hidden','true');ribbon.innerHTML='<span>'+Array(5).fill(sceneWords[i][1]+' / ').join('')+'</span>';slide.append(ribbon);
});
function replayScene(){const s=slides[current];s.classList.remove('scene-live');void s.offsetWidth;s.classList.add('scene-live');}
document.addEventListener('slidechange',replayScene);
$('#motion-replay').addEventListener('click',replayScene);
replayScene();

// Explicit visitor choice can enable motion without changing OS or browser settings.
const motionMediaRules=[];
for(const sheet of document.styleSheets){
 try{for(const rule of sheet.cssRules){if(rule.media&&rule.conditionText?.includes('prefers-reduced-motion'))motionMediaRules.push({rule,original:rule.media.mediaText});}}catch{}
}
function applyMotionChoice(){
 for(const entry of motionMediaRules){
  entry.rule.media.mediaText=motionChoice==='system'?entry.original:
   ((motionChoice==='on')===entry.original.includes('no-preference')?'all':'not all');
 }
 const off=reduceMotion.matches;
 document.body.classList.toggle('paused',off);
 const button=$('#motion-stop');
 button.textContent=off?(motionChoice==='system'?'기기 설정: 모션 OFF · 켜기':'모션 OFF · 켜기'):'모션 ON · 정지';
 button.setAttribute('aria-pressed',String(!off));
 button.setAttribute('aria-label',off?'모션 켜기':'모션 정지');
 if(!off){visualElapsed=0;replayScene();}
}
$('#motion-stop').addEventListener('click',()=>{
 motionChoice=reduceMotion.matches?'on':'off';
 try{localStorage.setItem('ppt-motion-choice',motionChoice);}catch{}
 applyMotionChoice();
});
deviceMotion.addEventListener('change',()=>{if(motionChoice==='system')applyMotionChoice();});
applyMotionChoice();
