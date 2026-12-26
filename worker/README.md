# 사주서당 실시간 API — Cloudflare Worker + Gemini (스테이징 스캐폴딩)

유료 본편 05~12장 실시간 풀이와 「오늘의 띠별 한 줄」 하루 1회 배치 생성을 위한 **Cloudflare Worker** 코드다.
설계: `deliverables/사주서당-실시간API-설계-2026-12-24/DESIGN.md` · 브랜치: `feat/cloudflare-gemini-api`

> **공개 레포다.** API 키·시크릿·계정 ID·개인정보는 코드·문서·커밋 어디에도 넣지 않는다.
> 모든 값은 `wrangler secret put` 또는 로컬 `.dev.vars`(커밋 제외)로만 넣는다.

## 폴더 구조

```
worker/
  wrangler.toml          Worker 설정 · KV placeholder 바인딩 · Cron 0 15 * * * (UTC)
  package.json           check / test / dev / deploy 스크립트 (의존성 없음)
  .dev.vars.example      로컬 환경변수 예시 (복사해서 .dev.vars 로)
  .gitignore             .dev.vars · node_modules · .wrangler 제외
  src/
    index.js             진입점 — fetch 라우터 · scheduled(Cron)
    prompts.js           5선생 말투/금지어 · 05~12장 맵 · 프롬프트 · JSON 스키마
    gemini.js            Gemini generateContent 호출 · 재시도(1s→2s)·폴백 체인(Gemini↔OpenAI) · JSON 파싱
    openai.js            OpenAI Chat Completions 폴백(gpt-4o-mini · json_object · AbortController)
    portone.js           포트원 V2 결제 단건 조회
    validate.js          생성 결과 검증(누락·길이·필수 필드·금지어·<b> 강조 2쌍 정리)
    zodiac.js            띠별 한 줄 명리 계산(일진·십성·지지 관계) · 결과 조립
    util.js              Origin 허용 목록 · CORS · HTML 새니타이즈 · KST 날짜
  test/
    worker.test.mjs      Worker 모의 테스트 (node:test)
    resilience.test.mjs  재시도·폴백·분할 병렬 호출 테스트
    openai-fallback.test.mjs  OpenAI 크로스 벤더 폴백 · 금지어 완화 테스트
    client-ai.test.mjs   루트 ai.js 클라이언트 테스트 (node:vm + 모의 fetch)
    chapters-live-titles.test.mjs  라이브 카드 제목(v44-data toc · v49 12장) ↔ CHAPTERS 40슬롯 1:1 정합성 검사
    helpers.mjs          Fake KV · 모의 응답 도구
```

## 엔드포인트

### `GET /api/health`
상태 확인. 시크릿 값은 내보내지 않고 설정 여부만 알려 준다.

```json
{
  "ok": true,
  "service": "sajuseodang-api",
  "env": "development",
  "checks": { "kv": "ok", "geminiKey": true, "openaiKey": false, "portoneSecret": false, "testMode": false }
}
```

### `POST /api/interpret` — 유료 05~12장 실시간 생성

요청(JSON · Origin 헤더 필수):

```json
{
  "paymentId": "test_wealth_single_6",
  "menu": "wealth",              // wealth | love | relation | match | newyear
  "scope": "single",             // single: 5~11장 중 한 장 · full: 05~12장 전체
  "chapter": 6,                  // single 일 때만 (5~11, 12장은 full 전용)
  "saju": { "chart": { … }, "compat": null },
  "question": "돈이 들어오는 달이 언제인가요",
  "name": "닉네임(선택)",
  "situ": { }                    // 선택
}
```

처리 순서:

