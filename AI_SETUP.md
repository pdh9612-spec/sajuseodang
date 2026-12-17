# 사주서당 실시간 AI 풀이 — 연동·배포 가이드 (v7.0)

무료 01~04장과 1,900원 입문(05장 + 질문 직답)은 **AI를 쓰지 않는다.** `saju/pro.js`가 원국에서
직접 계산한 값으로 문장을 만든다(원가 0원). AI는 **유료 본편(05/06~N장)을 열 때**만 부른다.

```
[브라우저] saju/ai.js  ──POST──▶  Supabase Edge Function  ──▶  OpenAI or Gemini
   ▲  실패·미설정이면 조용히 폴백                 saju-ai-reading
   └──────────────  saju/pro.js 정밀 로컬 엔진 문장 그대로 ─────────────┘
```

## 1. 지금 상태 (키 없이)

- `saju/ai.js`의 `CONFIG.url`이 빈 문자열이라 AI 호출을 아예 하지 않는다.
- 본편을 열면 100% 로컬 정밀 엔진 문장으로 화면이 뜬다. **에러·로딩 실패 문구 없음.**
- 즉 지금 배포본은 그대로 테스트·시연이 가능하다.

## 2. 준비물

- Supabase 프로젝트 (포코쿠지에서 쓰는 프로젝트를 그대로 써도 된다)
- OpenAI API 키 또는 Google Gemini API 키
- Supabase CLI (`npm i -g supabase`, `supabase login`)

## 3. 함수 배포

이 폴더(`saju/supabase/functions/saju-ai-reading/`)에서 실행한다.

```bash
# 프로젝트 연결 (한 번만)
supabase link --project-ref <project-ref>

# 키 등록 — 둘 중 하나만 넣으면 된다
supabase secrets set OPENAI_API_KEY=sk-... 
# 또는
supabase secrets set GEMINI_API_KEY=...

# 모델 바꾸고 싶을 때 (기본: gpt-4o-mini / gemini-2.0-flash)
supabase secrets set AI_MODEL=gpt-4.1-mini
# 공급자 고정
supabase secrets set AI_PROVIDER=openai

# 배포 (JWT 검증 끔 — 익명 손님도 쓰는 화면이므로)
supabase functions deploy saju-ai-reading --no-verify-jwt
```

배포하면 주소가 나온다:
`https://<project-ref>.supabase.co/functions/v1/saju-ai-reading`

> JWT 검증을 켜고 싶으면 `--no-verify-jwt`를 빼고, `ai.js`의 `CONFIG.anonKey`에
> Supabase **anon(publishable)** 키를 넣는다(공개되어도 되는 키).

## 4. 클라이언트 연결

`saju/ai.js` 맨 위:

```js
var CONFIG = {
  url: 'https://<project-ref>.supabase.co/functions/v1/saju-ai-reading',
  anonKey: '',        // JWT 검증을 켠 경우에만
  timeout: 24000,
  maxChapterChars: 2600
};
```

저장 후 `saju/index.html`의 스크립트 버전(`?v=`)을 올려 캐시를 갱신하고 커밋하면 끝.

## 5. 동작 규칙

| 상황 | 화면 |
|---|---|
| `CONFIG.url` 비어 있음 | AI 호출 안 함. 정밀 로컬 엔진 문장. 배지 `본편` |
| 정상 응답 | 해당 장 본문을 AI 문장으로 교체. 배지 `AI 실시간` |
| 503 `NO_KEY` / 502 / 타임아웃 | 조용히 로컬 문장 유지(배지 `본편`). 에러 팝업 없음 |
| 응답에 일부 장만 있음 | 받은 장만 교체, 나머지는 로컬 문장 |

- 요청 본문에는 **생년월일을 보내지 않는다.** 이미 계산된 8글자·십성·합충·세운·월운과
  손님이 적은 고민 한 줄만 보낸다.
- 응답 HTML은 `ai.js`의 `sanitize()`가 `p, b, strong, em, ul, li, br, h4, i`만 남긴다.
- 프록시에 IP당 10분 6회 제한이 걸려 있다(`SAJU_RATE_LIMIT`로 조절).

## 6. 원가 (본편 1건)

10~12장 × 500~900자를 한 번에 생성한다. 대략 입력 2~3천 토큰 / 출력 6~9천 토큰.

| 모델 | 대략 원가 |
|---|---|
| gpt-4o-mini | 10~25원 |
| gpt-4.1-mini | 30~60원 |
| gemini-2.0-flash | 5~20원 |

가격표(본편 19,800~29,800원)에서 차지하는 비중은 0.1~0.5% 수준이다.

## 7. 프롬프트 규칙 (함수 안에 고정)

- v8.0 파트별 전담 선생 5인 — 전원 **정중한 합니다체** 하나로 통일. 반말·해체·2인칭(`너/네가/자네/당신`) 금지, 호칭은 `본인`
  - 재회 → 연지 선생 / 인연·혼인 → 월하 선생 / 대운·세운 → 태을 선생 / 연애·속마음 → 청담 선생 / 궁합 → 삼명 선생
  - 요청 본문의 `expert`(없으면 `tone`)로 담당이 정해진다
- AI투 금지: `~하는 경향이 있습니다`, `당신의 사주는`, `~것입니다`, `분석 결과`
- 계산값 밖의 간지·날짜를 지어내지 못하게 못 박음
- `compat`이 null이면 상대 속마음을 단정하지 않게 지시
- 출력은 JSON 고정: `{"chapters":[{"no":5,"body":"<p>…</p>"}]}`

## 8. 손으로 한 번 찍어 보기

```bash
curl -s https://<project-ref>.supabase.co/functions/v1/saju-ai-reading \
 -H 'content-type: application/json' \
 -d '{"product":"reunion","expert":"reunion","name":"테스트","question":"언제 연락 올까",
      "chart":{"pillars":[{"pos":"년주","stem":"丙","branch":"子"}],"ilju":{"key":"庚子"},
               "sipseong":{"bi":1,"sik":3,"jae":1,"gwan":1,"inp":2},
               "yongsin":"토","gisin":"화","gyeok":"편인격","months":[]},
      "chapters":[{"no":5,"title":"다가가는 순서","sub":"명분으로 여는 세 단계"}]}' | head -c 600
```
