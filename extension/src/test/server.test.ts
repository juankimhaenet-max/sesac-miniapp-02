import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createServer } from 'node:http';
import { spawn, ChildProcess } from 'node:child_process';
import { LocalServer, probeServer } from '../server';

async function freePort(): Promise<number> {
    const server = createServer();
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const port = (server.address() as { port: number }).port;
    await new Promise<void>(resolve => server.close(() => resolve()));
    return port;
}

test('개인 서버 시작 도중 다른 창이 포트를 선점하면 다음 포트로 재시도', async () => {
    const port = await freePort();
    const competing = createServer((_req, res) => { res.writeHead(403); res.end('{}'); });
    let launches = 0;
    const manager = new LocalServer({ port, privateServer: true, directory: async () => process.cwd(), startupTimeout: 5000, pollInterval: 25,
        launch: (_command, args, options) => {
            launches++;
            if (launches === 1) {
                competing.listen(port, '127.0.0.1');
                return spawn(process.execPath, ['-e', 'setInterval(()=>{},1000)'], { windowsHide: true, stdio: 'ignore' });
            }
            return spawn(process.execPath, ['-e', `require('node:http').createServer((req,res)=>{if(req.headers.authorization!=='Bearer '+process.env.ERROR_HELPER_SERVER_TOKEN){res.writeHead(403);res.end('{}');return;}res.end(JSON.stringify({status:'ok',service:'sesac-error-helper',managed:true}));}).listen(${args.at(-1)},'127.0.0.1');`], { env: options.env, stdio: 'ignore', windowsHide: true });
        } });
    try {
        await manager.ensureRunning();
        assert.equal(launches, 2);
        assert.ok(!manager.url.endsWith(':' + port));
        assert.equal((await fetch(manager.url + '/health', { headers: manager.headers })).status, 200);
        assert.equal((await fetch(`http://127.0.0.1:${port}/health`)).status, 403);
    } finally {
        await manager.dispose();
        competing.closeAllConnections();
        await new Promise<void>(resolve => competing.close(() => resolve()));
    }
});

function launchFixture(port: number): ChildProcess {
    return spawn(process.execPath, ['-e', `require('node:http').createServer((req,res)=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify({status:'ok',service:'sesac-error-helper'}));}).listen(${port},'127.0.0.1');`], { windowsHide: true, stdio: 'ignore' });
}

test('동시에 요청해도 서버는 한 번만 시작하고 종료 후 다시 시작', async () => {
    const port = await freePort();
    let launches = 0;
    let child: ChildProcess | undefined;
    const manager = new LocalServer({ port, directory: async () => process.cwd(), launch: () => { launches++; return child = launchFixture(port); }, startupTimeout: 5000, pollInterval: 30 });
    try {
        await Promise.all([manager.ensureRunning(), manager.ensureRunning(), manager.ensureRunning()]);
        assert.equal(launches, 1);
        assert.equal(await probeServer(port), 'ready');
        child!.kill();
        await new Promise<void>(resolve => child!.once('exit', () => resolve()));
        await manager.ensureRunning();
        assert.equal(launches, 2);
    } finally { await manager.dispose(); }
    assert.equal(await probeServer(port), 'offline');
});

test('기존 서버는 재사용하고 확장을 종료해도 중지하지 않음', async () => {
    const port = await freePort();
    const server = createServer((_req, res) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ status: 'ok', service: 'sesac-error-helper' })); });
    await new Promise<void>(resolve => server.listen(port, '127.0.0.1', resolve));
    const manager = new LocalServer({ port, directory: async () => { throw new Error('기존 서버가 있으면 폴더를 찾지 않아야 합니다.'); } });
    try {
        await manager.ensureRunning();
        await manager.dispose();
        assert.equal(await probeServer(port), 'ready');
    } finally { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
});

