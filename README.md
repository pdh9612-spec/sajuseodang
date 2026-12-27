# 사주서당 — 재물·연애·인간관계·궁합·신년 사주 웹앱

`https://pokokuji.kr/saju/` 에 배포되는 사주 웹앱입니다. 외부 서버·DB·결제 없이 정적 파일만으로 동작합니다.

> 표기: 브랜드는 **사주서당**입니다(이전 이름 홍연당/紅緣堂은 쓰지 않습니다).

---

## v56.7 (2026-12-27) — 고객센터 이메일 sajuseodang.official@gmail.com 통일 · 카카오톡 채널 문의(@sajuseodang) 추가

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=567` (`gh-pages` `784cc83` · `main` `5bcf525` · PR #9 `fix/contact-email-official` rebase 머지 · 브랜치 커밋 `a66556f`)
> 사용자 지시(2026-12-27): "ㅇㅇ사이트더 그걸로 통일해" — 고객센터 이메일을 `sajuseodang.official@gmail.com`으로 통일. 같은 날 개설한 카카오톡 채널 `@sajuseodang`(`https://pf.kakao.com/_YxebkX`)의 1:1 문의 링크(`https://pf.kakao.com/_YxebkX/chat`)를 푸터·약관 3페이지에 추가. PR #1·#4·#5 미접촉, `origin/main` `0749dd5`에서 분기.

- **고객센터 이메일 통일**: `app.js` `CONFIG.BIZ.email` · `terms.html` 사업자 정보 · `privacy.html` §11 문의처·사업자 정보(2곳) · `refund.html` §4 환불 신청 방법·사업자 정보(2곳) · `README.md` v56.6 기록 2곳 — `sajuseodang@gmail.com` → `sajuseodang.official@gmail.com` (구 이메일 0건).
- **카카오톡 1:1 문의 링크**: `CONFIG.BIZ.kakao = 'https://pf.kakao.com/_YxebkX/chat'` · `kakaoId = '@sajuseodang'`. `footHtml()` 문의 줄에 `카카오톡 문의 @sajuseodang` 링크(`target="_blank" rel="noopener noreferrer"`) — 홈·LP·결과지·부적소 공통 푸터. `styles.css` `.foot-info a` 링크 스타일 2줄 추가(기존 디자인 유지). 약관 3페이지 사업자 정보/문의처에 `카카오톡 문의 | @sajuseodang` 행 병기, `refund.html` §4 환불 신청 방법에도 `카카오톡(@sajuseodang)` 링크 추가.
- **캐시**: `index.html` `app.js?v=77→78` · `styles.css?v=58→59`. 버전 쿼리 `?v=567`.
- **검증(Playwright 390×844 iPhone UA · 로컬→라이브 `https://sajuseodang.kr/?v=567`)**: 홈·결과지 푸터 `sajuseodang.official@gmail.com` 노출 · 구 `sajuseodang@gmail.com` 0건 · `카카오톡 문의 @sajuseodang` 링크 1개(`href=https://pf.kakao.com/_YxebkX/chat` · `target=_blank` · `rel="noopener noreferrer"`) · 약관 3페이지 200·이메일·카카오톡 링크 정상 · 가로 넘침 0 · 콘솔/페이지/HTTP 에러 0 · `HYPay.available()` true(storeId `store-0df236fa-0abd-43b6-97bd-416a3cf75a51` · channelKey `channel-key-8fbaf204-ef3a-4d8d-8457-189b2841c598` 그대로) · OG/Twitter 메타 12개 그대로 · 로컬=라이브 sha256 일치(`app.js` `8396071c18fe` · `styles.css` `27476bd83bd7` · `index.html` `b765e8074ffd`).
- **Draft PR 기록(무접촉)**: PR #1·#4·#5 브랜치에 `sajuseodang@gmail.com` 0건. 다만 세 브랜치 모두 더 이전 값 `pdh9612@gmail.com`이 `app.js`·약관 3페이지·README에 남아 있고, PR #5는 새 SEO 페이지(`2027/`·`manse/`·`today/`)·`tools/build-seo.mjs`에도 같은 값이 있다 — 나중에 머지하면 옛 이메일이 되살아나므로 머지 전 최신 `main` 반영(리베이스) 필요.
- **산출물**: `deliverables/사주서당-이메일-카톡통일-2026-12-27/` — `live_home_390x844.png` · `live_home_footer_390x844.png` · `live_result_390x844.png` · `live_result_footer_390x844.png` · `live_terms.png` · `live_privacy.png` · `live_refund.png` · `report.json`.

---

## v56.6 (2026-12-27) — 포트원(PortOne) V2 테스트모드 결제모듈 연동 · 고객센터 이메일 sajuseodang.official@gmail.com 통일

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=566` (`gh-pages` `93adfd5` · `main` `222cd9f` · PR #8 `feat/portone-test-mode` rebase 머지 · 브랜치 커밋 `21a210d`)
> 사용자 지시(2026-12-27): "구현해놔" / "걍 지금해 심사 빨리돼게" — 포트원 메일(`[PortOne] PG 계약에 필요한 테스트모드 설정 안내`, 12-27 10:01) 대응. PR #1·#4·#5 미접촉, `origin/main` `39b9075`에서 분기.

- **포트원 콘솔(admin.portone.io · 유엑트)**: 테스트 채널 추가 — 「사주서당 테스트 나이스페이」 · (신)나이스정보통신 `nice_v2` · 환경 테스트 · 공용 테스트 MID `iamport00m` · 채널키 `channel-key-8fbaf204-ef3a-4d8d-8457-189b2841c598` · 상점 `store-0df236fa-0abd-43b6-97bd-416a3cf75a51`. 실연동 채널 0개 · 실과금 없음.
- **`pay.js` (신규)**: `window.HYPay` — `PortOne.requestPayment({ storeId, channelKey, paymentId, orderName, totalAmount, currency:'KRW', payMethod:'CARD', redirectUrl: location.origin+location.pathname+'?pay_return=1' })`. 나이스페이 orderName 규칙(40바이트 이하, `% & | $ - + = [ ]` 불가)에 맞춘 `safeOrderName()`. 대기 주문은 sessionStorage `sajuseodang.pending_pay.v1`, 모바일 복귀 쿼리(paymentId·code)는 `takeRedirectResult()`로 읽는다.
- **`app.js`**: 결제 버튼 5곳(한 장 1,990원 · 남은 장 전부 9,900/7,910원 · 맞춤 부적 9,900원 · 부적소 한 장 9,900원 · 레거시 intro) → `startPay()` → **결제 성공 콜백에서만** 해금. 취소·실패는 토스트만 띄우고 잠금 유지. 모바일 리다이렉트 복귀 `resumePayReturn()`(boot)으로 결과지 복원·해금. `orderSave` 입력 스냅샷은 `payInputSnapshot()` 공유. `app.js?v=77`.
- **`index.html`**: `https://cdn.portone.io/v2/browser-sdk.js` · `pay.js?v=1` 로드.
- **고객센터 이메일**: `CONFIG.BIZ.email`·`terms.html`·`privacy.html`·`refund.html` `pdh9612@gmail.com` → `sajuseodang.official@gmail.com` (2026-12-26 확정값으로 통일).
- **검증(Playwright)**: 로컬·라이브 390×844 iPhone UA — 결과지 05장 「선택한 05장 먼저 보기 · 1,990원에 펼치기」 클릭 → 나이스페이 테스트 결제창 `https://web.nicepay.co.kr/v3/smart/nPayment.jsp` 이동(상품명 「사주서당 재물운 05장」 1,990원) / PC 1280×900 iframe(`checkout-service.prod.iamport.co` → `https://web.nicepay.co.kr/v3/webstd/nPayment.jsp`, 789×819) 열림. 성공·취소·실패 콜백 모의(해금/유지·토스트) 및 redirect 복귀 시뮬레이션(`?pay_return=1&paymentId=…`) 복원 확인. 홈 OG/Twitter 12·5종목 LP·약관 3페이지 200·콘솔/페이지/HTTP 에러 0·가로 넘침 0·`pay.js`·`app.js` 로컬=라이브 sha256 일치(`34a63878bec5`·`fe0d372431aa`).
- **산출물**: `deliverables/사주서당-포트원-테스트모드-2026-12-27/` — `live_nicepay_test_mobile_390x844.png` · `live_nicepay_test_desktop_iframe_1280x900.png` · `live_home_390x844.png` · `live_lp_{wealth,love,match,newyear,relation}_390x844.png` · `report.json`.
- **남은 것**: 실결제 전환 시 실연동 채널키 교체 + 서버 결제 조회 검증, 토스페이먼츠 테스트 채널은 미생성(현재 심사 주 경로인 나이스페이로 구현).

---

## v56.4 (2026-12-26) — 「필순」 v2.1.1 라이브 배포: 도화 낭자 로딩 한마디 호칭(도련님/아가씨) 제거

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=564` (`gh-pages` `5c36b68` · `main` `6c5b0a4` · PR #6 `feat/loading-pilsun` rebase 머지 · 브랜치 커밋 `c0561cb`)
> 사용자 지시(2026-12-26 13:40): "저기 도련님만 빼고 메인에 배포해" — PR #6 Draft 해제(Ready) → `main` 머지 → `gh-pages` 배포 (`main`·`gh-pages` 외 PR #1·#4·#5 미접촉).

- **변경**: `v44.js` `LOAD_SAY.love` · `LOAD_SAY_SOLO` · `LOAD_SAY_CRUSH` 둘째 줄에서 `'{call}, '`(도련님/아가씨)만 제거.
  기본 `그 사람 마음부터 가까이서 볼게요.` · 솔로 `인연이 들어올 자리부터 볼게요.` · 짝사랑 `마음 둔 그 사람의 자리부터 볼게요.`
  결과지 `.res-say`(tone.first)의 도련님/아가씨 호칭은 그대로.
- **캐시**: `index.html` `v44.js?v=49→50`.
- **검증(로컬 · 라이브 390×844 · iPhone UA · Playwright)**: 로딩 두 줄·고아 글자 0·넘침 0·에러 0 · 폭 360/375/390/430/480 두 줄 · 남/여×이름 유무 12케이스 정확 문구·`{call}` 잔재 0 · 결과 해시 love 308fceb/solo 712c4173/crush d17c2677(main·v2.1 동일) · 결과 스크린샷 픽셀 차 0 · 라이브 `https://sajuseodang.kr/?v=564` 5종목 두 줄·해시 동일·결과 렌더·`assets/loading-inkwash-bg.webp` 200·`v44.js`(sha256 `3ce9c478…`·`loading-pilsun.js` sha256 `f4f20947…`·배경 sha256 `667a49f9…`) 로컬 일치·콘솔/페이지/HTTP 에러 0.
- **산출물**: `deliverables/사주서당-로딩-필순-이식-2026-12-26/` — `live_로딩_도화낭자_390x844.jpg` · `live_로딩_산군선생_390x844.jpg` · `live_결과_연애운_390x844.png` · `tools/_checks/v211/`(`report.json`·`pixel_diff.json`·`loading_love_*.png`·`result_love_*.png`) · `tools/_checks/v211/live/report.json`.

---

## v56.3 (2026-12-26) — 「필순」 v2.1: 5선생 로딩 한마디 두 줄·말투 맞춤 (브랜치 `feat/loading-pilsun` · Draft PR #6 갱신)

> **바로 보기**: PR #6 머지·배포됨(2026-12-26 13:47 KST · `main` `6c5b0a4` · `gh-pages` `5c36b68` · 라이브 `https://sajuseodang.kr/?v=564`). 아래는 머지 전 브랜치 시점 기록.
> 사용자 지시(2026-12-26 12:05): "지금 좋아 이대로 가고 박동화님 자네 사주세웠네 에서 줄바꿈해줘ㅜ 그리고 밑에 텍스트는 각 선생카드 다섯개에 맞게 말투가 변경되어야해"

- **로딩 한마디(`#load-line`) — 선생 5명 각각 두 줄**: `v44.js`에 `LOAD_SAY`(5선생) + `loadingSay(c)` 추가, `tone.loadingSay`로 노출. `app.js` `castSaju`의 `say`가 `tone.loadingSay(ctx)`를 쓰고 없으면 `tone.first(ctx)`로 폴백(구 `reunion`·`destiny`). 줄바꿈은 `\n` + `styles.css` `.load-line{white-space:pre-line}` — `textContent`만 써서 HTML escape 안전. **결과지 `.res-say`(tone.first)는 그대로**다.
- **적용 문구(이름 박동화 기준 · 첫 줄 인사 ⏎ 둘째 줄 종목 한마디)**:

| 선생(종목) | 말투 | 첫 줄 | 둘째 줄 |
|---|---|---|---|
| 산군 선생(재물운) | 하게체 | 박동화 님, 자네 사주 세웠네. | 오늘은 통장 이야기부터 하겠네. |
| 도화 낭자(연애운) | 해요체·넉살 | 박동화 님, 어머, 사주 세웠어요. | 그 사람 마음부터 가까이서 볼게요. |
| 월하 각시(인간관계) | 다정 해요체 | 박동화 님, 사주 세웠어요. | 오늘은 사람 사이의 자리부터 비춰 드릴게요. |
| 애기 동자(궁합) | 반말·짧게 | 박동화 님, 사주 세웠어. | 오늘은 둘이 어디서 부딪히는지부터 볼게. |
| 청운 도령(신년운세) | 해요체 | 박동화 님, 사주 세웠어요. | 오늘은 2027년에 뭐가 오는지 같이 볼게요. |

- **연애운 상황 분기**: 솔로 `…⏎인연이 들어올 자리부터 볼게요.` · 짝사랑 `…⏎마음 둔 그 사람의 자리부터 볼게요.` (호칭 `{call}` 없음 — 2026-12-26 13:40 사용자 지시 "저기 도련님만 빼고 메인에 배포해"로 로딩 한마디에서 호칭만 제거, 결과지 본문의 도련님/아가씨 호칭은 그대로). `c.name`이 비면 `이름 님,` 접두 없이 인사만.
- **캡션(`.load-cap`) 점검**: 재물운만 말투가 어긋나던 `'만세력 세우고 재성 세는 중일세. 잠깐만.'` → `'…잠시만 기다리게.'`(하게체, `content.js`). 나머지 4선생 캡션·4단계 문구(`#load-steps`)는 각 선생 말투·종목 용어로 이미 맞아 손대지 않음.
- **파일**: `v44.js`(v48→49→50 · 13:40 `LOAD_SAY` 연애운 3줄 `{call}, ` 제거) · `app.js`(v75→76 · `castSaju` `say`만) · `styles.css`(v57→58 · `.load-line` `white-space:pre-line`만) · `content.js`(v40→41 · 재물운 `loadingCap` 1줄) · `index.html`(위 `?v=` 4개). `loading-pilsun.js`(v57)·`main`·결과지·결제·API 로직 무변경.
- **검증(390×844·iPhone UA·Playwright, main `4bf6124` 대비)**: 5종목 두 줄·고아 글자 0·넘침 0 · 폭 360/375/390/430/480 모두 두 줄 · 결과지 텍스트 해시 동일(재물 3dfb3884·연애 308fceb·인간관계 5412ed77·궁합 d58850d9·신년 5c6279b7) · 결과 스크린샷 5종목 픽셀 차 0 · 콘솔/페이지/HTTP 에러 0 · reduced-motion·폴백·뷰포트 4종 재확인. 산출물 `deliverables/사주서당-로딩-필순-이식-2026-12-26/선생5종_하단문구_확인.png`·`연애운_상황별_하단문구.png`·`tools/_checks/teacher5/`(report.json·pixel_diff.json·loading_*.png).

---

## v56.2 (2026-12-26) — 「필순」 v2: 가로형 족자(빈 공간 제거) · 연출 강화 · 은은한 수묵산수 배경 (브랜치 `feat/loading-pilsun` · Draft PR #6 갱신)

> **바로 보기**: 미배포 브랜치입니다 — `main`·`gh-pages`·라이브(`sajuseodang.kr`) 무변경. 머지·배포는 별도 승인 후.
> 사용자 피드백(2026-12-26 10:48): "필순 두루마리가 밑에 빈공간이 너무 많고 애니메이션이 밋밋해" · 추가(10:49): "뒤에가 휑해서 옛날 고풍스런 수묵화 이런 느낌의 배경이 있으면 좋겠어 소나무나 산 학 이런것들이 너무 튀지않게 그려져있는"

- **두루마리**: 390×844 기준 280.8×607.7 → **335.4×258 CSS**(390×300 design · 글자 60.5→48.2 CSS). 헤더 연·월·일·시 + 4기둥 8글자 + 우하단 주홍 낙관 「開」만 남겨 **아래 빈 종이 40%→14.9%** · `#load-steps`·`#load-line` 수직 중앙 정렬. `styles.css` `.pl-stage{width:min(86vw,344px);aspect-ratio:390/300}`.
- **연출 타임라인**: 도입 0→0.34s(위 롤러가 내려오며 한지 펼침 · 롤러·상축 하이라이트 · 금가루) → 붓글씨 0.28→2.15s → 낙관 2.19s 내려찍어 2.30s 쾅(탄성·1px 떨림·인주 번짐) → 선생 한마디 2.30s → 수묵 번짐 2.74s~ → 결과 ~3.29s.
- **붓질 연출**: 붓끝 먹점·짧은 잔상·먹방울/금분 파티클·획 시작 퍼짐 · 누르기 굵기(시작·끝 눌림) · 젖은 먹 광택(WebGL gloss, 마름 0.86s) · 기둥 완성마다 **금선 점등 + 수묵 파동 링 + 4단계 체크 동시 점등** · 오행(목·화·토·금·수) **한지 채색**(목 64,122,92 · 화 178,70,50 · 토 186,146,66 · 금 228,220,202 · 수 56,88,136 — 글자 칸 뒤에 은은히 번짐).
- **배경 수묵산수**: `assets/loading-inkwash-bg.webp`(신규 **18.2KB** · 756×1636 390:844 · q86) — `images` 명령으로 만든 안개 겹산·소나무 가지·멀리 나는 학 2마리(글자·워터마크 없음)를 `deliverables/사주서당-로딩-필순-이식-2026-12-26/_work/bg/process_bg.py`로 저채도·저대비·어둡게(−), 위아래 페더·비네팅 후처리. `#load-fx` 안 `.pl-bg`(img + 안개 `.pl-bg-fog` + 먹 톤 비네팅 `.pl-bg-veil`)로 깔고 15s 숨쉬기(scale 1.02→1.07)·17s 안개 흐름 CSS 애니메이션(reduced-motion 정지). 캔버스는 투명 바탕으로 바꿔(`#load-bg`는 WebGL 텍스처 소스 전용, `display` 아님 `visibility:hidden`) WebGL이 종이·먹·번짐을 합성하고 빈 곳은 배경이 비친다. 도입 펼침은 셰이더 `uRev` 마스크로 가려 미펼침 부분에 배경이 그대로 보인다.
- **사운드**: 기둥 완성 4음(E4 G4 A4 C5) + 낙관 마무리(저음 thump + C3·G5 가야금 뜯기) + 전환 C3·C5 · 붓 쓸기 노이즈 (제스처 안 AudioContext, 전부 try/catch 무음 안전).
- **파일**: `loading-pilsun.js`(101.3KB raw / 37.3KB gzip · 외부 JS 0) · `styles.css`(v57) · `index.html`(`styles.css?v=57`·`loading-pilsun.js?v=57` · `.pl-bg` 레이어) · `assets/loading-inkwash-bg.webp`(신규) · `README.md`. `app.js`·`main`·결과지·결제·API 로직 무변경.
- **검증(390×844·iPhone UA·Playwright, v1 675e364 vs v2)**: 5종목 로딩 캡션·4단계 문구·한마디·결과 해시 동일(재물 3dfb3884·연애 308fceb·인간관계 5412ed77·궁합 d58850d9·신년 5c6279b7) · 콘솔/페이지/HTTP 에러 0 · 가로 넘침 0 · 22글자 전수(시주 없음 `··` 포함) · reduced-motion 정지→1.1s 페이드 · WebGL 꺼짐 폴백(텍스트 카드) · 375×667 / 430×932 / 1280×900 · 연출 중 뒤로가기 · 단계 점등 0.62/1.01/1.66/2.20s·한마디 2.35s·결과 3.29s. 산출물 `deliverables/사주서당-로딩-필순-이식-2026-12-26/`(`이식_전후_비교_v2.png`·`진행_6컷_v2.png`·`진행_v2.gif`·`reduced_4컷_v2.png`·`폴백_텍스트_v2.png`·`결과_전후_v2.png`).
- **미검증**: iPhone Safari 실기기(소리 음색·실기 GPU fps·배경 webp 디코딩·safe-area).

---

## v56 (2026-12-26) — 만세력 연출 「필순(筆順)」: 한지 두루마리 위에 실제 사주 여덟 글자를 획순대로 (브랜치 `feat/loading-pilsun` · Draft PR)

> **바로 보기**: 미배포 브랜치입니다 — `main`·`gh-pages`·라이브(`sajuseodang.kr`) 무변경. 머지·배포는 별도 승인 후.
> 사용자 지시(2026-12-26 10:21): "3번으로 가고 밑에 기존처럼 저런 문구 넣으면 좋을거같애 지금 밑에가 좀 허전해서 그리고 저 필순을 좀 줄여" — 로딩 전환 시안 3 「필순」 확정(첨부 `attachments/2026-12-26/IMG_4676-….jpg`). 원본 프로토타입 `deliverables/사주서당-로딩-필순-창호지등불-2026-12-26/prototype_필순.html`.

- **바뀐 곳**: `#view-loading` 만 교체 — 달 링·네모 기둥 카드(`.load-moon`·`#load-pillars`, CSS 포함)를 걷어내고, 한지 두루마리 위에서 붓이 실제 사주 여덟 글자(천간·지지)를 획순대로 쓴다. 그 아래 기존 4단계 문구(`#load-steps` — 종목별 `C.narr().loadingSteps` 문구 그대로)를 두고 연·월·일·시 기둥이 그려져 끝나는 시각마다 하나씩 점등. `#load-line`(선생 한마디 = `ctx.tone.first(ctx)`)은 그대로 2.03s에 나타난다. 결과지(`#view-result`)·입력·결제·API 로직 무변경.
- **축소**: 프로토타입 100% 대비 필순 영역 **72%** (390×844 기준 두루마리 상자 280.8×607.7 CSS · 글자 84→60.5 CSS · `S=0.72`). 화면 높이에 따라 `min(72dvh, 100dvh − 222px − safe-area, 616px)` · 가로세로 390:844, 초점은 `#load-stage` 상자 위치.
- **파일**: `loading-pilsun.js`(신규 79.7KB raw / 31.1KB gzip = 천간 10+지지 12 획 JSON 34.9KB + 엔진, 외부 JS 0) · `ARPHICPL.TXT`(신규 — hanzi-writer-data 2.0.1 Arphic Public License 원문 그대로 저장소 루트에 동봉) · `index.html`(`#view-loading` 새 구조 · `#load-fx` 고정 오버레이(캔버스 3장) · `loading-pilsun.js?v=56` · `styles.css?v=55→56` · `app.js?v=74→75`) · `styles.css`(만세력 연출 블록 교체) · `app.js`(`castSaju` 로딩 블록만).
- **전환 타임라인**: 붓 쓰기 0.20→2.05s(획당 36–65ms, 8글자 21–50획 자동 배분) → 선생 한마디 2.03s → 수묵 번짐 2.62s~ (두루마리 기둥 네 자리 + 아래 먹방울, 5씨앗) → 3.06s에 `navigate('result')`(화면은 이미 불투명 먹) → 결과 렌더 뒤 0.16s 페이드 → `#load-fx` 내려감. 실측 결과 진입 ~3.2s(원본 3.2s).
- **실제 사주 대응**: `ctx.sj.pillars` 의 천간·지지 인덱스로 8글자 결정(연주→시주, 오른쪽→왼쪽 · 시주 모름은 `··`). 데이터 없는 글자는 텍스트 페이드 폴백, WebGL 불가는 텍스트 카드 4기둥(`.pl-fb`) + 옛 타이머(380ms 간격·2000ms 한마디·3200ms 결과) 폴백.
- **prefers-reduced-motion**: 애니메이션 없이 완성 화면(붓·젖은 먹 없음) + 4단계·한마디 정지 → 1.1s부터 0.3s 페이드 → 결과.
- **사운드**: Karplus-Strong 가야금 합성(평조 6음 261.63–523.25Hz, 전환 C3+C5) + 붓 쓸기 노이즈 — `castSaju` 제스처 안에서 AudioContext 생성·resume, 전부 try/catch(실패 시 무음·에러 없음).
- **라이선스**: 획 데이터 `hanzi-writer-data` 2.0.1(Make Me a Hanzi · Arphic Public License, 원본 JSON 수정 없음). 사본 `ARPHICPL.TXT` 저장소 루트. 상업 이용 가능 — 근거 `deliverables/사주서당-로딩-필순-창호지등불-2026-12-26/오픈소스_라이선스_확인.md`.
- **검증(로컬 390×844 · iPhone UA · Playwright)**: 5종목 before(`main` `4bf6124`) vs after — 로딩 캡션·4단계 문구·선생 한마디 동일 · 결과지 텍스트 해시 동일(전후 결과 스크린샷 픽셀 차 0) · 콘솔/페이지/HTTP 에러 0 · 가로 넘침 0 · 천간 10+지지 12 22글자 전수 그려짐 · reduced-motion · WebGL 꺼짐 폴백 · 375×667 / 430×932 / 1280×900 레이아웃. 산출물 `deliverables/사주서당-로딩-필순-이식-2026-12-26/`.
- **미검증**: iPhone Safari 실기기(소리 음색·실기 GPU fps·safe-area).

---

## v52.3 (2026-12-25) — 「오늘의 띠별 한 줄」 문구를 시안 3(결과 중심 조언형)으로 교체

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=523` (`gh-pages` `37621dc` · `main` `0485375`) · `zodiac-daily.js?v=52` · `app.js?v=74` 유지 · 조미연 님 측에는 공유하지 않았습니다.
> 사용자 승인(2026-12-25): 「오늘의 지지가 뭐야?」 문의 뒤 ChatGPT 시안 3 승인 → **"main에 배포"**. (Draft PR #3 `fix/daily-zodiac-copy`, 브랜치 커밋 `5a66a09` → Ready 전환 → `main` rebase 머지 `0485375`.)

- **변경**: `zodiac-daily.js` v51→v52 — `TAIL` 뒷문장을 관계 8종(겹침·육합·삼합·충·형·파·해·무관) × 5개 = 40문장으로 전면 교체. `오늘 지지는 내 띠와…`·`얽힘/부딪힘 없이`·`무탈히` 같은 표현을 빼고 용어 없는 결과 중심 생활 조언(합쇼체)으로. `REL_KO.same` `'같은 지지'` → `'겹침'`(연도 머리표). 같은 날 문장 중복 회피 순서를 앞문장 우선으로 바꿔 한 띠 패널의 4~5개 연도가 같은 뒷문장을 쓰지 않게 함. `VERSION = '52'`. `index.html` `zodiac-daily.js?v=51→52`(다른 `?v=` 그대로). `data/daily-zodiac.json` 2026-12-25 癸酉 · v52 재생성.
- **판단 기준**: ChatGPT 시안 3(결과 중심 조언형) — 합은 사람·일의 접점, 충은 변화·움직임, 형·파·해는 긴장·마찰·신중한 판단, 무관은 특별한 변화 없음. 어느 쪽도 좋거나 나쁘다고 단정하지 않음.
- **로컬 검증(390×844·iPhone UA·Playwright)**: `check_copy.py` 87 checks FAIL 0 — 12띠 패널 제목·연도·문장·연도 머리표가 `data/daily-zodiac.json` 과 일치 · `내 띠와`·`얽힘`·`부딪힘`·`무탈`·독립 낱말 `지지` 0건 · 같은 날 중복 0 · 닭띠 머리표 `겹침` 표시 · 콘솔/HTTP 에러 0 · 가로 넘침 0(360px 포함) · 방향키 순환 유지. 366일 빌드 18,300문장 — 관계 8종 모두 등장·날짜 내 중복 0.
- **배포(2026-12-25 20:54 KST)**: PR #3 `fix/daily-zodiac-copy` Ready 전환 → `main` rebase 머지 `0485375`(브랜치 커밋 `5a66a09`) · `gh-pages` `37621dc`(같은 3파일 `data/daily-zodiac.json`·`index.html`·`zodiac-daily.js`만 반영, `CNAME` 등 배포 전용 파일 유지). PR #1 `feat/cloudflare-gemini-api`·테스트 Worker 미접촉. PR #2(중복 푸터 제거, `app.js?v=74`) 유지.
- **라이브 검증(`https://sajuseodang.kr/?v=523`, 390×844 Playwright, 37 checks FAIL 0)**: 라이브 `index.html` `zodiac-daily.js?v=52`·`app.js?v=74` · `HYZodiacDaily.VERSION 52` · `zodiac-daily.js?v=52` 200 로드 · 라이브 `zodiac-daily.js`·`data/daily-zodiac.json`·`index.html` sha256 = 로컬(`52dceb10…f8dee`·`3b58adb8…53fbf`·`3444a4a4…0512`) · 원숭이띠(戊申·庚申·壬申·甲申, 1968/1980/1992/2004) 패널 `지지`·`내 띠와`·`얽힘`·`부딪힘`·`무탈` 0건 · 연도 머리표 `무관` · 시안 3 문장 4개 노출 · 결과지(재물·연애) `.notice` 0 · `dl.foot-biz` 0 · 공식 푸터 링크 7 · 콘솔/페이지/HTTP 에러 0 · 가로 넘침 0. 라이브 스크린샷 `deliverables/사주서당-오늘지지-대체시안-2026-12-25/live_after_monkey.png`(실측 `_work/live_check.json`).

---

## v52.2 (2026-12-25) — 결과지 총평 아래 중복 고지 박스 제거

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=522` (`gh-pages` `04490be` · `main` `7d120b8`) · `app.js?v=74` · 조미연 님 측에는 공유하지 않았습니다.
> 사용자 지시(2026-12-25): "저기 박스안에 들어가 있는 푸터" 제거 · `main`·`gh-pages`·라이브 무변경, 브랜치 작업만. (같은 날 승인 카드 **"main에 배포"**로 머지·배포.)

- **제거 대상**: 결과지 `#result-body`에서 총평(`.res-end`) 바로 아래에 뜨던 `noticeBlock()` 박스 전체 — `AI 고지` 문단 · `사업자 정보` 표(`dl.foot-biz`) · `약관` 링크 · `절입(節入) 시각` 안내. 5종목 공통 렌더라 5종목 모두에서 사라짐.
- **유지**: 그 아래 `p.fine.center` AI 고지 한 줄 + 공식 하단 푸터(`footHtml()` — 사주서당 · 유엑트 정보 · 약관/환불/상품안내/사업자정보확인/구매안전서비스 · `© 2026 사주서당 · sajuseodang.kr` · 환불 안내)는 그대로.
- **절입 안내 판단**: `E.NOTE_JEOL`(절입 시각 계산 안내)은 법정 고지가 아니고 신년 LP의 `fine-note`에 별도 언급이 있어 함께 제거. 다만 절입 경계 출생(`BOUNDARY` = `E.BOUNDARY_NOTE`) 안내만 해당 사용자에게 `p.fine.center` 한 줄로 유지.
- **코드**: `app.js` — `noticeBlock()` 호출·정의와 전용 헬퍼 `bizRows()`·`bizHtml()` 제거(다른 사용처 없음). LP의 `.notice`(결제·제공 안내)와 CSS는 그대로. `index.html` `app.js?v=73→74`.
- **검증(로컬 390×844·iPhone UA·Playwright, 5종목)**: 수정 전 `noticeCount 1`·`dl.foot-biz 1`·절입 안내 노출 → 수정 후 5종목 모두 `noticeCount 0`·추가 `foot-biz 0`·절입 안내 0 · 공식 푸터 링크 7개 유지 · 콘솔/페이지/HTTP 에러 0 · 가로 넘침 0 · 총평↔AI 고지 간격 15px · 유료 전체 해금 상태도 동일 · 절입 경계 출생 입력은 안내 한 줄 유지. 스크린샷: `deliverables/사주서당-중복푸터-제거-2026-12-25/`(before/after × 5종목).
- **배포(2026-12-25 19:20 KST)**: PR #2 `fix/remove-dup-footer` Ready 전환 → `main` rebase 머지 `7d120b8`(브랜치 커밋 `ac77c92`) · `gh-pages` `04490be`(같은 3파일 `app.js`·`index.html`·`README.md`만 반영, `CNAME` 등 배포 전용 파일 유지) · PR #1 `feat/cloudflare-gemini-api`는 미접촉. 라이브 `https://sajuseodang.kr/?v=522` — `index.html` `app.js?v=74` · 라이브 `app.js` sha256 = 로컬(`f02fd882…13210ee`) · `function noticeBlock` 0(코드 주석 1줄에 이름만 남음) · 390×844 Playwright 5종목 `noticeCount 0`·`dl.foot-biz 0`·절입 안내 0 · 공식 푸터 링크 7 · 콘솔/페이지/HTTP 에러 0 · 가로 넘침 0. 라이브 스크린샷 `deliverables/사주서당-중복푸터-제거-2026-12-25/live_after_wealth.png`(외 4종목 `live_after_{love,relation,match,newyear}.png`, 실측 `_work/live_check.json`).

---

