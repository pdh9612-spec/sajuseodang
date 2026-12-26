/* ============================================================
   라이브 카드 제목 ↔ Worker CHAPTERS 1:1 정합성 검사
   ------------------------------------------------------------
   Worker 의 CHAPTERS 가 v49 이전 옛 제목을 쓰면 applyAIChapter 가
   .ch-body 만 바꿀 때 카드 제목과 AI 본문 주제가 어긋난다.
   여기서는 저장소 루트의 라이브 프론트 소스에서 제목·역할을 그대로 읽어와
   5종목 × 유료 8장(05~12장) = 40슬롯이 정확히 같은지 확인한다.
     · 05~11장 제목/역할 : v44-data.js D[menu].toc [no, 제목, 설명, 질문]
     · 12장 제목(질문 있음/없음) : v49.js QT / QT_NOQ · 소제목은 v46.js SUB04 / NOQ_SUB
     · 연애운 솔로(단계 0) 05~09장 : v44-data.js love.solo.toc
     · 연애운 상대 생일 없음 06장 : v44.js '만나기 전 네 칸 점검표'
   라이브 제목이 바뀌면 이 테스트가 먼저 실패해 Worker 갱신을 알린다.
   ============================================================ */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHAPTERS, chaptersFor, MENUS, buildUserPrompt } from '../src/prompts.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');   /* 저장소 루트: v44-data.js · v44.js · v46.js · v49.js */

function loadLiveData() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(readFileSync(path.join(ROOT, 'v44-data.js'), 'utf8'), ctx);
  return ctx.window.HYV44_DATA;
}

/* 소스 안의 `var NAME = {...};` 객체 리터럴을 그대로 평가해 읽는다 */
function grabObject(src, name) {
  const re = new RegExp('var ' + name + ' = \\{([\\s\\S]*?)\\};');
  const m = re.exec(src);
  assert.ok(m, name + ' 리터럴을 소스에서 찾지 못했습니다');
  return vm.runInNewContext('({' + m[1] + '})');
}

const D = loadLiveData();
const v44Src = readFileSync(path.join(ROOT, 'v44.js'), 'utf8');
const v46Src = readFileSync(path.join(ROOT, 'v46.js'), 'utf8');
const v49Src = readFileSync(path.join(ROOT, 'v49.js'), 'utf8');
const QT = grabObject(v49Src, 'QT');            /* 12장 질문 직답 제목 (질문 있음) */
const QT_NOQ = grabObject(v49Src, 'QT_NOQ');    /* 12장 질문 없음 제목 */
const SUB04 = grabObject(v46Src, 'SUB04');      /* 12장 소제목 (질문 있음) */
const NOQ_SUB = grabObject(v46Src, 'NOQ_SUB');  /* 12장 소제목 (질문 없음) */

const CHAPTER_NOS = [5, 6, 7, 8, 9, 10, 11, 12];
const LIVE_NO_PARTNER_TITLE = '만나기 전 네 칸 점검표';
const LIVE_NO_PARTNER_SUB = '상대 생일 없이 보는 이쪽의 네 칸';

/* ---------- 1. 40슬롯 제목 1:1 ---------- */

test('라이브 40슬롯: 5종목 × 05~12장 카드 제목이 라이브 toc·v49 12장 제목과 1:1 일치한다', () => {
  assert.deepEqual([...MENUS].sort(), ['love', 'match', 'newyear', 'relation', 'wealth']);
  let slots = 0;
  for (const menu of MENUS) {
    const list = CHAPTERS[menu];
    assert.ok(Array.isArray(list), menu + ' CHAPTERS 없음');
    assert.deepEqual(list.map((c) => c.no), CHAPTER_NOS, menu + ' 장 번호 05~12');
    const toc = D[menu].toc;
    assert.equal(toc.length, 8, menu + ' 라이브 toc 8장');
    for (const c of list) {
      const row = toc.find((e) => e[0] === c.no);
      assert.ok(row, menu + ' toc 에 ' + c.no + '장 없음');
      const liveTitle = c.no === 12 ? QT[menu] : row[1];
      assert.equal(c.title, liveTitle, menu + ' ' + c.no + '장 제목이 라이브 카드와 다름');
      assert.ok(typeof c.sub === 'string' && c.sub.length > 0, menu + ' ' + c.no + '장 sub 비어 있음');
      assert.ok(typeof c.role === 'string' && c.role.length > 0, menu + ' ' + c.no + '장 role 비어 있음');
      slots++;
    }
  }
  assert.equal(slots, 40);
});