1. **Origin 허용 목록** 검사 — 운영 / 프리뷰 / 로컬 분리 (아래 표)
2. **KV 캐시** 조회 — 같은 `paymentId + menu + scope + chapter` 면 저장된 결과 즉시 반환 (`meta.cached=true`, Gemini 재호출 0)
3. **결제 검증**
   - `PORTONE_API_SECRET` 이 있으면 포트원 V2 단건 조회(`GET https://api.portone.io/payments/{paymentId}`, `Authorization: PortOne <secret>`) → `status === "PAID"`, 금액 일치, `KRW`, 취소(`amount.cancelled`) 0 확인
   - 금액: `single` = 1,990원 / `full` = 9,900원 또는 차감 잔액 7,910원
   - 시크릿이 없으면 실결제 번호는 503 `NO_PAYMENT_KEY` (우회 불가)
   - **테스트 모드**: `ENVIRONMENT≠production` + `TEST_MODE=true` + `TEST_TOKEN` 설정 + 헤더 `x-test-token` 일치 + `paymentId` 가 `test_` 로 시작 — 모두 만족할 때만 결제 조회를 건너뛴다
   - 같은 `paymentId` 는 처음 쓴 풀이(`menu/scope/chapter`)에 묶인다. 다른 풀이에 재사용하면 409 `PAYMENT_BINDING_MISMATCH`
4. **Gemini 호출** (`GEMINI_API_KEY`, `x-goog-api-key` 헤더 · URL 에 키를 싣지 않음)
   - 5선생 말투(산군 하게체 · 도화/월하/청운 해요체 · 애기 동자 반말), 교차오염 금지
   - JSON 스키마 강제(`responseMimeType: application/json` + `responseSchema`):
     `chapters: [{ num, title, body, highlight, action, evidence }]`
   - **재시도·폴백 체인** (`src/gemini.js` · `src/openai.js`): 1차 모델(`GEMINI_MODEL`, 기본 `gemini-3.5-flash-lite`)에서
     네트워크 오류·`429`·`500`·`502`·`503`·`504` 는 지수 백오프로 재시도한다.
     - **`OPENAI_API_KEY` 가 있으면**: 1차 재시도는 과도하지 않게 **4회(초기 1 + 재시도 3: 1s→2s→2s)**로 줄이고, 요청 마감에 **최소 15초**를 남긴 채 `OPENAI_FALLBACK_MODEL`(기본 **`gpt-4o-mini`**)로 **크로스 벤더 폴백 1회**한다.
       OpenAI 호출은 `https://api.openai.com/v1/chat/completions`, `Authorization: Bearer`, `response_format: { type: "json_object" }`, 같은 system/user 프롬프트·JSON 스키마(`chapters`/`lines`), `AbortController` 타임아웃(남은 마감 예산 내).
       성공 시 `meta.fallback=true` · `meta.fallbackProvider="openai"` · `meta.models` 에 `gpt-4o-mini` 포함. OpenAI 도 5xx·타임아웃이면 502 `GEMINI_UPSTREAM`(429 면 429 `GEMINI_RATE_LIMITED`).
     - **`OPENAI_API_KEY` 가 없으면**: 기존처럼 지수 백오프(**1s → 2s → 2s → 3s → 3s → 4s → 4s → 5s**, 합 24s)로 재시도한 뒤 `GEMINI_FALLBACK_MODEL`(기본 `gemini-3.5-flash`)로 **1회 폴백**한다(`meta.fallbackProvider="gemini"`). 마감이 8초 미만으로 남으면 폴백도 생략한다.
     모든 시도는 요청 마감(`REQUEST_BUDGET_MS` 50s — `ai.js` 60s 타임아웃보다 짧게) 안에서만 한다.
     `404`(모델 제공 중단)는 재시도 없이 곧바로 폴백. `400·401·403` 등은 즉시 실패. 마감에 밀려 시도조차 못 하면 502 `GEMINI_TIMEOUT`.
     (2026-12-25 실호출에서 503 'high demand'가 2장 묶음 요청의 절반 이상에서 나와, 1~2회 재시도로는 8장 전체 성공 확률이 낮아 재시도 횟수를 늘렸고, 같은 날 OpenAI 크로스 벤더 폴백을 추가했다.)
   - **전체(scope=full) 8장은 2장씩 4묶음으로 나눠 병렬(`Promise.all`) 호출**한다(1묶음 `maxOutputTokens` 8192, 단품 4096 — thinking 토큰 여유).
     묶음마다 검증하고, 걸린 묶음만 1회 재작성한 뒤 장 번호(5~12) 순으로 정렬·중복/누락을 검사해 한 번에 KV 에 저장한다(`meta.chunks=4`).
   - 생성 결과를 서버에서 검증: 누락 장·짧은 본문(80자 미만)·필수 필드·금지어(AI 티·초성·밈·PG 위험어) → **1회 재작성** → 그래도 걸리면 502 `CONTENT_REJECTED` (캐시 저장 안 함)
     - 예외 ①: 재작성 1회 뒤에도 사소한 단정 표현(`확정`·`절대`·`반드시`·`무조건`)만 남았으면 502 대신 가볍게 완곡 표현으로 바꿔 통과시킨다(`확정입니다`→`가능성이 큽니다`, `절대/무조건`→`가급적`, `반드시`→`되도록`, `확정된`→`정해진`; 로그 `interpret_softened`).
     - 예외 ②: 재작성 1회 뒤에도 문두·접속형 AI 티 표현(`결론적으로`·`요약하자면`·`종합하면`·`분석 결과`·`데이터상`·`당신의 사주는`)만 남았으면 502 대신 깔끔하게 지우거나 자연스러운 말로 바꿔 통과시킨다(`결론적으로, `→삭제, `당신의 사주는`→`이 사주는`; 공백·쉼표 정리, 같은 `interpret_softened` 로그에 `장:표현` 형식으로 기록).
       `보장`·`치료`·`완치`·`승소`·`대출 승인`·`수익 보장`·`원금 보장`·`투자 추천`·`주식 추천`·`의학적 진단`·`100%`·`운명입니다` 같은 위험 단어나 초성·밈·이모지·마크다운·AI/모델 용어, 다른 문제(누락·짧음 등)가 하나라도 섞이면 그대로 502.
   - `<b>` 강조는 한 장에 2쌍까지만 남기고 초과분은 태그만 벗긴다(재작성 없이 정리). 350자 미만의 짧은 장은 실패로 보지 않고 로그(`shortChapters`)에만 남긴다
   - HTML은 `p, b, strong, em, ul, li, br, h4, i` 만 남긴다