## v52.1 (2026-12-24) — Muse v52 01장 검수 수정 · 모의 결제 문구 제거(카드사 심사 체크리스트) · refund 사업자표·푸터 도메인 통일

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=521` (`gh-pages` `547c2eb` · `main` `3428b87`) · `v44-data.js?v=53` · `v44.js?v=48` · `v38.js?v=47` · `app.js?v=73` · 조미연 님 측에는 공유하지 않았습니다.
> 사용자 원문(2026-12-24 09:55): "뮤즈가 바꾼거 한번 검수하고 저 케이스처럼 다른 사주 선생들 결과에도 이상한말 뜨지않는지 확인해보고 모의결제 문구 걷어내"

- **검수 대상**: `v52`(`a85c3b9`)가 새로 쓴 5종목+솔로 01장 풀(`title01`·`type44`·`scene`·`cost`·`punch`·`share`·`ev01`)과 실제 390×844 렌더 — 5프로필(박동화 1996-12-07 양력 축시 남 · 조미연 1996-05-03 양력 인시 여 · 김민수 1996-12-07 시간 모름 남(연애운 **솔로**) · 이서윤 1990-03-22 양력 진시 여 · 박지훈 1979-11-15 **음력** 유시 남) × 5종목 = 25렌더(궁합 5쌍 포함) + 라이브 15렌더(A·B·C).
- **판정 — 잘된 점**: Muse의 "겉/속 반전" 공식이 5종목·솔로 모두 하나의 축으로 통일됨(재물=혼자 아끼고 사람 앞에서 체면으로 씀 · 연애=아무렇지 않은 척하다 밤에 무너짐 · 인간관계=괜찮다고 웃고 집에서 복기 · 궁합=괜찮다는 말 뒤에서 크게 부딪힘 · 신년=준비가 철저해서 시작이 늦음 · 솔로=혼자가 편한 척하다 문을 닫음). 무료 본문 숫자·명리 용어 0, 초성·밈 0, 조사 깨짐 0, 종목 교차 오염 0(남은 히트는 정상 문맥 — 인간관계 친구 `연락` 4, 신년 `설렘` 1, 신년 상황 선택 `연애·결혼` 1).
- **발견·수정(코드·데이터 5건)**:
  1. **근거 `합충형파`에 `방합 亥子丑·undefined(원국)`** — 박동화(1996-12-07 축시)처럼 삼합·방합이 성립한 사주에 v52 이전부터 있던 버그. 삼합·방합은 `b` 없이 `a`에 세 글자가 들어 있는데 `r.kind + ' ' + r.a + '·' + r.b`로 찍었다. `v44.js` `evToggle`, `v45.js`·`v46.js` `evBlock`, `v31.js` `evToggle`에서 `(r.b ? '·' + r.b : '')`로 수정 → `방합 亥子丑(원국)`.
  2. 궁합 `type44` `확인하고 싶어 캐묻다가 상대를 닫히게 하는 쪽` → `상대를 닫게 하는 쪽`(비문).
  3. 재물 `type44` `계산은 철저한데 눈치 앞에서는 지갑이 먼저 열리는 사람` → `남 눈치에 지갑이 먼저 열리는 사람`(어색한 처소 표현).
  4. 궁합 `title01` `너희 싸움은 내용이 아니라 순서에서 터져` → `내용이 아니라 말투에서 터져`(장면·대가의 `말투가 먼저 상해서`·`결론부터 vs 말투부터`와 연결; "순서"를 받쳐 줄 장면이 v52에서 빠졌음).
  5. 신년 `벌이는 건 빠른데…`(title01·type44·punch·share) → `시작은 빠른데…`, 장면 q `벌이는 설렘이…` → `새로 시작하는 설렘이…`(신년운세에 `벌이`가 돈 어휘로 읽힐 수 있어 교차 오염 방지).
- **`모의 결제` 문구 제거(카드사 심사 체크리스트 `TEST·샘플 문구 불가` 대응 — 실결제 연동 없음, 문구만 교체)**:
  - `v38.js:114` 가격 줄 `1회 결제(자동 결제 없음) · 지금은 모의 결제라 실제 청구는 없어요.` → `1회 결제(자동 결제 없음) · 결제하면 바로 열려요`
  - `v38.js:124` 결제 확인 띠 `모의 결제 · 실제 청구 없음` → `결제 완료`
  - `app.js:2841`·`3786` 맞춤 부적·부적소 결제 후 `결제 완료 · 9,900원 · 모의 결제(실제 청구 없음)` → `결제 완료 · 9,900원`
  - `app.js:2855` 부적 잠금 안내 `… · 지금은 모의 결제라 실제 청구는 없어요` 삭제
  - `app.js:3833` 부적소 잠금 안내 `… · 결제 연동 준비 중, 지금은 모의 결제로 바로 열립니다` 삭제
  - `app.js:1142` LP 결제 수단 `신용·체크카드 (결제 연동 준비 중입니다)` → `신용·체크카드`
  - `app.js:1031` 사업자 정보 비었을 때 fallback `사업자 정보는 준비 중입니다.` → 빈 문자열(현재 미노출, BIZ 값 있음)
  - 코드 주석의 `모의 결제`·`데모` 표현도 정리. 사용자 화면에서 `모의/테스트/TEST/샘플/임시/준비 중/신고 진행 중` **0건**(결과지 전 단계·LP 5종목·부적소·홈·약관 3종·라이브). `형식 예시 · 가상 사례`(무료 끝 미리보기 한 줄)는 샘플 문구가 아니라 형식 예시임을 밝히는 표기라 유지. `content.js:4304` `샘플을 만들고`는 5종목 결과지에 출력되지 않는 레거시(v29) 문장.
- **가벼운 일치 수정**: `refund.html` 사업자 표에 대표자·통신판매업 신고번호(`2026-서울마포-3222`)·사업장 주소 추가(terms/privacy와 동일) · 홈 푸터 `오락 목적의 콘텐츠 · © 2026 사주서당 · sajuseodang.kr` 도메인 표기 추가.
- **캐시 갱신**: `index.html` `v31.js?v=38→39` · `v38.js?v=46→47` · `v44-data.js?v=52→53` · `v44.js?v=47→48` · `v45.js?v=47→48` · `v46.js?v=47→48` · `app.js?v=72→73`.
- **건드리지 않음**: v51.1 `D.CARD_M` 300개(60일주×5종목+솔로 1 = 301, diff에 `CARD_M` 0건) · v51 헤더·오늘의 띠별 한 줄 · v50.3 상담→풀이 · 가격(1,990 / 9,900 / 부적 9,900) · 유엑트 사업자 정보 · `terms.html` 면책 문구 · `/preview/` 삭제(라이브 404) · 결제 버튼·모달 흐름·실결제 연동 없음.
- **검증(로컬·라이브 390×844 Playwright)**: 로컬 25렌더 + 라이브 15렌더 — 에러 0 · 가로 넘침 0 · `undefined/NaN/null/[object` 0(수정 전 5렌더) · 교차 오염 0(정상 문맥만) · 초성·밈 0 · 중복 0(접힌 근거 반복만) · PG 위험어 0(경고 문맥 보증·수익·도박·매출과 오탐 유일/자문/최고만) · `모의 결제` 0(수정 전 50히트). 결제 전 단계 플로우(무료→05장 한 장→남은 장 전부→맞춤 부적→부적소 상세→부적 열기) + 홈·약관 3종·LP 5종목·부적소 라이브: 금지 문구 0 · 에러 0 · 넘침 0 · 로컬↔라이브 sha256 일치. 스크린샷 `deliverables/사주서당-v52-검수및모의결제제거-2026-12-24/shots/{before_fix,local,live}/`.

---

## v52 (2026-12-23) — 01장(무료 1/4) 문구 전면 개편 · 겉/속 반전 공식

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=52` · `v44-data.js?v=52` · 조미연 님 측에는 공유하지 않았습니다.
> 사용자 원문(2026-12-23 17:50): "이제 좀 괜찮긴한데 여기 첫장이 좀 아쉬워 내용이 뭔지는 알겠는데 와닿질않아 사주 문구들 뮤즈한테 다른서비스들 모아달라고해서 학습한다음에 너가 개선해줘 내용"

- **학습(패턴만 추출, 문장 복사 없음)**: 청월당·할마카세·포스텔러·사주링크·달빛운세·고트사주 첫 장 패턴 — ① 캐릭터가 먼저 말을 검 ② 겉과 속의 반전으로 찌름 ③ 추상 성격 대신 구체 생활 장면 ④ 한 줄 판정이 먼저, 근거는 뒤에 ⑤ 좋은 말만이 아닌 패턴을 짚는 아픈 한마디 ⑥ 다음 장이 궁금하게 끊음.
- **진단**: 기존 01장은 한 줄 요약("통장이 두 개일 때 제일 든든한 사람")이 누구에게나 붙고, 장면이 흔한 절약 팁 소재라 사주에서 나온 말로 느껴지지 않으며, 제목·진단·장면·대가가 서로 따로 놀고 대가가 바넘 문구였습니다.
- **수정 — `v44-data.js` 01장 풀 전면 재작성(5종목 + love.solo)**: 제목=선생 판정 한마디, 한 줄(type44)=겉/속 반전, 장면 둘=반전을 증명하는 구체 심리 장면, 대가=패턴이 반복될 때 잃는 것 한 문장. 제목·한 줄·장면·대가가 시드로 따로 뽑히는 구조라, 종목마다 핵심 반전 하나로 풀 전체를 통일해 어떤 조합이 나와도 하나의 논리로 이어지게 했습니다. 재물=혼자서는 아끼고 사람 앞에서는 먼저 냄 / 연애=아무렇지 않은 척하다 밤에 무너짐 / 인간관계=괜찮다고 웃고 집에서 그 말을 다시 들음 / 궁합=괜찮다는 말 뒤에서 제일 크게 부딪힘 / 신년=준비가 철저해서 시작이 늦어짐 / 솔로=혼자가 편한 척하다 문을 닫음. title01·sub01·punch·share·cost·scene·ev01·type44 전부 교체, 선생 말투 유지, 무료 본문 숫자·명리 용어 0.
- **건드리지 않음**: v51.1 `D.CARD_M` 300개(diff에 CARD_M 0건), v51 고풍 헤더/버튼·오늘의 띠별 한 줄, v50.3 상담→풀이, 가격(1,990/9,900/부적 9,900), 약관·사업자 정보, `terms.html` 면책. 변경 파일은 `v44-data.js`·`index.html`(캐시 `v44-data.js?v=47→52`)·`README.md`뿐입니다.
- **검증(로컬 390×844 · Playwright)**: 박동화(14번)·조미연(36번) × 5종목 = 10개 01장 + 솔로 연애운 1개, 수정 전/후 캡처 — 에러 0 · 가로 넘침 0. 추가 샘플 5프로필 × 5종목 = 25개 01장 스캔 — 에러 0 · 가로 넘침 0 · 교차오염 0 · 중복 문장 0 · 금지어(상담/확정/보장/치료) 0. 풀 전수 린트(종목당 51문장, 솔로 47문장): 개수·숫자·영문·초성·명리 용어·교차어·중복 0건.
- **예시(박동화 재물운)**: 전 "통장이 두 개일 때 제일 든든한 사람일세 / 한정 문구에 지갑이 먼저 열리는 팔자" → 후 "**계산은 철저한데 지갑은 체면 앞에서 먼저 열리네** / 한 줄로 줄이면 — 남들 앞에서는 시원하고 혼자서는 후회하는 사람일세 / 계산서가 오면 손이 먼저 나가는 팔자 — 자네는 누가 낼지 눈치 보는 그 침묵을 못 견디네."

---

## v51.1 (2026-12-23) — 60일주 × 5종목 표지 펀치·태그 전수 정비 (`D.CARD_M` 300/300) · 표지 교차어 0건

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=511` (gh-pages `0505253` · `main` 동기화) · `v44-data.js?v=47` · `v49.js?v=49.4` · 조미연 님 측에는 공유하지 않았습니다.
> 사용자 캡처(2026-12-23 17:07, `attachments/2026-12-23/IMG_4659-cbd697693a5144ea84f8cf41f6d5cef4.jpg`, 박동화 1996.12.07 양력 축시 · 남 · 재물운): 표지 부제 **`표현이 서툴러 오해를 사는 버릇일세.`** · 태그 **`말보다 행동이 먼저 · 표현 서툴러 오해 사는 편 · 먼저 부딪혀 보는 사람`**. v50.2가 11·36·53·55번 4장만 `D.CARD_M`으로 덮어, 나머지 56장은 종목 무관 공통 `CARD.f`·`CARD_TAGS`를 그대로 쓰고 있었습니다.

- **원인**: `v49.js` `cardLine`/`keyTags`는 `D.CARD_M[idx][menu]`가 있으면 그 문장을 쓰고 없으면 `CARD.f`/`CARD_TAGS[idx]`로 떨어지는 구조. v50.2는 4장(11·36·53·55)의 일부 종목만 넣어 **60장 중 56장 × 5종목 = 280개 표지**가 여전히 공통 버릇·태그를 그대로 썼습니다.
- **수정 — `D.CARD_M` 60일주 × 5종목 전수(300개 + 36번 `loveSolo` 1개) (`v44-data.js`)**:
  - 0~59번 모든 idx에 `wealth·love·relation·match·newyear` 각각 `{ f, t: [3] }`. f는 전부 `버릇`으로 끝나 `v49.punchFromF`가 선생 어미(일세/이에요/이야/예요)를 붙임. 태그는 3개씩.
  - 문맥: 재물운=돈·소비·수입·관리 / 연애운=감정·연애·호감·거리·다툼 / 인간관계=거리·말·신뢰·구설·관계 / 궁합=둘 사이 다툼·거리·표현·맞춤 / 신년=한 해 흐름·계획·실행·전환·정리.
  - v50.2의 11·36·53·55 오버라이드 16건 + `loveSolo` 중 8건 유지·8건 문맥 정리(예: 11 newyear `정 때문에 새는 돈…` → `정 때문에 계획을 다 양보하고…`, 53 wealth 태그 `감정 세밀하고 빠른 사람` → 지출 문맥, 55 wealth f 신설 등). 36번(조미연 庚子) `loveSolo` 유지.
- **표지 제목 12건 교차어 정리 (`CARD.h[menu]`, `v44-data.js`)**: 재물운 `기분`→`들뜸/분위기`(3·12·29·41) · 신년 `기분 관리가 곧 돈 관리인 해`→`들뜸 관리가 먼저인 해`(3) · `정 때문에 새는 돈부터 막을 해`→`거절 한마디부터 연습할 해`(11) · `마음먹은 걸…`→`결심한 걸…`(23) · `상처받은 걸 말로 꺼낼 해`→`꺼내지 못한 말을 그해에 말할 해`(27) · `기분을 일정표에`→`컨디션을 일정표에`(29) · `마음만 먹지 말고`→`결심만 하지 말고`(58) · 관계 `어느 날 연락 끊는 사람`→`어느 날 조용히 멀어지는 사람`(19) · 연애 `지갑보다 시간을 쓰는 사람`→`시간을 다 내주는 사람`(55).
- **종목 풀 4건 교차어 정리 (`v44-data.js`)**: `type44.newyear` `들어온 돈을 그달에 묶어야 남는 사람`→`그달에 들어온 것을 바로 묶어야 남는 사람` · `flaw44.newyear` `들어온 돈을 그달에 정리하지 않는 버릇`→`그달에 들어온 것을 정리하지 않고 쌓아 두는 버릇` · `flaw44.match` `돈 이야기를 월말에 꺼내는 버릇`→`괜찮다고 넘긴 일을 월말에 꺼내는 버릇` · `KW44.match` `돈 얘기는 월말에`→`괜찮은 척은 그만`.
- **`v49.js` 확인(코드 변경 없음)**: `cardOverride(idx,menu,isSolo)` → `D.CARD_M[idx][menu]`(솔로 연애운은 `loveSolo`→`love`) → `cardLine` 은 `punchFromF(f, menu)`, `keyTags` 는 `ov.t`. 실페이지 덤프 `hasOverride` **300/300**.
- **캐시 갱신**: `index.html` `v44-data.js?v=46→47` · `v49.js?v=49.3→49.4`(내용 변경 없음, 캐시 버스팅만). `styles.css?v=55`·`app.js?v=72`·`v44.js?v=47`·`v45/46`·`content.js`·`zodiac-daily.js` 변경 없음 → v50.2/v50.3/v51 수정사항 그대로.
- **검증(로컬 390×844 · iPhone UA · Playwright · `_work/scan_300_covers.py`)**:
  - 60일주 × 5종목 = **300개 표지(제목·부제·태그 3)** 전수 추출 → 종목별 금지/교차어 스캔 **0건**. 규칙: 재물·신년은 연애/감정 어휘 금지(신년은 +돈 어휘), 연애·궁합은 돈·연도 어휘 금지, 인간관계는 연애·돈·연도 금지(`벌이`는 단어 경계로 판정). 오버라이드 누락 **0/300** · 태그 3개 누락 **0** · f `버릇` 미종결 **0** · pageerror **0**.
  - 자동맞춤 실측(`_work/fit_all300.py`, 실제 `.res-card` DOM에 300개를 하나씩 끼워 `fitResultCard` 규칙으로 측정): 넘침 **0/300** — 제목 1줄(hFont 11~15px) · 부제 2줄(12.4px 유지) · 태그 2줄(10.5px 유지).
  - `type44`·`flaw44`·`KW44`·`TAGS` 전수 스캔 **0건** (`_work/scan_pools.py`).
  - `_work/verify_covers.py local`: 박동화(14번)·조미연(36번) × 5종목 = 10개 표지 실렌더링 → `covers300` 기대값과 제목·부제·태그 **10/10 일치**, 넘침 0 · 에러 0.
  - 박동화 재물운 전: `표현이 서툴러 오해를 사는 버릇일세.` / `말보다 행동이 먼저 · 표현 서툴러 오해 사는 편 · 먼저 부딪혀 보는 사람` → 후: **`큰돈을 쫓기보다 한 우물을 파서, 꺼내되 쓸 땐 말없이 지르는 버릇일세.`** / **`한 우물에서 꺼내는 사람 · 말보다 손이 먼저 나감 · 큰돈보다 꾸준한 수입`** (제목 `큰돈을 쫓기보다 한 우물에서 꺼내는 사람`).
- **라이브 검증**: `https://sajuseodang.kr/?v=511` — `scan_300_covers.py live` 300개 **위반 0** · `verify_covers.py live` **10/10 일치**·에러 0, 로드 자산 `v44-data.js?v=47`·`v49.js?v=49.4`, gh-pages `0505253` = main 동기화. 라이브 캡처 `deliverables/사주서당-v511-60일주표지전수정비-2026-12-23/shots/live/parkdonghwa_wealth_cover.png`.
- **전수 목록·리포트**: `deliverables/사주서당-v511-60일주표지전수정비-2026-12-23/60일주x5종목_표지_300_전수목록.md` · `.../REPORT.md`.

---

## v51 (2026-12-23) — /preview 삭제 · 홈 상단 띠바·우측 버튼 고풍 리디자인 · 「오늘의 띠별 한 줄」(12띠 × 출생연도별 · 명리 일진 엔진 · data/daily-zodiac.json)

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=51` (gh-pages `760406b` · `main` 동기화) · `styles.css?v=55` · `zodiac-daily.js?v=51` · `app.js?v=72` · 조미연 님 측에는 공유하지 않았습니다.
> 사용자 원문(2026-12-23 16:32, 캡처 `attachments/2026-12-23/IMG_4658-ebd98d43863144d8b4c1419bc0baf4ab.jpg`) 4가지: ① `/preview` 내려줘 ② 상단 `오늘의 한 줄`이 누르면 이동하는지 모를 것 같다 — 문구·디자인 변경 ③ 「오늘의 한 줄」 디밸롭: 매일 각 띠별 출생연도별 한 줄씩, API 연동으로 매일 업데이트 ④ 우측 `부적소`·`내 사주`가 스트로크·배경 fill이 AI 디자인 같다 — 고풍스럽게. 가격·약관·사업자 정보·결제 구조·결과지 5종목·`terms.html` 면책 문구·기존 Supabase(`supabase/functions/saju-ai-reading`, 미배포·`ai.js` `CONFIG.url` 빈값)는 변경 없음.

### 1. `/preview/` 공개 스냅샷 삭제
- `git rm -r preview/` (구 v30 스냅샷 7.6MB, 옛 `상담` 문구 포함). `gh-pages`·`main` 모두에서 삭제. 라이브 `https://sajuseodang.kr/preview/` **404** (로컬 404 · 라이브 404 확인). 코드·문서에서 `preview/` 참조 0건.

### 2. 홈 상단 「오늘의 한 줄」 띠바 — 누르면 이동하는 줄임이 바로 보이게 (`app.js` `renderHome`, `styles.css` v51)
- 전: `● 오늘의 한 줄  날짜로 뽑는 한 문장` (붉은 점 펄스, 링크 표시 없음).
- 후: `[今] 오늘의 한 줄  열두 띠 · 출생연도별 ……… 보러가기 ›` — 오른쪽 **`보러가기 ›`에 금박 밑줄**(`border-bottom`), 작은 朱印 「今」(`.ribbon-mark`), 붉은 점 펄스(`.ribbon-dot`) 제거. 띠바 전체가 `data-tab-go="daily"` 버튼, 터치 높이 46px(짧은 화면 42px · 44px 이상), `aria-label="오늘의 띠별 한 줄 보러가기"`. 390px 한 줄, 369px 이하에서는 설명 문구만 숨김.

### 3. 우측 `부적소` · `내 사주` 고풍 리디자인 (`app.js` `renderHome`, `styles.css` v51)
- 전: 둥근 사각형 테두리(`.ghost-pill` 1px) + 평면 배경 + 노란 점(`.dot`).
- 후: 테두리 상자·배경 fill·노란 점 제거. 명조 글자 + 서당 인장 — `부적소`=`符` 채운 주홍 인장(`.ink-seal`), `내 사주`=`命` 가는 금선 인장(`.ink-seal.is-line`), 사이에 1px 금니 세로 구분선(`.ink-sep`). 투명 배경·`border:0`·터치 높이 44px.

### 4. 「오늘의 띠별 한 줄」 — 12띠 × 출생연도별 한 줄, 명리 일진 엔진 + 매일 자동 갱신 구조
- **화면 (`app.js` `renderDaily`)**: 날짜(`2026년 12월 23일 수요일`) → **오늘의 일진**(`辛未 · 신미일 · 쇠 기운이 서는 날`) → **12띠 그리드**(4열×3행, `子 쥐 … 亥 돼지`, `role=tablist`, 탭 높이 ≥44px, 좌우 방향키 이동) → 고른 띠의 **출생연도별 카드**(`1960년생 · 庚子 · 겁재 · 해` + 한 줄). 기존 「오늘의 서당 한 줄」(날짜로 뽑는 한 문장 12종 · 카드 저장 `오늘의 한 줄 카드 저장`)은 아래에 유지. 이 기기에 저장된 주문(`sajuseodang.orders.v1`)의 출생연도가 범위 안이면 그 띠를 먼저 열고 그 해에 `내 출생연도` 표시.
- **문장 규칙 — `zodiac-daily.js` (v51, 새 파일 · UMD 브라우저/Node 공용)**:
  - 날짜 → JDN → 일진(일간·일지). `engine.js`의 `dayPillar`와 같은 식(`idx=((n+49)%60+60)%60`)을 따로 둠 — 2026-12-23·24, 2026-01-01, 2000-01-01, 1984-02-02에서 `HYEngine.makeSaju`의 일주와 **100% 일치** 확인.
  - 띠 = 연지(`(연도-4) mod 12`), 연도별 연간 = `(연도-4) mod 10` → 오늘 일간에 대한 **십성**(비견·겁재·식신·상관·편재·정재·편관·정관·편인·정인) 10종 × 앞문장 4개.
  - 오늘 일지 × 띠 지지 관계(같은 지지·육합·삼합·충·형·파·해·무관) × 뒷문장 2개(무관 4개). 날짜·연도 해시로 고르고, 같은 날 50문장이 겹치지 않게 조정. 같은 날·같은 연도면 항상 같은 문장, 날짜가 바뀌면 바뀜. 60일치(3,000문장) 점검: 날짜 내 중복 0, 십성 10종 각 300 균형, 금지어 `상담·확정·보장·치료` 0, 초성·밈·영문 0.
  - 출생연도 범위 **1958~2007년생**(2026년 만 19세 이상), 띠마다 4~5개(쥐 1960·1972·1984·1996 … 개 1958·1970·1982·1994·2006, 돼지 1959·1971·1983·1995·2007). 하루 50문장.
- **매일 자동 업데이트 — 솔직한 상태**:
  - 저장소에 GitHub Actions·키·AI API 설정은 없었고(`.github/` 없음, `ai.js` `CONFIG.url` 빈 문자열 = AI 호출 안 함), 외부 운세 API는 모두 키/유료 가입이 필요해 **새 키·결제 없이** 진행. → **가짜 「API 연동」 없음.** 대신 명리 일진 엔진이 날짜로 매일 문장을 계산한다.
  - `data/daily-zodiac.json`(2026-12-23 辛未, 50문장)을 새 엔드포인트로 분리. 화면은 `fetch('data/daily-zodiac.json?d=YYYYMMDD', {cache:'no-store'})` → **오늘 날짜고 형식이 맞으면** 그 JSON을 쓰고, 아니면 그 자리에서 같은 엔진으로 계산(지금 이 순간도 자정이 지나면 문장이 자동으로 바뀜). 나중에 LLM/외부 API 생성물을 같은 JSON 형식으로 채우면 화면은 그대로 쓸 수 있음.
  - **매일 JSON을 새로 커밋하는 스케줄러**: GitHub Actions 워크플로를 `tools/daily-zodiac.workflow.yml`에 준비(매일 00:10 KST = `cron: '10 15 * * *'`, `node tools/build-daily-zodiac.mjs` → `data/daily-zodiac.json` 재생성 → `main`·`gh-pages` 커밋; 키·비용 없음). **다만 이 작업 환경의 GitHub App 토큰에 `workflows` 권한이 없어 `.github/workflows/daily-zodiac.yml` 푸시가 거부됨**(`refusing to allow a GitHub App to create or update workflow … without workflows permission`) → `.github/workflows/` 대신 `tools/`에 두었다. **켜는 법**: GitHub 웹에서 이 파일을 `.github/workflows/daily-zodiac.yml`로 옮겨 커밋(또는 `workflows` 권한이 있는 GitHub 연결로 push)하면 그다음 날 00:10 KST부터 매일 자동 커밋. 그 전에도 화면 문장은 엔진이 날짜로 매일 새로 계산하므로 사용자 화면은 매일 바뀐다(JSON은 엔드포인트·백업용).
  - `tools/build-daily-zodiac.mjs`(Node 20)는 로컬에 node가 없어 실행 대신 같은 `zodiac-daily.js`를 헤드리스 크로미움에서 실행(`_work/jsrun.py`)해 `data/daily-zodiac.json` 생성(동일 엔진·동일 포맷). Node 스크립트 자체 실행은 워크플로 활성화 후 첫 실행에서 확인 필요.
- **캐시 갱신**: `index.html` `styles.css?v=54→55` · `zodiac-daily.js?v=51` 추가(신규) · `app.js?v=71→72`. (`content.js`·`engine.js`·`pro.js`·`v44*`·`v49` 등 변경 없음.)
- **검증(로컬 390×844 · iPhone UA · Playwright, `_work/check_v51.py local`)**: **83 checks, CHECK FAILS 0** — 홈 띠바 문구·밑줄·높이 46px·朱印 `今`, 우측 버튼 2개 투명 배경·`border:0`·명조·높이 ≥44px, 홈 가로 넘침 0; 띠바 탭 → `#/daily`, 제목 `오늘의 띠별 한 줄`·날짜·일진 `辛未`, 12띠 탭 12개(탭 높이 ≥44px)를 12개 모두 눌러 연도수(4~5)·패널 제목·문장을 JSON과 대조 일치, 전체 50문장 중복 0·금지어 0·`undefined/NaN/null` 0, 방향키 순환, `data/daily-zodiac.json` 200, 카드 미리보기 생성, 360px 넘침 0, 저장 출생연도 1996 → 쥐띠·1996년생 `내 출생연도`, `/preview/` 404, 부적소·내 사주 버튼 이동, 콘솔·HTTP 에러 0.
- **라이브 검증**: `https://sajuseodang.kr/?v=51` — `_work/check_v51.py live` **84 checks, CHECK FAILS 0**, 로드 자산 `styles.css?v=55`·`zodiac-daily.js?v=51`·`app.js?v=72`, 로컬↔라이브 sha256 일치(`index.html`·`app.js`·`styles.css`·`zodiac-daily.js`·`data/daily-zodiac.json`), `/preview/` **404**, `data/daily-zodiac.json?d=20261223` 200, 콘솔·HTTP 에러 0·가로 넘침 0. 스크린샷 `deliverables/사주서당-v51-헤더및띠별운세-2026-12-23/shots/{before,local,live}/`.

---

## v50.3 (2026-12-23) — PG 심사 전 「상담」 → 「풀이」 교체: LP 5종목 3곳 · 홈 fan 카드 aria-label 5곳 · fallback 3곳

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=503` (gh-pages `166e061`) · `app.js?v=71` · 조미연 님 측에는 공유하지 않았습니다.
> PG 심사(나이스정보통신) 전 '상담업' 오인 문구 정리. LP(상품 안내) 5종목에 남아 있던 `상담` 3종(각 5곳)과 홈 fan 카드 `aria-label` 5곳·`FAN_BTN` fallback 3곳만 `풀이`로 교체. 그 외 코드·가격·콘텐츠·약관·사업자 정보·`모의 결제` 문구·UI는 변경 없음. `terms.html`의 `실제 사람과의 상담이 아닙니다` 등 부정·면책 문구는 그대로.

- **LP 5종목 (`app.js`, 커밋 `ea75b5f`)**: ① 담당 선생 블록 `이 상담의 담당 선생` → `이 풀이의 담당 선생` ② 가격 비교 `사주카페·전화 상담` → `사주카페·전화 풀이`(`CONFIG.ANCHORS`) ③ `* 오프라인 상담 가격은 시중 통상 가격대 기준입니다.` → `* 오프라인 풀이 가격은 시중 통상 가격대 기준입니다.`(`anchorBars` 두 분기).
- **홈·fallback (`app.js`, 커밋 `166e061` · v50.3.1)**: ① 홈 fan 카드 `aria-label` 5곳 `… 전담 상담 보기` → `… 전담 풀이 보기`(예: `재물운 — 산군 선생 · 재물 · 통장 전담 풀이 보기`) ② `FAN_BTN[key] || '상담 시작하기'` fallback 3곳 → `'풀이 시작하기'`(5종목 모두 라벨이 있어 화면 미노출).
- **캐시 갱신**: `index.html` `app.js?v=69→70→71`. (`styles.css`·`content.js`·`v44`·`v49` 등 변경 없음.)
- **검증(390×844 · iPhone UA · Playwright, `_work/check_v503.py`)**: 로컬 — LP 5종목 `innerText`·DOM HTML·`aria-label` 등 속성 모두 `상담` **0건**, 새 문구 3종 모두 노출, `풀이` 3회, 콘솔·페이지·HTTP 에러 0, 가로 넘침 0, `app.js?v=71` 로드. 홈·부적소 `innerText`·속성 `상담` 0·에러 0·넘침 0(홈 fan 카드 `aria-label` 5개 `풀이 보기` 확인).
- **전수 검색 — 남은 `상담`(미변경)**: `terms.html` 면책 3곳(`실제 사람과의 상담이 아닙니다`·`실제 사람이 상담·자문하는 서비스가 아닙니다`·`의료·법률·투자·심리 상담을 제공하지 않습니다`) · 결과지 위기 안내 `109(자살예방 상담전화)` 5종목(`v45.js`) · `v44-data.js` 부업 문장 `응대·상담처럼` 1곳 · `app.js` 주석 5곳 · 미사용 `v40~v42-data.js` 1곳 · `supabase/functions/saju-ai-reading/index.ts` 프롬프트 1곳 · 레거시 `preview/`(구 v30 스냅샷, `https://sajuseodang.kr/preview/`로 공개 서빙 중).
- **라이브 검증**: `https://sajuseodang.kr/?v=503` — `_work/check_v503.py live` **CHECK FAILS 0**, LP 5종목 `상담` 0·새 문구 3종 노출·에러 0·넘침 0, 로드 자산 `app.js?v=71`·`styles.css?v=54`, 로컬↔라이브 sha256 일치(`app.js`·`index.html`). 스크린샷 `deliverables/사주서당-v503-상담교체-2026-12-23/shots/{local,live}/`(LP 5종목 `*_01_expert.png`·`*_02_price.png`·`*_full.png`).

---

## v50.2 (2026-12-23) — 5종목 교차 오염 수정: 표지 펀치·태그·`반복되는 장면 셋` 종목별 분리 · 론칭 전 전수 검수

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=502` (gh-pages `59c2820`) · `app.js?v=69` · `v44-data.js?v=46` · `v44.js?v=47` · `v49.js?v=49.3` · 조미연 님 측에는 공유하지 않았습니다.
> 사용자 캡처(2026-12-23 15:30, 조미연 1996-05-03 양력 인시 여 · 재물운)에서 재물운 표지 부제 `좋아해 놓고도 답장을 두 글자로 끊는 버릇일세.`·태그 `답장이 두 글자에서 끊김`·02장 첫 항목 `좋아해 놓고도 답장을 두 글자로 끊는 버릇 — 이게 돈이 새는 시작이네.`가 나온 원인을 전수 추적해 수정. 가격·약관·사업자 정보·결제 구조·v50 P0 로직·v49.3 UI/폰트는 변경 없음.

- **원인 1 — 종목 풀 연결 버그 (`v44.js`)**: `buildFree`가 `b.type44`·`b.flaw44`(없는 경로)를 읽어 늘 `card.p`·`card.f`(60일주 공통)로 떨어졌다. 실제 데이터는 `D.type44[menu]`·`D.flaw44[menu]`에 있어 **01장 유형 한 줄**과 **02장 `반복되는 장면 셋` 첫 항목(버릇)**이 5종목 모두 공통 문장이 됐다 → `D.type44[menu]`·`D.flaw44[menu]`(솔로 연애운은 `love.solo.*`)를 읽도록 수정. 02장에는 `FLAW_TAIL[menu]`가 붙어 이제 종목 문맥의 버릇만 나온다.
- **원인 2 — 표지 펀치·태그가 60일주 공통 한 행 (`v49.js`)**: `punchFromF(CARD.f)`·`CARD_TAGS[idx]`가 종목과 무관해 36번 카드(庚子)처럼 연애 문맥 버릇이 다른 종목 표지에 샜다 → `v44-data.js`에 `D.CARD_M[idx][menu] = {f, t}`를 추가(11·36·53·55번 카드 × 해당 종목)하고 `v49.js` `cardLine`(펀치)·`keyTags`(태그 3)가 이 종목 문장을 먼저 쓴다(솔로 연애운은 `loveSolo`). 나머지 카드는 종전처럼 같은 카드 행을 그대로 쓴다(족자 카드 모순 0 유지).
  - 36번(庚子) 재물운: 펀치 `평소엔 참다가 한 번에 크게 지르고 뒤가 없는 버릇일세.` · 태그 `[판단 빠르고 미련 없는 사람 · 평소엔 아끼다 한 번에 지름 · 속으로 결론부터 내림]` — 연애운·궁합은 종전의 `좋아해 놓고도 답장을 두 글자로 끊는 버릇` 유지.
  - 공통 `CARD.f`에서 `상대` 표현 3건(17·27·33번)과 `CARD_TAGS`의 `고백`(23)·`상대`(33·51)를 종목 무관 문장으로 정리.
- **원인 3 — 타 종목 전용 어휘 9건 (`v44-data.js`)**: 인간관계 `avoid`의 `헤어지면·답장` 2건, 신년 `avoid`의 `헤어지고 나면·연락을 끊어요` 2건, 신년 `gradeMsg`의 `문자는 짧게` 1건, `CAL.relation`의 `긴 문자는 참아요` 1건, 재물운 `scene`의 `급한 연락` 1건, 재물운 `loss`의 `가족·연인` 1건, 신년 `todo`의 `미룬 연락` 1건을 각 종목 문맥으로 교체.
- **어색한 꼬리표**: `FLAW_TAIL.newyear`가 `— 2027년에도 반복될 버릇이에요.`로 버릇 문장 뒤에 `버릇`이 두 번 겹치던 것 → `— 2027년에도 같은 자리에서 되풀이될 거예요.`
- **론칭 전 검수에서 추가 수정**: LP(상품 안내) `신년운세은` → `신년운세는`(조사, `app.js`) · 홈 `재회든 궁합이든` → `궁합은 두 사람 원국을…`(현재 5종목에 없는 재회 언급 정리) · 궁합 데이터 `반드시 싸워` → `꼬이기 쉬워`(단정 표현 완화).
- **캐시 갱신**: `index.html` `v44-data.js?v=45→46` · `v44.js?v=46→47` · `v49.js?v=49.2→49.3` · `app.js?v=67→69` (`C.v49.version='49.3'`). 커밋 `0acefb9`(v50.2) → `59c2820`(v50.2.1 LP 조사). `gh-pages` = `main` 일치.
- **검증(로컬 390×844 · Playwright · iPhone UA)**: 조미연 5종목 전/후(`_work/dump_v502.py` → `_work/verify_v502.py`): 전 **CHECK FAILS 20** → 후 **0**(재물운 표지·태그·02장 첫 항목에 연락/답장/문자/연애/좋아해/상대 0). **5프로필(남·여 · 양력·음력 · 시각 있음/모름 · 1979~1996) × 5종목 = 25렌더 + 궁합 쌍 5**(`_work/scan_multi.py` → `_work/analyze_multi.py`): 콘솔·HTTP 에러 0, 가로 넘침 0, free 4·paid 8, `undefined/NaN/null/[object` 0, 중복 문장 0(근거 토글 제외), 조사 불일치 0, 초성·밈 0. 남은 타어휘 히트 10건은 전부 사용자가 고른 상황(인간관계 `연인·쌈 사이` 2건·신년 `연애·결혼` 1건)과 인간관계의 정상적 `연락`(친구 연락, 7건)뿐. 대표 스크린샷 `deliverables/사주서당-교차오염수정-2026-12-23/shots/{before,local,live}/`.
- **라이브 검증**: `https://sajuseodang.kr/?v=502` — `dump_v502.py live` → `verify_v502.py --expect-v502` **CHECK FAILS 0**, 로드 자산 13개 `?v=` 일치(`v44-data 46`·`v44 47`·`v49 49.3`·`app 69`), 로컬↔라이브 sha256 일치. `scan_routes.py live` LP 5종목·부적소·`scan_static.py live` 홈·약관 3종 에러 0·가로 넘침 0, `신년운세는` 확인. (1차 홈 스캔 때 GitHub Pages의 `engine.js?v=13` 503 일시 오류 1회 → 재시도 0.)
- **론칭 전 검수 리포트(PG 리스크 문구·모의 결제 흔적·사업자정보 일치·남은 결정 사항)**: `deliverables/사주서당-교차오염수정-2026-12-23/REPORT.md`

---

## v50.1 (2026-12-23) — 통신판매업 신고번호 2026-서울마포-3222 반영 (푸터·이용약관·개인정보처리방침)

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=501` (gh-pages `fe1b829`) · `app.js?v=67` · 조미연 님 측에는 공유하지 않았습니다.
> 공정거래위원회 통신판매사업자 정보공개 조회(2026-12-23 15:27 KST)에서 `2026-서울마포-3222`(사업자번호 731-05-03601 · 유엑트 · 박동화 · 신고일 2026-12-18 · 서울특별시 마포구 · 도메인 sajuseodang.kr) 확인 → `신고 진행 중` 플레이스홀더 3곳만 교체. 다른 코드·가격·콘텐츠·약관 문구는 변경 없음.

- **푸터 (`app.js` `CONFIG.BIZ.mailorder`)**: `'신고 진행 중'` → `'2026-서울마포-3222'`. `bizRows()`·`footHtml()`이 그대로 읽어 홈 푸터에 "통신판매업 2026-서울마포-3222"로 노출.
- **약관 2종 (`terms.html`·`privacy.html`)**: 사업자 정보 표의 `통신판매업 신고번호` `신고 진행 중` → `2026-서울마포-3222`. (`refund.html`에는 해당 항목이 없어 미변경)
- **캐시 갱신**: `index.html` `app.js?v=66→67`. (`styles.css`·`content.js`·`pro.js`·`v44`·`v49` 등 변경 없음)
- **검증(390×844 · iPhone UA · Playwright, `_work/verify_v501.py`)**: 로컬 — 홈 푸터·`terms.html`·`privacy.html` 모두 `2026-서울마포-3222` 노출·`신고 진행 중` 0, 콘솔·HTTP 에러 0, 가로 넘침 0 (`_work/verify_local.json`). 라이브 `https://sajuseodang.kr/?v=501` — 같은 항목 통과 + `app.js?v=67` 로드 (`_work/verify_live.json`). 스크린샷 `shots/local/`·`shots/live/` (`home_top.png`·`home_footer.png`·`terms_biz.png`·`privacy_biz.png`).

---

## v50 (2026-12-23) — P0 오류 수정: 월별 점수 종목별 보정 · 달력 집계 통일 · 궁합 판정 단일(60점) · 06장 가중 캡션 · 신년 별점 점수 밴드 · 기운 기준 통일 · 02장 올해 · 키워드 정리

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=50` (gh-pages `a574a75`) · 조미연 님 측에는 공유하지 않았습니다.
> 2026-12-22 ChatGPT 콘텐츠 검수에서 확인된 P0 오류 중 "P0 오류부터 수정"으로 지시된 10건만 최소 침습적으로 수정. 04·05·12장 전면 재작성과 §5 문장 교정표는 이번 범위 밖(미변경). 가격(1,990 / 9,900 / 7,910 / 부적 9,900)·약관·푸터·사업자 정보·통신판매업 `신고 진행 중`은 그대로.

- **P0 1 — 달력 집계·문구·표 기준 통일 (`v44.js`)**: `calBestWorst`의 `lo`가 `score < 54`로 세어 "48점 이하인 달 9개"가 나오던 것 → **`score <= 48`**. `calCapFor` 문구를 `64점 이상` / `48점 이하` 기준으로 통일(0개일 때는 "64점 이상인 달은 없네"·"48점 이하인 달은 없어요", "64점을 넘는"/"48점 아래" 제거). 표의 `is-lo`(<=48)·`is-hi`(>=64)와 메시지 밴드(`hi` >=64 / `mid` >48 / `lo` <=48)도 같은 컷으로 맞춤. 재물·연애·인간관계·궁합 달력에 모두 적용.
  - 프로필 A 재물 예: `69,52,54,45,51,34,38,39,41,52,55,52` → 카운트 9개 → **5개**(4·6·7·8·9월)로 실제 표와 일치.
- **P0 2 — 종목별 월 점수 보정 (`pro.js` `menuAdj`)**: `monthScore`·`windows`·`seun`이 종목과 무관한 단일 점수라 재물·연애·인간관계·신년 12개월이 완전 동일하던 구조를 고침. 십성 기반 고정 규칙(같은 입력=항상 같은 값, 보정 ±10 안팎, clamp 12~96 유지):
  - 재물: 재성 +4 · 식상 +2 · 비겁 -3 · 그 외 -1 / 연애: 관성(여)·재성(남) +4 · 식상 +2 · **도화 월지 +3 · 홍염 월지 +2** · 비겁 -2 · 인성 -2 / 인간관계: 비겁 +4 · 인성 +3 · 식상 +1 · 관성 -3 · 재성 -1 / 궁합: 두 사람 각각 인연 십성 +4 · 식상 +2 · 비겁 -2 · 인성 -1 + 상대에게 필요한 오행(용신)이 드는 달 +2 (0.6·0.4 블렌드 유지) / 신년: 세운(2027 丁未) 십성 그룹 보정 + 월지 合(+2)·同(+2)·沖(-3).
  - `app.js` `buildContext`가 `HYPro.windows(..., STATE.menu)` · `HYPro.seun(sj, 2027, gender, 'newyear')`로 호출. `c.win.list`·`c.s27.months`·`c.win.g1~g3/bad/best/worst`·`c.s27.good/bad`가 보정 후 리스트에서 다시 계산되고, `v43.js` `seunScore`의 과거 3년 선택은 기존 `seun(sj, y, g)`(menu 없음) 그대로라 영향 없음. `ai.js`(월 목록)·`v45.js` `sig`·`v44.js` `points`·타이밍 문구 모두 같은 `c.win`/`c.s27`를 읽어 어긋남 없음.
  - 프로필 A `월별(1~12월)` 전→후: 재물 `69,52,54,45,51,34,38,39,41,52,55,52`→`71,56,58,44,50,33,37,36,38,54,57,56` · 연애 →`71,56,61,46,50,32,36,37,42,54,57,56` · 인간관계 →`70,51,53,42,48,37,41,43,45,53,56,51` · 궁합 →`63,50,56,46,47,43,49,40,41,59,54,51` · 신년 →`66,50,52,45,51,41,45,41,43,52,55,50`.
  - 프로필 B: 재물 →`57,60,55,41,48,46,48,50,48,55,66,41` · 연애 →`52,67,63,40,47,47,49,50,48,50,61,46` · 인간관계 →`52,58,53,45,52,53,55,49,47,50,61,39` · 궁합 →`48,55,57,44,45,50,55,53,51,53,53,45` · 신년 →`50,59,54,44,51,56,58,48,46,51,62,40`. (전/후 전체 표: `deliverables/사주서당-v50-P0수정-2026-12-23/_work/before_after.md`)
- **P0 3 — 궁합 판정 단일 기준 (`v44.js` `dir40`·09장, `app.js` 궁합 부적)**: 화면의 궁합 점수 `c.pct` 하나, **임계값 60**으로 통일. ≥60 → 09 "조건 하나만 바꾸면 갈 수 있어" · 12 "답은 “된다”야" · 12 키워드 `된다` · 부적 "조건 하나만 바꾸면 갈 수 있는 사이…". <60 → 09 "반반이야 — 바꿔야 갈 수 있어" · 12 "방향을 바꿔라"(기존 09 문구 "바꿔야"와 같은 결) · 12 키워드 `방향을 바꿔라` · 부적 "궁합 N점이라 반반입니다 — 바꿔야 갈 수 있으니 그 자리를 막는 쪽으로 잡았습니다". 부적의 옛 `score < 61 || 일지충` 조건과 "갈라서는 쪽을 눌러야" 문구 제거.
  - A(54점): 09 「반반이야 — 바꿔야 갈 수 있어」 · 12 「답은 “방향을 바꿔라”야」 · 키워드 `방향을 바꿔라` · 부적 "반반입니다 — 바꿔야 갈 수 있으니". B(77점): 09 「조건 하나만 바꾸면 갈 수 있어」 · 12 「답은 “된다”야」 · 키워드 `된다` (전과 모순 없이 유지).
- **P0 4 — 궁합 06장 4칸·총점 캡션 (`v44.js` 연애·궁합 06장)**: `gaugeHtml` 캡션 "네 칸을 합산" → **"네 칸을 바탕으로 가중해 낸 값 (단순 평균 아님)"**, 본문에 "큰 숫자 54도는 이 네 칸을 그대로 더해 나눈 평균이 아니라, 네 칸을 바탕으로 두 사주 사이의 합·충과 오행 보완을 함께 가중해 낸 궁합 점수야. 05장에 나온 궁합 점수와 같은 값이야." 한 문장 추가(연애 06장도 같은 문장).
- **P0 5 — 신년 별점을 점수 밴드로 (`v44.js` `gradeRows`·`gradeChapter`)**: 순위(r) 기반 별점(52점이 2월·10월 ★4, 12월 ★3) → **점수 구간** ★5 >=64 / ★4 >=54 / ★3 >=49 / ★2 >=40 / ★1 그 아래. 같은 점수는 항상 같은 별. 06장 캡션 "점수 순으로 매긴" → "점수 구간으로 매긴" + 밴드 설명, 07장 "같은 점수면 별도 같아요". `b.gradeMsg[star]` 매핑 그대로(1~5 별 메시지 풀). 프로필 A 별: `5,4,4,3,3,1,2,2,3,4,5,3` → `5,3,3,2,3,2,2,2,2,3,4,3`.
- **P0 6 — 기운 기준 통일 (비어 있는 기운 = 가장 적은 오행) (`v45.js`·`v44.js`·`v46.js`)**: 재물 12장 "지금은 불 기운이 모자라"(용신 기준) vs 부적 "비어 있는 기운 목"(lack 기준) 충돌 → 12장 직답 문장을 "지금 사주는 {lack} 기운이 비어 있고, 약보다는 {용신 방향} 쪽이 …"으로 바꿔 부적과 같은 `c.lack` 기준으로 통일(5종목 전부). "부족한 {yong} 기운을 안 채우고" → "지금 필요한 {yong} 기운은 안 쓰고", 근거 토글 `용신 … — 부족한 쪽을 채우는 오행` → `— 이 사주에 필요한 오행`으로 용신/빈 오행 개념 분리. 부적 추천·근거(`funBasis` `비어 있는 기운 lack`)·`app.js` `부적 why`는 이미 lack 기준이라 문구 유지.
- **P0 7 — 궁합 01장·03장 제목 중복 (`v44.js` `TITLE03.match`)**: 03장 후보 `이런 적 있잖아` → `이런 장면, 둘 다 겪어 봤잖아`. (01장 "둘 사이에 이런 적 있잖아"와 겹치지 않음)
- **P0 8 — 무료 02장 현재 연도 표현 (`v43.js` `pastYearFill`)**: 최근 3년 중 세운이 강한 해가 올해(2026)일 때 "2026년 무렵에 …"(과거형)로 읽히던 것 → `올해 …` / `올해도 …` / `올해부터 …` / `올해는 …`로 자연스럽게(5종목 전부). 작년·재작년은 연도 숫자 유지.
- **P0 9 — 연애 12장 키워드 `한낮` (`v46.js` `keywordsFor` when)**: 본문에 없는 용신 시간대(`YONG_TIME`)를 when 키워드에서 제거 → 달력·본문에 있는 달 키워드만(`N월 상순/하순`, `M월은 피하기` / `M월 조심`, `N월이 나은 때`).
- **P0 10 — 궁합 12장 키워드 `된다`**: P0 3의 단일 판정(`dir.label`)을 그대로 쓰므로 60점 미만은 `방향을 바꿔라`로 자동 정합(별도 문구 없음).
- **캐시 갱신**: `index.html` `pro.js?v=13→14` · `v43.js?v=44→45` · `v44.js?v=45→46` · `v45.js?v=46→47` · `v46.js?v=46→47` · `app.js?v=65→66`. (`content.js`·`v44-data.js`·`v49.js`·`styles.css` 변경 없음)
- **검증(로컬 390×844 · Playwright · iPhone UA, 프로필 A·B × 5종목 + A×연애(상대 있음))**: `deliverables/사주서당-v50-P0수정-2026-12-23/_work/local_v50.py` → `finalize_v50.py` **CHECK FAILS 0**, 콘솔·페이지·HTTP 에러 0, 가로 넘침 0. P0 1~10 전 항목 자동 검사(달력 캡션 카운트=표 실제 개수·is-lo<=48/is-hi>=64, 종목별 점수 5종 서로 다름·엔진 재계산 결정론·best/worst/bad 재확인, 궁합 09/12/키워드/부적/봉인카드 일치, 06장 가중 캡션, 신년 별점 밴드·같은 점수 같은 별, 기운 기준, 01/03 제목, 02장 `올해`, `한낮` 제거) + DOM 달력 점수 = 엔진 `HYPro.windows(...menu)` 값 일치. 대표 스크린샷 `shots/local/A_wealth_ch10_달력.png` · `A_match_ch06_네칸.png` · `A_match_ch09_판정.png` · `A_match_ch12_직답.png` · `A_newyear_ch06_별점.png` · `A_love_partner_ch06.png`.
- **라이브 검증**: `https://sajuseodang.kr/?v=50` (390×844, Playwright·iPhone UA, 프로필 A·B × 5종목) — 로드 자산 13개 전부 `?v=` 일치, 로컬↔라이브 sha256 일치(`index.html`·`pro.js`·`v43.js`·`v44.js`·`v45.js`·`v46.js`·`app.js`), `_work/live_v50.py` → `live_finalize.py` **CHECK FAILS 0**, 콘솔·HTTP 에러 0, 가로 넘침 0, 라이브 점수 = 로컬 점수. 대표 스크린샷 `shots/live/live_A_wealth_ch10_달력.png` · `live_A_match_ch06_네칸.png` · `live_A_match_ch09_판정.png` · `live_A_match_ch12_직답.png` · `live_A_newyear_ch06_별점.png`.
- **남은 것(범위 밖·미변경)**: 04·05·12장 전면 재작성(별건 Muse 작업), §5 문장 교정표, 카드 펀치·태그 5종목 공통, 12장 실천 3줄 공통 템플릿. 또 12장 yesno 답의 `N월이 나은 때` 키워드는 본문에 달 언급이 없는 기존 구조라 그대로 두었음(한낮과 같은 '키워드 고립' 유형 — 다음 재작성 때 함께 정리 권장).

---

## v49.3 (2026-12-22) — PG 심사 준비: 대표 전화 02-716-7778 반영 · 이용약관 제4조 5종목·5선생 정합

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=493` (gh-pages `386fc7c`) · `app.js?v=65` · 조미연 님 측에는 공유하지 않았습니다.
> 포트원 전자결제 심사 필수 노출 항목(비휴대폰 전화번호) 반영. 통신판매업 신고번호는 발급 대기 중이라 `신고 진행 중` 유지.

- **전화번호 (`app.js` `CONFIG.BIZ.tel`)**: `''` → `'02-716-7778'`.
  - 푸터(`footHtml`)에 `고객센터 02-716-7778`을 문의 이메일·호스팅·통신판매업 신고 줄 맨 앞에 추가 — 홈·상품 랜딩·결과지·부적소 공통.
  - 결과지 결제 고지블록(`bizRows`/`bizHtml`)에 `고객센터 | 02-716-7778` + `이메일 | pdh9612@gmail.com` 노출.
- **약관 3종 하단 사업자 정보**: `terms.html` `고객센터 | 02-716-7778 (전화)` + `이메일 | pdh9612@gmail.com` · `privacy.html` §11·하단 사업자 정보 · `refund.html` §4 환불 신청 방법·§6 문의에 전화번호 반영.
- **`terms.html` 제4조 5종목 정합**: "재물운·연애운·궁합·신년운세 네 분야" → "재물운, 연애운, 인간관계·구설운, 궁합, 신년운세 다섯 분야"(무료 첫 네 장 및 유료 장) · 선생 나열에 `월하 각시`(인간관계·구설운)를 넣어 산군·도화·월하 각시·애기 동자·청운 도령 다섯으로 · 시행일 2026-12-22 · 버전 1.1, 부칙 날짜 갱신.
- **캐시 갱신**: `index.html` `app.js?v=64→65`. 통신판매업 신고번호는 `신고 진행 중` 그대로(임의 번호 없음).
- **검증(로컬 390×844 · Playwright)**: `_work/local_check.py` → **CHECK FAILS 0**, 콘솔·HTTP 에러 0, 가로 넘침 0. 홈·LP(`#/relation`)·결과지·부적소 푸터에 `02-716-7778`, 결과지 사업자 정보 블록 `고객센터 02-716-7778`, terms/privacy/refund 전화번호·약관 제4조 5종목·월하 각시 확인.
- **라이브 검증**: `https://sajuseodang.kr/?v=493` (390×844, Playwright·iPhone UA) — 로드 자산 `app.js?v=65`, 라이브↔로컬 sha256 일치(`index.html`·`app.js`·`terms.html`·`privacy.html`·`refund.html`), `_work/live_check.py` → **CHECK FAILS 0**, 콘솔·HTTP 에러 0, 가로 넘침 0. 대표 스크린샷 `deliverables/sajuseodang-pg-check-2026-12-22/live-home-footer.png` · `live-terms-art4.png` · `live-terms-biz.png` · `live-result-bizblock.png`.

---

## v49.2 (2026-12-21) — 궁합 「두 사람」 관계 문구 정리 · 가운데 라벨 1줄 고정

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=492` (gh-pages `b0cdb93`) · 조미연 님 측에는 공유하지 않았습니다.
> 지적: 「두 사람」 박스 가운데 `내가 대주는 관계`가 어감이 어색하고 390px에서 2줄로 줄바꿈됨 → 문구·CSS 수정.

- **관계 라벨 5종 (`content.js` `REL_LABEL` · `preview/content.js` 동기화)**: `내가 대주는 관계` → **`주는 사이`**(설명: `내가 그 사람에게 기운을 먼저 내어주다 보니 지치기 쉬운 사이`) · `받는 관계`→`받는 사이` · `내가 누르는 관계`→`누르는 사이` · `눌리는 관계`→`눌리는 사이` · `같은 기운` 유지 — 모두 4~5음절 한 줄.
- **남은 '대주는/대주며' 정리 (`app.js` · `v31.js`, preview 동기화)**: 십 년 설명 `대주며 지치는 십 년`→`내어주며 지치는 십 년` · 2027년 `본인이 대주는 쪽`→`본인이 내어주는 쪽` · 친구 초대 `한쪽이 대주는 사이입니다. 대주는 쪽이 먼저 지칩니다.`→`한쪽이 내어주는 사이입니다. 내어주는 쪽이 먼저 지칩니다.`
- **가운데 라벨 1줄 고정 (`styles.css`)**: `.duo-rel span`에 `white-space:nowrap`. 390px 가운데 칸 74px 안에 5종 라벨 모두 1줄(최장 `누르는 사이` 56.6px · 넘침 0), 360px도 1줄.
- **캐시 갱신**: `index.html` `styles.css?v=53→54` · `content.js?v=39→40` · `v31.js?v=37→38` · `v49.js?v=49.1→49.2` · `app.js?v=63→64` (`C.v49.version = '49.2'`). `preview/`는 쓰이지 않는 스냅샷이지만 문구·캐시 쿼리 동기화.
- **검증(로컬 390×844 · Playwright)**: `_work/local_v492.py` → **CHECK FAILS 0** — 궁합(본인 1996-12-07 남자 / 상대 1996-05-03 여자, 일간 戊→庚 igive) 「두 사람」 박스 라벨 `주는 사이` 1줄(높이 15.5px = line-height), 설명 `내가 그 사람에게 기운을 먼저 내어주다 보니 지치기 쉬운 사이`, 5종 라벨 전부 1줄·넘침 0(390·360), 전체 해금 12장에서 옛 문구(`대주는`·`대주며`·`대고 있어서`) 0건, 콘솔·HTTP 에러 0, 가로 넘침 0.
- **라이브 검증**: `https://sajuseodang.kr/?v=492` (390×844, Playwright·iPhone UA) — 로드 자산 `styles.css?v=54`·`content.js?v=40`·`v31.js?v=38`·`v49.js?v=49.2`·`app.js?v=64`, `_work/live_v492.py` → **CHECK FAILS 0**, 콘솔·HTTP 에러 0, 로컬↔라이브 sha256 일치. 대표 스크린샷 `deliverables/사주서당-v49.2-2026-12-21/live_two_people.png`.

---

## v49.1 (2026-12-21) — 12장(질문 최종 직답) 전체 해금 전용 · 단품 1,990원 선택 제외

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=491` (gh-pages `b37dcca`) · 조미연 님 측에는 공유하지 않았습니다.
> v49 남은 확인 사항 1 — "12장 질문 직답도 한 장 1,990원으로 먼저 열 수 있다" → **12장을 단품 해금에서 빼고 전체 해금(9,900원 · 한 장 낸 뒤 7,910원)으로만 열린다.**

- **12장 단품 선택 제외 (`app.js`)**
  - 봉인 목록(05~12장)에서 05~11장은 그대로 `data-seal-pick`(누르면 선택 → `선택한 NN장 먼저 보기 · 1,990원에 펼치기`), **12장은 `data-seal-fullonly` + 클래스 `is-fullonly`** — 선택(라디오)·`aria-pressed` 대상에서 뺐다.
  - 12장 카드에는 `1,990원`·`맛보기` 대신 **`전체 해금 전용`** 작은 라벨(`.sc-fullonly`, 封 도장 그대로).
  - 12장을 탭하면 단품 선택 대신 전체 해금 유도: 카드 아래 **`#seal-fullonly-tip`**(5선생 톤, 예: "12장 질문 직답은 전체 해금에만 들어 있네. 아래 「남은 8장 전부 · 9,900원」 버튼을 누르면 12장까지 한 번에 열리네.") + 12장 카드 강조(`is-tip`) + 하단 바 **`남은 N장 전부 · 잔액에 펼치기` 버튼 골드 강조**(`is-pulse`, 1.8초). 05장을 고른 상태에서 12장을 눌러도 05장 선택은 그대로 유지.
  - 내부 로직 가드: `unlockSingle(no)`는 `isFullOnlyNo(no)`면 즉시 `showFullOnlyGuide()`로 빠지고, 클릭 핸들러의 `data-seal-pick="12"`(속성 조작 포함)·`data-v38-q="12"`·`SEL_NO` 계산에서도 12장을 막는다(`FULL_ONLY_NO = 12`).
- **하단 바·안내 문구 정합성(5선생·5종목)**
  - 미선택 `한 장 먼저 보기 · 1,990원`(비활성) / 선택 `선택한 05장 먼저 보기 · 1,990원에 펼치기` / 전체 `남은 8장 전부 · 9,900원에 펼치기` → 한 장 해금 뒤 `남은 7장 전부 · 7,910원에 펼치기 (1,990원 차감됨)`. 장 수는 `lockedNos` 그대로(12장 포함)라 카운트 일치.
  - 봉인 목록 머리말(`sealedHead`)·안내(`sealNote`)를 5선생 톤으로 수정: "05~11장 중 한 장 맛보거나, 전체를 펼치면 질문 답 12장까지 열리네" 등.
  - 업셀(`v31UpsellHtml`) 안내 줄의 **"한 장씩이면 15,920원일세. 전부면 9,900원이네" 모순 제거**(v48부터 한 장 결제는 한 번뿐이고 12장은 단품 대상이 아님) → "이미 낸 1,990원은 전액 빼 주었네. 남은 7장은 질문 직답 12장까지 7,910원일세." 5선생 톤.
  - LP 가격 카드·FAQ·결제 안내: "05~11장 중 원하는 한 장을 골라 1,990원", "최종 직답 12장은 한 장 먼저 보기에서 빠져 있고 전체 해금에만".
- **캐시 갱신**: `index.html` `styles.css?v=53` · `v49.js?v=49.1` · `app.js?v=63` (content.js·v44·v45·v46 변경 없음).
- **검증(로컬 390×844 · Playwright · 5종목 전부)**: `_work/local_v491.py` → **CHECK FAILS 0**, 콘솔·페이지 에러 0, 가로 넘침 0. 12장 라벨·`data-seal-pick` 05~11만 → 12장 탭(선택 0·tip·버튼 강조) → 05 선택·1,990원 → `data-seal-pick="12"` 강제 클릭 가드 → 05 해금(띠 "1,990원 냈으니 남은 7장은 7,910원입니다.") → 해금 뒤 12장 탭(남은 7장·7,910원 안내) → 업셀 7,910원 → 전체 해금 → 12장 질문 직답(키워드·실천 3줄) 확인. 12장 카드↔하단 바·tip↔바 겹침 0, 라벨이 카드 밖으로 넘침 0.
- **라이브 검증**: `https://sajuseodang.kr/?v=491` (390×844, Playwright·iPhone UA) — 로드 자산 `styles.css?v=53`·`v49.js?v=49.1`·`app.js?v=63`, 4xx·콘솔·페이지 에러 0, `_work/live_v491.py` → **CHECK FAILS 0** (로컬과 동일 55장 `shots/live/`, `_work/live_v491.json`). 대표 스크린샷 `deliverables/사주서당-v49.1-2026-12-21/live_01~08_*.png`. 로컬↔라이브 파일 sha256 일치 확인.
- **참고**: v49에서 이미 1,990원으로 12장을 연 저장 기록(`c.open.single`에 12)은 그대로 열어 둔다(낸 돈에 대한 권리는 유지, 차감 잔액도 기존 계산 그대로). `terms.html`의 '한 장 — 가장 궁금한 장 한 장 열람' 문구는 범위 표기가 없어 그대로 두었다.

---

## v49 (2026-12-21) — 무료 04 후킹 · 유료 12 질문 직답 재편 · 봉인 카드 가격 배지 제거 · 5선생 말투 통일 · 족자 카드 모순 0

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=49` · 조미연 님 측에는 공유하지 않았습니다.
> v48 궁합(애기 동자) 화면에서 조미연 님이 준 4가지 피드백(무료 직답 노출 · 가격 배지 반복 · 말투 튐 · 족자 카드 모순)을 **5종목·5선생 전체**에 반영.

- **무료/유료 순서 재편 (`v49.js` 신설 — `v46.js` 뒤·`app.js` 앞)**
  - 무료 01~03 그대로(맞힘), **무료 04 = 「지금 막힌 자리」 후킹**: 질문 되짚기 → 의도 8종별 "그래서 지금 여기서 막히는 거야" 원인 → 05~11·12장 예고. 판정(된다/기다려라/방향을 바꿔라)·시기·해법·키워드(`.v46-kw`)·직답 한 글자도 없음. 근거 토글은 "판정·시기·실천은 12장에"라고만 명시. 질문 없으면 "질문은 따로 없었지… 가장 급한 한 가지 답" 흐름.
  - **유료 12(맨 마지막) = 질문 최종 직답**: v46 04장 본문(v45 직답 줄글 + v46 키워드 + 실천 3줄 + 근거 토글)을 그대로 이동 + "친구한테 보여줄 한 줄"(LAST_SHARE). 05~11 유지. 결제 후 별도 직답 카드(`qAnswerCard`/`.ans-card`)는 띄우지 않고 마무리(`closing`)만 남김.
  - 제목(5선생): 산군 「이 질문에는 이렇게 답하네」·도화 「그 질문 하나엔 이렇게 답해 줄게요」·월하 「적어 주신 질문 하나, 이렇게 답해 드릴게요」·동자 「물어본 그 질문, 이렇게 답해」·청운 「물어보신 그 질문, 이렇게 답해요」. 04장 제목: 「그래서 지금 자네 돈이 여기서 막히는 걸세 / …마음이 여기서 막히는 거예요 / …사람 사이가 여기서 막히는 거예요 / …둘이 여기서 막히는 거야 / …2027년이 여기서 막히는 거예요」.
  - 목차(`C.v44.tocRowsFor`·`C.v31.tocMeta`·LP `C.CHAPTERS`) 12장 제목·예고("질문 직답 · 오늘 해 볼 세 가지") 갱신.
- **가격·결제 UX**: 봉인 카드의 `봉인 · 1,990원` 배지 삭제(잠금은 封 도장 하나만). 첫 봉인 카드(05장)에만 `맛보기 1장` 작은 라벨. 목록 머리말은 Muse 5선생 문구("봉인된 여덟 장일세. 한 장 맛보거나, 한 번에 다 펼치게. 질문의 답은 맨 마지막 12장에 있네." 등). 하단 바 버튼: 미선택 `한 장 먼저 보기 · 1,990원` / 선택 `선택한 05장 먼저 보기 · 1,990원에 펼치기` / 전체 `남은 8장 전부 · 9,900원에 펼치기`(해금 후 `남은 7장 전부 · 7,910원… (1,990원 차감됨)`). 바 안내는 5선생 한 줄("한 장 낸 돈은 전부에서 그대로 빼 주네/드려요/줘."). 가격 체계(1,990 / 9,900 / 7,910 / 부적 9,900)와 2단 구조 유지.
- **말투 통일(5선생)**: `content.js` — 궁합 상황 버블 「지금 관계는 어디쯤이야?」(「…어느 자리입니까?」 교체), 산군 「지금 돈 사정은 어떤가?」·힌트 「…고르게. 두 개까지 되네.」, 월하 「지금 가장 마음 쓰이는 사람은 누구예요?」, 청운 봉인 안내 「…장이에요」, 도화 hello 「말해 드릴게요」. `v44-data.js` — 도화 sig 제목 12개 해요체, 월하 「당신이 돼요」·「품지 않아도 돼요」, 산군 share 2곳 해요체→하게체. `v44.js` — 산군 `LACK_SAY_W`·shareBox 4곳·LAST_SHARE·CAL 없음, 청운 `LACK_SAY_Y` 해요체. `v45.js` — 산군 sigSentence 「그렇네」·월하 where 「와요」·opener 도화 「…라니?」·실천 3줄 r3 5선생 전부 "…쓰는 연습이야" 제거("…네가 타고난 표현하고 만드는 힘, 그걸 오늘 한 번 꺼내 보자는 거야" 등). 린트 규칙(산군 요/합니다 금지, 해요체 메뉴는 반말·합니다 금지, 동자 요/합니다/입니까/세요 금지)을 생성 결과 8명×8질문×5종목=320편 + 질문 없음 5편 + 데이터 풀 전수에 적용 → **0건**.
- **족자 카드 모순 0**: 제목 `CARD.h[메뉴]` + 펀치 = 같은 카드 `CARD.f`(반복 버릇, 5선생 어미) + 태그 3 = 같은 카드 p·f에서 뽑은 60×3(새 특성 없음, 랜덤 풀 제거 — `C.util.keyTags`·`C.util.cardLine`을 v49에서 덮어씀). 궁합 제목 '제일' 26곳→'더'(1곳 「말이 먼저 나가는 쪽」), 신년 제목 9곳 → 「…해」형. 자가 점검에서 5번 카드 궁합 제목 ↔ f 모순 1건(「말이 앞서는 쪽」→「셈부터 나가는 쪽」)·3번 카드 태그↔제목 중복 1건 교정. 300조합 극성 스캔 0건.
- **문구 갱신**: LP 가격 카드·FAQ·결제 안내 "질문에 대한 최종 직답은 12장", 01~04 설명 "유형 · 반복 버릇 · 상황별 반응 · 지금 막힌 자리", `index.html` meta description, LP 목차 04·12.
- **캐시 갱신**: `index.html` `styles.css?v=52` · `content.js?v=39` · `v44-data.js?v=45` · `v44.js?v=45` · `v45.js?v=46` · `v49.js?v=49` · `app.js?v=62`.
- **상의 기록**: `deliverables/사주서당-v49-전면개편-2026-12-21/muse_chatgpt_설계상의.md` (Muse 스레드 `1b3e40e7…` · ChatGPT `6b28e175…`).
- **검증(로컬 390×844 · Playwright · 5종목 전부)**: `_work/local_v49.py` → **CHECK FAILS 0**, 콘솔·페이지 에러 0, 가로 넘침 0. 무료 04 후킹(키워드·직답·판정 0, 12장 예고 확인) → 봉인 8장에 `1,990원` 0건·`맛보기 1장`은 05장 1곳 → 05 한 장 1,990원 해금(띠 "1,990원 냈으니 남은 7장은 7,910원입니다.") → 업셀 `남은 7장 전부 · 7,910원` → 전체 해금 → 12장 제목·`.v46-kw`·실천 3줄·`.ans-card` 0·closing 확인. `_work/audit_v49.py` 320+5편 말투·직답누출 0건, `_work/verify_v49.py`(v46 검증을 12장 기준으로) ERRORS 0(기존 경고 4 동일).
- **라이브 검증**: `https://sajuseodang.kr/?v=49` (`gh-pages` `8cecd51`, 390×844, Playwright·iPhone UA) — 로드 자산 `content.js?v=39`·`v44-data.js?v=45`·`v44.js?v=45`·`v45.js?v=46`·`v49.js?v=49`·`app.js?v=62`·`styles.css?v=52`, 콘솔·페이지 에러 0, 가로 넘침 0. `_work/live_v49.py` 5종목 → **CHECK FAILS 0**, `_work/live_v49.json`·`shots/live/` 45장. 대표 스크린샷 `deliverables/사주서당-v49-전면개편-2026-12-21/live_01~08_*.png`.
- **참고**: 실결제는 모의 그대로. 12장도 유료 8장 중 하나라 한 장 1,990원으로 먼저 열 수 있다(v48과 동일 정책, 바꾸려면 사장님 결정 필요).

---

## v48 (2026-12-21) — 가격 개편: 한 장 1,990원 · 전체 9,900원(차감 7,910원) · 2단 구조

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=48` · 조미연 님 측에는 공유하지 않았습니다.
> 사용자 확정: "B안대로 사주서당 한 장 1,990원·전체 6,900원(차감 4,910원)으로 v48 반영해 줘. 부적은 9,900원 유지." → 이어서 전체 가격을 **9,900원**(한 장 1,990원 낸 뒤 차감 잔액 **7,910원**)으로 변경. 부적 9,900원 유지.

- **가격 (`CONFIG.PRICING`)**: `snack.price` 990 → **1,990**, 5종목 `products.price` 6,900 → **9,900** (무료 4장 + 유료 8장 유지). 한 장 1,990원을 내면 잔액은 **7,910원**. 부적·부적소 9,900원은 그대로. 가격·차감은 모두 `CONFIG.PRICING`에서 계산된다.
- **2단 구조로 단순화 — '한 장 더 보기' 다회 결제 제거**: 무료 4장 → 고른 장 1장 1,990원 → '남은 장 전부' 7,910원 추가(=누적 9,900원).
  1. `canAddSingle`·`singleCapReached`(최대 3장)·`capNote`·`saveNote`·`data-snack`/`data-snack-more` 핸들러·`unlockSnack`/`unlockMore`·미사용 `freeNextCta`/`singleCtaHtml` 삭제. `singleUsed(c)` = `c.open.single.length > 0`.
  2. 업셀(`v31UpsellHtml`): 머리말을 '다음 장' → **'남은 N장에 든 것'** + 다음 장 제목·예고(06장), 안내 줄에 이미 낸 금액 차감·잔액·절약 사실 한 줄("한 장씩이면 15,920원, 전부면 9,900원"), 버튼 하나 `[남은 N장 전부 · 잔액]에 펼치기`(`<em>차감됨</em>` 제거). `data-snack-more` 버튼·`.v31-up-cap` 안내 없음.
  3. 한 장 해금 뒤 봉인 목록(`sealedZone`): `is-done`, 카드 `aria-disabled` + 잠금 배지 `남은 장과 함께`, 클릭 시 결제 없이 토스트 안내("이 장은 남은 장과 함께 …"). 머리말 `sealedMore`·하단 바 `doneNote`는 Muse가 준 5선생 문구. 하단 바는 한 장 버튼이 사라지고 `[남은 7장 전부 · 7,910원에 펼치기 (1,990원 차감됨)]` 하나만.
  4. 확인 띠: 단품 "05장 「…」이 열렸습니다 · 1,990원 냈으니 남은 7장은 7,910원입니다.", 전체 "이미 낸 1,990원을 빼고 7,910원 · 1회 결제 · 자동 결제 없음"(처음부터 전체면 차감 문구 없음).
- **문구 전수 갱신**: `v38.js` 무료 끝("한 장 1,990원부터, 낸 만큼 빼고 전부 9,900원."), `app.js` 홈 CTA 안내·LP 가격 카드(동적 계산: 한 장 1,990원 → 전체 9,900원, 한 장 펼치면 7,910원)·목차·FAQ·결제 안내, `content.js` V29_UI `barNote`(1,990원)·`sealNote`·`sealedMore`·`doneNote`, `index.html` meta description, `terms.html`·`refund.html` 가격표(한 장 1,990원 · 전체 풀이 9,900원, 부적 9,900원 유지).
- **Muse 상의**: `deliverables/사주서당-v48-가격1990-2026-12-21/muse_v48_상의.md` — 업셀 라벨 '남은 7장에 든 것'으로 변경, 차감 문구는 버튼 밖 안내 줄로, 해금 후 5선생 문구, 절약은 업셀 안내에 사실 한 줄만('6,020원 절약' 과장 금지·하단 바 금지), 1장 해금 후 봉인 카드 클릭은 안내만.
- **캐시 갱신**: `index.html` `content.js?v=38` · `v38.js?v=46` · `app.js?v=61` · `styles.css?v=51`.
- **검증(로컬 390×844 · Playwright · 5종목 전부)**: `_work/local_v48.py` 5시나리오(A~E) × 5종목 + `_work/check_v48.py` → **CHECK FAILS 0**, 콘솔·페이지 에러 0, 가로 넘침 0
  - **A**: 05 선택 해금(1,990) → 띠 "1,990원 냈으니 남은 7장은 7,910원입니다."·띠 top 14px·제목 139~140px·본문 214~215px → 업셀 머리말 '남은 7장에 든 것 06장'·버튼 1개 `남은 7장 전부 · 7,910원에 펼치기`·`data-snack-more` 0 → 해금 후 봉인 카드 클릭 시 상태 변화 0·토스트 안내 → 업셀로 전체 해금 → 띠 "이미 낸 1,990원을 빼고 7,910원 · 1회 결제 · 자동 결제 없음", 유료 8장·직답·`.v46-kw` 확인.
  - **B**: 09 선택 해금 → 새로고침 → 내 책장 재진입 [9]·띠·잔액 7,910 유지 → 하단 바 전체 해금. **C**: LP 가격 카드(`한 장 1,990원 → 전체 9,900원`, `한 장 펼치면 7,910원`) → 처음부터 '남은 8장 전부 · 9,900원'. **D**: 05 해금 뒤 하단 바 '남은 7장 전부 · 7,910원에 펼치기 (1,990원 차감됨)'. **E(기존 저장 상태 호환)**: `c.open.single [5,6,7]` 기록을 되살려도 펼쳐진 장 [5,6,7]·잔액 3,930원·한 장 버튼 없음·업셀 '남은 5장 전부 · 3,930원' → 전체 해금.
  - 부적 9,900원 노출(무료 결과지·전체 해금 뒤), v45 직답·v46 키워드 회귀: `regression_v46.py` **REGRESSION ERRORS 0** · `verify_v46.py` ERRORS 0(기존 경고 4건 동일) · `verify_v45.py` ERRORS 0·WARNINGS 0.
- **라이브 검증**: `https://sajuseodang.kr/?v=48` (`gh-pages` `f4e481d`, 390×844, Playwright·iPhone UA) — 로드 자산 `content.js?v=38` · `v38.js?v=46` · `app.js?v=61` · `styles.css?v=51`, 4xx·콘솔·페이지 에러 0, 가로 넘침 0. `_work/live_v48.py` 5시나리오 × 5종목 + `_work/check_v48.py live_v48.json` → **CHECK FAILS 0**(로컬과 동일, 전 화면 본문 옛 가격 문자열 0). 대표 스크린샷은 `deliverables/사주서당-v48-가격1990-2026-12-21/`에: `live_wealth_A1_05.png`(해금 직후 띠), `live_relation_upsell.png`(업셀 7,910), `live_relation_sealed_toast.png`(해금 후 봉인 카드 안내), `live_relation_A2_all.png`(전체 해금 띠), 전 종목 `live_{wealth,love,relation,match,newyear}_*.png` 40장 + `live_relation_*.png` 5장 + `live_home.png`.
- **참고**: 실결제는 아직 모의 그대로다. v47까지 저장된 `c.open.single` 기록은 그대로 열리고(한 장 결제로 간주해 1,990원 차감), 여러 장 기록은 현재 단가(1,990원) 기준으로 차감 잔액을 계산한다(E 시나리오).

---

## v47 (2026-12-21) — 990원 '한 장 더 보기' 해금 안 되던 버그·스크롤 수정

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=47` · 조미연 님 측에는 공유하지 않았습니다.
> 사용자 보고: "이거 990원내고 06장 하나만 더보기 누르면 위로 자동스크롤되면서 열린 06장이 보여야하는데 올라가기만 하고 해금이안돼" (IMG_4607)

- **원인**: v29에서 해금 상태가 `c.open.single[]`로 바뀌고 `isChapterOpen`이 `c.open.single`만 읽는데, v31 업셀의 `990원 내고 N장 하나만 더 보기` 버튼(`data-snack-more`) 핸들러 `unlockMore()`가 v25 레거시 `c.open.extra[]`에만 넣고 `scrollPaid()`(#paid-zone 상단)로 스크롤하고 있었다 → 눌러도 해금되지 않고 위로만 이동(확인 띠만 '06장이 열렸습니다'로 바뀜).
- **수정**
  1. `unlockMore()`를 v29 모델로 교체 — `nextUpsellNo(c)`의 장을 `unlockSingle(no)`로 연다(해금·펼침 모션·세 장 상한·로컬 주문 저장이 한 경로로). 레거시 `unlockSnack()`도 `unlockSingle(snackOf(c).no)`로 연결.
  2. `canAddSingle()`에 `!singleCapReached(c)` 추가 — 한 장씩 세 장(05·06·07)을 펼치면 업셀에서도 '하나만 더 보기'를 숨기고 `capNote`(선생별 기존 문구) 한 줄 + '남은 전부' 버튼만 남긴다. 전에는 3장 뒤에도 990원 버튼이 보였고 누르면 `unlockSingle`이 cap을 보고 `unlockAll()`을 실행해 3,930원 전체 해금이 990원 버튼처럼 열렸다.
  3. `nextUpsellNo(c)` — '다음 장'을 방금 연 장(`__v38Last`) 다음의 잠긴 장으로 계산(없으면 마지막 연 장 다음). 업셀 버튼 문구와 실제로 열리는 장이 항상 같다(예: 09장을 먼저 연 뒤 '10장 하나만 더 보기'는 10장을 연다. 전에는 `nextLockedNo`로 05장을 열었다).
  4. 확인 띠(`#v38-receipt`)를 펼쳐진 장 맨 위가 아니라 **방금 연 장 바로 위**에 배치(`openedZone`), 해금 직후 스크롤 타겟은 그 띠 — 화면 첫 줄 '06장 「사람이 머무는 곳」이 열렸습니다 · 1,980원 냈으니 남은 6장은 4,920원입니다', 바로 아래 06장 제목·본문. `.ch-card,.v38-receipt{scroll-margin-top:calc(14px + env(safe-area-inset-top,0px))}`로 상태표시줄에 가리지 않게.
  5. 전체 해금 확인 띠의 '지금부터 새로 보는 답 —'은 이미 한 장씩 연 장(`single`)을 빼고 남은 장 중 최대 3장을 적는다(3장 연 뒤 전체 해금 → 08·09·10장). `v38.js?v=45`.
- **Muse 상의**: `deliverables/사주서당-v47-추가해금버그수정-2026-12-21/muse_v47_상의.md` — 수정안 ①~④ 동의, 확인 띠를 새로 연 장 바로 위에 두고 띠부터 보이게(카드만 보이면 해금 확인이 한 박자 늦음), cap 뒤 버튼은 숨기되 cap 안내 문구로 정책이 읽히게, 금액 갱신·다음 장 라벨·중복 클릭 함정 점검.
- **캐시 갱신**: `index.html` `v38.js?v=45` · `app.js?v=60` · `styles.css?v=50`.
- **검증(로컬 390×844 · Playwright · 5종목 전부)**: `_work/local_v47.py` ×20 시나리오 + `_work/check_v47.py` 실패 0
  - A: 05 선택 해금 → 업셀 '990원 내고 06장 하나만 더 보기' → 07장 → cap → 남은 전부. 매번 확인 띠 top 14px·새 장 제목 top 140px 안팎·본문 top 215px 안팎, 열림 [5]→[5,6]→[5,6,7]→전체 8장, 잔액 5,910·4,920·3,930원, cap 뒤 업셀 버튼 1개·하단 바 한 장 버튼 없음.
  - B: 09 선택 해금 → '10장 하나만 더 보기'로 10장 → 06 선택 해금 → 새로고침 후 내 책장 재진입 [6,9,10] 복구.
  - C: 처음부터 '남은 8장 전부 · 6,900원'. D: 05 해금 뒤 하단 바 '남은 7장 전부 · 5,910원'.
  - 가로 넘침 0 · 콘솔 에러 0. v45 직답·v46 키워드 회귀: `regression_v46.py` diff 0 · `verify_v46.py` ERRORS 0 · `verify_v45.py` ERRORS 0 · 04장 `.v46-kw`·결제 후 `.ans-card .v46-kw` 확인.
- **라이브 검증**: `https://sajuseodang.kr/?v=47` 390×844, 라이브 스크린샷은 `deliverables/사주서당-v47-추가해금버그수정-2026-12-21/`.

---

## v46 (2026-12-21) — 자유 질문 직답 위에 질문별 핵심 키워드(장소·때·사람·방법·이유·선택·답·핵심)

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=46` · 조미연 님 측에는 공유하지 않았습니다.
> 사용자 피드백: "내용좋다 키워드로 장소 때 이런것도 알려주면 좋을거같애 말로도 풀어주지만 그 질문에 맞게 키워드도 띄워줄수있게해"

- **새 레이어**: `v46.js`(`HYContentV46`) — `v45.js`의 직답·문장은 그대로 두고, `C.freeCards`(04장)와 `C.questionAnswer`만 감싼다. `index.html` 순서: `… → v45.js?v=45 → v46.js?v=46 → app.js?v=59`, `styles.css?v=49`.
- **표시 위치**: 04장 `.v31-hit`의 줄글 직답 **위**, 결제 후 `.ans-card`의 질문 인용 아래·1줄 직답 위에 같은 마크업(`.v46-kw`)으로 표시. 박스·배지 없이 먹선 한 줄, 라벨은 흐린 작은 글자, 값은 명조. 질문이 없거나(키워드 줄 숨김) 인사·위기·사주로 단정할 수 없는 질문에도 숨김.
- **의도 8종 라벨**: where 장소 / when 때 / who 사람 / how 방법 / why 이유 / choice 선택 / yesno 답 / general 핵심. 키워드 2~4개(각 14자 이내 명사구, 명리 용어 0).
  - **장소**: v45가 답에 쓴 자리 유형 상위 1 + 용신 환경(목=나무 많은 곳·화=볕 드는 창가·토=오래된 동네·금=정돈된 실내·수=물가 근처) + 용신 방위(동/서/남/북/가까운 곳). 일·이직은 일자리 유형 2개+방위, 돈(새는 곳·들어오는 곳)은 십성·부족/많은 오행 재료, 건강은 용신별 장소 2개+방위.
  - **때**: 월운 최고 달 + 점수 64 이상이면 '상순' 아니면 '하순'(달력의 64점 기준과 동일) + 용신 시간대(아침·한낮·오후·저녁·밤) + 피할 달(최저 달). '조심할 달' 질문은 최저 달을 앞에.
  - **사람**: whoTrait를 14자 안팎 명사구로 다듬은 성향 + 역할(귀인·짝·먼저 손 내미는 쪽·거리 둘 사람·자주 보는 얼굴) + 육합 띠(예: `돼지띠`).
  - **방법**: 질문 맞춤 핵심 구 + 용신 행동 + 십성 강점 행동. **이유**: whyCause 핵심 구 + 부족한 오행 + 쏠린 오행. **선택**: 고른 쪽 + 방향(먼저/한 박자/방식 바꾸기) + 뒤로 둘 쪽. **답**: 판정(된다/기다려라/방향을 바꿔라) + 주제 + 나은 달. **핵심**: thesis 핵심 구 + 나은 달 + 행운의 색(궁합 점수 질문은 `N점 · 관계 라벨 · 나은 달`).
- **Muse 상의**: `deliverables/사주서당-v46-질문키워드-2026-12-21/muse_v46_상의.md` (키워드는 새 문장이 아니라 본문이 말로 푼 답의 뼈대 — v45 재료 재사용, 방위는 동/서/남/북까지만, 4개 초과·문장형 금지).
- **검증**: `_work/verify_v46.py` 의도 8×종목 5=40 + 칩 26 + 질문 없음 5 + 다른 사주 6명 교차(같은 질문 키워드 조합 5~6/6종) → 에러 0 · v45 회귀 diff 0 · `_work/fuzz_v46.py` 20명×48문항=960케이스 에러 0 · 로컬 Playwright 390×844 전 화면 가로 넘침 0·콘솔 에러 0 · 결제 후 직답 카드 키워드 확인.

---

## v45 (2026-12-21) — 자유 질문 5종목 직답 전면 개선: 질문 의도 × 주제로 직접 답한다

> **바로 보기(캐시 회피)**: `https://sajuseodang.kr/?v=45` · 조미연 님 측에는 공유하지 않았습니다.
> 사용자 지적: "사주 볼 때 마지막에 궁금한 내용 물어보잖아. 예: '귀인이 오는 자리?' 에 대해 물어봤는데 엉뚱한 대답을 해. 선생 전부 다 점검하고 정확한 대답이 나올 수 있도록 해줘."

- **원인**: 5종목 04장 직답이 질문 의도와 무관하게 「된다/기다려라/방향을 바꿔라」 3지선다 판정 + 종목별 고정 3문장으로만 매핑돼, 장소·시기·사람·방법 질문이 전부 동문서답(`「귀인이 오는 자리?」에 대한 답은 「된다」이에요. 지금은 먼저 안부를 전해도 되는 쪽이에요…`). 질문 분류도 주제 키워드 몇 개뿐이라 `귀인/자리`는 default로 빠졌다.
- **새 레이어**: `v45.js`(`HYContentV45`) — v44 레이어는 그대로 두고 `C.freeCards`(04장만 교체)·`C.questionAnswer`를 덮어쓴다. `index.html` 순서: `… → v43.js?v=44 → v45.js?v=45 → app.js?v=58`, `styles.css?v=48`.
- **질문 이해(의도 8종 × 주제 13종)** — Muse 상의 반영(`deliverables/사주서당-v45-2026-12-21/muse_v45_상의.md`):
  - 의도: ① 예·아니오 결정 ② 장소·자리 ③ 시기 ④ 사람·대상 ⑤ 방법·조언 ⑥ 이유·원인 ⑦ 비교·선택 ⑧ 일반/모호. 질문어(어디/언제/누구/어떻게/왜)를 동사형 결정(할까/될까)보다 앞에 둠.
  - 주제: 돈·일/이직·연애·결혼·연락·마음·인간관계·공부·건강·2027 흐름·둘 사이·정리/포기·종합.
  - **예·아니오 판정형만** 「된다/기다려라/방향을 바꿔라」 유지(기존 `dir40` 판정 재사용)하고, 주제별 문장 틀로 질문에 직접 맞춘다(`「지금 연락해도 될까요?」 궁금하셨죠. 답은 “된다”예요. 지금은 먼저 연락하는 일에 나서도 되는 때예요. 그래서 오늘은 길게 쓰지 말고 한 줄만 보내 보세요.`).
  - 나머지 의도는 판정 라벨 없이 질문에 바로 답한다. `「~」에 대한 답은 「된다」` 탬플릿은 예·아니오 외에 절대 나오지 않는다.
- **사주 근거로 답을 뽑음**:
  - **장소·자리**: 신살(역마→이동·출장·낯선 동네, 도화→사람 모이는 모임, 화개→배우고 몰입하는 자리, 장성→앞에 서는 자리), 귀인(천을·문창/문곡·태극), 십성 개수, 용신 오행으로 자리 유형 점수화 → 상위 2개. `귀인이 오는 자리?` → `귀인은 배우고 정리하는 스터디·수업이나 이동하거나 출장 가는 낯선 동네 같은 자리에서 옵니다.`
  - **시기**: 2027년 1~12월 월운 최고 달 1개 + 가장 낮은 달 1개(달력·사주 포인트와 같은 점수표). 행동을 붙여 답한다(`이직이나 면접을 보는 때는 2027년 1월(69점)… 그 달에 면접이나 지원서를 넣어 보세요. 6월(34점)에는 면접이나 지원서를 미뤄 보세요.`).
  - **사람·대상**: 일지(배우자궁) 기질, 육합 띠, 귀인 종류, 십성 강점에서 행동 성향만(외모·직업 단정 없음). `어떤 사람이 귀인인가요?` → `말과 글로 풀어 주는 쪽… 띠로 보면 돼지띠…`.
  - **방법·조언**: 주제별 핵심 한 줄 + 부족한 기운(용신) 채우는 방향 + 실천 3가지.
  - **이유·원인**: 부족한 기운·십성 강점·합충에서 패턴 설명(`돈이 새는 건 …`).
  - **비교·선택**: 두 선택지의 방향(움직임/유지)을 판정에 대응시켜 한쪽 선택 + 근거.
  - **일반/모호·다른 주제·인사·답할 수 없는 질문**: 질문을 되받아 시작하고 메뉴 기본 주제의 사주 근거로 답. 날씨·로또 등 단정 불가 질문은 단정하지 않음, 위기 표현에는 상담전화(109) 안내.
- **실천 3가지 교체**: 고정 '오늘 할 일' 폐기 → Muse 공식 **[용신 채우기 1] + [기신 피하기 1] + [십성 강점 활용 1]**. 장소 질문은 첫 항목을 `이번 주에 ○○ 같은 자리에 나가 보기`로, 시기 질문은 `N월(S점)에 ○○ 하기`로 질문 맞춤. 각 항목에 질문 주제어를 연결.
- **5명 선생 말투·구성 유지**: 산군(`「Q」 —`·~일세/하게) · 도화(`어머, 「Q」라니.`·~예요) · 월하(`「Q」 궁금하셨죠.`) · 애기 동자(`「Q」 그거 내가 알려줄게.`·~야) · 청운(`「Q」 하셨지요.`). 04장 제목·`질문 직답` 머리표·근거 토글 마크업은 v44와 동일, 질문 없음 처리(`묻지 않았지만 먼저 짚어…`)도 유지·개선. 결제 후 `qAnswerCard`도 같은 답(`C.questionAnswer`) 사용.
- **부수 수정(app.js, v44 잔여 버그)**: 홈 부채 자동 회전 직후 선생 탭을 누르면 직전 라벨 전환 타이머가 `data-start`를 다른 선생으로 덮어써 엉뚱한 선생이 열리던 문제 — `swapLabel`에서 대기 중 타이머를 먼저 취소.
- **본문 명리 용어 0**(상세 용어는 접힌 근거 토글에만) · 다른 01~03장·유료 05~12장·달력·궁합·부적·해금·레이아웃 변경 없음(v44 대비 회귀 diff 0).
- **검증**: `deliverables/사주서당-v45-2026-12-21/_work/verify_v45.py` — 의도 8×종목 5=40문항 + 칩 질문 26개 + 질문 없음 5 + 다른 사주 4명 교차: 의도 불일치 0 · 금지 탬플릿 0 · 비예아니오 판정 라벨 0 · 명리 용어 0 · 실천 3중복 0 · 솔로 전제 위반 0 · 다른 사주 답 변별 통과.

---

## v44 (2026-12-20) — 통합 개선: 질문 없음 처리·상황(솔로/짝사랑) 전제·종목별 분리 풀·직답 다양화·달력/궁합 모순·입력 재사용

> **바로 보기(캐시 회피)**: `http://sajuseodang.kr/?v=44` · 조미연 님 측에는 공유하지 않았습니다.
> 사용자 확정: **부적 무료 결과지 노출은 유지**(가격 표기만 버튼 1곳으로 축소), 나머지(우리 검수 6건 + Muse 검수 10건 + HTTPS 재연결)를 v44로 반영.

- **새 레이어**: `v44-data.js`(v42 데이터 수정판 · `HYV44_DATA`) + `v44.js`(v42 콘텐츠 빌더 개편판). `v42.js`·`v42-data.js` 는 롤백용으로 남기고 `index.html` 은 `v38.js?v=44 → v44-data.js?v=44 → v44.js?v=44 → v43.js?v=44 → app.js?v=56`, `styles.css?v=47`.
- **P0 내용·신뢰**
  - **질문 없음**: 04장 제목이 선생 말투의 `묻지 않았지만 먼저 짚어 주겠네/줄게요/드릴게요/줄게` 로 시작, 본문은 `「…같은 게 궁금할 때…」`로만 쓰고 없는 질문(defaultQ)을 인용해 답하지 않는다. `questionAnswer` `hasQ:false`, 전체 해금 직답 카드(`qAnswerCard`)도 `묻지 않으셨지만 먼저 짚는 한 가지`로 바꿈.
  - **상황 전제**: 연애운 **솔로(stage 0)** 전용 팩 `love.solo`(유형·버릇·장면·상황·할 일·총평·05~09장·목차·freeEnd 예외/예시·로딩 문구·카드 제목) 추가로 `상대·그 사람·답장·연인·다투·싸우·헤어` 0건. **짝사랑(stage 1)** 은 `우리 사이` 전제(06장 제목·목차·연인/소개 장면) 제거. 로딩 문구(`C.narr(ctx)`)·첫 인사(`expertFor.first`)도 상황별 분기.
  - **종목 간 복붙 제거**: 01장 유형 요약 `type44`·02장 버릇 `flaw44`·카드 태그 `TAGS`(일간 별명)·`KW44`·fig02 캡션·4장 제목 `qTitle`·마지막 장 제목 `lastTitle`·목차 11장 제목·SUB02/03/04·10년 판 문장을 5종목별 분리 풀/문장으로 교체. 同사주 5종목 교차 중복률 실측 **최대 2.2%(쌍 최대 5.7%)**, 태그 종목 불일치 **0**.
  - **장면 used-set dedupe**: 무료 1·3장 장면을 키워드 used-set으로 골라 한 결과지 내 동일 장면 키워드 반복 **최대 2회**.
  - **이름 시드 제거**: `seed` 해시에서 `name` 제외(하네스 동일). 이름만 바꿔도 카드 태그·유형·본문 동일.
  - **직답 다양화**: `dir40` 가중치 재설계(원진·해 과패널티 해소, 질문 종류별 보정). 박동화 프로필 5종목 = 기다려라(재물)·된다(연애)·방향을 바꿔라(인간관계)·된다(궁합)·된다(신년). 시기 질문(`언제` 등)엔 최고 달을 직답에 붙임(`시기로 보면 …월(N점)`), 결혼 질문은 `marry` 종류로 분리해 연락 톤 조언 차단.
  - **달력·표**: `calLeadFor`(최고/최저 달 실점수)·`calCapFor`(64 이상 N개/없으면 ‘64점을 넘는 달 없음’)·`gradeChapter`(별 개수 기준 설명, ‘맨 윗줄/위쪽 세 줄’ 제거)·낮은 달(`<54`)은 긍정 십성 문구 대신 `LO_TAILS`, 반복 조언은 `CAL_GEN`으로 대체.
  - **궁합·신강도**: `C.v31.matchSub.overall = c.pct` 로 05/06장 점수 통일(59 vs 58 제거), KW4 `말투가 먼저 부딪힘` 교체, 신약인데 `나를 세우는 힘이 강한 쪽/강하니` 문구 제거.
  - **비문·따옴표·연도**: `식기 전에…` 수정, `shareBox`/`pull` 인용부호 정규화(`““` 제거), `해의 일`→`2027년의 일`, 재물운 빈 오행 설명 누수 제거(`LACK_SAY_W/Y`), 신년 `올해`→`2027년`(데이터·코드·v43 PAST3) 통일.
- **P1 읽는 경험**: 부적 이유 줄 생활 언어(`비겁·재성·식상·도화…` 제거) + 지수 근거 한 줄(`C.v44.funBasis`, `.tal-why-basis`) · 무료 4장 제목 옆 `1/4~4/4`(`.ch-prog`) · 공유 권유는 무료 04장 끝 1회(`#v44-share`, 01장 shareBox·inviteRow 제거) · 하단 바 `#seal-bar`가 선택 전에도 `#sealed-zone` 진입 시 표시 + `body` padding-bottom = 바 높이+26px 동적 · 홈 부채는 포인터다운 순간 자동 회전 정지, 라벨/data-start/data-lp 동시 교체, 애니 중 탭은 가까운 카드로 스냅.
- **P2 입력·가격**: `sajuseodang.profile.v44` 저장 → 두 번째 주제부터 `profile` 확인 1회 뒤 상황·질문만(`step 1/4→2/4`, 타이핑 대기 생략 `flushLog`) · 부적 가격 9,900원은 버튼 1곳(제목 `봉인됨`, 이미지 뱃지 `결제하면 열림`) · 부적 지수 아래 근거 1줄.
- **P3 HTTPS**: GitHub Pages `cname` 재설정으로 SSL 발급 재트리거(별도 보고).

---

## v43.1 (2026-12-20) — 무료 결과지에서도 내 사주 맞춤 부적 추천·9,900원 결제 유도 노출

> **바로 보기(캐시 회피)**: `http://sajuseodang.kr/?v=43` · 조미연 님 측에는 공유하지 않았습니다.

- **지적**: 사장님이 **"왜 사주결과에 부적이 없냐 고민이나 고른 선생에 맞춰서 부적 추천하고 결제유도하기로 했잖아 9900원으로"**라고 했다. 원인은 `app.js` `renderResult`의 `if (isOpen(c, 'full')) html += talismanZone(c);` — 전체 해금 때만 맞춤 부적 구역이 렌더링돼 무료 결과(4장+무료 끝+봉인 목록)에서는 부적 추천과 9,900원 결제 유도가 아예 없었다.
- **수정(`app.js`)**:
  - 조건 제거 — `html += talismanZone(c);` 로 무료 상태에서도 항상 렌더. 위치는 `#paid-zone`(무료 끝 `#v38-end`·봉인 목록) 뒤, `#share-zone` 앞이며 전체 해금 시에도 같은 자리에 1번만 뜬다.
  - `talismanZone(c)` — 안내 문구를 고른 선생 기준으로: “{선생}이(가) {이름} 님의 고민과 사주를 보고 한 장을 골랐습니다.” (질문 키워드가 걸리면 `고민과 사주`, 아니면 `사주`). `talOf`에 `byQ` 추가.
  - 「왜 이 부적 · {선생 이름}」 줄(`tal-why`)을 잠금 상태에서도 표시(기존에는 해금 후에만) — `talOf(c).why`(질문·고민 키워드 또는 사주 기운)가 선생 이름과 함께 붙는다. 잠금 상태 `tal-cap`의 중복 문장(“여덟 글자와 2027 세운을…”)은 제거.
  - 잠금 상태 그대로: 블러 부적 미리보기 + `잠금됨 · 9,900원 결제 시 열림` + 封 도장 + 선생 말투 한 줄 + 「내 사주 맞춤 {부적이름} 풀기 · 9,900원」 → 클릭 시 모의 결제 → 열림 → 「잠금화면에 걸어 두기」·「9:16 배경화면 저장」·「공유하기」.
- **CSS(`styles.css`)**: `.talisman-sec .tal-why`·`.tal-lead`에 `word-break:keep-all`(안내·이유 줄 낱말 단위 줄바꿈).
- **버전**: `index.html` `app.js?v=54→55` · `styles.css?v=45→46`.
- **검증**(Playwright 390×844, 로컬·라이브 `http://sajuseodang.kr/?v=43`): 무료 상태(첫 네 장 열림)에서 5종목 모두 `#talisman-zone` 1개·가시·`#paid-zone` 뒤 `#share-zone` 앞 · 9,900원·선생 이름·why 표시 · 가로 넘침 0·콘솔 에러 0. 재물·연애에서 9,900원 클릭→열림→`잠금화면에 걸어 두기` PNG(1080×1920) 저장 확인. 전체 해금 상태에서도 1개. 스크린샷 `deliverables/사주서당-v43.1-2026-12-20/shots/`.

---

## v43 (2026-12-20) — 가격 개편(전체 6,900원) · 부적 9,900원 + 잠금화면 유도 · 부적소 고민 유형 5분류 · 02장 최근 3년 문구

> **바로 보기(캐시 회피)**: `http://sajuseodang.kr/?v=43` · v42 가독성·5인 캐릭터·한지 톤·공유 프라이버시 유지 · 조미연 님 측에는 공유하지 않았습니다.

- **지시**: 사장님이 Muse 추천안(사주 가격·부적 잠금화면 유도·02장 대운 문구)대로 v43 반영을 확정. 이어서 부적 3층 구조(1,990/2,900/3,900)·무료 부적은 취소, **부적은 고민 추천 구조 그대로 단일 9,900원**, 부적소 고민 유형 필터 강화, 잠금화면 유도 유지로 수정.
- **사주 가격**: 한 장 **990원 유지** · 전체 **4,990→6,900원** · 990원 차감 후 **5,910원**. 무료 끝(`v38.js`), 봉인 바, 업셀, 확인 띠, 목차, 상품 안내·랜딩 가격 카드·FAQ, `index.html` 메타, `terms.html`, `refund.html` 일관 반영.
- **부적 단일 9,900원**: `CONFIG.PRICING.talisman.price`·`bujeok.one = 9900`, 3장 묶음 버튼 삭제. 결과지 하단·부적소 목록·상세·잠금 배지·결제 완료·토스트·홈 배너 전부 9,900원. 추천 구조(`talOf`/`talPick`, 부적소 고민 필터)는 그대로.
- **잠금화면 유도**: 결과지 부적 카드·부적소 상세·결제 완료 화면에 선생 말투 한 줄(산군·도화·월하·동자·청운 Muse 원문), 「잠금화면에 걸어 두기」(1080×1920, 상단 1/3=640px 비움, 낙관·이름·소원 아래쪽) + 「9:16 배경화면 저장」 + 아이폰/갤럭시 설정 1줄. `bjPaint(..., {lock:true})`/`bjPaintLock()`.
- **부적소 고민 유형**: 5분류(재물·사업 5 / 연애·인연 6 / 직장·시험·승진 5 / 인간관계·구설 2 / 건강·액막이 2) + 유형 안내 한 줄 + 고민 태그 8개. 태그 선택 시 카드에 고민 표시, 상세에 「고르신 고민 · 이 부적이 왜 맞나면 — 효능/지니는 법」 매칭 박스. `#/talisman` 별칭 라우트.
- **02장 문구**: `v42.js`의 10년 대운 `pastYears()` 대신 `v43.js` `recentPast()` — 최근 3년(2024·2025·2026) 중 세운 강한 1년 + 현재 반복 패턴 + 확인 질문(5종목×3안). 연도 범위 3년 이내, 간지 표기 0, 사건 단정 0.
- **파일**: `v43.js`(신규, `HYContentV43.version='43'`, TAL_CATS·선생 말투·recentPast) · `v42.js`(past 호출) · `v38.js`(무료 끝 가격) · `app.js`(가격·부적·부적소·캔버스·라우트·이벤트) · `styles.css`(v43 블록) · `index.html`(`v38.js?v=43`·`v42-data.js?v=43`·`v42.js?v=43`·`v43.js?v=43`·`app.js?v=54`·`styles.css?v=45`) · `terms.html` · `refund.html`.
- **자동 검증**(20명×5종목=100장, `deliverables/사주서당-v43-2026-12-20/_work/verify_v43.py`·`lint_v43.py`): 동일 문장 0 · 10자 겹침 0 · 월 위반 0 · 명리 용어/한자 0 · 보이스 이탈 0 · 금지 패턴 0 · 사주 포인트 위반 0 · 호흡 줄바꿈 누락 0 · 금지어 0 · 02장 `YYYY~YYYY년` 0 · 간지년 0.
- **라이브 검증**(`http://sajuseodang.kr/?v=43`, Playwright 390×844): 5종목 `HYContentV43.version==='43'`·콘솔 에러 0·가로 넘침 0. 990원 해금 → 남은 7장 5,910원·전체 6,900원. 부적 9,900원·잠금화면 PNG(1080×1920, 상단 640px 비움)·9:16 PNG 저장 확인. `#/talisman` 부적소 5분류 5/6/5/2/2·태그 필터·매칭 박스·9,900원 결제 확인. 스크린샷 `deliverables/사주서당-v43-2026-12-20/shots/` 50개, 요약 `사주서당_v43_검증요약.md`.
- **커밋(`gh-pages`)**: `cdc078c` v43.

---

## v42 (2026-12-20) — 가독성(호흡 줄바꿈·폰트) · 표지 카드 사진 축소 + 사주 포인트

> **바로 보기(캐시 회피)**: `http://sajuseodang.kr/?v=42` · 방향성(사주 판정형 소제목·동어반복 0·모순 0·초성/밈 0) 유지 · 990원/4,990원·부적·5인 캐릭터·한지 톤·조미연 님 측 비공개 그대로.

- **지시**: 사장님이 `http://sajuseodang.kr/?v=41`을 보고 "좋아 이방향성 이제 읽기쉽게 줄바꿈 폰트 크기조절하고 인연이 오는 달 행운의 색 이런거 넣고 카드에도 넣어줘 줄글이랑 사진 좀만 줄이고".
- **Muse 상의**(12-20 18:10, 같은 스레드 `1b3e40e7…`, `deliverables/사주서당-v42-가독성-포인트-2026-12-20/muse_v42_답변.md`): 본문 15.5px/행간 1.75, 문단 간격 14~18px, 장 제목 22px, 소제목 16px 명조 유지, 공유 한 줄 16px·대가 14px 유지, 줄바꿈은 문단 안 `span display:block`(1~2문장 호흡). 무료 장 8문장·문장 45자 목표, 01장 도입부 판정 1+장면 1(신살 설명은 근거 토글로), 03장 3칸 표 삭제. 카드엔 2개만(시기·행운의 색), 본문 요약엔 4개 전부. 지수 한 줄 삭제.
- **추가 파일**: `v42-data.js`(v41 데이터 + 3문장 장면 18곳 2문장 다듬기·과거 문장 축약·그림 캡션 도입구 제거·연애 공유 한 줄 모순 제거·재물 06 공유 한 줄 하오체 수정) · `v42.js`(v41 레이어 + `breathe()` 호흡 줄바꿈 + `points()`/`cardPointsHtml()`/`pointsBlock()`). `index.html` 스크립트 `v42-data.js?v=42`·`v42.js?v=42`·`app.js?v=53`, `styles.css?v=44`. v41 파일은 롤백용으로 남김(로드 안 함).
- **가독성**: `.ch-body p` 16→15.5px/1.75/문단 15px, 장 제목 24→22px, scn-q 16px 명조 유지, scn-a 15→15.5px/1.75. 한 문단 안 문장을 1~2문장씩 `span.v42-c` 블록으로 나눠(호흡 줄바꿈) 문장 사이 0.42em 여백.
- **줄글 다이어트**: 01장 도입부에서 신살·합충 문장을 근거 토글로 이동, 03장 3칸 표(grid) 제거(고른 상황 라벨은 근거 토글에), 02장 그림 캡션 도입구·END02 문장 제거, 3문장 장면 18곳→2문장, 과거 반복 문장 축약. 무료 장 문장 수 01장 9.2→7.3(최대 8) · 02장 10.5→9.6 · 03장 6.3→5.9 · 04장 6.7.
- **표지 카드**: 320px 폭 족자 9:16(569px)→5:8(512px). 사진(`.rc-art`) 371→261px(설명 2줄 카드 239px). 키워드 아래 얇은 먹선 + 라벨 11px·값 14px 명조 두 항목(시기 · 행운의 색, 색 점 8px). 지수 한 줄(`rc-funline`) 삭제. 카드 아래 링크·"아래로 읽어 보세요"까지 390×844 한 화면에 들어옴.
- **사주 포인트**: ① 시기 — 달력 장과 같은 월운 점수표(`c.win.list`, 신년은 `c.s27.months`) 최고점 달(동점이면 이른 달), 최고점 64점 미만이면 "가장 나은 달". 라벨: 재물 트이는 달 / 인연이 오는 달 / 사람이 오는 달 / 둘 사이 풀리는 달 / 가장 좋은 달 ② 행운의 색 — 용신 오행(연둣빛·붉은빛·황토빛·흰빛·먹빛) ③ 피할 것 — 기신 오행을 행동으로("검은 옷만 고집하기" 등) ④ 잘 통하는 상대 — 일지 육합 띠(연애·궁합에서 상대 생일이 있으면 "상대 띠 · 나와 합/부딪힘/무난"으로 교체). 카드엔 ①·②, 본문 요약(`#v42-points`)엔 ①~④ 2×2 + 선생 한 줄 + 근거 토글.
- **키워드 정리**: 카드 키워드 풀(KW40)의 "~하는 사람" 반복을 명사형으로 정리(일간 별명 1개만 "~하는 사람").
- **검증**(20명×5종목=100장, `_work/verify_v42.py`·`_work/lint_v42.py`): 동일 문장 0 · 10자 겹침 0 · 월 위반 0(달력 표 최고점 달 = 포인트 달, hi 표시=64↑, 표지·요약 문구 같은 달, 달력·포인트 밖 월 0) · 본문 명리용어/한자 0 · 보이스 이탈 0 · 금지 패턴 0 · 포인트 위반 0 · 호흡 줄바꿈 누락 0 · 카드 키워드 "~하는 사람" 2회 이상 0 · 무료 장 45자 초과 문장 6.0%→4.9%. 교차 Jaccard 재물 36.0%·연애 34.7%·인간관계 42.0%·궁합 35.0%·신년 38.7%. 결과 `_work/v42_report.json`·`_work/v42_lint.json`.
- **라이브 검증**(`http://sajuseodang.kr/?v=42`, Playwright 390×844): 5종목 `HYContentV42.version==='42'`·v41 전역 없음·콘솔 에러 0·가로 넘침 0·금지어 0. 재물운 10장 990원 모의 해금 후 달력 표 최고점 3월(56점)과 카드의 3월(64 미만이라 "가장 나은 달") 일치 확인. 스크린샷 `shots/v42_*` 22장.
- **커밋(`gh-pages`)**: `34fd3dc` v42.

---

## v41 (2026-12-20) — 장면·상황 소제목을 사주 판정으로 전면 교체: 초성·카톡 밈·대사 인용 제거

> **바로 보기(캐시 회피)**: `http://sajuseodang.kr/?v=41` · UI·레이아웃·가격·부적·5인 캐릭터는 그대로, 콘텐츠 소제목·문구만 교체 · 조미연 님 측에는 공유하지 않았습니다.

- **지적**: 사장님이 v40 연애운 무료 01장(`v40_love_free01.png`)의 `“ㅇㅇ.”` `“뭐라고 보내야 하지?”` 같은 대사 인용 소제목을 보고 **"자꾸 ㅇㅇ 이딴건 왜 적는거야 그냥 사주풀이 직관적으로 재밌게 적으라고"**. v40이 Muse 예시('읽씹 두 시간에 소설 세 편', 'ㅇㅇ', '바빴어?')를 그대로 따라가 카톡 대사가 큰 글씨 소제목(`scn-q`)으로 박힌 것이 원인.
- **Muse 상의**(12-20 16:28, 같은 스레드 `1b3e40e7…`, `deliverables/사주서당-v41-콘텐츠직관화-2026-12-20/muse_v41_답변.md`): “대사 인용은 본문 속 양념이지 소제목이 아닌데 내 예시가 잘못 이끌었다.” 새 규칙 — **소제목=사주 판정(12~22자, [순간/조건]+[행동 판정], 따옴표·물음표·초성·밈·SNS·과장 별명 금지), 본문 첫 줄=구체 장면, 선생 말투는 본문에서**. 90여 개 전부 교체 권고. 스크린샷에서 '그 대가 그 대가는' 라벨 중복·과장 숫자(열 번/열 가지/백 번)·SNS 언급도 추가 지적.
- **추가 파일**: `v41-data.js` · `v41.js`(v40 레이어와 같은 슬롯 구조, `HYContentV41.version='41'`). `index.html` 스크립트 `v41-data.js?v=41`·`v41.js?v=41`. `v40-data.js`·`v40.js`는 롤백용으로 남김(로드 안 함).
- **소제목 교체 102개**: 5종목 scene/situ/extra 92개 + 궁합 conf 4개 + 연애·궁합 hide(숨기는 말) 10개 — 전부 대사 인용 → 사주 판정형 소제목(예: 연애 `두 글자 답장에 밤새 해석을 붙이는 팔자`, 재물 `한마디에 지갑이 열리는 팔자`, 인간관계 `모임 끝나고 혼자 복기하는 밤이 긴 팔자`, 궁합 `싸운 다음 날 먼저 말 거는 쪽은 정해져 있어`, 신년 `새해 첫 주에 정한 일이 한 해를 끌고 가는 팔자`). `v41.js`의 하드코딩 소제목(연애 05·인간관계 05·궁합 07장) 9곳도 교체.
- **초성·메신저 밈 0건**: ㅇㅇ·읽씹·카톡·바빴어?·소설 세 편·SNS가 들어간 카드(庚子 f·h.love)·punch·share·scene·sig·extra·CAL 문구 교체. 카드 키워드 `쓸데없이 소설 쓰는 사람` → `답장 한 줄에 밤새는 사람`.
- **‘그 대가 그 대가는’ 수정**: v40 데이터 cost 문장이 `그 대가는 …`으로 시작하는데 렌더러가 `<b>그 대가</b>` 라벨을 앞에 붙여 중복 → 데이터 접두 제거 + 라벨 `<b>그 대가는</b>`.
- **부수 정리**: ‘열 번/열 가지/백 번/열 개/열두 번’ 과장 숫자 정리, 인간관계 05장의 “괜찮아요”·반복 문장 축소.
- **검증**: 20명×5종목=100장 자동 검증(`_work/verify_v41.py`·`_work/lint_v41.py`): 동일 문장 0 · 10자 겹침 0 · 월 위반 0 · 본문 명리용어/한자 0 · 보이스 이탈 0 · 금지 패턴 0 + v41 신규 — 소제목 따옴표/물음표 0 · ㅇㅇ·ㅋㅋ·읽씹·카톡·SNS·소설 0(데이터 1,683개 문자열·렌더 100장) · 과장 숫자 0 · 라벨 중복 0. 결과 `_work/v41_report.json`·`_work/v41_lint.json`.
- **라이브 검증**(`http://sajuseodang.kr/?v=41`, Playwright 390×844, 2026-12-20): 5종목 `HYContentV41.version==='41'`, v40 전역 없음, 콘솔 에러 0, 가로 넘침 0, 본문 금지어 0. 스크린샷 `shots/v41_*` 14장.
- **커밋(`gh-pages`)**: v41 콘텐츠 소제목 교체.

---

## v40 (2026-12-20) — 풀이 본문 전면 개편: 직관·구체·중복 0

> **바로 보기(캐시 회피)**: `http://sajuseodang.kr/?v=40` · UI·레이아웃·가격·부적은 그대로, 콘텐츠 레이어만 교체 · 조미연 님 측에는 공유하지 않았습니다.

- **추가 파일**: `v40-data.js`(60일주×5종목 카드 + 메뉴별 전용 뱅크 + 달력 문구) · `v40.js`(v40 콘텐츠 레이어, `C.freeCards/paidChapters/questionAnswer/util.cardLine/util.keyTags/expertFor`·`C.v31.tocMeta/preview` 래핑). `index.html`에 `v38.js?v=40`·`v40-data.js?v=40`·`v40.js?v=40`.
- **슬롯 분리**: 카드 문장(`p`)은 01장, 버릇(`f`)은 02장, 카드 제목(`h[메뉴]`)은 표지에만 1회. 장면·신호·유출·유형·문장 풀은 장별로 분리.
- **월 이름**: 04장(질문 방향+오늘 할 일 3줄)과 달력 장 밖에서는 월 이름 0회. 달력 장(재물·연애·인간관계·궁합 10장, 신년 06·07장)에서 각 월 1회.
- **시기 조언 일관**: 좋은 달(64↑)=먼저 말/움직임, 조심할 달(48↓)=미룸/말 아끼기. 월운 점수로만 문구를 고름.
- **검증**: 20명×5종목=100장 자동 검증 — 동일 문장 0 · 10자 부분 겹침 0 · 월 위반 0 · 본문 명리용어/한자 0 · 보이스 이탈 0 · 헤지/은유주어/양면문장 0. 결과 `deliverables/사주서당-v40-콘텐츠개편-2026-12-20/_work/v40_report.json`.
- **검수**: 390×844 모바일 라이브 스크린샷 — 연애운 첫 화면~무료 4장, 재물·인간관계·궁합·신년 결과지.
- **커밋(`gh-pages`)**: v40 콘텐츠 레이어.

---

## v39 (2026-12-19) — Muse 디자인 피드백 반영: AI 티 걷어내기

> **바로 보기(캐시 회피)**: `http://sajuseodang.kr/?v=39` · v38(`60016f4`) 위에 이어 붙임 · 조미연 님 측에는 공유하지 않았습니다.

### 배경
- 사장님 "디자인 피드백 뮤즈에게 받고 수정해봐 지금 너무 ai티난다" → 라이브 v38 화면 5장(홈 무료 결과 · 무료 끝 · 990원 해금 · 내 책장 · 전체 해금)을 `muse.ai` 기존 스레드에 첨부해 상의(23:26 질문 → 23:27 답변). 스크린샷 `deliverables/사주서당-보고서-2026-12-19/muse_v39_디자인피드백.png`.
- Muse 진단: 무료 끝에서 같은 목차가 두 번 반복(질문 박스 + 미리보기 박스), 확인 띠·토스트 중복, 금색 남발(금색이 강조가 아니라 배경), 균일한 둥근 모서리, 빽빽한 여백 — **"박스를 여백으로, 배지를 글자로, 금색을 아껴서, 패턴을 깨는 것"**.

### 바뀐 것
1. **무료 끝 `#v38-end` (`v38.js` `freeEnd`)**: 「다음 질문」 칩 박스 + 「펼치면 새로 받는 것」 박스 → **목록 하나**로 합침(행마다 `05장` 라벨 · 질문형 제목 · 예고 한 줄, 행 사이 먹선 1px). 예외는 왼쪽 먹선 인용. 점선 표(`형식 예시`) 삭제 → **한 줄 줄글**(「형식 예시 · 가상 사례」 표기 유지). 가격은 두 줄로 짧게.
2. **확인 띠 `#v38-receipt`**: 골드 박스·채움 칩 삭제 → 문장만(「05장 「…」이 열렸습니다.」/「990원 냈으니 남은 7장은 4,000원입니다.」/ 작은 「모의 결제 · 실제 청구 없음」). **토스트 중복 제거**(`unlockSingle`·`unlockAll`·`unlockMore`).
3. **내 책장 `#/mine`**: 카드+2버튼 그리드 → **목록 행**(행 전체가 이어서 보기, 삭제는 오른쪽 작은 글자). 알약 「이 기기에만」·반복 안내 → 하단 한 줄. 북마크의 「일간 · 가면 점수」 메타 제거 → 「산군 선생 · 재물운」.
4. **결과지**: 「3줄 요약」 둥근 박스 → 왼쪽 먹선 인용(`.sum-box`). 번호 네모칸(`.t3-no`) → 작은 숫자 라벨. 「산 위의 호랑이」·pull·답 카드·dolist·compat 등 라운드 박스 → 먹선·여백. 인주 빨강 좌측선 → 먹선.
5. **공유 한 문장**: 테두리 박스 → 먹선 목록, 고른 줄만 왼쪽 금선.
6. **바탕·규칙**: 순검정 `#0C0A0E` → 따뜻한 먹갈색 `#14100C`, 한지 노이즈 3.5%, 섹션 여백 40, 라벨 12px 흐린 글자.
7. **v39.1 — 결과/공유 카드 키워드**: 네모칸 3개 → 한 줄 글자(「혼자 다 짊어지는 사람 · 지갑에 자물쇠 필요 · 한 번 쓰면 큰손」). 카드 DOM(`.res-card .rc-kw`)과 캔버스 PNG(`drawCard`) 둘 다.

### 파일·커밋
- `v38.js` · `app.js` · `styles.css`(v39 블록) · `index.html`(`styles.css?v=43` `v38.js?v=39` `app.js?v=52`) · `README.md`.
- 커밋(`gh-pages`): v39 `6e431ac` · README `143b145` · v39.1 키워드 한 줄 `a385b7f`.

### 검수 (390×844)
- 로컬(`file://`)·라이브(`http://sajuseodang.kr/?v=39`) 5종목: 로드 자산 `styles.css?v=43 · v38.js?v=39 · app.js?v=52`, 가로 넘침 0 · 콘솔 에러 0 · 4xx 0.
- 무료 끝: `#v38-end` 1 · 목록 3행 · 형식 예시 1줄 · 가격 2줄 → 칩 → 05장 선택 → 990 해금 → `#v38-receipt`(박스 0: border 0·배경 투명) · 토스트 없음 · `#v38-end` 소멸 · 로컬 주문 1건.
- 새로고침 → `#/mine` 내 책장 목록 행 → 이어서 보기(05장 열림 유지) → 전체 해금 8장 · 확인 띠 · 토스트 없음.
- 공유: 카드 PNG 1080×1920 생성 · `navigator.share` 문장·링크·파일 전달(이름/생년월일 없음).
- 스크린샷: `v39-live-01-무료끝.png` · `v39-live-02-990해금.png` · `v39-live-03-내책장.png` · `v39-live-04-전체해금.png` · `v39-live-05-공유-한문장.png` · `v39-live-00-홈.png` · `v39-live-00-홈-무료결과.png` · `v39-{종목}-01~04*.png` · `v39-00-홈.png`.
- 리포트: `v39_local_report.json` · `v39_live_report.json` · `v39_검수요약.md`.

### 남긴 것 (v40 후보 · 일러스트는 시안 3종 컨펌 뒤)
- 족자 일러스트의 금빛 궤적·소품 과다·두루마리 글자(그림 교체는 시안 3종 컨펌 후).
- 본문에서 유형명 반복 제거(「산 위의 호랑이 쪽」) — 콘텐츠 문자열 규칙.
- 「돈 새는 지수 46/100」 근거 표시 또는 삭제.

---

## v38 (2026-12-19) — 컨설팅 보고서 × Muse 합의 반영: 무료 끝 · 결제 직후 · 공유 프라이버시

> **바로 보기(캐시 회피)**: `http://sajuseodang.kr/?v=38` · 원격 `gh-pages`에 먼저 들어간 v32~v37(`e46550b`…`2aba128`: 잠긴 장 한지 액자 카드·목차화, 캡션/태그 제거, 02장 쉬운 풀이, 무료 초반 문구, 봉인 구역 선생별 멘트)은 그대로 보존하고 그 위에 얹었습니다. 조미연 님 측에는 공유하지 않았습니다.

### 배경
- 사장님 첨부 「사주서당 상품과 수익화 컨설팅」(838줄)을 들고 `muse.ai` 같은 스레드에서 상의(22:42 질문 → 22:43 답변). 스크린샷: `deliverables/사주서당-보고서-2026-12-19/muse_v32_논의.png` · `muse_v32_논의_하단.png`.
- Muse 합의: ① 무료 끝 완성(예외 → 다음 질문 → 「펼치면 새로 받는 것」 3줄 + 형식 샘플 1행) ② 결제 직후 새 장의 첫 답으로 바로 이동 + 「모의 결제 · 실제 청구 없음」 + 로컬 주문 복구·내 책장 + 시주 미상 차단 ③ 공유 카드 프라이버시. 보고서의 다온 훈장/먹동이·4,900원 단건·블러 압박은 쓰지 않음(5종목·5인 선생·990원 우선 위계 유지).

### 1. 무료 끝 — 예외 · 다음 질문 · 유료 미리보기 (`v38.js` `freeEnd`, `app.js` `renderResult`)
- 04장 아래 `#v38-end`: 선생 말투 라벨의 **예외 1줄**(5종목) → **다음 질문 칩 3개**(05~07장 질문, 누르면 그 장을 봉인 목록에서 골라 두고 그 자리로 스크롤) → **「펼치면 새로 받는 것」 3줄**(v31 `tocMeta`의 장 제목 + 개인 값 예고) → **형식 샘플 1행**(3~4열 표, 「형식 예시 · 가상 사례」 표기) → 가격 한 줄(`한 장 990원부터, 낸 만큼 빼고 전부 4,990원 · 1회 결제(자동 결제 없음) · 지금은 모의 결제라 실제 청구는 없습니다`).
- 잠금·블러 없음. 첫 결제(한 장 해금)가 일어나면 이 블록은 사라짐.

### 2. 결제 직후 & 로컬 주문 복구
- `openedZone`·`paidZone`(전체) 맨 위 **모의 결제 확인 띠** `#v38-receipt`(「모의 결제 · 실제 청구 없음」 칩 + 새로 열린 장 + 「990원 냈으니 남은 N장은 ○,○○○원」 / 전체는 「이미 낸 990원을 빼고 4,000원 · 1회 결제 · 자동 결제 없음」 + 새로 보는 답 05·06·07장).
- 990원 한 장 해금·전체 해금 직후 그 띠(첫 답 바로 위)로 스크롤.
- `localStorage 'sajuseodang.orders.v1'`에 로컬 주문 저장(입력 요약 + 해금 상태, 최대 12건). 같은 입력으로 결과를 다시 세우면 `buildContext` 끝 `orderApply`가 해금 상태를 복구.
- `내 사주`(`#/mine`)에 **「내 책장」**(구매한 풀이: 연 장/전체 열림/부적 · 날짜) 추가 — 「이어서 보기」는 로딩 없이 `ctxFromState`로 결과를 다시 열고, 「삭제」 가능. 북마크(최근 본 사주)와 분리.
- 출생 시간 **정확히/대략/몰라요** 3단(`STATE.hourAcc`) — 대략이면 원국 안내에 「태어난 시각을 대략으로 들었습니다. 경계 시간이면 시주가 한 칸 달라질 수 있습니다.」, 확인 요약에는 「· 대략」 표시.
- 시주 미상(몰라요)이면 `v38.js`가 `freeCards/paidChapters` 본문에서 시주·시지를 전제한 문장을 제거(5종목 검수 0건).

### 3. 공유 카드 프라이버시 (`shareZone`, `cardDataFor`, `shareResultCard`, `shareNative`)
- 공유 카드(1080×1920)에서 **생년월일·태어난 시각·성별 제거**, 이름은 「카드에 내 이름 넣기」를 켰을 때만(기본 꺼짐 → 「나의 사주」).
- **공유할 한 문장** 후보 3개(총평 · 카드 한 줄 · 카드 설명) 중 고르면 카드 본문이 그 문장으로 바뀌고, 공유 텍스트도 「“고른 문장” — 선생 · 사주서당」 + **주제 일반 링크**(`#/wealth` 등)로 나감.
- 「한 문장 · 링크 복사」, 캔버스 내보내기가 막힌 환경에서는 카드 없이 텍스트 공유로 폴백. 「친구 초대 링크」는 종전 그대로(일간·유형·키워드만).
- 부수 수정: 봉인 하단 바 IntersectionObserver가 `rootBounds.height`(-6%)로 판정해 +16px 구간에서 `is-on`이 꺼지던 문제를 `window.innerHeight` 기준으로 수정.

### 변경 파일 · 캐시
- `v38.js` 신규 · `app.js` · `styles.css`(v38 블록) · `index.html`(`styles.css?v=41` `v38.js?v=38` `app.js?v=50`, `v31.js?v=37`·`content.js?v=37` 유지) · `README.md`.
- 커밋(`gh-pages`): 기능 `bf8c5d7` (v32~v37 보존 위에 이어 붙임).

### 검증 (390×844, Playwright · iPhone UA)
- 로컬(`file://`) · 라이브(`http://sajuseodang.kr/?v=38`) 5종목 모두: 로드 자산 `v38.js?v=38` · `app.js?v=50` · `styles.css?v=41` · `v31.js?v=37` · `content.js?v=37` 확인.
- 5종목 모두: 무료 4장 아래 `#v38-end`(예외 1줄 · 다음 질문 칩 3 · 미리보기 3줄 · 샘플 1행 · 가격 1줄) · 봉인 8장 · 가로 넒침 0 · 콘솔 에러 0 · 4xx 0.
- 다음 질문 칩 → 05장 선택(`선택한 05장 · 990원에 펼치기`) → 990원 해금 → `#v38-receipt`(「모의 결제 · 실제 청구 없음」, 「990원 냈으니 남은 7장은 4,000원입니다.」) · `#v38-end` 사라짐 · 로컬 주문 1건 · 05장 본문이 화면 맨 위.
- 새로고침 후 `#/mine` → 「내 책장」 1건 → 「이어서 보기」 → 로딩 없이 결과 재개, `05장 열림` 유지. 전체 해금 → 05~12장 + 직답 + 「본편 전체가 열렸습니다 … 이미 낸 990원을 빼고 4,000원 · 1회 결제 · 자동 결제 없음」.
- 공유: 한 문장 후보 3개 중 선택 → 카드 PNG(1080×1920)에 생년월일·시각·성별 없음, 이름 기본 「나의 사주」 → 공유 호출 `files:1 · sajuseodang-card.png(약 2.7MB)` + text 「“고른 문장” — 선생 · 사주서당」 + `http://sajuseodang.kr/#/<종목>`.
- 시간 「대략」: 원국 안내에 「태어난 시각을 대략으로 들었습니다. 경계 시간이면 시주가 한 칸 달라질 수 있습니다.」 · 「몰라요」: 시주·시지 전제 문장 0건(5종목).
- 산출물: `deliverables/사주서당-보고서-2026-12-19/v38_local_report.json` · `v38_live_report.json` · `v38-{종목}-01~04*.png` · `v38-live-*.png` · `v38_검수요약.md`.

---

## v31 (2026-12-19) — 콘텐츠·엔진 전면 개선 (Muse 스터디 결과 반영)

> **바로 보기(캐시 회피)**: `http://sajuseodang.kr/?v=31` · 조미연 님 측에는 공유하지 않았습니다.

### 구현
- **`v31.js` 신규 레이어**(content.js 뒤 로드): 기존 v29 엔진·콘텐츠는 보존하고 5종목(`wealth/love/relation/match/newyear`)만 `HYContent.freeCards/paidChapters/chapters/questionAnswer/util.cardLine`을 런타임에 덮어씁니다.
- **신호 랭킹 + 장 슬롯**: 신살(위치별)·합충형파·월지/격국·60일주·12운성·대운/세운/월운·득령/득지/득세·궁합 4대 하위 점수를 희소성 가중치로 랭킹 → `판정 → 장면 → 대가/함정 → 시기 → 행동 → 근거 한 줄` 슬롯 조립. 결과지 전체에서 같은 문장이 두 번 나오지 않도록 사용 문장 레지스트리 적용.
- **60일주 카드 뱅크 300문장 + 유형 제목 300개**: 5필드×60일주, 행동 문장 판결·은유는 태그/부제로만. 메뉴별 제목 필드로 60일주 기반 유형 한 줄 제목(120명 표본 52~54종).
- **무료 01~04 재작성 + 05~12 목차 전체 공개**: 01 맞힘 판정(신살·합충 > 월지·격국 > 60일주, 장당 신살 1개, 상황 선택 제외)·장면 2개·대가·근거 토글 / 02 빈자리·반복 장면·과거 시기 / 03 사주 값 기반 장면 3개 / 04 좋은 달·조심할 달·질문 방향·오늘 할 일 3줄 + 05~12장 목차 8행(제목+개인값 예고+답하는 질문, blur 없음).
- **인간관계 03장·궁합 03·04장**: 비겁/관성/인성 균형·일지/월지 합충·신살 및 궁합 4대 하위 점수(중심·가까운 자리·비어 있는 쪽·필요한 쪽)로 조립 — 전원 동일 문장 제거.
- **근거 토글(`details.v31-ev`)**: 본문은 명리 용어 0, 토글 안에만 용어+생활 풀이+원국표. 선생 5인 보이스 유지.
- **업셀 피크(`app.js` v31UpsellHtml)**: 990원 장 해금 직후 `#opened-zone` 끝에 다음 장 예고 1줄 + `남은 N장 전부 · (4,990−990)원에 펼치기 (990원 차감됨)` + `990원 내고 다음 장 하나만 더 보기`.
- `styles.css` v31 블록 추가. `index.html`: `styles.css?v=36` `content.js?v=32` `v31.js?v=31` `app.js?v=44`.

### 측정 (동일 스크립트 재측정 — `deliverables/사주서당-v31-콘텐츠개편-2026-12-19/`)
| 종목 | 120명 쌍별 Jaccard 전→후 | 6명 쌍별 Jaccard 후 | 유형 제목 전→후 | 전원 동일 장 |
|---|---:|---:|---:|---:|
| 재물 | 68.5% → **22.6%** | 23.9% | 10 → 52 | 0개(120/120 고유) |
| 연애 | 69.3% → **24.7%** | 25.9% | 10 → 54 | 0개 |
| 인간관계 | 60.1% → **24.7%** | 26.1% | 10 → 54 | 0개 |
| 궁합 | 67.3% → **28.1%** | 29.1% | 10 → 52 | 0개 |
| 신년 | 57.6% → **21.1%** | 23.2% | 10 → 54 | 0개 |

- 린트(6명+120명×5종목, 제목·부제·본문·직답): 금지 명리 용어 0 · 한자 0 · 보이스 0 · 양면/헤징/은유주어/"조심하세요" 0.
- 스왑 테스트(서연↔현우): 12장 전 장에서 '이 사람 얘기' 문장 양방향 최소 **15~18개**(게이트 2개).
- 라이브 실측(`http://sajuseodang.kr/?v=31`, 390×844, 5종목): 04장 목차 8행·blur 0, 근거 토글 열림, 990원 해금 후 업셀(4,000원 차감 표시) 표시, 전체 해금 12장 확인, 콘솔 0·4xx 0·가로 넘침 0. 스크린샷 21장 + `v31_report.json`·`사주서당-v31-콘텐츠개편-요약.md`.

---

## v30 (2026-12-19) — 라이브 테스트 피드백 4건 + 공유하기(Web Share 시트) · 도화 낭자 넉살 기생 보이스 · 일러스트 비율(도화·월하)

> **바로 보기(캐시 회피)**: `http://sajuseodang.kr/?v=30` (연애운 `#/love`) · 조미연 님 측에는 공유하지 않았습니다.

### 1. `친구는 무슨 유형?` 초대 카드 한 글자 세로 깨짐 수정 (`styles.css`)
- **원인**: `.v29-invite`(flex row) 안에서 `.v29-invite .cta{flex:0 0 auto}`가 기본 `.cta{width:100%}`를 그대로 써 버튼이 줄 전체 폭을 먹고, `.vi-k{flex:1;min-width:0}` 텍스트가 1글자 폭까지 줄어들었습니다(390px 실측).
- **수정**: 카드를 **텍스트 위 · 버튼 아래 2단**(`flex-direction:column; align-items:stretch`)으로 바꾸고 `.vi-k`는 `width:100%; word-break:keep-all`, 버튼은 `width:100%; margin-top:0`. 라이브 5종목 실측 — `.vi-k` 324×61px, 버튼 324×49px, 버튼 top이 텍스트 bottom 아래(`invite.ok true`), 가로 넘침 0.

### 2. 도화 낭자 결과지 일러스트 비율 재제작 + 5명 전원 비율 점검
- **도화 낭자** `assets/dohwa-result.webp`(864×1068, WebP q90, 282,320B, sha256 `2b56b09c…`): `dohwa-char.webp`(오프숄더 어우동)를 베이스로 `images --edit` → **머리를 줄이고 목·어깨·상체를 길게 잡은 7.5~8등신 비율**로 다시 그림. 책상 위 펼친 사주 두루마리를 두 손으로 건네는 장면(부채·책·찻잔·벼루·홍등·달·매화), 하단까지 풀블리드. `resultArt` 캐시버스터 `?v=30`.
- **5명 전원 점검 결과**
  | 선생 | 결과지 | 판정 |
  |---|---|---|
  | 도화 낭자(연애) | `dohwa-result.webp?v=30` | **대두 → 재제작 교체** |
  | 월하 각시(인간관계) | `wolgaksi-result.webp?v=30` | 머리·볼이 커 보여 **비율 다듬어 교체**(`wolgaksi-char.webp` 베이스, 864×1068 WebP 245,726B, sha256 `5d741f79…`). 머리 작게·목 어깨 길게, 달·연못·연꽃·등롱·손거울·두루마리 구성 유지 |
  | 산군 선생(재물) | `sangun-result.webp?v=28` | 이상 없음 — 유지 |
  | 애기 동자(궁합) | `dongja-result.webp?v=28` | 어린아이 캐릭터라 큰 머리가 컨셉에 맞음, 과하지 않음 — 유지 |
  | 청운 도령(신년) | `cheongun-result.webp?v=28` | 갓이 넓어 머리가 커 보이는 정도, 얼굴·어깨 비율 정상 — 유지 |

### 3. 도화 낭자 말투 전면 수정 — "섹시하고 매력적이지만 넉살 좋은 기생 말투" (`content.js`)
- 사용자 피드백: `"도화낭자 말투가 좀 웃겨. 섹시하고 매력적이지만 넉살좋은 기생 말투로 해 줘"` → `muse.ai` Muse 자문을 받아 규칙 확정.
  - 존댓말 기본(`~요/~죠/~걸요/~랍니다/~던데요`) + **장마다 반말 펀치라인 한 줄**(예: "…그 밀당, 본인만 힘든 거 알아요?").
  - 호칭은 **성별에 따라 도련님(남) / 아가씨(여)** — 장의 첫 문장과 끝 문장에만(`l30Call(c)`), `'당신'` 호칭은 폐기(차갑게 들림).
  - 매력 = 손님의 행동을 놀리는 데서, 오글거림 = 도화가 자기 어필하는 데서 온다. 몸·외모·성적 표현, `~해 줄게`식 유혹, 물결표·이모지, 사극 어휘 금지.
- **범위(전부 재작성)**: 홈·채팅 문구 `EXPERTS.love`(hello·first·ask·react·lens·close·daily), 결과 족자 카드 타이틀·팩폭(`CARD_HOOKS.love` 10종 · `PUNCH.love` 5종), 카드 키워드(`NICKS.love`), 오늘의 복채(`TIPS.love`), 무료 4장(01장 제목 **「읽음 두 시간, 소설 세 편」** — `V29_MAP`·챕터 공통), 유료 8장 본문·장치(`카톡 답장 온도계`)·월별 코멘트(`l29MonthMsg`)·공유 한 줄, 직답 `qaV29` 14종, 봉인 안내·하단 바 안내·토스트·저장 비교(`V29_UI`).
- **보이스 린트**(Playwright 390×844, 결과지 전체 텍스트+직답+토스트+사용 문구): 도화 낭자 규칙 = 금지 `~일세/~하오/~하십시오/~합니다/~입니다/~습니다/~군요/~네요/~시오/~하게`, `당신` 금지(허용: `~랍니다/~답니다/~걸요/~던데요`) → **위반 0건**. 다른 4명도 재검 0건(월하 기존 마무리 문장 1건은 v29부터 있던 `~답니다` 규칙 오탐).
- 산출물 비교 예: `"어서 와요. 그 사람 얘기하러 온 얼굴이잖아요."` → `"어머, 어서 오세요. 얼굴 보니 그 사람 얘기하러 오셨네. 앉아요, 술은 됐고 사주부터 봐 드릴게요."`

### 4. 봉인 두루마리 선택 시 `封` 도장 유지 (`app.js`, `styles.css`)
- `sealCardHtml`의 `(sel ? '선' : '封')` 로직 삭제 — 도장은 선택해도 **`封` 그대로**.
- 선택 상태는 ① 금박 테두리(`rgba(216,178,106,.85)`) ② 밝아진 한지 ③ 진해진 인주·금빛 링(도장 −6° 유지) ④ 우상단 **`선택됨`** 배지(`.sc-picked`)로 구분. 예고 두 줄 펼침·단일 선택·하단 바 동작은 그대로.
- 라이브 실측: 05장 선택 후 `stamp:"封"`, 모든 카드 도장 `封封封封封封封封`, `badge:"선택됨"`, `선택한 05장 · 990원에 펼치기` 활성. 안내 문구도 `한 장을 누르면 금박 테두리로 표시됩니다. 다시 누르면 풀려요.`

### 5. 결과 두루마리 `자랑하기` → **`공유하기`** + 기본 공유 시트(Web Share API) (`app.js`)
- 버튼 문구 `자랑하기` → **`공유하기`** 3곳(결과 두루마리 `.rc-links`, 내 사주 카드 큰 버튼, 맞춤 부적 공유 버튼). `자랑하기` 잔존 0.
- **클릭 제스처 안에서 동기 호출**: 결과 화면이 뜬 뒤 카드 PNG(1080×1920)를 미리 만들어 `File('sajuseodang-card.png', image/png)`로 캐시(`RES_CARD`, `cacheResultCard`). `공유하기` 클릭 → 곧바로(await·setTimeout·toBlob 없이) `navigator.share` 호출 → iOS Safari `NotAllowedError` 방지.
  - 1순위: `navigator.canShare({files:[file]})` → `navigator.share({ files:[file], title, text:<키워드+링크>, url })` — 카톡·인스타·파일에 저장·링크 복사 등 OS 기본 공유 시트. **Android 일부 브라우저가 files와 함께 넘긴 url을 버리므로 링크를 본문 `text`에도 넣음.**
  - 2순위: `files`가 안 되거나 실패(AbortError 제외)하면 `navigator.share({ title, text, url })`로 URL·텍스트 공유 시트.
  - 3순위: PC 등 `navigator.share` 미지원 환경에서만 링크 복사 + 카드 PNG 저장 폴백.
  - `AbortError`(사용자가 시트를 닫음)는 토스트·에러 없이 조용히 무시.
- 라이브 실측(스텁 주입, 실제 iOS·Android 기기는 미확인): 파일 공유 호출 `files:1 · sajuseodang-card.png · 2,762,977B · image/png · userActivation.isActive true`, 본문에 링크 포함 / `canShare` false → `{title,text,url}` 1회 / AbortError → 토스트 없음·추가 호출 없음 / 파일 공유 실패 → `{title,text,url}` 폴백 / `navigator.share` 없음 → 링크 복사+`사주서당_결과카드.png` 다운로드.

### 6. 캐시·배포·검증
- `index.html`: `styles.css?v=35` · `content.js?v=31` · `app.js?v=43`. 이미지 `dohwa-result.webp?v=30` · `wolgaksi-result.webp?v=30`. `preview/` 동기화(index·content·app·styles·README·assets 2장).
- 커밋(`gh-pages`, push 완료): 기능 `ea9dd2c` → README 실측(이 커밋).
- **라이브 실측** (`http://sajuseodang.kr/?v=30`, 390×844, Playwright·iPhone UA, 5종목): 로드 자산 `styles.css?v=35 · content.js?v=31 · app.js?v=43` 확인 · 콘솔 에러 0 · 페이지 에러 0 · HTTP 4xx 0 · 실패 요청 0 · 가로 넘침 0(390/390, 전체 해금 후도 0) · 무료 4장·봉인 8장·전체 해금 12장·직답 카드·맞춤 부적 그대로.
- 스크린샷(`deliverables/사주서당-v30-수정-2026-12-19/`): `01-love-결과-첫화면-새일러스트.png` `02-love-초대카드-레이아웃.png` `03-love-봉인-두루마리.png` `04-love-봉인-선택-封도장-선택됨.png` `05-love-직답-기생말투.png` `06-love-공유하기-버튼.png` `card-{love,wealth,relation,match,newyear}.png` `live_report.json` `lint_report.json`.

---

## v29 (2026-12-18) — 해금 UX 전면 개편(봉인 두루마리) · 5종목 12장 콘텐츠·선생 보이스 전면 재작성

> **바로 보기(캐시 회피)**: `http://sajuseodang.kr/?v=29` (종목별 `#/wealth` `#/love` `#/relation` `#/match` `#/newyear`) · 조미연 님 측에는 공유하지 않았습니다.

### 1. 해금 UX — 결제 지점 한 곳, 버튼 딱 두 개
- **결제 지점 통일**: 결과 카드 아래(`rc-next-990`)·02장 끝·04장 끝 `freeNextCta`(990원·1,990원 직답 업셀) 전부 삭제 → 무료 4장이 끝나는 **봉인 두루마리 목록(`#sealed-zone`) 한 곳**에서만 결제합니다.
- **봉인 두루마리**: 잠긴 05~12장을 말린 한지 카드로 세로 배치 — 좌측 자단목 축(11px)+축두, 한지(결과 족자보다 한 단계 어두움 `#E4D7BC→#CDBB98`), 붉은 인주 `封` 도장(−6°), 장 번호, 선생 말투 제목, 한 줄 예고. 탭하면 인주 도장이 `선`으로 바뀌고(`is-sel`) 한지만 밝아지며 예고가 두 줄로 펼쳐집니다 — 단일 선택(다시 탭하면 해제).
- **하단 고정 바**(`#seal-bar`, `.view` 밖 body 레벨 — `.view` 진입 애니메이션 transform이 fixed 기준을 가로채기 때문): 목록이 화면에 걸칠 때만 뜹니다(IntersectionObserver, safe-area 패딩). 버튼 딱 2개:
  - `[장을 하나 고르세요 · 990원에 펼치기]`(선택 전 비활성) → 선택 시 `[선택한 05장 · 990원에 펼치기]`
  - `[남은 8장 전부 · 4,990원에 펼치기]` → 990원 결제마다 `[남은 7장 전부 · 4,000원에 펼치기 (990원 차감됨)]`
  - 2장째부터 `한 장씩 다 펼치면 7,920원 · 지금 전부 ○,○○○원 (○,○○○원 아낌)` 비교 한 줄.
- **결제 동작**: `c.open = { full, single[], talisman }`. 990원 결제 즉시 해당 장이 두루마리 펼침(`.is-unroll`, clip-path 0.95s)으로 열려 `#opened-zone`(펼쳐진 장)으로 옮겨 가고, 봉인 목록·하단 바·상단 태그만 부분 갱신합니다(이미 연 장 DOM 유지 → `initReveal` 재실행·공유 카드 재렌더 없음). 8장을 다 한 장씩 열면 자동으로 전체 열림 처리.
- **상품 정리**: 전체 `4,900 → 4,990원`. 1,990원 직답 상품 폐지 → 직답 카드(`qAnswerCard`)는 전체 해금 때 12장 뒤에 `'내 질문 1줄 직답 · 전체 해금에 포함'`. 맞춤 부적(1,990원)은 해금 밖, 전체 해금일 때만 맨 끝 기념품 1곳. 다른 선생 990원 카드 4장(`othersZone`) 삭제. LP·FAQ·결제 안내·홈 CTA 문구·meta 설명도 4,990원·직답 포함으로 정리.
- 족자 펼침은 결과 **첫 진입 한 번만**(`CARD_UNROLLED`) — 해금 재렌더·재진입 때는 완성 상태.

### 2. 콘텐츠 — 5종목 12장(무료 4 + 유료 8) 전면 재작성
- 공용 `FREE_CHAPTERS` 폐지 → 5종목 모두 챕터맵대로 새로 씀(정적 `CHAPTERS` 목록도 `V29_MAP`으로 오버라이드). 기존 재회·인연(연지·월하) 데이터·함수는 그대로 보존하고 5종목만 새 레이어(`content.js` 19장)로 라우팅.
- **무료 4장**: ① 유형(족자 카드와 잇는 유형 이름 + 이 유형의 장면 3 + 찔리는 장면) ② 팩폭 + 명리 근거 ③ 상황별 반응 3장면 ④ 주의 유형 예고 + 궁금 지수 + 한 줄 밈. 01장 아래 `친구는 무슨 유형?` 초대 버튼(`data-invite-copy`), 족자 카드 링크 줄에도 `친구는 무슨 유형?`.
- **유료 8장 — 장마다 다른 포맷**: TOP3·통장 잠금 체크리스트(재물 05) · 열두 달 문 테이블(재물 07) · 위험 시나리오 3(재물 08) · 유형 도감(재물 10) · 카톡 답장 온도계(연애 03) · 온도·일간 궁합(연애 06) · 부딪힘 시나리오 3대장(궁합 05, 오행 비유 06) · 인간 유형 레이더(관계 05) · 인덕의 그릇 TOP3(관계 06) · 열두 달 등급표 ★+피할 날짜(신년 06·07) · 움직여도 되는 달(신년 09) · 10년 대운 시기표(전 종목 11) · 마지막 한마디(12).
- 모든 유료 장에 **명리 근거 한 줄**(`v29-ev`: 일주·십성 개수·신강/신약·용신·월운/세운 간지 실제 계산값) + 구체 장면 + 시기 + 해법 + **공유 한 줄**(`v29-share`, 장 제목 바로 아래로 올려 캡처 지점).
- 기존 버그 수정: '3줄 요약' 중복(05·12 한 번), '새는 구멍' 3곳 중복 제거, 직답 회피 문구 삭제 → 5종목·질문 12종(mind/new/money/work/love/relation/health/study/when/contact/first/unknown/기본) 모두 선생 보이스로 실제 답변.

### 3. 선생 보이스 5종 · 보이스 린트 0건
| 종목·선생 | 말투 | 시그니처 장치 |
|---|---|---|
| 재물 · 산군 선생 | 묵직한 하오체(~하오/~일세/~하게/~하네, '자네') | 통장 잠금 체크리스트(05장) |
| 연애 · 도화 낭자 | 나른·도발 반존대(~요/~죠, '당신') | 카톡 답장 온도계(03장) |
| 인간관계 · 월하 각시 | 단아·다정 존댓말(~해요/~시지요/~답니다, '당신') | 인간 유형 레이더(05장) |
| 궁합 · 애기 동자 | 영험·장난 반말(~야/~어/~지, '너·둘') | 부딪힘 시나리오 3대장(05장) |
| 신년 · 청운 도령 | 청량·담백 선비체(~해요/~예요/~지요/~나요, '당신') | 열두 달 등급표(06·07장) |

- **자동 보이스 린트**(Playwright 390×844): 장 제목·소제목·본문·표/등급표·버튼·바 안내·토스트·직답·저장 비교 문구까지 문장 단위로 검사 → **5종목 × 2개 질문 유형 모두 0건**(wealth 853문장/15,050자 표본 포함).
- 금지: 산군 `~요/~죠/~니다/~하십시오/~입니다/~예요`, 도화 `~일세/~하오/~합니다/~습니다`, 월하 `~일세/~하오/~합니다/~습니다`·반말, 동자 `~요/~죠/~니다/~세요/~습니다`, 청운 `~하십시오/~시오/~일세/~하오/~습니다/~합니다/~죠`.
- 단정 금지 영역(죽음·질병·이혼·파산, 투자 종목·상품 권유) 미포함 확인.

### 4. 캐시·배포
- `index.html`: `content.js?v=30` · `app.js?v=42` · `styles.css?v=34` · preload `sangun-char.webp?v=29` · meta description(한 장 990원 · 전체 4,990원 · 직답 포함).
- **v29.1 — Muse 코드 검토 반영**(`626a01d` 이후): ① `saveNote` 절약액을 `남은 장 수 × 990 − 잔액`으로 정정(두 장 뒤 `5,940원 → 3,010원 · 2,930원 아낌`) ② 한 장씩 끝까지 열면 8×990=7,920원으로 전체 4,990원보다 비싸지므로 **세 장 펼친 뒤부터 개별 펼치기를 닫고 '남은 전부'만** 남김(안내 `capNote`·봉인 카드 비활성) ③ 마지막 한 장으로 전체가 될 때 방금 연 장 카드(`data-ch-no`)로 스크롤하도록 수정 ④ `sb-save`가 붙을 때 봉인 구역 아래 여백을 212px로 늘려 마지막 카드가 바에 가리지 않게 함 ⑤ '펼쳐진 장' 헤더 번호 나열의 가운데점 제거.
- `preview/`의 `index.html`·`content.js`·`app.js`·`styles.css` 동기화.
- `styles.css`: v29 블록 추가(봉인 두루마리·하단 바·초대 버튼·콘텐츠 조각 — 라운드 2px 이하, v28 서당 톤 유지).
- 커밋(`gh-pages`, push 완료): 기능 `626a01d` → README 실측 `a3f9005` → Muse 코드 검토 반영(이 커밋).

### 5. 검증 (`?v=29`, 390×844, Playwright)
- **5종목 공통 (라이브 `http://sajuseodang.kr/?v=29`, 390×844, Playwright·iPhone UA)**: 로드 자산 `app.js?v=42` · `content.js?v=30` · `styles.css?v=34` 확인. 무료 4장 렌더 · 무료 구간 중간 결제 CTA/업셀 **0개**(`.free-next`·`#rc-next-990`·`[data-snack]`·`[data-intro]`·`#unlock-zone`·`#others-zone` 모두 0) · `친구는 무슨 유형?` 초대 버튼 2곳(01장 아래·족자 카드 링크 줄) · 봉인 두루마리 8장 · 선택 전 버튼 비활성 `장을 하나 고르세요 · 990원에 펼치기` / `남은 8장 전부 · 4,990원에 펼치기`.
- **990원 해금**: 봉인 목록이 화면에 걸치면 하단 바 표시(`#seal-bar.is-on` true) → 05장 탭(단일 선택 `is-sel` 1장·도장 `선`·`선택한 05장 · 990원에 펼치기` 활성) → 결제 → 해당 장이 `#opened-zone`에 펼쳐지고(상단 태그 `05장 열림`, 봉인 7장) 전체 버튼이 **`남은 7장 전부 · 4,000원에 펼치기 (990원 차감됨)`**로 자동 갱신. 토스트 예: `05장 「새는 구멍 세 곳」 펼쳤네. 남은 전부는 4,000원일세.`
- **전체 해금(4,990원)**: 12장(무료 4 + 유료 8) 전부 · `내 질문 1줄 직답 · 전체 해금에 포함` 카드(질문에 맞는 답변) · 시그니처 장치 5종(통장 잠금 체크리스트 · 카톡 답장 온도계 · 인간 유형 레이더 · 부딪힘 시나리오 3대장 · 열두 달 등급표 상·하반기) · 맞춤 부적은 전체 해금 뒤 맨 끝 기념품 1곳(1,990원) · 다른 선생 카드 0.
- **에러/넘침**: 5종목 모두 콘솔 에러 0 · HTTP 4xx/실패 요청 0 · 가로 넘침 0(`390/390`). `4,900`·`1,990원 직답` 잔존 0.
- **보이스 린트**: 5종목 × 질문 2유형(금액/언제 · 분류 밖 질문) = 10회 실행 모두 **위반 0건** + `V29_UI` 문구(봉인 헤더·바 안내·cap 안내·토스트·저장 비교) 전수 0건(`lint_report.json`).
- 스크린샷 45장(홈 1 + 5종목 × 무료 4장 → 봉인 선택 → 990원 해금 → 4,000원 차감 → 전체 해금 12장 → 직답 → 시그니처 장치 → 부적 기념품)과 실측 JSON(`live_report.json`·`cover_report.json`·`lint_report.json`): `deliverables/사주서당-v29-전면개편-2026-12-18/`.

---

## v28 (2026-12-18) — 나머지 4명 홈 일러스트(시안 C) 교체 · 결과지 전용 일러스트 4장 · 5명 전원 족자·공유 카드 적용

> **바로 보기(캐시 회피)**: `http://sajuseodang.kr/?v=28` (종목별 `http://sajuseodang.kr/?v=28#/wealth` `#/love` `#/relation` `#/match` `#/newyear`) · 조미연 님 측에는 공유하지 않았습니다.

### 1. 홈 일러스트 4명 — 시안 C 확정본으로 교체 (845×1184, 5:7, 하단 풀블리드)
| 선생 | 원본 시안 | 에셋 | 크기 | 바이트 | sha256 |
|---|---|---|---|---|---|
| 산군 선생(재물) | `산군_시안C.png` | `assets/sangun-char.webp` | 845×1184 | 262,372 | `f5764f10` |
| 월하 각시(인간관계) | `월하_시안C.png` | `assets/wolgaksi-char.webp` | 845×1184 | 260,160 | `a31010b7` |
| 애기 동자(궁합) | `동자_시안C.png` | `assets/dongja-char.webp` | 845×1184 | 259,976 | `2e15c0a0` |
| 청운 도령(신년) | `청운_시안C.png` | `assets/cheongun-char.webp` | 845×1184 | 270,666 | `3aef4c12` |

- 시안 C PNG(`deliverables/사주서당-캐릭터-시안-2026-12-18/`)를 그대로 WebP 품질 90으로 변환 — 도화 낭자(`dohwa-char.webp?v=262`)는 v26.2 그대로.
- `content.js`의 `portrait`·`hero`·`PRODUCTS[*].motif` 참조에 `?v=28` 캐시버스터, `index.html` preload `assets/sangun-char.webp?v=28`.
- `heroPos`(산군 50% 6% · 월하 50% 38% · 동자 50% 5% · 청운 50% 6%)는 5:7 원본 그대로라 유지. 홈 5장 부채꼴·LP·프로필이 새 일러스트로 표시됩니다.

### 2. 결과지 전용 일러스트 4장 — `assets/{sangun,wolgaksi,dongja,cheongun}-result.webp`
- **제작**: 도화 낭자 `dohwa-result.webp`(864×1068, 0.809, 책상·두루마리·풀블리드)를 레퍼런스로, 각자의 **시안 C를 베이스로 `images --edit`** 1안씩 생성 → 얼굴·복장·화풍 일치·손가락 확인 후 864×1068(비율 0.809, 하단 여백 없는 풀블리드)로 크롭·리사이즈해 WebP 품질 90 저장.
- **장면**:
  - **산군 선생** `sangun-result.webp` 277,122B `e6f1e014` — 금박 검은 도포+갓, 한 손으로 주판을 짚고 장부를 곁에 두고, 다른 손으로 펼친 사주 두루마리를 묵직하게 내밀며 "다 짚어 보았소" 하는 위엄 있는 미소. 금괴·엽전 꾸러미·금가루·보름달.
  - **월하 각시** `wolgaksi-result.webp` 246,012B `55ea99fd` — 남색 은박 한복, 한옥 창가(연못·달빛) 책상 위 호롱불과 동경 옆에서 사주 두루마리를 두 손으로 조심스레 건네며 다정하게 바라보는 모습.
  - **애기 동자** `dongja-result.webp` 236,988B `3228abfd` — 붉은 금박 저고리·양쪽 댕기, 촛불 책상 위 붉은 인연 실을 매듭지은 두루마리를 장난스럽게 쓱 내미는 영험한 미소. 부적 종이·벼루·붓·서책.
  - **청운 도령** `cheongun-result.webp` 249,758B `63c4f452` — 푸른/옥색 비단 도포+갓, 달빛 매화 아래 붓을 벼루에 내려놓고 갓 쓴 채 사주 두루마리를 건네며 청량하게 미소 짓는 모습.
- **연결**: `content.js`의 `wealth`·`relation`·`match`·`newyear` 톤에 `resultArt:'assets/...-result.webp?v=28'`, `resultPos:'50% 0%'` 추가(love는 기존 `dohwa-result.webp?v=27`·`50% 0%`). v27에서 일반화해 둔 `resultCard`(족자 카드 `.rc-art`)·`cardImage`/`drawCard`(공유 카드 1080×1920)·`cardDataFor`가 `resultArt || hero`를 쓰므로 코드 변경 없이 5명 모두 결과지 전용 일러스트로 표시됩니다.

### 3. 캐시·배포
- `index.html`: `content.js?v=27` · `app.js?v=40` · `styles.css?v=32`(CSS 변경 없음) · preload `sangun-char.webp?v=28`.
- `assets/`·`preview/assets/` 동일 파일, `preview/`의 `content.js`·`index.html` 동기화. 새 이미지 8장(`*-char.webp` 4 · `*-result.webp` 4) + 도화 `dohwa-result.webp`(v27 그대로).
- 커밋: 기능 `065346c` (`gh-pages`, push 완료).

### 4. 검증 (`?v=28`, 390×844, Playwright·iPhone UA)
- **홈 5장 카드 덱**: 5명 모두 새 일러스트 로드(산군·월하·동자·청운 `*-char.webp?v=28`, 도화 `dohwa-char.webp?v=262` — 전부 845×1184 `complete`), 이미지 요청 200·실패 0·콘솔/페이지 에러 0. 정지 상태 중심 `156.4 / 195 / 233.6 / 270.8 / 119.2`(195±38.6·±75.8 대칭), 탭 전환(월하→동자→청운) 중간 프레임 중심 이동·정착 후 탭·CTA(`월하 각시에게 묻기`·`애기 동자에게 묻기`·`청운 도령에게 묻기`) 일치, 가로 넘침 0(`390/390`).
- **5종목 결과 족자 카드**: 전 종목 그림 `*-result.webp?v=28`(도화 `dohwa-result.webp?v=27`) · 864×1068 · `object-position: 50% 0%` · 그림 비율 0.838(궁합 설명 1줄 0.788). 카드 320×568.9, 타이틀 15px 한 줄 282/282, 설명 2줄(궁합 1줄), 키워드 네모칸 3개·2줄(`nowrap`, 내부 넘침 0), 카드 내부 넘침 0, 990 CTA `672.9~772.4` 첫 화면 안.
- **공유 카드 1080×1920**: 5종목 모두 각자의 결과지 일러스트로 PNG 생성(2.67~2.74MB) — 이미지·문구·비율 HTML과 동일.
- 이미지 로컬·라이브 sha256 일치(9장 전부), 서빙 `content.js?v=27`·`app.js?v=40`. 라이브 스크린샷: `deliverables/사주서당-v28-전원일러스트-통합-2026-12-18/`.

---

## v27 (2026-12-18) — 족자(掛軸) 결과 카드·공유 카드 개편 · 두루마리 펼침 · 도화 낭자 결과지 전용 일러스트

> **바로 보기(캐시 회피)**: `http://sajuseodang.kr/?v=27` (연애운은 `http://sajuseodang.kr/?v=27#/love`) · 조미연 님 측에는 공유하지 않았습니다.

### 1. 족자 결과 카드 — HTML(.rc-paper)과 공유 카드(drawCard 1080×1920) 같은 디자인
- **폭 320px·9:16(320×568.9) 한 장 유지**. 어두운 서당 배경 위에 걸린 족자처럼:
  - 상·하단 **자단목 축**(12px, 양끝 **금빛 축두** 10×16 — `#d6bb80→#b08f52→#8e6c36`, 위 1px 하이라이트만) + 아래 축 그림자 `0 6px 13px`
  - **매듭끈**: 가는 곡선 두 가닥 + 매듭 점(SVG, 캔버스는 quadraticCurve)
  - **비단 배접 6px**: 먹청 단색(`#2b2d27→#1a1d1a→#26221d`), 무늬 없이 옅은 결만
  - **한지** `#F8F2E4→#EFE6D0→#E7DABD` + 금박 1px · 먹 1px 안쪽 선. `四柱書堂`(인주색 11.5px·.22em), 종목 10.5px + 선생 이름 12px(한 단계 낮춰 위계 정리)
  - 이름·생년월일(9.5px)·인주 낙관 40px(−4°). `border-radius` 0~3px
- **타이포(애매한 줄바꿈 제거)**:
  - **타이틀 `.rc-h`**: `white-space:nowrap` + JS 자동 맞춤 `fitResultCard()` — 15px에서 0.25px씩 줄여 **최소 10px**, 그래도 넘치면 자간 `-.06em` → 최후 9px. 실제 5종목(15~25자) 모두 **15px 한 줄 · 282/282px**.
  - **설명 `.rc-punch`**: Nanum Myeongjo 12.4px / **행간 1.76** / 자간 −.02em / 중앙정렬. `punchSplit()`이 **쉼표·마침표 뒤 의미 단위**에서 두 줄로 나누고(HTML `<br>`, 캔버스 동일), 구두점이 없으면 `text-wrap:balance`·줄 길이 밸런싱. 넘치면 11.2px까지 자동 축소 → **항상 2줄**(예: `확인하고 싶은 마음이 큰 게 아니라, / 말을 아껴서 커진 거예요.`).
  - **키워드 `.rc-kw`**: 각진 네모칸(`border-radius:2px`, 1px 먹선, 바탕 채움 없음, padding 2.5px 7px, 10.5px→최소 8.5px, `white-space:nowrap`). flex wrap **최대 2줄(보통 2+1)**, 간격 5×6px — 단어 중간 쪼개짐 0(실측 span `scrollWidth==clientWidth`).
- **일러스트 영역**: 3:2 띠 크롭 제거 → 폭 286에 높이 **335~363(약 5:6~4:5 세로, 비율 0.79~0.84)**. 3px 한지 매트 + 1px 먹선. 1줄 설명 카드(궁합)만 0.788, 나머지 0.838.
- **공유/저장 카드 1080×1920**: 어두운 벽 + 960×1706.7 족자(HTML×3 좌표) — 축·축두·매듭끈·비단·한지·타이틀 1줄 자동 축소·설명 2줄 밸런싱·키워드 네모칸 2줄·낙관 120px·하단 `sajuseodang.kr`만(가운데점 제거). HTML과 같은 폰트·비율·문구. *오늘의 한 줄* 카드도 같은 족자 틀(긴 문장 2줄 허용).

### 2. 도화 낭자 결과지 전용 일러스트 — `assets/dohwa-result.webp`
- **제작**: `dohwa-char.webp`(오프숄더 어우동)를 베이스로 `images --edit` 2안 → 캐릭터 동일성(얼굴·검은 전모+너울·검은 꽃자수 오프숄더·붉은 치마·검은 시스루 소매·수묵담채)이 가장 잘 유지된 **cand2** 채택.
- **구도**: 부채를 접어 책상 위에 내려놓고, 펼친 **사주 두루마리**를 두 손으로 살짝 건네며 **"다 봤어요" 하듯 나른한 미소**로 바라보는 장면. 서책·찻잔(김이 오름)·붓·벼루·홍등·달·기와·매화. **하단까지 책상·치마·배경이 꽉 찬 풀블리드(빈 종이 여백 0)**.
- **규격**: 원본 864×1152 → 상단 여백 포함 크롭 `(0,60)-(864,1128)` = **864×1068(비율 0.809)**, WebP 품질 90 **282,282B**. `content.js` love 톤에 `resultArt:'assets/dohwa-result.webp?v=27', resultPos:'50% 0%'` 추가.
- **확장**: `app.js`의 `.rc-art`·`cardImage`·`drawCard`가 `tone.resultArt || tone.hero`를 쓰도록 일반화 — 나머지 4명은 시안 확정 후 `resultArt`·`resultPos`만 넣으면 결과 카드·공유 카드에 바로 적용(홈 부채꼴·LP·프로필은 `hero` 유지).

### 3. 두루마리 펼침 인터랙션 (처음 결과 화면 진입 시 1회)
- 참고: [Relic UI Scroll Unroll](https://relic-ui.vercel.app/docs/scroll-unroll)(wrapper height+rod+내용 페이드), [AI CSS Animations unroll-scroll](https://www.aicssanimations.com/directory/Tooltips/unroll-scroll)(clip-path가 움직이는 축을 따라감), [CSS Writing Modes 롤업](https://www.sarkuya.com/docs/css/writing-modes/index.php)(내용은 고정, 가면만 걷힘).
- **구조**: 바깥 `.rc-scroll`은 9:16 고정, `.rc-paper`는 `position:absolute; inset:0` + **`clip-path: inset(0 0 100% 0)` → `inset(0 0 0 0)`**(내용은 이동·왜곡 없음 → CLS 0). 하단 축 `.rc-rod-bot`은 `translateY(calc(-1*var(--rc-h)))` → `0`(축 끝이 항상 클립 경계와 일치). `.rc-rod-bot > b`가 축 위에 드리우는 그림자(22px 그라디언트).
- **곡선(뮤즈 피드백 반영)**: `1.05s cubic-bezier(.3,.7,.2,1)`. 실측 10%→81ms · 50%→209ms · 90%→492ms · 99%→825ms · 100%→1059ms, rAF 60fps·펼침 중 롱태스크 0(공유 캔버스 렌더는 1250ms로 미룸).
- **내용 페이드**: 시간 고정이 아니라 **클립 경계가 각 요소를 지나는 시점**을 JS가 계산해 `--d`로 부여(헤드·그림 ~0.03~0.06s, 타이틀 0.33s, 설명 0.41s, 키워드 0.48s, 발 0.55s, 텍스트 75ms 최소 간격). `.rc-under`(990 CTA·링크)는 펼침 중 숨겼다가 0.66s에 페이드인. 1800ms 후 클래스 정리. `initReveal`에서 `.res-card` 제외.
- **저전력 모드(reduced-motion)**: 같은 구조로 **0.35s**(내용 페이드 0.16s, 딜레이 frac×.16s) — 멈추지 않고 짧게 펼쳐짐(실측 100% 366ms).
- 해금·재렌더 때는 `freshEntry`가 아니라 펼침 없이 바로 표시.

### 4. Muse(muse.ai) 피드백 2회 — 반영 내역
- **1차 지적 → 반영**: 축두 금빛 톤다운·하이라이트 1px / 매듭끈 곡선화 / 비단 다이아 패턴 제거 / 헤더 오른쪽 위계 낮춤 / 타이틀 최소 9.5→10px·자간 폴백 / 설명 위 여백 4→7px·쉼표 뒤 의미 단위 줄바꿈 / 키워드 바탕 채움 제거·먹선만·간격 5×6 / 펼침 1.05s cubic-bezier(.3,.7,.2,1)·경계 시점 페이드·하단 축 그림자·CTA 페이드인 / HTML 하단 여백 보강·공유 카드 가운데점 제거.
- **유지(2차 동의)**: 일러스트를 10~15% 더 타이트하게 크롭하면 사주 두루마리 롤·책상 하단이 잘려 사장님의 "하단 꽉 찬" 요구와 충돌 → 상단 여백 32px만 확보, 구도 유지. 두루마리 글자 획 나열은 재생성 없이 후보정하면 더 어색해져 유지.
- **2차 최종 확인(2026-12-18 22:55 KST)**: "반영본 그대로 「결과 첫 화면 카드」로 최종 확정해도 괜찮아요. 그대로 둔 두 가지도 동의합니다. 축두 톤과 매듭끈 곡선, 설명 줄바꿈이 특히 좋아졌습니다." + 한 줄: *타이틀 최소 10px은 긴 문구의 예외로만 쓰고 기본 문구는 12.5px 이상에서 한 줄이 되도록 문구 길이를 관리* (추후 카피 관리 메모).
- 대화: muse.ai 채팅 "피드백 반영 카드 최종 확인" / 첨부 card-love.png·share-love.png·anim-slow-01.

### 5. 라이브 실측 (`http://sajuseodang.kr/?v=27`, 390×844, Playwright)
- 서빙: `styles.css?v=32` · `content.js?v=26` · `app.js?v=39` · `assets/dohwa-result.webp?v=27`(864×1068, 282,282B, 로컬과 sha256 일치 `45b7e37d…b8120`).
- **5종목 전부**: 결과 카드 320×568.9 · 타이틀 1줄(15px, 282/282) · 설명 2줄(2.02) · 키워드 3개·2줄(`nowrap`, 내부 넘침 0) · 카드 내부 넘침 0 · `scrollWidth 390 == innerWidth` · 990 CTA `top 672.9~bottom 772.4` 첫 화면 안 · 콘솔/페이지 에러 0 · 실패 요청 0.
- 종목별 그림: 연애운 `dohwa-result.webp?v=27`(864×1068, `50% 0%`) / 재물운 산군 `sangun-char.webp`(845×1184) / 인간관계 월하 `wolgaksi-char.webp` / 궁합 동자 `dongja-char.webp`(설명 1줄 → 그림 비율 0.788) / 신년 청운 `cheongun-char.webp`. 연애운·재물운·인간관계·신년운세 그림 비율 0.838.
- **공유 카드 PNG 1080×1920** 5종목 생성 확인(2.55~2.82MB). 카드 안 구성·비율·문구를 HTML과 동일하게 확인.
- **펼침(라이브 폴링 50ms)**: 첫 샘플 `is-unrolling`·`clip inset(0 0 100%)` → 중간 `is-open`·`clip 67~88%`·축 상단 152~271px → 최종 `res-card`·`clip none`·축 651.9px. reduced-motion 라이브: 중간 clip 62.5%·축 299px로 짧게 펼쳐짐.
- 로컬 부가 확인: 320px 뷰포트(카드 284×504.9, 타이틀 1줄·키워드 2줄·넘침 0), `#/daily` 오늘의 한 줄 카드 1080×1920 정상.

### 6. 변경 파일 · 캐시
- `content.js`(love `resultArt`·`resultPos`), `app.js`(resultCard 족자 마크업·fitResultCard·setupResultCard·punchSplit·drawCard 재작성·cardImage resultArt·initReveal 제외), `styles.css`(v27 블록), `index.html`(styles v=32 / content v=26 / app v=39), `assets/dohwa-result.webp`·`preview/assets/dohwa-result.webp`(신규), `README.md`, `preview/` 동일 동기화.
- 커밋: 기능 `a1dcc11`, 문서(이 절) 후속.

---

## v26.2 (2026-12-18) — 도화 낭자 일러스트 교체 (시안C 어우동 오프숄더2)

- **일러스트**: `assets/dohwa-char.webp`를 `deliverables/도화낭자-시안-2026-12-18/시안C_어우동_오프숄더2.png`로 교체 — 오프숄더 자줏빛 금박 한복, 가녀린 어깨선·쇄골이 드러난 어우동 스타일. 845×1184, WebP 품질 90(283KB, 기존 308KB과 같은 규격). `preview/assets/dohwa-char.webp` 동일.
- **결과 카드 크롭**: `.rc-art` 3:2 띠 크롭에서 얼굴·부채·오프숄더 어깨선이 함께 보이도록 도화 낭자 `heroPos`를 `50% 6%` → `50% 45%`로 조정(홈 부채꼴 5:7·공유 카드 1080×1920은 원본 그대로 잘림 없음).
- **이미지 캐시**: `content.js`의 `dohwa-char.webp` 참조에 `?v=262` 캐시버스터 추가.
- **캐시**: content v=25 · app v=38 (styles v=31 그대로). `preview/` 동일. 바로 보기 링크 버전 `?v=26.2`.
- **라이브 실측** (`http://sajuseodang.kr/`, 390×844, Playwright): `content.js?v=25`·`app.js?v=38`·`assets/dohwa-char.webp?v=262`(845×1184, 283,394B) 200 반영 확인. 홈 도화 낭자 카드(186×262, 원본 5:7 그대로) 「연애운 도화 낭자」 활성·CTA 「도화 낭자에게 묻기」, 연애운 결과 첫 화면·결과 카드 `.rc-art` 284×211 `object-position: 50% 45%`로 얼굴·부채·오프숄더 어깨선 확인, 공유 카드 PNG 1080×1920 생성(1,320,223B). 콘솔 에러 0 · 페이지 에러 0 · 실패 요청 0 · 가로 넘침 0.

---

## v26.1 (2026-12-18) — 홈 5장 카드 3D 스와이프 인터랙션 개편

### 1. 조사 — GitHub의 카드 스와이프 템플릿·라이브러리
| 후보 | 무엇을 주는가 | 판단 |
|---|---|---|
| [Swiper](https://github.com/nolimits4web/swiper) `effect: 'coverflow'` / `'cards'` | `rotate·stretch·depth·scale·modifier·slideShadows`로 3D 원근·기울기·깊이를 주고, 손가락 드래그·`loop`·`autoplay`(3초대)·`slideChange` 이벤트를 제공. [coverflow 소스](https://github.com/nolimits4web/swiper/blob/master/src/modules/effect-coverflow/effect-coverflow.mjs)는 슬라이드 중심에서의 거리 `centerOffset` 하나로 `translateZ = -depth·|offset|`, `rotateY = rotate·offset`, `scale = 1-(1-scale)·|offset|`, zIndex·slideShadow를 계산한다. | 공식(자세를 거리 하나의 함수로)은 그대로 채택. 다만 coverflow는 3장 위주로 보이고 5장을 좌우 2장씩 겹친 부채꼴로 두기 어렵고, CDN 번들(~140KB)·마크업 재구성·탭/CTA 양방향 동기화를 새로 얹어야 한다. |
| [viberdy-dev/ui `CardCarousel3D`](https://github.com/viberdy-dev/ui/blob/main/components/card-carousel-3d.tsx) | 연속 위치 `pos` 하나만 두고 카드 자세를 `pos`와의 부호 있는 거리의 순수 함수로 계산. 드래그는 `pos`를 1:1로 움직이고, 놓으면 속도를 반영해 가까운 카드로 스냅. 옆 카드 탭·화살표·키보드도 같은 스프링 목표로 수렴. | 구조를 채택 — 5장 부채꼴 지오메트리·시차·탭/CTA 동기화를 정확히 통제하려면 이 방식이 맞다. |
| [reactivepixels/riffle](https://github.com/reactivepixels/riffle) · Swiper `cards` 효과 | 카드 스택이 드래그로 한 장씩 돌아가는 덱. | 「가운데 1장+좌우 2장이 모두 보이는 대칭」 조건과 달라 참고만. |

**결론**: 외부 라이브러리/CDN을 넣지 않고, 위 coverflow 공식 + 연속 위치 `pos` 방식을 `app.js`·`styles.css` 안에 직접 구현(의존성 0, 네트워크 요청 0). 정적 단일 페이지에 외부 스크립트가 늘지 않아 오프라인·저전력에서도 동작이 같고, 기존 5개 탭·금색 막대·CTA 버튼과의 양방향 동기화를 한 곳(`sync()`)에서 유지한다.

### 2. 구현 — 3D 카드 덱 (`FAN_POSE` · `fanPose(d)` · `initFan()`)
- **원근**: `.fan { perspective: 780px; perspective-origin: 50% 45% }`. `.fan-card`는 `translateX(-50%) translate3d(x, y, z) rotateY(·) rotateZ(·) scale(·)` — 카드마다 `z-index`도 `|d|`로 JS가 계산(5000 가운데 → 4900 안쪽 → 4800 바깥). `preserve-3d`의 깊이 정렬에 기대지 않아 모바일 Safari에서도 순서가 같다.
- **자세 표** (|d| = 0 가운데 / 1 안쪽 / 2 바깥쪽, cqw·deg):
  - 0: x 0 · y -5.2 · z 0 · rotateY 0° · rotateZ 0° · scale 1.05
  - 1: x ±11.2 · y 5.0 · z -9 · rotateY ±16° · rotateZ ±6.5° · scale 0.995
  - 2: x ±22.8 · y 10.8 · z -20 · rotateY ±26° · rotateZ ±13° · scale 0.97
  - 390px 실측: 가운데 188×264(101~289), 안쪽 중심 ±36px, 바깥 ±69.5px(32~358) — 5장 모두 보이며 좌우 대칭, 가로 넘침 0.
- **넘어가는 모션**: 위치 `pos`가 `+1`(다음 카드)로 가면 맨 앞 카드가 옆으로 미끄러지며 `rotateY`로 돌아 뒤(z)로 빠지고, 오른쪽 안쪽 카드가 depth에서 앞으로 나오며 앞면을 향해(`rotateY` 16°→0°) 선다. 620ms `cubic-bezier(.22,1,.36,1)`(v25.2 그대로), 목표 슬롯이 가운데에 가까울수록 먼저 출발하는 0·55·110ms 시차. 두 장을 건너뛰는 탭 이동은 `620 + 150·(거리-1)`ms.
- **뒤로 넘어가는 카드**: `|d|>2.24`에서 투명도 0으로 감춰, 상자 양끝을 넘어가는 순간(왼쪽 바깥 → 오른쪽 바깥)이 보이지 않는다. 뒤 카드일수록 검은 덮개(`.fan-shade`)가 진해지고(최대 0.34), 카드 이름표(`.fan-cap`)는 가운데 카드에서만 서서히 나타난다(`display:none` 대신 opacity).
- **손가락 드래그**: 카드 폭의 약 0.8배(`0.36 × fanWidth`, 390에서 140px)를 끌면 한 장, 0.34(≈48px) 넘게 끌거나 속도 0.4px/ms 이상으로 튕기면 넘어가고, 아니면 제자리로 스냅(440ms). 한 장 이상은 고무줄 저항(최대 1.22장). 드래그 중에는 `pos`가 손끝을 따라 1:1로 연속 회전하고, 반 넘어가는 지점에서 탭·금색 막대·CTA 문구가 함께 바뀐다.
- **탭·옆 카드**: 옆 카드(가려진 얇은 부분 포함)를 탭하면 가장 짧은 방향으로 불러오고, 가운데 카드를 탭하면 기존처럼 `startFunnel(key)`(150ms 누름 들림, 저전력 모드에서는 즉시). 위로 쓸어 스크롤했을 때는 탭으로 치지 않는다.
- **자동 넘김**: 첫 넘김 0.9s 뒤, 이후 3.2s마다. 터치·드래그·탭·탭 클릭 후 **6s 정지** 뒤 바로 다음 카드로 재개(실측 6019ms). 홈을 떠나거나 화면 밖으로 나가면 쉰다.
- **저전력 모드(`prefers-reduced-motion: reduce`)**: rAF 보간을 쓰므로 CSS 미디어쿼리와 무관하게 항상 움직인다. 시차 없이 300ms(스냅 240ms)로 짧게 — 실측 `cx 271→222→201→196→195`, 자동 넘김도 계속 돈다.

### 3. 검증 (로컬 390×844 · 360×640, Playwright)
- 가상 시계로 전환을 프레임 단위 재생: 탭 클릭 `relation→newyear` 중앙 x `252→230→209→195`, 카드별 `translate3d·rotateY·rotateZ` 보간 확인. 두 장 건너뛰기(0→3)에서도 뒤로 넘어가는 카드의 투명 페이드 확인.
- 드래그: 천천히 60px 왼쪽 → 다음 카드(love), 30px → 제자리, 빠른 플릭 30~48px → 다음 카드, 200px 끌기 → 한 장만, 오른쪽 100px → 이전 카드(newyear). 놓은 뒤 6019ms 만에 자동 재개.
- 옆 카드(궁합 sliver) 탭 → 애기 동자 앞으로 + 탭·막대(`translateX(256px)`)·CTA(`애기 동자에게 묻기`)·안내(`궁합 구성·가격 안내`) 동시 갱신. 가운데 카드 탭 → 상담 화면(`1 / 9 궁합 애기 동자`).
- 첫 방문 딜 애니메이션(`fanDeal`)·저전력 모드·360px 모두 정상. 콘솔 에러 0 · 페이지 에러 0 · 실패 요청 0 · `scrollWidth == innerWidth`(390/360).
- `assets/*.webp` 변경 없음.
- 캐시: styles v=31 · app v=37 (content v=24 그대로). `preview/` 동일.

### 4. 라이브 실측 (`http://sajuseodang.kr/`, 390×844, Playwright)
- `styles.css?v=31`·`app.js?v=37` 반영 확인. 홈 정지 상태(도화 낭자): 카드 5장 `[32~358]` 안에 모두 보이고(가운데 101~289, 안쪽 140~327 · 63~250, 바깥 184~358 · 32~206), `scrollWidth 390 == innerWidth 390`.
- 전환 중간 프레임(가상 시계 55/140/230/350ms): 월하 각시 중심 x `220→206→199→196`, 밀려나는 도화 낭자 `195→175→163→158`, 오른쪽 바깥 카드가 넘어가며 `opacity 0.5` 페이드 → 정착 후 탭 `인간관계`·금색 막대 `translateX(180px)`·CTA `월하 각시에게 묻기`·`인간관계·구설운 구성·가격 안내` 동시 일치.
- 실제 시간 탭 클릭 후 4.5s까지 그대로(정지), **6014ms** 만에 자동 재개. 저전력 모드(`reduce`): 중간 x `214→202→197→195`(300ms 보간 실제 동작) 후 탭·막대·CTA 정착.
- 콘솔 에러 0 · 페이지 에러 0 · 실패 요청 0 · 4xx/5xx 0. 스크린샷: `browser/saju-v261-live/` (`01-home-rest.png`, `02-mid-1~4.png`, `02-settled.png`, `03-reduce-mid.png` 등).

---

## v26 (2026-12-18) — 5번째 선생 「월하 각시」(인간관계·구설운) · 도화 낭자 톤 스왑 · 홈 5장 대칭 부채꼴

### 1. 새 종목 · 새 선생 — 인간관계·구설운 「월하 각시」 (`relation`)
- **컨셉**: 호롱불과 동경(거울)을 든 단아하고 상냥한 여인. 사람 사이의 말과 속내를 거울처럼 비춰 보는 분(인주 낙관 `人`).
- **말투**: 다정하고 차분한 존댓말(~이에요/~하세요/~답니다). 기존 네 명(산군 하오체 · 도화 반존대 · 동자 반말 · 청운 해요체)과 겹치지 않게 상냥하게 속사정을 헤아리는 어투.
- **일러스트**: `assets/wolgaksi-char.webp` (845×1184, 217KB→264KB) — 같은 한지·수묵담채 화풍. 남색 고운 한복, 비녀, 호롱불, 동경, 달빛 서당. `heroPos: 50% 38%`로 결과 카드에서도 얼굴과 호롱불이 잘리지 않게 맞췄습니다. 홈 5:7 부채꼴 카드·공유 카드(1080×1920, 480×672)는 5:7 원본 그대로 꽉 차게 들어갑니다.
- **흐름**: 채팅 질문에 맞춰 `지금 가장 마음 쓰이는 사람은?` 선택(직장·동료 / 친구·지인 / 가족·친척 / 연인·썸 / 새로 만날 사람)이 더해지고, 03장은 `비겁·관성·귀인` 기준의 관계 편으로 갈립니다. 이상 답변 가드(`guardQuestion`)는 기존 그대로.
- **12장 구성**(첫 4장 무료 + 05~12장 유료): 05 나를 살리는 사람 / 06 인덕의 그릇(인덕 지수 게이지) / 07 구설이 도는 달(열두 달 월운 + 사람 지수) / 08 피해야 할 유형 / 09 의외의 귀인(원국 귀인·오는 자리·오는 달) / 10 말을 거두는 법 / 11 10년 대운 / 12 마지막 한마디.
- **가격**: 다른 종목과 동일 — 첫 4장 무료, 05장 990원, 한 장 더 990원, 직답 1,990원(990원 차감 시 1,000원), 전체 4,900원(차감 시 3,910원). 05장 990원 스낵 = `나를 살리는 사람, 깎는 사람`.
- **LP·부적**: `#/relation` 랜딩(12장 목차·가격 안내) 자동 연결. 맞춤 부적은 식상·도화가 세면 `구설방지부`, 인성이 얇으면 `귀인협조부`를 고릅니다.
- 결과 첫 화면 v23 HTML 카드(`.rc-paper` 320×568.9, 9:16), 공유/저장 카드(1080×1920, `drawCard`) 모두 기존 그대로 동작합니다.

### 2. 도화 낭자(`love`) 톤 스왑 — 섹시·나른·매혹 (사용자 지시)
- **말투**: 도화 낭자의 인사·질문·반응·무료 4장·본편 05~10장·직답·총평·일일 한 줄·CTA(`PITCH`)를 **나른하고 은근히 도발적인 반존대**(“~잖아요 / ~거든요 / …”)로 새로 썼습니다. 결과 카드 판정·팩폭·별명·오늘의 복채도 같은 결로 교체.
- **일러스트**: `assets/dohwa-char.webp` 새로 제작 — **조선 어우동 스타일**(큰 검은 전모와 반투명 너울, 붉은빛·자주빛 비단 한복과 노리개·비녀, 복숭아꽃 붉은 부채, 곁눈질하는 고혹적인 표정). 한지·수묵담채 화풍과 845×1184 규격은 기존 네 명과 동일.

### 3. 홈 5장 대칭 부채꼴
- `FAN_KEYS = ['wealth','love','relation','match','newyear']`, `FAN_TAG.relation = '인간관계'`, CTA `월하 각시에게 묻기`.
- `fanSlot`을 5장 기준으로 일반화 — **가운데 슬롯 2가 활성**, 왼쪽 0·1 / 오른쪽 3·4가 정확히 대칭입니다. CSS 슬롯 값도 대칭으로 다시 계산(회전축 50% 115% 기준: 안쪽 ±9.2cqw·±8.5°, 바깥 ±17.4cqw·±17°). 가운데 카드만 1.05배, 좌우는 안쪽 .955 · 바깥 .90.
- 홈 탭 `.fan-tabs` 5열(산군 선생 · 도화 낭자 · 월하 각시 · 애기 동자 · 청운 도령), 활성 탭 금색 막대 이동·CTA 페이드·3.2초 자동 스와이프·620ms 전환·터치 후 6초 정지·저전력 모드 0.26s 이동 모두 5장 순환으로 그대로 동작.
- 390×844·360×640 실측: 카드 중심 좌우 대칭(195±35.9 / 195±67.9), 탭 5열 한 줄(overflow 0), 가로 넘침 0.

### 4. 검증 요약 (로컬 390×844)
- 5종목(재물·연애·인간관계·궁합·신년) 전환 → 첫 화면 카드 320×568.9(9:16)·넘침 0px, `undefined`·`NaN`·`[object`·`{{` 0건, 콘솔/페이지 에러 0, 실패 요청 0.
- 인간관계: 990원 결제 → 05장 열림·전체 3,910원·직답 1,000원·한 장 더 06장, 전체 열기 시 8장 + 직답 카드. 공유 카드 1080×1920 PNG 생성 확인.
- 레거시 `#/reunion`·`#/destiny`·`#/bujeok`·`#/daily`·`#/mine` 정상.
- 캐시: styles v=30 · content v=24 · app v=36. `preview/` 동일.

---

## v25.2 (2026-12-18) — 결과 카드 v23 HTML 복원 · 홈 부채꼴 전환 인터랙션(더 빠르게·자연스럽게)

### 1. 결과 첫 화면 카드 — v23 HTML 카드 그대로 복원
- v24에서 캔버스 이미지(1080×1920)로 바꿨던 결과지 맨 위 카드를 **v23의 HTML 카드(`.rc-paper`)**로 되돌렸네 — 한지 바탕, `四柱書堂` 인장, 초상, 판정 한 줄(`.rc-h` 24px 명조), 팩폭, 키워드 빗금, 이름·생년월일, 인주 낙관. 폰트 스택(`--serif`: Nanum Myeongjo…)과 CSS는 v23 그대로입니다.
- v24에서 좋아진 것은 유지: 폭 320px·**9:16 한 장**(320×568.9)으로 통째로 들어오고 잘리지 않습니다. `.rc-paper`를 flex 세로로 두고 그림(`.rc-art`)이 남는 높이를 채웁니다. 재물·연애·궁합·신년 네 종목 모두 넘침 0px 실측.
- 점수(`.rc-funline`)·자랑하기·카드 저장·아래로 읽어 보세요·**990원 `내고 한 장 더 보기`**(`#rc-next-990`), 990원 뒤 `한 장 더` CTA는 v24·v25 그대로 카드 아래 `.rc-under`에 있습니다.
- 공유/저장 카드(1080×1920, `drawCard`·`cardDataFor`·`cardFit`)는 v23(`95155a8`)과 **변경 없음**을 git diff로 확인했습니다 — 되살릴 것 없이 그대로 v23 디자인·폰트입니다. `drawCardPreview`의 `#res-card-preview`(결과 상단 이미지) 연결만 뗐습니다.

### 2. 홈 부채꼴 카드 자동 넘김 — 빠르게 + 자연스러운 인터랙션 (Muse 상의)
- muse.ai Muse와 상의(12-18 19:32)해 정한 수치를 반영했습니다.
- **간격**: 첫 넘김 0.9초 뒤(기존 1.4초 뒤 시작 → 5.9초에 첫 넘김), 그 뒤 **3.2초마다**(4.5초→3.2초). 손으로 넘기거나 탭을 누르면 **6초 정지**(9초→6초) 뒤 바로 다음 카드로. 부채꼴이 화면 밖으로 나가면 쉬고, 돌아오면 이어서 넘김.
- **전환**: 620ms `cubic-bezier(.22,1,.36,1)`(기존 0.28s·오버슈트 1.14 제거 — 종이가 미끄러져 멈추는 곡선), 회전축 `transform-origin: 50% 115%`(부채의 꼭짓지), 슬롯벌 40ms 시차, 활성 카드는 살짝 들렸다(`translateY -6px`·`scale 1.02`) 제자리로(`fanLift`), 비활성 카드는 `brightness(.82)`. 쉬는 자리는 v25와 같도록 `tx/ty`를 회전축 이동만큼 보정.
- **활성 탭 금색 막대**: 탭마다 따로 켜고 끄던 것을 막대 하나(`.fan-tab-ind`)가 옆 탭으로 이동(420ms, 같은 이징).
- **CTA 문구 교체**: `산군 선생께 묻기` 등 버튼·`구성·가격 안내` 링크가 뚝 바뀌지 않고 140ms 페이드아웃 → 200ms 페이드인.
- **저전력 모드(prefers-reduced-motion)**: 이 카드 넘김만은 260ms 짧은 이동으로 동작(회전 들림·시차 없음), 탭 막대 260ms 선형. 스크롤 등장(`.rv`)·카드 들림 등 다른 reduced-motion 존중은 그대로.
- **설명 문구 삭제**: `좌우로 넘기거나 잠시 기다리면 선생이 한 분씩 바뀝니다` 안내 문구(`.fan-ask`)를 걷어냈습니다(탭과 CTA 사이 여백만 20px).
- 캐시: styles v=29 · app v=35. `preview/` 동일.

---

## v25.1 (2026-12-18) — 홈 카드 자동 스와이프: 저전력 모드(prefers-reduced-motion)에서도 동작

- 아이폰 저전력 모드(Low Power Mode)에서는 Safari가 `prefers-reduced-motion: reduce`를 true로 보고해 홈카드 자동 스와이프가 아예 돌지 않던 문제를 고쳤습니다.
- `initFan()`의 `startAuto`·`pauseAuto` 게이트(`if (reduce) return`)를 제거 — 자동 스와이프는 1.4초 뒤 시작해 4.5초마다 항상 진행하고, 손대면 9초 멈췄다가 다시 돕니다. `reduce`일 때는 기존처럼 CSS가 전환만 끄고 카드는 즉시 바뀝니다(배열·탭 터치 시 150ms 누름 효과도 기존처럼 즉시 발화).
- 캐시: app v=34. `preview/` 동일.

---

## v25 (2026-12-18) — 990원 우선 가격 UX · 차감 표시 · 타이틀 질감 · 스크롤 등장 · 자동 스와이프

### 1. 990원이 모든 첫 유료 접점의 메인 CTA
- **가격 자체는 그대로**: 990원 한 장 / 직답 1,990원 / 전체 4,900원 / 맞춤 부적 1,990원 / 부적소 1,990·3,900원. 기존 차감 함수(`introPriceOf`·`creditOf`·`fullPriceOf`)도 그대로다.
- 결과 첫 화면 카드 아래(`#rc-next-990`), **02장 끝**, **04장 끝** — 세 곳 모두 990원 `내고 한 장 더 보기`가 금색 메인 버튼이다. 04장 끝에 있던 1,990원 직답 메인이 빠지고, 그 자리 아래에 `더 궁금하면 — 내 질문 1줄에 직답 1,990원`을 차분한 업셀 버튼(`.fn-upsell`)으로 내렸다.
- 잠금 안내(`unlockZone`): 아직 아무것도 안 샀으면 `한 장 990원 → 전체 4,900원 → 직답 1,990원`. 990원을 내면 `전체 4,900원 → 3,910원`(취소선 병기), `직답 1,990원 → 1,000원`(취소선)으로 이미 낸 돈을 뺀 금액이 보인다. `introPriceOf` 실제 계산(1,990−990=**1,000원**)에 맞춰 화면·FAQ·LP 문구를 맞췄다(v9 시절 입문가 1,900 기준 주석의 910은 v13에서 입문가가 1,990이 된 뒤에도 주석에만 남아 있던 숫자).
- **990원 한 장 더**: 낸 990원마다 다음 잠긴 장을 990원에 연다(`data-snack-more`, `c.open.extra[]`). 결과 카드 아래 메인 CTA·잠금 안내 행으로 이어진다(남은 전체가 990원보다 클 때까지). 연 장은 `introNo`·`lockGrid`·`paidZone`이 모두 합쳐 그리고, 직답 장(`c.open.introNo`)은 한 번 열면 뒤에 한 장 더를 사도 움직이지 않는다.
- 후기: 홈 CTA 아래 `첫 네 장 무료, 다음 한 장 990원`, LP 가격 카드 `한 장 990원 → 전체 4,900원`(990원 차감 시 3,910원 안내), 결제·제공 안내·FAQ의 금액 차감 문구 일괄 정리.
- 부적 1,990·3장 3,900은 부적소·결과지 맨 뒤 그대로(문구만 `풀이를 다 읽고 나서 보시는 기념품`으로 정리).

### 2. 메인 네 선생 카드 자동 스와이프
- 홈 `initFan`: 1.4초 뒤 시작해 **4.5초마다** 다음 선생으로 넘어간다(카드·탭·`산군 선생께 묻기` 버튼·'구성·가격 안내' 링크가 함께 바뀜). 카드를 터치·드래그하거나 탭을 누르면 9초 멈췄다가 다시 진행하고, `prefers-reduced-motion`이면 전환만 즉시 바뀐다(v25.1에서 저전력 모드에서도 자동 진행하도록 수정). 홈을 떠나면 타이머를 끈다.

### 3. 환불 안내는 푸터 최하단 작은 한 줄로
- 결과지 `noticeBlock`의 환불 문단, LP '결제·제공·환불 안내'의 청약철회 문단을 걷어냈다(LP 섹션명은 '결제·제공 안내').
- 모든 푸터 맨 아래에 `.foot-refund` 한 줄: `환불 안내 · 결제·열람 전에는 전액 환불, 열어 본 뒤에는 청약철회가 제한됩니다`(→ `refund.html` 링크). 약관·환불정책 링크는 그대로.

### 4. 타이틀 확대 + 한지·금니 질감
- 위계별로 키움: 홈 후킹 타이틀 19→23px, 섹션 제목 23→27px, 결과지 섹션 제목 20→22px, LP/부적소 대제목 29→32px, 장 제목 17→18.5px, '다른 이유' 제목 18→20px.
- `background-clip:text`로 금박 그라디언트(#FBF0D4→#EDD69E→#D0A65A→#A67E43) 위에 가는 빗질 결(repeating-linear-gradient)을 얹고, 글자 뒤 옅은 먹 그림자(drop-shadow)만 남겼다. 네온·글로우 없음. `@supports`로 미지원 브라우저는 기존 색 그대로.

### 5. 스크롤 등장 효과
- `initReveal`(IntersectionObserver): 화면에 들어오는 블록이 한 번만 16px 아래에서 올라오며 페이드 인(0.58s). 홈·LP·결과지·부적소·오늘의 한 줄·내 사주·공유·초대 공통, `prefers-reduced-motion`이면 즉시 표시. 스크롤할 때 JS 계산 없이 CSS 전환만 쓴다.
- 캐시: styles v=28 · app v=33. `preview/` 동일.

---

## v24 (2026-12-18) — 결과지 카드 한 장 · 990원 유도 복원 · 부적 잠금(블러) 복원 · 썸네일 비율

- **결과 첫 화면 카드 = 저장 카드 한 장**: `drawCard`(1080×1920)로 그린 공유 카드와 완전히 같은 이미지를 결과지 맨 위 `#res-card-preview`에도 그대로 보여 줍니다. `.rc-sheet`가 9:16(폭 320px, 320×569) 비율을 지키며 통째로 보입니다. 점수·버튼·가격은 카드 아래 `.rc-under`.
- **990원 유도 복원**: 첫 화면 카드 바로 아래에 `990원 내고 한 장 더 보기`(`.rc-next-btn`, `data-snack`)를 메인 CTA로 두고, 잠금 안내(`unlockZone`)에서도 아직 아무것도 안 산 상태에는 990원 한 장이 맨 위 금색 메인(990 → 전체 4,900 → 직답 1,990)입니다. 가격 구조(990/1,990/4,900·부적 1,990/3,900)는 그대로.
- **부적 잠금 복원**: 결과지 맞춤 부적·부적소 상세는 잠김 상태에서 `filter:blur(16px)`(확대 없음, 9:16 원본 그대로) + 가운데 자물쇠 `잠금됨 / 1,990원 결제 시 열림` + 우하단 `封` 도장. 부적소 목록 카드는 `blur(7px)` + 작은 자물쇠 + `封`. 열리면(`is-open`) 블러·자물쇠·도장 모두 사라집니다. 잠긴 부적 이미지에는 `user-select:none`, `-webkit-user-drag:none`, `pointer-events:none`, `contextmenu` 차단을 가볍게 걸었습니다(열린 부적·카드 저장은 그대로).
- **썸네일 비율**: 홈 '서당 구경하기' 부적소 배너의 겹친 부적 세 장을 44×78(9:16) `object-fit:contain`으로 바꾸고 박스를 98×88로 넓혀 잘림을 없앴습니다(360px 이하 39×69). 고민 3장 묶음 썸네일도 27×48(9:16)로 맞췄습니다.
- 캐시: styles v=27 · app v=32. `preview/` 동일.

## v23 (2026-12-18) — 한지 카드 · 서당 편집 개편 (부적 9:16 · 가독성 · AI 티 제거)

- **부적 비율**: 결과지 맞춤 부적·부적소 목록·상세 모두 9:16 원본(720×1280) 그대로 `object-fit:contain`. 잠김 상태에서 쓰던 `transform:scale(1.1)`·`blur`·가운데 잠금 칩을 걷어내 잘림·흐림을 없앴습니다. 잠김 표시는 그림 우하단 인주 도장 `封` 하나.
- **결과지 가독성**: 무료 장 제목 23px/본문 15.5px(행간 1.9), `pf-list` 15.5px, 핵심 인용 17px, 잠금 목록은 번호 없이 제목·한 줄 설명만. 장 번호는 `첫째 장…`로 바꾸고 '열림' 배지 제거. `evBadge`(일주·용신·비어 있는 기운 등 한자/수치 메타 캡션)는 결과지에서 출력하지 않습니다.
- **실물 사주 카드**: 결과 첫 화면 카드를 한지(#EFE6D0)·먹(#211D16)·인주(#B33A2B) 낙관의 이중 테두리 카드로 다시 지었습니다. 카드 안에는 사주서당·선생, 초상, 판정 한 줄, 팩폭 한 줄, 키워드 셋(빗금), 이름·생년월일·낙관만. 재미 지수·저장/자랑 버튼·아래로 읽기 링크는 카드 밖으로 뺐습니다.
- **공유 카드(1080×1920)·오늘의 한 줄 카드**: `drawCard`를 한지 바탕 + 금박 이중 테두리 + 초상 한 폭 + 판정 + 팩폭 + 키워드 + 총평 + 이름·낙관으로 다시 그렸습니다(글자 수에 맞춰 자동 축소, 글꼴은 Nanum Myeongjo·Gowun Batang). 공유 미리보기도 상자 대신 한 장의 카드로 놓입니다.
- **AI 티 제거**: 홈 '사주서당이 다른 이유' 01~04 번호 제거(구분선 목록), 버튼·배지의 '→' 제거, 가운데점 메타 나열 정리, 같은 라운드 카드 반복을 없앰(장 카드는 라운드·박스 대신 편집 지면, 숙박 목록 등은 얇은 괘선), 번호 원형 칩(`kw-row`)을 빗금 글씨로, 부적소 영문·한자 eyebrow를 제거.
- 캐시: styles v=26 · content v=23 · app v=31. `preview/` 동일.

## v22 (2026-12-18) — 입력 UX 개선 · 이상 답변 대응 · 심플 푸터

### 1. 연애운 · 궁합 — 상대 없음 분기
- **연애운(도화 낭자)**: 상대 생년월일보다 '지금 마음은 어느 자리에 있어요?'를 먼저 묻습니다. 선택지 6개 — 솔로/짝사랑/썸/만나는 중 1년 미만/1년 이상/재회한 사이.
  - **솔로(0)**: 상대 생년월일·시각 단계를 자동으로 건너뛰고 반응 문구(`reactSolo`)와 솔로용 질문 칩(`qChipsSolo`)으로 내 사주만 풀어요. 결과는 상대 원국 없는 `noPartner` 분기.
  - **짝사랑(1)**: 건너뛰기 버튼을 '상대 생일은 몰라요, 내 사주만 봐 주세요'로 바꾸고 질문 칩을 `qChipsCrush`로.
  - `situLine`·`qaCore`도 6개 상태·솔로 전용 답으로 갱신.
- **궁합(애기 동자)**: 상대가 아예 없으면 '상대가 없어요 · 도화 낭자에게 연애운 묻기' 버튼으로 연애운 퍼널로 넘깁니다(이미 넣은 이름·생년월일·시간은 유지한 채 남은 단계만 다시 물음). 생일만 모르는 경우는 '생일은 모르지만 상대가 있어요 · 내 사주만으로 보기'로 구분. 상황 선택지 = 썸·짝사랑 / 만나는 중 1년 미만 / 1년 이상 / 결혼한 사이.

### 2. 재물운 · 신년운세 — 두 개까지 고르는 상황 선택
- `situ.multi = 2`: 토글 칩 + [다음] 버튼, 0개면 비활성, 두 개를 고르면 나머지는 흐리게. 먼저 고른 것 = '주된 것', 두 번째 = '함께'. (솔로처럼 건너뛰는 단계는 진행 표시에서도 빠짐)
- 재물운 6개: 월급·고정 수입 / 부업·N잡 / 사업·자영업 / 투자·재테크 / 빚·대출 상환 / 고정 소득 없음 ('한 번 크게 잃음'은 질문 예시 칩 '잃은 돈, 돌아와요?'로 이동).
- 신년운세 7개: 일·커리어 / 돈·재물 / 연애·결혼 / 이사·이직 / 건강 / 공부·시험 / 인간관계.
- 05장 앞에 고른 상황을 반영한 `situLine`을 넣어 선택이 결과 문장에 실제로 쓰이게 했습니다.

### 3. 이상한 답변 대응 (`HYContent.guardQuestion` · `guardName`)
- **차단(block) + 입력창 유지**: 개인정보(전화·이메일·계좌·주민번호·URL), 혐오·성적 표현 → 인라인 안내 후 다시 작성.
- **가림(mask) 후 통과**: 가벼운 욕설은 ○○로 바꿔 통과(진짜 고민인 경우가 많아 차단하지 않음).
- **대체(fallback)**: 프롬프트 인젝션·무의미 입력(자음 나열, 반복, 기호만, 자판 연타) → '질문 없이 보기'로 대체하고 확인 화면에 안내 + 질문 행에서 [다시 적기]. 단 '돈?' 같은 짧은 키워드 질문은 통과.
- 결과 카드·공유 이미지에는 통과한(정리된) 질문만 표시. 이름 입력칸에도 같은 필터.
- `ai.js` payload와 Supabase 프롬프트도 가드를 거친 질문만 받도록 이중 방어, 실패 시 로컬 엔진 폴백(기존 구조 유지).

### 4. 심플 푸터 + 정식 사업자 정보(유엑트)
- `footHtml`을 최소 정보 3줄 + 약관 링크 1줄 + 카피라이트 1줄로 축소: 유엑트 · 대표 박동화 · 사업자등록번호 731-05-03601 / 주소 / 문의 이메일·호스팅 GitHub, Inc.·통신판매업 신고 진행 중.
- 링크: 이용약관 · 개인정보처리방침 · 환불정책 · 상품 안내 · 사업자정보확인(공정위).
- 장황한 고지문(절입 보정·미성년자·AI 고지)은 결제 고지블록(`noticeBlock`)과 약관 페이지에 그대로 두고 푸터에서는 뺐습니다.
- terms/privacy/refund: 시행일 2026-12-18, 고객센터=이메일, 개인정보 보호책임자=박동화, 호스팅 제공자=GitHub, Inc.로 최신화.
- 캐시 갱신: styles v=24 · content v=20 · ai v=14 · app v=25. `preview/` 동일 반영.

---

## v14 (2026-12-17) — 결과지 심플·재미 개편 · 호칭·홈 정리 (부적 8종 위에서)

### 1. 캐릭터 호칭 (`content.js` `EXPERTS[].name`)
- **산군 선생**(재물운) · **도화 낭자**(연애운) · **애기 동자**(궁합) · **청운 도령**(신년운세). 홈 부채꼴·탭·2×2 카드·LP·결과 카드·잠금 섹션·'다른 선생님은 뭐라 할까?'까지 한 이름으로 통일했습니다(`도화 선생`·`동자 선생`·`청운 선생` 표기 제거). 연지 선생(재회)·월하 선생(인연)은 그대로입니다.

### 2. 홈 (`renderHome`·`fanHtml`·`productCard`)
- 부채꼴 카드에서 가격 태그(`한 장 990원`)를 뺐습니다 — 종목·호칭만 남깁니다.
- CTA가 선택한 카드에 붙습니다: `산군 선생께 묻기` / `도화 낭자에게 묻기` / `애기 동자에게 묻기` / `청운 도령에게 묻기` (`FAN_BTN`, 스와이프·탭 선택 시 `data-start`까지 함께 바뀜).
- 버튼 아래 보조 문구는 한 줄만: `생년월일만 넣으면 바로 열려요 · 한 장 990원부터`. 카드별 가격표·`직답/전체` 안내 줄·하단 가격 블록은 삭제.
- `무엇이 궁금하십니까`는 **2×2 그리드**로 바꾸고 초상을 **3:4 세로**(`aspect-ratio:3/4`, `object-position:center 15%`)로 키워 얼굴~상반신이 잘리지 않게 했습니다. 카드 하단은 호칭 · 종목 칩 · 한 줄 소개 · `…에게 묻기 →`만.

### 3. 하단 탭바 제거 (`index.html`)
- `홈 · 오늘의 한 줄 · 내 사주` 고정 탭바를 없앴습니다. 상단 우측 `내 사주` 칩과 홈 상단 `오늘의 한 줄` 띠로만 이동합니다(각 화면에 뒤로 버튼 유지). `.view` 아래 여백도 탭바 높이만큼 줄였습니다.

### 4. 결과 첫 화면 — 돈·결제 없음 (`resultCard`)
- 카드 구성: **세로 초상(4:5 → 1:1 크롭, 이름·생년월일 초상 위 오버레이) → 직관 판정 h1 → 선생 팩폭 한 마디 → 재미 지수 + 별명 칩 3 → 자랑하기·카드 저장 → 아래로 읽어 보세요 ↓**.
- 카드에서 결제 버튼(`cardCta`)·차감 안내·오늘의 복채 줄을 모두 뺐습니다. 390×844 첫 화면에 이 구성이 전부 들어오고, 카드 안에 `원`·`결제` 문구는 0건입니다(검증).
- **하단 고정 결제 바는 없앴습니다**(`resultDock` 제거). 결제는 무료장 중간에만 나옵니다: 02장 끝 `990원`, 04장 끝 `1,990원 직답`, 하단 잠금 섹션 `4,900원(먼저 낸 돈 전액 차감)`·`직답 1,990원`·`한 장 990원`.

### 5. 무료 01~04장 재작성 (`PF`·`PFKEY`·`chFree1~4`)
- 3줄 요약 상자 + 교과서 4문단 + 근거 5개 → **선생 목소리 한 줄 + 팩폭 3줄 + 핵심 한 줄 + 근거 2개**. 장당 944/1040/1267/1080px → **약 490/570/540/660px**.
- 재미 요소 유지: 02장 재미 지수 바, 03장 숫자 칩(궁합·끌림·부딪힘 / 비겁·재성 / 관성·재성), 04장 지금·다음 판·고점·저점 칩, 04장 끝 클리프행어.
- 말투 분기: 산군 하오체 · 도화/청운 해요체 · 동자 반말 · 연지/월하 하십시오체. 03장은 `partner`·`partnerMatch`·`partnerFormal`·`noPartner`·`noPartnerFormal`.

### 6. 물상 비유 전수 교체
- `ILGAN_PLAIN` 10종 제목을 행동 묘사로(`산처럼 말없이 버티는 사람` → `혼자 다 짊어지다 닫아 버리는 사람` 등), `CARD_HOOKS`의 `큰 나무는 크게 벌고…`·`흐르는 물처럼 오가네`, `INNER_SHORT`·`ILGAN.shadow`의 `칼처럼`·`물처럼` 교체.
- 카드·공유 별명 첫 칩은 `ILGAN_NICK`, 원국 한 줄의 `일간 · 큰 나무`도 생활 별명으로. 월하 선생 첫 마디의 `…처럼 무게 있는 사람` 문장도 교체.

### 7. 결제 버튼 정리 (`freeNextCta`·`paidZone`·`unlockZone`)
- 무료 장 결제 버튼은 02장 끝(990원)·04장 끝(1,990원 직답) 두 곳만.
- 하단의 `snackCard`·`introCard`·`upsellCard`·`count-row`·`trust-row`·장부·봉인 카드·유형 그리드·시기 캘린더·얼굴 카드·가격 비교 막대를 **`unlockZone` 한 섹션**(가격 3줄 + 사실 칩 + 잠긴 장 목록)으로 통합했습니다. 결제·차감 계산 로직은 그대로입니다.
- 부적 8종 섹션과 `다른 선생님은 뭐라 할까?` 3인 카드는 유지했습니다(부적 이미지는 별도 작업에서 교체 예정).

### 8. 검증 (Playwright · 390×844 / 360×640)
- 6상품(재물·연애·궁합·신년·재회·인연): 콘솔 에러 0, `undefined`·`NaN`·`[object` 0, 가로 넘침 0, 첫 화면 카드 내 `원`·`결제` 0건, 탭바 없음.
- 390×844 첫 화면에서 `아래로 읽어 보세요`까지 화면 안(카드 하단 795~818px / 844).
- 전체 스크롤: 재물 12,446 → **6,933px**, 연애 13,052 → 6,974, 궁합 12,933 → 6,829, 신년 12,488 → 6,869.
- 결제 상태 전환(990 → 1,990 → 4,900) 렌더 확인: 스낵 1장 · 입문 2장 · 전체 8장, 에러 0.
- 캐시 갱신: `styles.css?v=17` · `content.js?v=17` · `app.js?v=17`.
- 스크린샷: `deliverables/사주서당-v13-심플개편-2026-12-17/`

---

## v12 프리뷰 (2026-12-17) — 결과 첫 화면 카드 · 심플 · 쉬운 풀이

**프리뷰 폴더입니다. 라이브(`work/chiishop-kr-live/saju/`)는 건드리지 않았습니다.**

### 1. 결과 첫 화면 = 한 장의 결과 카드 (`app.js` `resultCard`·`cardCta`, `styles.css` `.res-card`)
- 다섯 선생 모두 인물 일러스트(`yeonji-hero`·`wolha-char`·`seobang-char`·`cheongdam-char`·`sammyeong-char`) + 이름·생년월일·시 + 선생 한 줄 소개 + 핵심 한 줄(`ILGAN_PLAIN`) + 오행 한 줄 + 키워드 3개 + 결제 CTA 2개 + `먼저 무료 01~04장부터 읽기 ↓` 앵커를 카드 한 장에 넣었습니다.
- 카드 우상단 도장은 `書`(사주서당)입니다.
- CTA는 기존 버튼·함수에 그대로 붙습니다: `data-intro`(1,900원 입문 → `unlockIntro`), `data-snack`(990원 스낵 → `unlockSnack`), `data-unlock`(차감 업셀), `data-rc-jump`(열린 풀이로 이동). **가격·차감 계산은 한 글자도 바꾸지 않았습니다.**
- 사주 원국 표·오행 막대는 `내 사주 원국 자세히 보기` (`<details>`)로 접었습니다.
- 상단 미니 공유 버튼은 하단 공유 영역으로 합쳤습니다(`expertHero`·`char-line`·`mini-share`·`kw-top` 상단 렌더 제거).

### 2. 심플 · 쉬운 말
- 무료 01~04장: 장 제목을 일상어로, 본문 재작성(짧은 문장, 어려운 용어는 괄호 풀이), 긴 설명은 `더 읽기`로 접기.
- 무료 장 앞 `어려운 말, 한 번만 풀어 둡니다` 사전(`EASY_WORDS`) 추가.
- `ILGAN`·`STRUCT_SAY`의 `결` 표현을 `성향`으로 바꾸고, 선생 `first()` 첫 마디를 짧게 바꿨습니다.
- 차트 캐셐(`四柱 八字`·`五行`)을 일상어로 바꿨습니다(`태어난 연·월·일·시`, `나무·불·흙·쇠·물`).

### 3. 검증 (Playwright · 390×844 / 360×640)
- 5상품 카드 렌더·CTA·키워드·가로 넘침 0 — 80건 통과
- 가격·차감 경로(1,900 → 910 → 22,900) 그대로
- 문장 하네스(본편 전체 열기): `undefined`·`NaN`·`[object`·`{{` **0건**, 콘솔 에러 0건
- 상품 디테일: `deliverables/사주서당-개편시안-2026-12-17/개편요약.md`

---

## v10 프리뷰 (2026-12-17) — 카톡형 대화 · 상대 생시

**이 폴더는 프리뷰입니다. 라이브(`work/chiishop-kr-live/saju/`)는 건드리지 않았습니다.** 최종 컨펌(동그리모 님) 뒤에 라이브로 옮깁니다.

### 1. 카톡형 순차 말풍선 (`app.js` 8. 채팅형 입력 퍼널)
- 묻는 말풍선을 한 번에 그리지 않고 **하나씩** 올립니다. 말풍선 전에 `입력 중…` 점이 먼저 뜹니다.
- 간격은 말풍선 길이에 따라 **0.6~1.1초**(실측 780~1,114ms). 짧은 맞장구는 약 0.5초 만에 붙습니다.
- 지나온 문답(내 답 칩 + 그 선생의 말풍선)은 이미 한 대화라 **즉시** 그립니다. 새로 묻는 것만 연출합니다.
- 답을 보내면 짧은 맞장구 한 줄이 이어집니다 — `content.js`의 `EXPERTS[].react`(이름·상대 생년월일·상대 생시 3~4곳).
- 대화가 적으면 입력칸 위에 붙고(`.chat-fill`), 많아지면 안에서 스크롤되며 매번 맨 아래로 따라갑니다.
- **대화록을 두드리면 남은 말풍선이 한 번에 나옵니다**(버튼·입력은 그대로 동작).
- `prefers-reduced-motion: reduce`에서는 연출 없이 바로 표시합니다.
- 화면을 떠나면 예약된 타이머를 모두 끊습니다(`chatStop`) — 겹쳐 도는 일 없음.

### 2. 상대 생시(出生時) 입력 (`app.js`, `content.js`)
- 상대 생년월일을 받은 뒤 **12시진 + '모름' 13버튼**으로 한 번 더 묻습니다(내 생시와 같은 `.hour-grid` 재사용).
- 저장은 `STATE.partner.hour / hourSet`. `buildContext()`가 `E.makeSaju({... hour: pHourValue()})`로 **상대 시주를 실제로 세웁니다.**
- 배선된 곳: 궁합 합·충(`HYPro.compat`), 시기 창(`HYPro.windows`), 결과지 '두 사람' 카드, 결과 시드.
  - 같은 상대(1995.02.14)에서 시진만 바꾸면 궁합 점수 51 → 46(진시) → 48(해시)로 달라집니다.
- 결과지 '두 사람' 카드 아래 한 줄로 표기: `상대 · 1995.02.14 · 진시 (07:30~09:29) · 시주 壬辰까지 넣어 겹쳤습니다.`
- 확인 단계 요약·수정 칩에도 `상대 시간` 행이 따로 섭니다.
- **상대를 건너뛰거나 시간을 모르면 v9.2와 똑같이 계산합니다**(시주 없이 6자). 데이터 분기 규칙 유지 — 상대 없는 판본의 '상대'·'두 사람' 언급 수가 라이브 v9.2와 완전히 같음을 확인했습니다.
- 상대 상품(재회·연애·궁합)의 단계 수는 **9단계로 고정**입니다. 건너뛰어도 중간에 단계 수가 튀지 않고, 뒤로가기는 건너뛴 상대 생시 단계를 지나 바로 앞 단계로 갑니다.

### 3. 손대지 않은 것
- `styles.css`의 색·폰트·일러스트, `assets/` 그대로. **`CONFIG.PRICING`과 상품 구성은 한 글자도 바꾸지 않았습니다.**
- 결제·봉인·페이월·공유·부적·초대 링크 로직은 v9.2 그대로입니다.

### 4. 검증 (Playwright, 390×844 / 360×640)
- 5개 상품 × 상대 유무 3종(생시 입력 / 시간 모름 / 건너뛰기) = 22 케이스 전부 통과
- 콘솔 에러 0 · 가로 넘침 0 · 결과지 '두 사람' 카드/상대 생시 문장 정상
- 뒤로가기·수정 칩·단계 수 고정: `back_test.py` 8/8 통과(모션 켬·끔 양쪽)
- 스크린샷·JSON 리포트: `downloads/saju-v10-check/`

### 5. 남은 것 / 의견
- 라이브 반영은 **동그리모 님 컨펌 후**. 이 폴더 그대로 `work/chiishop-kr-live/saju/`에 덮고 `?v=10`으로 캐시만 넘기면 됩니다.
- 새로 쓴 대사는 **상대 생시 질문 5줄 + 짧은 맞장구 20줄**뿐입니다(다섯 선생 말투 유지). 해석 문장은 늘리지 않았습니다.
- 상대 생시를 넣으면 궁합 점수·월운이 실제로 조금씩 달라집니다. v9.2로 이미 결제·저장한 결과지는 다시 계산되지 않습니다(로컬 저장분은 그대로).

---

(2026-12-16 v9.0: **쉬운 일상 번역 · 참여형 바이럴 공유 · 990원 스낵 과금 · 게이지·온도계·부적 뽑기** — 무료 01~04장 전면 일상어 리라이팅(장마다 3줄 요약 + 근거 배지 분리), 본편 전 장에 3줄 요약·근거 배지·비주얼 주입, 재회 확률 게이지·감정 온도계·12개월 막대, 무료 4장 끝 수호 부적 뒤집기(용신 오행)와 부적 카드 저장·공유, 결과 요약 카드(키워드 3개) PNG + Web Share API, `?invite=` 친구 초대 궁합 플로우(이름·생년월일 없는 유형 링크), `CONFIG.PRICING.snack 990`과 입문·본편 전액 차감 업셀)
(2026-12-16 v8.1: v8.0 교차검수 반영 — 무료 04장 `판입니다입니다`·신년 십성 중복·한자/한글 조사 전수 수정, 04장 후킹 자기참조·스포일러 제거, 재회 07장·신년 12장 시기표 정렬, 문곡귀인 조견표·戌월 조후·입력 UI 합니다체 통일)
(2026-12-16 v8.0: **정통 명리 전문가 1인 톤 · 상품(파트)별 전담 선생 전면 개편** — 3인 캐릭터 선택 제거, 다섯 분야 전담 선생(연지·월하·태을·청담·삼명), 12운성·신살·물상·조후 계산 추가, 무료 01~04장 3배 심층 서사, 유료 05~12장 전면 리라이팅, AI 프롬프트 정통 전문가 톤 교체)
(2026-12-16 v7.3: 전상품 말투·마지막 한마디 최종 마감 — 서방 01장 ig.need 3종·유료 05~12장 반말/2인칭 전수 제거, 마지막 한마디 상품별 분기, 03장 받는 관계(iget) 2문단 중복 해소)
(2026-12-16 v7.2: 문체 다듬기 — 서방(존댓말) 03장 '네 일주는/네 일간은/네 원국' 반말 노출 분기 수정, 03장 1·2문단 반복 문장 정리, 연지 로딩 캡션 완화)
(2026-12-16 v7.1: 문장 핫픽스 — 합·충 undefined 제거, REL_SENT 명사형 어미, '시간 모름' 중복 제거, 오행 조사 판별, 로딩 문구/대운 라벨 정리)
(2026-12-16 v7.0: 60갑자 일주론·십성/용신·실제 합충·세운/월운 정밀 엔진 + 유료 본편 실시간 AI 연동 구조)

```
saju/
  index.html      화면 셸 (홈 / 상품 LP / 입력 / 연출 / 결과 / 오늘의 한 줄 / 내 사주 / 공유)
  styles.css      디자인 토큰 + 레이아웃 (한지 먹색 · 금박 #B8924A · 인주 #A9352B, 390 기준 / 360~430 대응)
                  · v8: .expert-card / .expert-hero / .cl-mark / .hook-line 추가
  engine.js       만세력 엔진 — 음력 테이블 · 사주 계산 · 십성 · 신살/귀인 · 대운 · 인생흐름
  pro.js          정밀 분석 엔진 — 60갑자 일주론 · 오행 세력 · 십성 분포 · 신강신약 · 용신/기신 · 격국
                  · 구조(무관/관살혼잡/식상발달…) · 천간합/육합/삼합/방합/충/원진/형/해/파
                  · v8: 12운성(十二運星) · 신살 확장(공망·귀문관살·괴강·백호·천라지망·문곡귀인)
                  · v8: 물상(物象) · 조후(한난조습) · 지지 본기 십성
                  · 2026·2027 세운 및 12개월 월운 · 시기 창(g1·g2·g3·bad)
  content.js      문장 — 일간 성격 · 다섯 전담 선생(EXPERTS) · 상품 5종 · 무료 01~04장 · 본편 05~12/10장
  ai.js           유료 본편 실시간 AI 풀이 클라이언트 (프록시 미설정·실패 시 조용히 로컬 폴백)
  app.js          가격 설정(CONFIG.PRICING) · 라우터 · 퍼널 · 결과지 · 봉인/페이월 · 공유 카드
  assets/         수묵담채 일러스트 (webp, 총 ~760KB — 원본 PNG는 저장소에 두지 않는다)
  supabase/functions/saju-ai-reading/index.ts   AI 프록시 (OpenAI/Gemini, 파트별 전문가 프롬프트)
  AI_SETUP.md     AI 연동·배포·원가 가이드
```

## 실행

```bash
cd saju && python3 -m http.server 8080
# http://localhost:8080
```

## 가격 바꾸는 곳

`app.js` 맨 위 `CONFIG.PRICING` **한 곳만** 고치면 홈 상품 카드·LP 가격 카드·페이월 단가·장당 단가·앵커 막대가 전부 따라 바뀝니다. (v8.0에서 가격·상품 구성은 변경하지 않았습니다)

```js
var CONFIG = {
  PRICING: {
    freeChapters: 4,
    intro: { price: 1900 },          // 05장 한 장 + 내 질문 1줄 직답. 본편 값에서 자동 차감
    snack: { price: 990 },           // v9: 가장 궁금한 한 장. 입문·본편 결제 시 전액 차감
    products: {
      reunion: { price: 29800, chapters: 12 },
      destiny: { price: 24800, chapters: 10 },
      love:    { price: 24800, chapters: 10 },
      newyear: { price: 19800, chapters: 12 },
      match:   { price: 19800, chapters: 10 }
    }
  },
  ANCHORS: [ … ]   // 오프라인 상담 시중가 — 막대 길이 계산에만 사용
};
```

## 흐름 (v8.0)

1. **홈 6블록** — 띠배너(→오늘의 한 줄) · 히어로 · **다섯 분야 다섯 선생** · 상품 3+2 · 왜 우리인가 · 가격/FAQ. 하단 고정탭(홈/오늘의 한 줄/내 사주).
2. **상품 LP** — `#/reunion` `#/destiny` `#/love` `#/newyear` `#/match`. 질문형 H1 · 3칩(무료/유료 섞임) · 가격(장당 단가 · 1,900원 입문) · **담당 선생 프로필** · 목차(공통 무료 01~04 · 본편 05~N 封).
3. **입력(채팅형)** — **캐릭터 선택 없음. 상품을 고르면 그 분야 전담 선생이 처음부터 끝까지 맡는다.** 이름 → 성별 2택 → 생년월일 6자리 한 칸(+양/음력) → 시진 13버튼 → (재회·연애·궁합) 상대 6자리 또는 건너뛰기 → 질문 1줄+자동완성 칩 → 상황 1택 → 요약 확인(칩 탭 수정) → 무료 1~4장.
   - 예전 버전의 `data-char`·localStorage 캐릭터 값이 남아 있어도 무시하고 해당 상품의 전담 선생으로 렌더한다(에러 없음).
4. **만세력 연출(v56 「필순」)** — 한지 두루마리 위에서 붓이 실제 사주 여덟 글자(천간·지지)를 획순대로 쓰고, 기둥이 끝날 때마다 아래 4단계 문구가 하나씩 켜지며, 원국이 완성되면 담당 선생의 첫 대사가 나옵니다(약 3.2초). WebGL 불가 기기는 텍스트 카드 폴백.
5. **결과지** — 상단 **전담 선생 프로필** + 원국 8자(십성) + 오행 + **무료 01~04장** → **봉인 8종 + 1,900원 입문 CTA** → 입문을 열면 **05장 + 내 질문 1줄 직답**(근거에 실제 월운 간지·일지 운성 표기)이 열리고, 그 위에 **차감 업셀**(정가 − 1,900원) 배너 → 나머지 06~N장 → 결과 카드 PNG(1080×1920) + 공유 링크.

### 무료 01~04장 (v8.0 심층 서사)

| 장 | 제목 | 내용 |
|---|---|---|
| 01 | 타고난 기질과 물상 | 일간 물상(일간×월지 계절) · 일주 60갑자 카드 · 일지 십성·12운성 · 시주 유무 · 겉과 속 · 반복되는 연애 패턴 |
| 02 | 숨은 살과 결핍 | 가면 점수(겉/속/간극) · 원국 네 기둥의 12운성 · 실제 신살(도화·화개·역마·장성·공망·귀문·괴강·백호·홍염·양인·천라지망) · 오행 과부족 · 십성 분포 · 격국·용신·조후·구조·귀인 |
| 03 | 기운의 축 | 상대 원국이 있으면 두 원국의 합·충·원진·형·해·파 전수 대조와 주도권, 없으면 내 원국이 부르는 인연의 결·관성/재성·일지 운성 |
| 04 | 지금이 꺾이는 자리 | 20~80세 대운 곡선 · 지금/다음 대운 · 2026 丙午·2027 丁未 세운의 십성과 합충 · 문이 열리는 달/흔들리는 달 |

### 유료 본편 (상품별 전담 선생)

| 상품 | 담당 | 05~N장 |
|---|---|---|
| 재회운 | **연지 선생** (이별·재회) | 다가가는 순서 · 지금 그 사람의 속마음 · 재회 골든타임 · 다시 흔들리는 지점 · 붙잡으면 안 되는 신호 · 보낼 첫 문장 · 10년 대운 · 마지막 한마디 |
| 인연운 | **월하 선생** (인연·혼인) | 인연이 오는 시기(12개월) · 그 사람의 특징 · 피해야 할 인연 · 오래 갈 인연인지 · 결혼으로 가는 조건 · 마지막 한마디 |
| 연애·속마음 | **청담 선생** (연애·속마음) | 숨기는 본심 · 오행 궁합과 지금 온도 · 관계가 뒤집히는 전환점 · 끝까지 갈 수 있나 · 관계를 바꾸는 한마디 · 마지막 한마디 |
| 2027 신년운세 | **태을 선생** (대운·세운) | 2027 정미년 오는 판 · 1~2월 · 3~4월 · 5~6월 · 7~8월 · 9~10월 · 11~12월 · 돈·사람·조심할 달 |
| 두 사람 궁합 | **삼명 선생** (궁합·합충) | 부딪히는 지점 · 오행 궁합 · 말하지 않는 것 · 생활 궁합 · 결혼으로 갈 수 있나 · 마지막 한마디 |

## 지키는 규칙 (개편에서 고정한 것)

- **말투는 다섯 선생 전원 정중한 존댓말 하나**: `~하는 형국입니다 / ~로 읽힙니다 / ~하십시오`. 반말·해체·2인칭(`너/네가/자네/당신`)을 쓰지 않는다. 호칭은 `본인` 또는 이름. (자동 점검 대상)
- **상대 원국 미입력 시 데이터 단위로 분기**: 확률·해석 라벨은 `내 사주 기준`, 상대 원국을 전제한 문장은 렌더하지 않습니다. 유료 챕터도 상대 없는 판본으로 갈립니다.
- **가짜 수치·후기 금지**: 이용자 수·조회수·후기는 `CONFIG.LIVE`의 실제 값만 표시하고, 0이면 “아직 후기가 없습니다”로 정직하게 표시합니다.
- **개인정보**: 공유 링크(`#share=`)에는 이름·생년월일·출생시각을 넣지 않고 일간·가면 점수·오늘의 한 줄·요약 카피만 담습니다. 보관함(localStorage)도 이름·일간·요약만 저장합니다.
- **고지**: 페이월 하단에 AI 해석 고지 · 사업자 정보 · 환불·청약철회 제한 · `/terms` `/privacy` · 만 19세 안내 · 절입 시각 미보정 1줄.
- **결제**: PG 미연동 상태이므로 “샘플로 1,900원 입문 먼저 열기” · “샘플로 나머지 전부 열기”로 두고, 결제 연동 준비 중임을 화면에 명시합니다.
- **시기 표기**: 세 시기 창(g1·g2·g3)은 점수 순위가 아니라 **날짜 순으로 정렬**해 보여 주고, 순위 라벨(가장 크게 열리는 문 / 두 번째로 센 문 / 방향이 갈리는 달)을 붙인다.

## 만세력 계산 (실제로 계산합니다)

| 항목 | 방식 | 검증 |
|---|---|---|
| 년주 | 입춘(2/4) 기준 60갑자 | 한국천문연구원 만세력 라이브러리와 40건 대조, 입춘 근처 2건만 차이 |
| 월주 | 절기(節) 12절 기준 + 오호둔 | 표준 사주 방식 |
| 일주 | 율리우스일 + 49 오프셋 → 60갑자 | 60건 무작위 대조 **일치율 100%** |
| 시주 | 오서둔(일간별 시간 두법) | 12시진. ‘시간 모름’이면 시주 없이 6자로 읽음 |
| 음력→양력 | 1930~2040 음력 월별 길이 테이블(윤달 포함) 내장 | 윤달 포함 5건 대조 일치 |
| 확장 | 십성 분포 · 신살(도화·역마·화개·장성·양인·홍염) · 귀인(천을·문창·태극) · 대운수 · 10년 대운 · 인생흐름 점수 | 1996-05-03 04:30 → 丙子·壬辰·庚子·戊寅 (경쟁 3곳과 동일) |
| 정밀(v7) | 월령 가중 오행 세력 · 십성 분포 · 신강/신약 · 용신·기신·희신 · 격국(투출 우선) · 합·충·원진·형·해·파 전수 대조 · 세운/월운 합충 · 시기 창 | 6개 생년월일시로 교차 확인 |
| 정밀(v8) | **12운성**(일간 기준 각 지지) · **신살 확장**(공망·귀문관살·괴강살·백호살·천라지망·문곡귀인) · **물상**(일간×월지 계절) · **조후**(한·조·습) · 지지 본기 십성 | 10간 12지 120조합 12운성 표 전수 대조(장생~양 순행·역행), 60갑자 공망 10건 대조 |

절입 **시각**은 보정하지 않습니다(일 단위 절기). 절기 경계일 출생자는 하루 이틀 어긋날 수 있어 결과지에 1줄로 안내합니다.

## 검증 (v9.0)

- **문장 하네스**: 5상품 × 10간 생일 × 시간 유/무 × 상대 유/무 × 성별 = **440케이스**에서
  `undefined`·`NaN`·`[object`·미치환 `{{토큰}}`·2인칭·해요체·`입니다입니다` **0건**,
  모든 장에 `.sum-box`·`.ev-badge` 존재 확인.
- **로컬 실클릭(390×844 · 360)**: 홈 → 재회 LP → 입력 → 무료 1~4장(3줄 요약·배지·게이지·12개월) → 부적 뒤집기 → 990원 스낵(06장 해금) → 입문(910원) → 본편(26,910원 차감) → 공유 카드 PNG(키워드 3개) → `?invite=` 랜딩·궁합 64점 계산까지 통과. 콘솔 에러 0건, 가로 넘침 0px.
- 스크린샷: `downloads/hongyeondang-v90/`

## 검증 (v8.0)

- **문장 하네스**: 5상품 × 10간 생일 × 시간 유/무 × 상대 유/무 × 성별 = **440케이스**에서
  `undefined`·`NaN`·`[object` **0건**, 2인칭(`너/네가/자네/당신`) **0건**, 해요체·반말 어미 **0건**,
  목차 제목과 결과지 장 제목 불일치 **0건**, 장수 불일치 **0건**.
- **분량**: 무료 01~04장 평균 **약 1,200자**(01 1,207 · 02 1,485 · 03 1,050 · 04 1,008) — v7.3 평균 428자 대비 **약 2.8배**.
  유료 05~12장 상품별 평균 430~900자(표·타임라인 포함).
- **로컬 실클릭(390×844)**: 홈 → 재회 LP → 입력 → 무료 4장 → 봉인/페이월 → 1,900원 입문(05장 + 직답) → 본편 8장 전체 열림, 신년(태을 선생)·궁합(삼명 선생) 재확인. 스크린샷 `downloads/hongyeondang-v80/`.
- **라이브 점검**: `?v=8.0` 배포 후 `https://pokokuji.kr/saju/`에서 동일 플로우 재확인.

## v9.0 — 쉬운 번역 · 바이럴 · 스낵 과금 · 부적

| 축 | 구현 |
|---|---|
| 쉬운 3줄 요약 | 모든 장(무료 01~04 + 본편 05~N) 맨 위 `.sum-box` — 일상어 3줄. 무료 4장은 본문까지 전면 리라이팅 |
| 근거 배지 | 명리 용어(일주·격국·신강신약·용신·일지 운성·끌림/부딪힘·세운)는 `.ev-badge` 칩으로 분리해 작게 |
| 확률·온도·흐름 | `chanceOf(c)` 재회 확률 게이지 · `thermo()` 감정 온도계 · `monthBars()` 12개월 막대(유료 장은 최고/최저 달 강조, 무료·페이월은 흐름만) |
| 수호 부적 | 무료 4장 끝 `.amulet` 3D 뒤집기 — 용신 오행(목·화·토·금·수)별 부적과 오늘의 한 줄 처방, `#amulet-canvas`(1080×1350) 저장·공유 |
| 공유 카드 | 결과 상단 미니 공유 + 하단 요약 카드(키워드 3개 포함). `navigator.share` 파일 공유 → 안 되면 링크 복사 폴백 |
| 친구 초대 | `?invite=` 페이로드 `{v:2,s,t,p,k,c}` — 일간·유형·키워드 3개·초대코드만. 들어온 친구가 생년월일 6자리만 넣으면 일간 오행·천간 합충으로 궁합 점수 즉시 계산 |
| 990원 스낵 | `CONFIG.PRICING.snack` + `HYContent.SNACK[상품]` — 상품별 급소 1장. 스낵 → 입문(1,900−990) → 본편(정가−2,890) 순차 차감, `creditOf()` 한 곳에서 계산 |

`HYContent` 공개 API 추가: `SNACK`, `snackFor()`, `sumFor()`, `eviFor()`, `chanceOf()`, `util.sumBox/evBadge/thermo/monthBars/amuletZone/amuletFor/keyTags`.

## QA

화면에 QA 훅은 노출하지 않습니다(운영 페이지에 `window.__hongyeondang` 없음).
점검은 공개 API로 합니다.

```js
window.HYEngine.makeSaju({y:1996,m:5,d:3,hour:4})
window.HYPro.analyze(sj)        // 일주·십성·오행·신강신약·용신·격국·구조·원국 합충
                                //  v8: unseong(12운성)·mulsang(물상)·johu(조후)·sinsal(확장 신살)·gongmang
window.HYPro.unseong(stem, branch)      // 12운성 단건
window.HYPro.sinsalAll(sj)              // 기본 + 공망·귀문·괴강·백호·천라지망·문곡귀인
window.HYPro.compat(sjA, sjB)   // 두 원국의 합·충·원진·형·해·파, 끌림/부딪힘, 궁합 점수
window.HYPro.seun(sj, 2027, 'f')// 세운 + 12개월 월운 점수·간지
window.HYPro.windows(sj, 'f', sjB, 12) // 시기 창(g1·g2·g3·bad)
window.HYContent.expertFor('reunion')  // 이 상품의 전담 선생
window.HYContent.chapters(ctx)  // 공통 무료 01~04 + 본편 05~N (길이 = 상품 장수)
window.HYContent.questionAnswer(ctx) // 내 질문 1줄 직답 + 근거 간지
window.HYAI.available()         // false면 AI 안 부르고 로컬 엔진으로만 동작
```