test('라이브 40슬롯: 역할(role)은 05~11장 toc[3], 12장은 v49 목차의 "물어본 질문의 답"과 같다', () => {
  assert.ok(v49Src.includes("'물어본 질문의 답'"), 'v49 목차 12장 역할 문구가 사라짐');
  for (const menu of MENUS) {
    for (const c of CHAPTERS[menu]) {
      if (c.no === 12) {
        assert.equal(c.role, '물어본 질문의 답', menu + ' 12장 role');
      } else {
        const row = D[menu].toc.find((e) => e[0] === c.no);
        assert.equal(c.role, row[3], menu + ' ' + c.no + '장 role 이 라이브 toc 질문과 다름');
      }
    }
  }
});

test('라이브 40슬롯: 12장 소제목은 v46 SUB04(질문 있음)·NOQ_SUB(질문 없음) 그대로다', () => {
  for (const menu of MENUS) {
    const c12 = CHAPTERS[menu].find((c) => c.no === 12);
    assert.equal(c12.sub, SUB04[menu], menu + ' 12장 sub');
    assert.equal(c12.subNoQ, NOQ_SUB[menu], menu + ' 12장 subNoQ');
  }
});

test('라이브 변형: 12장 질문 없음 제목은 v49 QT_NOQ, 연애운 솔로 05~09는 love.solo.toc, 상대 없음 06은 v44.js 문구', () => {
  for (const menu of MENUS) {
    const c12 = CHAPTERS[menu].find((c) => c.no === 12);
    assert.equal(c12.titleNoQ, QT_NOQ[menu], menu + ' 12장 titleNoQ');
  }
  /* 연애운 솔로(단계 0) */
  const soloToc = D.love.solo.toc;
  assert.equal(soloToc.length, 5, 'love.solo.toc 은 05~09장 5개');
  for (const row of soloToc) {
    const c = CHAPTERS.love.find((x) => x.no === row[0]);
    assert.ok(c && c.titleSolo, 'love ' + row[0] + '장 titleSolo 없음');
    assert.equal(c.titleSolo, row[1], 'love ' + row[0] + '장 솔로 제목');
    assert.equal(c.subSolo, row[2], 'love ' + row[0] + '장 솔로 소제목');
    assert.equal(c.roleSolo, row[3], 'love ' + row[0] + '장 솔로 역할');
  }
  /* 연애운 상대 생일 없음 06장 */
  assert.ok(v44Src.includes("'" + LIVE_NO_PARTNER_TITLE + "'"), 'v44.js 에 상대 없음 06장 제목 문구가 사라짐');
  assert.ok(v44Src.includes("'" + LIVE_NO_PARTNER_SUB + "'"), 'v44.js 에 상대 없음 06장 소제목 문구가 사라짐');
  const c6 = CHAPTERS.love.find((c) => c.no === 6);
  assert.equal(c6.titleNoPartner, LIVE_NO_PARTNER_TITLE);
  assert.equal(c6.subNoPartner, LIVE_NO_PARTNER_SUB);
});

/* ---------- 2. chaptersFor — 입력에 맞는 제목 선택 ---------- */