5. **KV 저장 후 응답**

응답:

```json
{
  "ok": true,
  "chapters": [
    {
      "no": 6, "num": 6,
      "title": "버는 재주",
      "body": "<p>…</p><p>…</p>",
      "highlight": "…", "action": "…", "evidence": "…"
    }
  ],
  "meta": { "provider": "gemini", "model": "gemini-3.5-flash-lite", "models": ["gemini-3.5-flash-lite"], "fallback": false, "fallbackProvider": null, "chunks": 1, "menu": "wealth", "scope": "single", "chapter": 6, "cached": false, "ms": 1234 }
}
```

> KV 에는 생성된 본문과 메타만 저장한다(질문·이름·사주 원문 JSON 저장 안 함).
> `num` 은 모델 스키마 이름이고 프론트(`ai.js`) 호환을 위해 `no` 를 함께 돌려준다.
> `models` 는 실제로 응답을 만든 모델 목록(폴백이 섞이면 2개), `fallback` 은 폴백 모델을 썼는지, `fallbackProvider` 는 폴백 제공자(`"openai"`·`"gemini"`·없으면 `null`), `chunks` 는 묶음 수(전체 8장이면 4).
> 크로스 벤더 폴백 성공 시 예: `"models": ["gpt-4o-mini"], "fallback": true, "fallbackProvider": "openai"`(일부 묶음만 폴백되면 `models` 에 두 모델).

### `POST /api/interpret/stream` — NDJSON 스트림 (v54)

- 요청 본문은 `/api/interpret` 과 같고 선택 필드 `priority`(전체 full 일 때 첫 장, 기본 5, 5~12 밖은 5 보정)를 받는다.
- 스트림 시작 전 오류(Origin 403 · 테스트 토큰 401/403 · 입력 400/413 · 결제 402/404/503 · 바인딩 불일치 409 등)는 기존처럼 **JSON + HTTP 상태**로 돌려준다.
- 200 이면 `Content-Type: application/x-ndjson; charset=utf-8` · `Cache-Control: no-store` · `X-Accel-Buffering: no`. 한 줄에 JSON 하나:

```json
{"type":"start","v":1,"menu":"wealth","scope":"full","total":8,"target":[5,6,7,8,9,10,11,12],"priority":5,"cached":[]}
{"type":"chapter","no":5,"chapter":{"no":5,"num":5,"title":"새는 구멍 세 곳","body":"<p>…</p>","highlight":"…","action":"…","evidence":"…"},"done":1,"total":8,"pct":13,"cached":false,"source":"gemini","softened":false}
{"type":"progress","done":1,"total":8,"pct":13,"no":5}
{"type":"error","no":12,"code":"CONTENT_REJECTED","message":"생성된 풀이가 기준을 통과하지 못했습니다","done":7,"total":8,"pct":88,"retryable":true}
{"type":"ping","t":1766667000000}
{"type":"done","completed":[5,6,7,8,9,10,11,12],"failed":[],"done":8,"total":8,"pct":100,"meta":{"provider":"gemini","models":["gemini-3.5-flash-lite"],"model":"gemini-3.5-flash-lite","fallback":false,"fallbackProvider":null,"chunks":5,"menu":"wealth","scope":"full","chapter":null,"cached":false,"ms":10540,"generatedAt":"2026-12-25T16:22:59.683Z"}}
```

- `pct = Math.round(done / total * 100)` — 8장이면 13, 25, 38, 50, 63, 75, 88, 100 / 단품은 100. `ping` 은 10초 이상 조용할 때(진행률 안 올림).
- **05장(또는 `priority`)을 단독 첫 작업으로 두고**, 나머지 06~12장은 2장 묶음 `[6,7] [8,9] [10,11]` + `[12]` 로 최대 4병렬(동시 4작업). 장 완료 즉시 `chapter → progress`. 검증을 통과한 장만 내보낸다(토큰 단위 스트리밍 없음).
- 장 실패는 `error` 이벤트 후 다른 장은 계속, `done.failed` 에 남는다(HTTP 200 유지).
- 장별 KV 캐시 `result:{paymentId}:{menu}:full:{no}` · 합본 캐시 `result:{paymentId}:{menu}:full`(8장 전부 성공 시, 구버전 클라이언트 호환) · 단품은 기존 `result:{paymentId}:{menu}:single:{chapter}`. 같은 paymentId 로 다시 부르면 캐시된 장은 `cached:true` 로 즉시, 빠진 장만 생성한다.
- v54 품질 변경: **1차 생성부터 `allowSoften`**(단정 표현 `확정·절대·반드시·무조건` → 완곡 치환, 문두 AI 티 표현 정리)을 적용해 재작성 왕복을 없앴다. `보장·치료·100%·투자 추천` 등 위험 금지어와 형식 문제는 예전처럼 재작성 1회 뒤에도 실패하면 거부(로그 `interpret_softened` 에 `softened:true`·`items`). 프롬프트에 **한글 전용 지침**(`신축월·병오월·화`, 한자 금지) 추가. OpenAI 폴백 타임아웃 상한 40s → **15s**(`OPENAI_ATTEMPT_TIMEOUT_MS`).
- `/api/health.checks.stream = true`.

### `POST /api/interpret/prefetch` — 05장 선행 생성 (v56.5)

결제 시트가 열리는 순간(실제 결제 확정 **전**) 프론트가 05장 1장만 미리 만들어 KV 에 데워 두는 엔드포인트다.

```json
{ "menu": "wealth", "chapter": 5, "saju": { "chart": {…}, "compat": null }, "question": "…", "name": "…", "situ": {…} }
```

- `paymentId` · `scope` 는 없다(결제 전). `chapter` 는 5~11 만(기본 5, 12장은 400 `BAD_CHAPTER`).
- **응답에 유료 본문을 싣지 않는다** — `{ "ok": true, "warmed": true, "cached": false, "chapterNo": 5, "ms": 4210 }`.
  결제 전에 본문을 내려 주면 유료 장이 무료로 열리기 때문이다.
