"""실행: uv run uvicorn backend:app --host 127.0.0.1 --port 8766"""
from contextlib import asynccontextmanager
from typing import Literal
import hmac
import os

import requests
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, StrictStr

from error_helper import InputError, analyze_error


@asynccontextmanager
async def lifespan(app):
    if not os.getenv('ERROR_HELPER_BUNDLED'):
        load_dotenv(override=False)
    yield


app = FastAPI(title='파이썬 AI 오류 해결 도우미', lifespan=lifespan)


@app.middleware('http')
async def local_server_auth(request: Request, call_next):
    token = os.getenv('ERROR_HELPER_SERVER_TOKEN')
    if token and not hmac.compare_digest(request.headers.get('Authorization', '').encode(), ('Bearer ' + token).encode()):
        return JSONResponse(status_code=403, content={'detail': '로컬 분석 서버 인증을 확인해 주세요.'})
    return await call_next(request)


class AnalysisRequest(BaseModel):
    model_config = ConfigDict(extra='forbid')
    code: StrictStr
    error_message: StrictStr
    source: Literal['diagnostic', 'terminal']


@app.exception_handler(RequestValidationError)
async def invalid_request(request: Request, error: RequestValidationError):
    return JSONResponse(status_code=422, content={'detail': '코드, 오류 메시지, 오류 출처의 형식을 확인해 주세요.'})


@app.get('/health')
def health():
    result = {'status': 'ok', 'service': 'sesac-error-helper'}
    if os.getenv('ERROR_HELPER_SERVER_TOKEN'):
        result['managed'] = True
    return result


@app.post('/analyze')
def analyze(body: AnalysisRequest):
    try:
        return {'explanation': analyze_error(body.code, body.error_message, body.source)}
    except InputError as error:
        raise HTTPException(400, str(error)) from None
    except RuntimeError as error:
        raise HTTPException(503, str(error)) from None
    except requests.Timeout:
        raise HTTPException(504, 'Solar 응답 시간이 초과되었습니다. 잠시 뒤 다시 시도해 주세요.') from None
    except requests.HTTPError as error:
        status = error.response.status_code if error.response is not None else 502
        messages = {401: '키가 맞지 않습니다', 403: '호출 권한이나 크레딧을 확인해 주세요', 429: '요청이 많습니다. 잠시 뒤 다시 시도해 주세요'}
        raise HTTPException(502, f'Solar 요청 실패({status}): {messages.get(status, "잠시 뒤 다시 시도해 주세요")}') from None
    except requests.RequestException:
        raise HTTPException(502, 'Solar에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.') from None
    except (ValueError, TypeError, KeyError, IndexError):
        raise HTTPException(502, 'Solar 응답이 비어 있거나 올바르지 않습니다. 다시 시도해 주세요.') from None
