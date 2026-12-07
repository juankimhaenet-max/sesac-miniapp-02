import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { ApiCredentials } from '../credentials';

test('API 키는 제공된 비밀 저장소에만 저장·조회·삭제', async () => {
    const store = new Map<string, string>();
    const credentials = new ApiCredentials({ get: async key => store.get(key), store: async (key, value) => { store.set(key, value); }, delete: async key => { store.delete(key); } });
    assert.equal(await credentials.get(), undefined);
    await credentials.save('  test-only  ');
    assert.equal(await credentials.get(), 'test-only');
    assert.equal(store.size, 1);
    await credentials.clear();
    assert.equal(await credentials.get(), undefined);
});

test('빈 값이나 여러 줄을 비밀 저장소에 쓰지 않음', async () => {
    let stored = false;
    const credentials = new ApiCredentials({ get: async () => undefined, store: async () => { stored = true; }, delete: async () => {} });
    for (const value of ['', ' ', 'test\nvalue']) await assert.rejects(credentials.save(value), /API 키/);
    assert.equal(stored, false);
});