- KV 키는 내용 해시다: `prefetch:{sha256 앞 24hex}:{menu}:{chapter}` (TTL 2시간). 같은 내용(같은 menu·사주·질문·이름·상황)은 몇 번을 불러도 생성은 1회(`cached:true`). 동시 도착은 같은 작업을 함께 기다린다.
- 원가 보호: IP(`CF-Connecting-IP`)당 시간당 40회(`PREFETCH_RATE_MAX`)를 넘으면 429 `PREFETCH_RATE_LIMITED`.
- **결제 뒤 사용**: `/api/interpret` · `/api/interpret/stream` 은 요청의 내용으로 같은 선행 키를 찾아(생성 중 작업 포함) 그 장을 `cached:true` 장으로 먼저 내보낸다. full 은 05장 이후 06~12장만 생성하고 `meta.prefetched=true`. 단품 05장은 선행 결과만으로 응답한다(AI 호출 0). 결제 검증·바인딩 게이트는 그대로 거친다.
- `/api/health.checks.prefetch = true`.

### `GET /api/daily-zodiac` — 오늘의 띠별 한 줄

- KV 키 `daily-zodiac:{YYYY-MM-DD}` 를 반환한다. 없으면 그 자리에서 1회 생성(같은 날짜는 이후 캐시).
- 응답 모양은 `data/daily-zodiac.json` 과 같고 루트 `zodiac-daily.js` 의 `valid()` 를 그대로 통과한다
  (`date`, `iljin`, `zodiac[12].years[{year, ganji, sip, relKo, line, …}]` 50줄).
- 개발 환경에서는 `?date=YYYY-MM-DD`(오늘 기준 ±7일)로 날짜를 지정해 시험할 수 있다. 운영에서는 오늘(KST)만.

### `Cron` — `0 15 * * *` (UTC) = 매일 00:00 KST

`scheduled()` 가 그날(KST) `meta`(일진·십성·지지 관계 50개)를 계산해 Gemini 로 50줄을 한 번에 받고 검증 후 `daily-zodiac:{date}` 에 저장한다. 실패하면 throw(로그에 `daily_zodiac_cron` 기록).

## Origin 허용 목록

| 구분 | 값 | 적용 |
|---|---|---|
| 운영 | `https://sajuseodang.kr`, `https://www.sajuseodang.kr` | 항상 |
| 프리뷰 | `https://pdh9612-spec.github.io` + 환경변수 `PREVIEW_ORIGINS`(쉼표 구분) | `ENVIRONMENT≠production` |
| 로컬 | `http://localhost:8787`, `http://127.0.0.1:8787`, `…:8788`, `…:8000` | `ENVIRONMENT≠production` |

- `POST /api/interpret` 는 Origin 이 없거나 목록 밖이면 403 `ORIGIN_NOT_ALLOWED`.
- `OPTIONS` 프리플라이트는 허용 Origin 에만 204 + CORS 헤더(`Access-Control-Allow-Headers: content-type, x-test-token`).

## 환경변수 · 시크릿

| 이름 | 종류 | 설명 |
|---|---|---|
| `GEMINI_API_KEY` | 시크릿 | Google AI Studio Gemini API 키 (필수) |
| `OPENAI_API_KEY` | 시크릿(선택) | OpenAI API 키 — 있으면 Gemini 429·5xx·404 실패 시 `gpt-4o-mini` 크로스 벤더 폴백. 없으면 기존 `GEMINI_FALLBACK_MODEL` 폴백 |
| `PORTONE_API_SECRET` | 시크릿 | 포트원 V2 API Secret — 실결제 연결 후 (없으면 실결제 번호 503) |
| `TEST_TOKEN` | 시크릿(테스트 전용) | 로컬·브랜치 테스트용 `x-test-token` 값. **운영에는 넣지 않는다** |
| `TEST_MODE` | 변수(`.dev.vars`) | `true` 일 때만 테스트 우회 후보. 운영(`ENVIRONMENT=production`)에서는 항상 무시 |
| `ENVIRONMENT` | 변수(wrangler) | `development`(기본) / `production` |
| `GEMINI_MODEL` | 변수(선택) | 기본 `gemini-3.5-flash-lite`. 무료 등급 모델 목록에 맞춰 바꿀 수 있다 |
| `GEMINI_FALLBACK_MODEL` | 변수(선택) | 기본 `gemini-3.5-flash`. `OPENAI_API_KEY` 가 없을 때 1차가 429·5xx로 끝나면 1회 폴백할 모델(같게 두면 폴백 생략) |
| `OPENAI_FALLBACK_MODEL` | 변수(선택) | 기본 `gpt-4o-mini`. `OPENAI_API_KEY` 가 있을 때 크로스 벤더 폴백할 모델 |
| `OPENAI_TIMEOUT_MS` | 변수(선택) | OpenAI 폴백 1회 타임아웃 상한(기본 40000ms, 남은 마감 예산 안에서만). 테스트에서 짧게 줄일 때만 |
| `GEMINI_RETRY_BASE_MS` | 변수(선택) | 재시도 대기 배수의 기준(기본 1000ms → 1s, 2s, 2s, 3s, 3s, 4s, 4s, 5s). 테스트에서 대기 시간을 줄일 때만 |
| `PREVIEW_ORIGINS` | 변수(선택) | development 에서 추가로 허용할 Origin(쉼표 구분) |