test('chaptersFor: 질문 유무·연애운 단계(솔로)·상대 유무에 따라 라이브 제목을 고른다', () => {
  const chart = { chart: {} };
  /* 질문 있음 → 12장 QT, 없음 → QT_NOQ (5종목) */
  for (const menu of MENUS) {
    const withQ = chaptersFor(menu, { question: '올해 어떻게 될까요', situ: {}, saju: { compat: null, ...chart } });
    const noQ = chaptersFor(menu, { question: '', situ: {}, saju: { compat: null, ...chart } });
    assert.equal(withQ.find((c) => c.no === 12).title, QT[menu], menu + ' 질문 있음 12장');
    assert.equal(noQ.find((c) => c.no === 12).title, QT_NOQ[menu], menu + ' 질문 없음 12장');
    /* 05~11장은 질문 유무와 무관하게 라이브 toc 제목 그대로 */
    assert.equal(withQ[0].title, noQ[0].title);
    assert.equal(withQ[5].title, noQ[5].title);
  }
  /* 질문이 공백뿐이면 없는 것으로 본다 */
  assert.equal(chaptersFor('wealth', { question: '   ', situ: {}, saju: { compat: null } }).find((c) => c.no === 12).title, QT_NOQ.wealth);

  /* 연애운 솔로(단계 0) → 05~09장 솔로 제목, 10~11은 공통 */
  const solo = chaptersFor('love', { question: '인연 언제 와요', situ: { stage: 0 }, saju: { compat: null } });
  assert.deepEqual(solo.slice(0, 5).map((c) => c.title), Array.from(D.love.solo.toc, (r) => r[1]));
  assert.equal(solo[5].title, '마음이 움직이는 달력');
  assert.equal(solo[6].title, '사람 보는 눈이 바뀌는 십 년');
  assert.equal(solo[7].title, QT.love);

  /* 연애운 단계 2 + 상대 없음 → 06장 '만나기 전 네 칸 점검표' */
  const noPartner = chaptersFor('love', { question: '그 사람 마음', situ: { stage: 2 }, saju: { compat: null } });
  assert.equal(noPartner.find((c) => c.no === 6).title, LIVE_NO_PARTNER_TITLE);
  assert.equal(noPartner.find((c) => c.no === 5).title, '그 사람이 숨기는 것');

  /* 연애운 단계 2 + 상대 있음(compat) → 06장 '우리 사이 네 칸 점검표' */
  const partner = chaptersFor('love', { question: '그 사람 마음', situ: { stage: 2 }, saju: { compat: { score: 70 } } });
  assert.equal(partner.find((c) => c.no === 6).title, '우리 사이 네 칸 점검표');
  assert.equal(partner.find((c) => c.no === 6).sub, '두 사람 사이 네 칸의 점수');

  /* 다른 종목은 situ.stage 0 이어도 솔로 분기를 타지 않는다 */
  assert.equal(chaptersFor('wealth', { question: 'q', situ: { stage: 0 }, saju: { compat: null } })[0].title, '새는 구멍 세 곳');
});

/* ---------- 3. 프롬프트에 실제 제목·역할·12장 지침이 들어간다 ---------- */

test('buildUserPrompt: 해석된 제목·소제목·답할 질문을 넣고, 12장이 끼면 12장 지침을 붙인다', () => {
  const base = { menu: 'wealth', total: 8, name: '테스터', situ: {}, question: '부수입을 늘리려면 언제부터 시작하는 게 좋을까요?' };
  const all = chaptersFor('wealth', { question: base.question, situ: {}, saju: { compat: null } });
  const full = buildUserPrompt({ ...base, scope: 'full', chapter: null, chapters: all, saju: { chart: {}, compat: null } });
  assert.ok(full.includes('- 07장 「큰돈 잃는 세 장면」 (한 번에 크게 잃는 건 늘 같은 순서일세 · 답할 질문: 큰돈을 잃지 않으려면 무엇을 피해야 하나)'), '07장 줄 형식');
  assert.ok(full.includes('12장 「이 질문에는 이렇게 답하네」'));
  assert.ok(full.includes('[12장 지침]'), '12장이 포함되면 질문 직답 지침이 붙는다');
  assert.ok(!full.includes('「마지막 한마디」'), '옛 12장 제목이 남아 있으면 실패');
  assert.ok(!full.includes('「돈이 들어오는 달」'), '옛 07장 제목이 남아 있으면 실패');
  assert.ok(!full.includes('「10년 대운」'), '옛 11장 제목이 남아 있으면 실패');

  /* 12장이 빠진 단품 요청에는 12장 지침이 없어야 한다 */
  const ch7 = all.filter((c) => c.no === 7);
  const single = buildUserPrompt({ ...base, scope: 'single', chapter: 7, chapters: ch7, total: 1, saju: { chart: {}, compat: null } });
  assert.ok(single.includes('- 07장 「큰돈 잃는 세 장면」'));
  assert.ok(!single.includes('[12장 지침]'));

  /* 질문이 없으면 12장 제목은 QT_NOQ */
  const noqAll = chaptersFor('wealth', { question: '', situ: {}, saju: { compat: null } });
  const noq = buildUserPrompt({ ...base, scope: 'full', chapter: null, chapters: noqAll, question: '', saju: { chart: {}, compat: null } });
  assert.ok(noq.includes('12장 「묻지 않았지만 먼저 짚어 주겠네」'));
  assert.ok(noq.includes('(먼저 짚은 한 가지와 오늘 해 볼 세 가지일세 · 답할 질문: 물어본 질문의 답)'));
});