test('이전 버전 서버도 OpenAPI 식별 후 재사용', async () => {
    const port = await freePort();
    const server = createServer((req, res) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(req.url === '/health' ? { status: 'ok' } : { info: { title: '파이썬 AI 오류 해결 도우미' } })); });
    await new Promise<void>(resolve => server.listen(port, '127.0.0.1', resolve));
    try { assert.equal(await probeServer(port), 'ready'); }
    finally { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
});

test('다른 프로그램이 포트를 사용하면 실행하거나 종료하지 않고 안내', async () => {
    const port = await freePort();
    const server = createServer((_req, res) => res.end(JSON.stringify({ status: 'ok', service: 'other' })));
    await new Promise<void>(resolve => server.listen(port, '127.0.0.1', resolve));
    const manager = new LocalServer({ port, directory: async () => { throw new Error('실행하면 안 됨'); } });
    try { await assert.rejects(manager.ensureRunning(), /포트/); }
    finally { await manager.dispose(); server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
});

test('uv 실행 실패를 안내하고 다음 요청에서 재시도 가능', async () => {
    const port = await freePort();
    const manager = new LocalServer({ port, directory: async () => process.cwd(), uvCommand: () => 'error-helper-missing-uv-command', startupTimeout: 1000, pollInterval: 20 });
    try {
        await assert.rejects(manager.ensureRunning(), /uv/);
        await assert.rejects(manager.ensureRunning(), /uv/);
    } finally { await manager.dispose(); }
});

test('시작 제한 시간이 지나면 직접 시작한 프로세스를 정리', async () => {
    const port = await freePort();
    let child: ChildProcess | undefined;
    const manager = new LocalServer({ port, directory: async () => process.cwd(), launch: () => child = spawn(process.execPath, ['-e', 'setInterval(()=>{},1000)'], { windowsHide: true, stdio: 'ignore' }), startupTimeout: 200, pollInterval: 20 });
    try { await assert.rejects(manager.ensureRunning(), /시간/); assert.ok(child?.exitCode !== null || child?.signalCode !== null); }
    finally { await manager.dispose(); }
});

test('개인 서버는 기존 포트를 피하고 비밀은 실행 인수가 아닌 환경으로 전달', async () => {
    const port = await freePort();
    const occupied = createServer((_req, res) => res.end(JSON.stringify({ status: 'ok', service: 'sesac-error-helper' })));
    await new Promise<void>(resolve => occupied.listen(port, '127.0.0.1', resolve));
    let actualArgs: string[] = [];
    let environment: NodeJS.ProcessEnv | undefined;
    const manager = new LocalServer({ port, privateServer: true, directory: async () => process.cwd(), environment: async () => ({ ...process.env, UPSTAGE_API_KEY: 'test-only' }), startupTimeout: 5000, pollInterval: 25,
        launch: (_command, args, options) => {
            actualArgs = args; environment = options.env;
            return spawn(process.execPath, ['-e', `require('node:http').createServer((req,res)=>{if(req.headers.authorization!=='Bearer '+process.env.ERROR_HELPER_SERVER_TOKEN){res.writeHead(403);res.end('{}');return;}res.end(JSON.stringify({status:'ok',service:'sesac-error-helper',managed:true}));}).listen(${args.at(-1)},'127.0.0.1');`], { env: options.env, stdio: 'ignore', windowsHide: true });
        } });
    try {
        await manager.ensureRunning();
        assert.ok(!manager.url.endsWith(':' + port));
        assert.equal(environment?.UPSTAGE_API_KEY, 'test-only');
        assert.ok(environment?.ERROR_HELPER_SERVER_TOKEN);
        assert.ok(!actualArgs.includes('test-only'));
        assert.equal((await fetch(manager.url + '/health')).status, 403);
        assert.equal((await fetch(manager.url + '/health', { headers: manager.headers })).status, 200);
    } finally { await manager.dispose(); occupied.closeAllConnections(); await new Promise<void>(resolve => occupied.close(() => resolve())); }
});