## 로컬 실행 · 테스트

```bash
cd worker
cp .dev.vars.example .dev.vars     # GEMINI_API_KEY, TEST_TOKEN 등 채우기 (.gitignore 됨)
npm run check                      # node --check (구문 검사)
npm test                           # 모의 테스트 73개 (Gemini·OpenAI·PortOne·KV 모두 모의)

npx wrangler dev                   # http://localhost:8787 (로컬 KV 사용 · id 없이 동작)
# Cron 수동 실행
npx wrangler dev --test-scheduled
curl "http://localhost:8787/__scheduled?cron=0+15+*+*+*"
```

curl 확인 예시:

```bash
# health
curl -s http://localhost:8787/api/health

# 테스트 모드 단품 (origin 허용 + x-test-token + paymentId 가 test_ 로 시작)
curl -s http://localhost:8787/api/interpret \
  -H 'content-type: application/json' \
  -H 'Origin: http://localhost:8788' \
  -H 'x-test-token: <TEST_TOKEN>' \
  -d '{"paymentId":"test_wealth_single_6","menu":"wealth","scope":"single","chapter":6,
       "saju":{"chart":{"ilju":{"key":"庚子"}},"compat":null},"question":"돈이 들어오는 달"}'

# 띠별 한 줄 (개발 환경에서 날짜 지정)
curl -s 'http://localhost:8787/api/daily-zodiac?date=2026-12-26'
```

## 장 제목 동기 (라이브 카드 ↔ Worker CHAPTERS)

`src/prompts.js` 의 `CHAPTERS` `title`·`sub`·`role` 은 라이브 결과지 카드에 실제로 뜨는 제목·소제목과 1:1이어야 한다.
프론트 `applyAIChapter` 는 카드의 `.ch-body` 만 바꾸므로, 제목이 어긋나면 카드 제목과 AI 본문 주제가 다른 장이 만들어진다.

- 05~11장 : `v44-data.js` `D[menu].toc` 의 제목·설명·질문, 소제목은 `v44.js` `v40Ch` 가 넘기는 문구
- 12장 : `v49.js` 질문 직답 — 질문이 있으면 `QT[menu]`, 없으면 `QT_NOQ[menu]` (소제목은 `v46.js` `SUB04` / `NOQ_SUB`)
- 연애운 05~09장은 단계 0(솔로)일 때 `v44-data.js` `love.solo.toc` 제목, 06장은 상대 생일이 없으면 `만나기 전 네 칸 점검표`
- `chaptersFor(menu, { question, situ, saju })` 가 요청 입력(질문 유무·`situ.stage`·`compat` 유무)에 맞는 제목을 골라 `buildUserPrompt`·검증 제목에 쓴다.
- 라이브 toc·v49 제목을 바꾸면 `npm test` 의 `chapters-live-titles.test.mjs` 가 먼저 실패한다 — 그때 `CHAPTERS` 를 새 제목에 맞춰 갱신할 것.

## 브랜치에서 프론트(ai.js)와 함께 시험하기

`ai.js` 는 **기본값이 꺼짐**이다 — 아무것도 설정하지 않으면 예전과 똑같이 동작하고 무료 01~04장 조립형 흐름은 건드리지 않는다.
스테이징 Worker 주소를 지정했을 때만 `/api/interpret` 를 호출한다.

