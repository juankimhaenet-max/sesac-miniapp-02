import { ChildProcess, spawn, SpawnOptions } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { randomBytes } from 'node:crypto';

type ServerState = 'ready' | 'offline' | 'occupied';

export async function probeServer(port = 8766, token?: string): Promise<ServerState> {
    let response: Response;
    try { response = await fetch(`http://127.0.0.1:${port}/health`, { headers: token ? { Authorization: 'Bearer ' + token } : {}, signal: AbortSignal.timeout(1000) }); }
    catch { return 'offline'; }
    try {
        if (!response.ok) return 'occupied';
        const health = await response.json() as { status?: string; service?: string; managed?: boolean };
        if (token && !health.managed) return 'occupied';
        if (health.status !== 'ok') return 'occupied';
        if (health.service === 'sesac-error-helper') return 'ready';
        if (health.service) return 'occupied';
        // 이미 켜 둔 이전 버전 서버도 확인한 뒤 재사용합니다.
        const schema = await fetch(`http://127.0.0.1:${port}/openapi.json`, { signal: AbortSignal.timeout(1000) });
        const data = await schema.json() as { info?: { title?: string } };
        return schema.ok && data.info?.title === '파이썬 AI 오류 해결 도우미' ? 'ready' : 'occupied';
    } catch { return 'occupied'; }
}

interface ServerOptions {
    directory: () => Promise<string>;
    uvCommand?: () => string;
    port?: number;
    startupTimeout?: number;
    pollInterval?: number;
    launch?: (command: string, args: string[], options: SpawnOptions) => ChildProcess;
    privateServer?: boolean;
    environment?: () => Promise<NodeJS.ProcessEnv>;
}

export class LocalServer {
    private child?: ChildProcess;
    private pending?: Promise<void>;
    private disposed = false;
    private cleanup?: Promise<void>;
    private port: number;
    private readonly token?: string;
    constructor(private readonly options: ServerOptions) {
        this.port = options.port ?? 8766;
        this.token = options.privateServer ? randomBytes(32).toString('hex') : undefined;
    }
    get url(): string { return `http://127.0.0.1:${this.port}`; }
    get headers(): Record<string, string> { return this.token ? { Authorization: 'Bearer ' + this.token } : {}; }

    ensureRunning(): Promise<void> {
        if (this.disposed) return Promise.reject(new Error('확장이 종료되어 서버를 시작하지 않았습니다.'));
        if (!this.pending) this.pending = this.start().finally(() => { this.pending = undefined; });
        return this.pending;
    }

    private async start(): Promise<void> {
        let initial = await probeServer(this.port, this.token);
        if (this.options.privateServer && initial === 'occupied') {
            while (initial === 'occupied' && this.port < (this.options.port ?? 8766) + 20) {
                this.port++;
                initial = await probeServer(this.port, this.token);
            }
        }
        const port = this.port;
        if (this.disposed) throw new Error('서버 시작이 취소되었습니다.');
        if (initial === 'ready') return;
        if (initial === 'occupied') throw new Error(`${port} 포트를 다른 프로그램이 사용하고 있습니다. 해당 프로그램의 포트를 확인해 주세요.`);
        const directory = await this.options.directory();
        const environment = { ...process.env, ...await this.options.environment?.() };
        if (this.token) environment.ERROR_HELPER_SERVER_TOKEN = this.token;
        if (this.disposed) throw new Error('서버 시작이 취소되었습니다.');
        // 이전 요청에서 시작 중인 프로세스가 남았다면 중복 실행하지 않습니다.
        await this.stopOwned();
        if (this.disposed) throw new Error('서버 시작이 취소되었습니다.');
        const launch = this.options.launch ?? spawn;
        const child = launch(this.options.uvCommand?.() || 'uv', ['run', '--locked', 'uvicorn', 'backend:app', '--host', '127.0.0.1', '--port', String(port)], { cwd: directory, env: environment, windowsHide: true, stdio: 'ignore' });
        this.child = child;
        let failed: Error | undefined;
        let exitedAt: number | undefined;
        child.once('error', () => { failed = new Error('uv를 실행하지 못했습니다. uv 설치와 오류 도우미의 uv 실행 파일 설정을 확인해 주세요.'); });
        child.once('exit', () => { exitedAt = Date.now(); if (this.child === child) this.child = undefined; });
        const deadline = Date.now() + (this.options.startupTimeout ?? 60000);
        try {
            while (Date.now() < deadline) {
                if (this.disposed) throw new Error('서버 시작이 취소되었습니다.');
                const state = await probeServer(port, this.token);
                if (state === 'ready') return;
                if (failed) throw failed;
                if (state === 'occupied') {
                    if (this.options.privateServer && port < (this.options.port ?? 8766) + 20) {
                        await this.stopOwned();
                        this.port++;
                        return this.start();
                    }
                    throw new Error(`${port} 포트에서 분석 서버를 확인하지 못했습니다. 포트 사용 상태를 확인해 주세요.`);
                }
                // 다른 VS Code 창이 먼저 서버를 시작하는 경우 잠시 기다려 재사용합니다.
                if (exitedAt && Date.now() - exitedAt > 500) throw new Error('내장 서버를 시작하지 못했습니다. uv 설치와 인터넷 연결을 확인하고 설치 안내를 열어 주세요.');
                await delay(this.options.pollInterval ?? 200);
            }
            throw new Error('분석 서버 시작 시간이 초과되었습니다. 네트워크와 uv 설치 상태를 확인한 뒤 다시 분석해 주세요.');
        } catch (error) { await this.stopOwned(); throw error; }
    }

    private async stopOwned(): Promise<void> {
        const child = this.child;
        this.child = undefined;
        if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return;
        const exited = new Promise<void>(resolve => child.once('exit', () => resolve()));
        if (process.platform === 'win32') {
            await new Promise<void>(resolve => {
                const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
                killer.once('error', () => { child.kill(); resolve(); });
                killer.once('exit', () => resolve());
            });
        } else child.kill();
        await Promise.race([exited, delay(3000)]);
    }

    dispose(): Promise<void> { this.disposed = true; return this.cleanup ??= this.stopOwned(); }
}
