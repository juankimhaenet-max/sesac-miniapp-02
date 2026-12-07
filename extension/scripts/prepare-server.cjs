// 배포에 필요한 서버 코드만 복사합니다. 환경 파일과 개인 설정은 읽거나 포함하지 않습니다.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const destination = path.join(root, 'server');
fs.mkdirSync(destination, { recursive: true });
for (const file of ['backend.py', 'error_helper.py', 'solar.py']) {
    fs.copyFileSync(path.join(root, '..', file), path.join(destination, file));
}
console.log('배포용 서버 코드 3개 준비 완료');