```bash
# 레포 루트에서 정적 서버 (로컬 Origin 허용 목록: 8788)
python3 -m http.server 8788
# 브라우저에서 http://localhost:8788/ 열고, 콘솔에:
localStorage.setItem('sajuseodang.workerUrl', 'http://localhost:8787');      // 또는 https://<staging>.workers.dev
localStorage.setItem('sajuseodang.workerTestToken', '<TEST_TOKEN>');        // 로컬/브랜치 테스트 전용
// (선택) 새 생성 강제 — 테스트 결제 번호 직접 지정 (test_ 로 시작해야 테스트 모드)
// localStorage.setItem('sajuseodang.paymentId', 'test_manual_' + Date.now());
// 끄기:
// localStorage.removeItem('sajuseodang.workerUrl');
// localStorage.removeItem('sajuseodang.workerTestToken');
// localStorage.removeItem('sajuseodang.paymentId');
```

- 주소만 쿼리로 켤 수도 있다: `http://localhost:8788/?worker=http://localhost:8787` (http 는 localhost/127.0.0.1 만 허용)
- 결과지에서 1,990원 단품(05~11장)을 펼치면 그 장을 `scope:"single"`, 전체 해금(9,900원)을 열면 `scope:"full"` 로 요청한다.
- 응답이 없거나 실패하면 조용히 기존 로컬 문장을 그대로 보여 준다(에러 팝업 없음).
- **테스트 토큰은 절대 코드·커밋에 넣지 않는다.** 테스터가 자기 브라우저 콘솔(localStorage)에만 넣는다.
- 실제 결제 연동 후에는 브라우저 SDK 가 받은 결제 번호를 `c.paymentId`(또는 `localStorage['sajuseodang.paymentId']`)로 넣으면 테스트 토큰 없이 실결제 검증으로 흘러간다.

## 배포

```bash
cd worker
# 1) KV 만들기 (한 번) — 출력되는 id 를 wrangler.toml 의 placeholder 와 교체
npx wrangler kv namespace create SAJU_KV
#   운영용 KV 는 [[env.production.kv_namespaces]] 의 id 에 넣는다

# 2) 시크릿 등록 (값은 프롬프트에 입력되며 저장소에 남지 않는다)
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put PORTONE_API_SECRET        # 포트원 V2 API Secret (실결제 연결 후)
# 테스트용 Worker 에만: npx wrangler secret put TEST_TOKEN   +  변수 TEST_MODE=true

# 3) 스테이징 배포 (ENVIRONMENT=development)
npx wrangler deploy

# (선택) OpenAI 크로스 벤더 폴백 켜기 — 시크릿만 넣으면 바로 동작한다 (모델 기본 gpt-4o-mini)
npx wrangler secret put OPENAI_API_KEY
#   → 이후 GET /api/health 의 checks.openaiKey 가 true 인지 확인

# 4) 운영 배포 (ENVIRONMENT=production · 테스트 모드 항상 무시)
npx wrangler deploy --env production
```

- `wrangler.toml` 의 `REPLACE_WITH_…` placeholder 는 배포 전에 실제 id 로 바꾼다(로컬 `wrangler dev` 는 바꾸지 않아도 로컬 KV로 동작).
- Cron 은 `0 15 * * *` UTC — `[triggers]` 와 `[env.production.triggers]` 둘 다 적혀 있다.
- 스테이징 Worker 에는 `TEST_MODE=true` 와 `TEST_TOKEN` 을 **스테이징에만** 넣는다. 운영에는 넣지 않거나 넣어도 무시된다.

## 오류 코드 요약

