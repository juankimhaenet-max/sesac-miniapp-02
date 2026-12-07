import json
import unittest
from unittest.mock import patch

import requests
from fastapi.testclient import TestClient

from backend import app
from error_helper import analyze_error


CODE = 'number = int("abc")'
ERROR = "ValueError: invalid literal for int() with base 10: 'abc'"
ANSWER = "오류 뜻: 정수 변환 실패\n예상 원인: abc는 숫자가 아닙니다.\n수정 방법: 숫자 문자열을 사용하세요.\n수정 예시: number = int('123')"


class ErrorHelperTests(unittest.TestCase):
    def setUp(self):
        self.env = patch.dict('os.environ', {'UPSTAGE_API_KEY': 'test-only'})
        self.env.start()
        self.addCleanup(self.env.stop)
        self.chat = patch('error_helper.chat', return_value={'choices': [{'message': {'content': ANSWER}}]}).start()
        self.addCleanup(patch.stopall)
        self.client = TestClient(app)

    def send(self, **changes):
        body = dict(code=CODE, error_message=ERROR, source='terminal')
        body.update(changes)
        return self.client.post('/analyze', json=body)

    def test_normal_answer_and_prompt(self):
        self.assertEqual(analyze_error(CODE, ERROR, 'terminal'), ANSWER)
        messages = self.chat.call_args.args[0]
        self.assertIn('예상 원인', messages[0]['content'])
        self.assertIn('수정 예시', messages[0]['content'])
        self.assertIn('mermaid', messages[0]['content'])
        self.assertIn('flowchart TD', messages[0]['content'])
        self.assertEqual(json.loads(messages[1]['content'])['code'], CODE)
        self.assertEqual(self.chat.call_args.kwargs['timeout'], 60)

    def test_api_success(self):
        response = self.send()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'explanation': ANSWER})

    def test_health_identifies_analysis_server_without_solar(self):
        response = self.client.get('/health')
        self.assertEqual(response.json(), {'status': 'ok', 'service': 'sesac-error-helper'})
        self.chat.assert_not_called()

    def test_private_server_requires_local_token(self):
        with patch.dict('os.environ', {'ERROR_HELPER_SERVER_TOKEN': 'local-test-only'}):
            self.assertEqual(self.client.get('/health').status_code, 403)
            self.assertEqual(self.send().status_code, 403)
            response = self.client.get('/health', headers={'Authorization': 'Bearer local-test-only'})
            self.assertEqual(response.status_code, 200)
            self.assertTrue(response.json()['managed'])
        self.chat.assert_not_called()

    def test_empty_inputs_do_not_call_solar(self):
        for code, error in [('', ''), (' ', ERROR), (CODE, '\n')]:
            with self.subTest(code=code, error=error):
                response = self.send(code=code, error_message=error)
                self.assertEqual(response.status_code, 400)
                self.assertIn('입력', response.json()['detail'])
        self.chat.assert_not_called()

    def test_unrelated_input_does_not_call_solar(self):
        response = self.send(code='오늘 점심 메뉴를 추천해 줘', error_message='파스타가 먹고 싶어')
        self.assertEqual(response.status_code, 400)
        self.assertIn('파이썬 코드와 오류 메시지', response.json()['detail'])
        self.chat.assert_not_called()

    def test_incomplete_python_with_real_diagnostic_is_analyzed(self):
        for code, error in [('1 +', 'SyntaxError: invalid syntax'), ('else', "SyntaxError: expected ':'")]:
            with self.subTest(code=code):
                self.assertEqual(self.send(code=code, error_message=error).status_code, 200)

    def test_oversized_and_malformed_input(self):
        self.assertEqual(self.send(code='x' * 20001).status_code, 400)
        self.assertEqual(self.send(source='other').status_code, 422)
        self.assertEqual(self.client.post('/analyze', json={'code': 123}).status_code, 422)
        self.chat.assert_not_called()

    def test_missing_key(self):
        with patch.dict('os.environ', {'UPSTAGE_API_KEY': ''}):
            self.assertEqual(self.send().status_code, 503)
        self.chat.assert_not_called()

    def test_empty_or_malformed_response(self):
        for content in ['', ' \n', None, 123, []]:
            self.chat.return_value = {'choices': [{'message': {'content': content}}]}
            with self.subTest(content=content):
                response = self.send()
                self.assertEqual(response.status_code, 502)
                self.assertIn('응답', response.json()['detail'])
        self.chat.return_value = {}
        self.assertEqual(self.send().status_code, 502)

    def test_network_failures(self):
        for error in [requests.Timeout(), requests.ConnectionError()]:
            self.chat.side_effect = error
            with self.subTest(error=error):
                self.assertIn(self.send().status_code, [502, 504])
        for status in [401, 403, 429, 500]:
            raw = requests.Response()
            raw.status_code = status
            self.chat.side_effect = requests.HTTPError(response=raw)
            with self.subTest(status=status):
                response = self.send()
                self.assertEqual(response.status_code, 502)
                self.assertIn(str(status), response.json()['detail'])

    def test_timeout_is_http_option_not_generation_setting(self):
        from solar import chat
        with patch('solar.requests.post') as post:
            post.return_value.json.return_value = {}
            chat([], timeout=60)
            self.assertEqual(post.call_args.kwargs['timeout'], 60)
            self.assertNotIn('timeout', post.call_args.kwargs['json'])


if __name__ == '__main__':
    unittest.main()
