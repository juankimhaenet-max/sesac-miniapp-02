interface SecretStore {
    get(key: string): PromiseLike<string | undefined>;
    store(key: string, value: string): PromiseLike<void>;
    delete(key: string): PromiseLike<void>;
}

export class ApiCredentials {
    constructor(private readonly storage: SecretStore) {}
    async get(): Promise<string | undefined> { return (await this.storage.get('upstageApiKey'))?.trim() || undefined; }
    async save(value: string): Promise<void> {
        if (!value.trim() || value.length > 1024 || /[\r\n]/.test(value)) throw new Error('올바른 API 키를 입력해 주세요.');
        await this.storage.store('upstageApiKey', value.trim());
    }
    async clear(): Promise<void> { await this.storage.delete('upstageApiKey'); }
}