| HTTP | code | 뜻 |
|---|---|---|
| 400 | `BAD_REQUEST` / `BAD_PAYMENT_ID` / `BAD_MENU` / `BAD_SCOPE` / `BAD_CHAPTER` / `BAD_SAJU` / `BAD_DATE` / `DATE_LOCKED` | 입력 오류 |
| 401 | `TEST_TOKEN_REQUIRED` | 테스트 모드인데 토큰 헤더 없음 |
| 402 | `PAYMENT_NOT_PAID` / `PAYMENT_AMOUNT_MISMATCH` / `PAYMENT_CURRENCY_MISMATCH` / `PAYMENT_CANCELLED` | 결제 상태·금액 불일치 |
| 403 | `ORIGIN_NOT_ALLOWED` / `TEST_MODE_DISABLED` / `TEST_TOKEN_INVALID` | Origin·테스트 모드 거부 |
| 404 | `PAYMENT_NOT_FOUND` | 포트원 결제 건 없음 |
| 409 | `PAYMENT_BINDING_MISMATCH` | 같은 결제 번호를 다른 풀이에 재사용 |
| 413 | `TOO_LARGE` / `SAJU_TOO_LARGE` | 요청·사주 값이 너무 큼 |
| 429 | `GEMINI_RATE_LIMITED` | 호출 한도 — Gemini 429 반복 또는 OpenAI 폴백도 429 |
| 502 | `CONTENT_REJECTED` / `DAILY_BAD_OUTPUT` / `GEMINI_UPSTREAM` / `GEMINI_TIMEOUT` | 생성 실패·기준 미달(캐시 저장 안 함). `GEMINI_UPSTREAM` 은 재시도·폴백 뒤에도 실패한 업스트림 오류(OpenAI 폴백의 5xx·타임아웃·인증 오류 포함), `GEMINI_TIMEOUT` 은 마감 안에 시도조차 못 한 경우 |
| 503 | `NO_KEY` / `NO_PAYMENT_KEY` | Gemini 키·포트원 시크릿 미설정 |

## 보안 메모

- 공개 레포 — 실제 키·시크릿·계정 ID·개인정보 커밋 금지. `.dev.vars` 는 `.gitignore` 로 제외된다.
- 테스트 우회는 ① 비운영 ② `TEST_MODE=true` ③ `TEST_TOKEN` 설정 ④ `x-test-token` 일치 ⑤ `paymentId` 가 `test_` 시작 — **다섯 조건 모두** 일치할 때만. 운영에서는 무조건 꺼진다.
- 테스트 토큰 비교는 길이 동일 시 상수 시간 비교. 헤더가 없으면 401, 틀리면 403.
- Gemini 키는 `x-goog-api-key` 헤더로만, OpenAI 키는 `Authorization: Bearer` 헤더로만 보내고 URL·로그·에러 메시지·응답에 남기지 않는다. `/api/health` 는 `geminiKey`·`openaiKey` 설정 여부(boolean)만 알려 준다.
- 질문에 전화번호·주민번호·이메일·긴 숫자열이 보이면 AI로 넘기지 않고 비운다. HTML 은 허용 태그만 남긴다.
- KV에는 생성 결과와 최소 메타만 저장한다(질문·이름·사주 원문 저장 안 함).

## 현재 스캐폴딩 범위 (남은 일)

- **브라우저 결제 연동은 아직 없다** — 포트원 브라우저 SDK 로 결제를 받아 `c.paymentId` 를 넘기는 부분은 실결제 연동(나이스페이 심사 후) 때 붙인다. 그 전까지는 `test_` 테스트 모드로만 시험한다.
- **띠별 한 줄 화면 연결** — 현재 사이트는 `data/daily-zodiac.json` 정적 파일을 읽는다. 이 Worker 응답은 같은 모양이라 나중에 주소만 바꿔 끼울 수 있다(아직 연결하지 않음).
- KV 는 eventual consistency 라 같은 날짜·같은 결제의 첫 요청이 동시에 들어오면 Gemini 가 중복 호출될 수 있다(캐시 이후엔 0회). 레이트 리밋은 아직 없다.
- 기본 모델은 `gemini-3.5-flash-lite`(폴백은 `OPENAI_API_KEY` 가 있으면 `gpt-4o-mini`, 없으면 `gemini-3.5-flash`). Google AI Studio 무료 등급 목록에 따라 `GEMINI_MODEL`·`GEMINI_FALLBACK_MODEL`·`OPENAI_FALLBACK_MODEL` 로 바꾼다.
- 전체 8장은 2장씩 4묶음 병렬 호출로 합쳐 60초 타임아웃 안에 들어오게 한다(`FULL_CHUNK_SIZE`, `src/index.js`). 묶음끼리는 서로를 못 보므로 장 사이 소재가 겹치지 않게 프롬프트에 분할 안내를 넣는다.
