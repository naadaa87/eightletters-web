/* tools/seo.mjs — 검색용 읽을거리 생성기
   2027 정미년(허브+띠 12) · 일간 10 · 십성 10 · 오행 5 · 띠 12 · 사주 기초 안내 7 + 허브 5 · llms.txt
   그리고 gen.mjs 가 만든 sitemap.xml · rss.xml 에 새 주소를 합칩니다.
   사용: cd tools && node --import ./assets-hook.mjs gen.mjs && node --import ./assets-hook.mjs seo.mjs && cd .. && node tools/stamp.mjs */
import { writeFileSync, readFileSync, mkdirSync } from 'fs';
import {
  STEMS, STEMS_KR, BRANCHES, BRANCHES_KR, TEN_GODS, tenGod, branchRelation, stemRelation,
  termsOfYear, yearMonths, ipchunTime,
} from '../assets/js/saju.js';
import { STEM_P, BRANCH_P, DICT } from '../assets/js/content3.js';
import { STEM_DEF, TEN_GOD_DAY, EMPTY_EL_TIP } from '../assets/js/content.js';
import { C05_OVER, C05_LACK, YEAR_LINE } from '../assets/js/content2.js';
import * as D from './seo-data.mjs';

const SITE = 'https://yeodeol.kr';
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const PUBLISHED = '2026-11-28';
const STEM_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
const EL = ['목', '화', '토', '금', '수'];
const EL_H = ['木', '火', '土', '金', '水'];
const S_ROM = ['gap', 'eul', 'byeong', 'jeong', 'mu', 'gi', 'gyeong', 'sin', 'im', 'gye'];
const B_ROM = ['ja', 'chuk', 'in', 'myo', 'jin', 'sa', 'o', 'mi', 'shin', 'yu', 'sul', 'hae'];
const BONGI = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8]; // 지지 본기(本氣) 천간
const Y = 2027, Y_STEM = 3, Y_BRANCH = 7;           // 丁未
const ESC = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const J = v => JSON.stringify(v).replace(/</g, '\\u003c');
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28) ? w + a : w + b; };
const pt = (w, a1, b1) => josa(String(w), a1, b1).slice(String(w).length); // 조사만
const iga = w => josa(w, '이', '가'), eunNeun = w => josa(w, '은', '는'), eulReul = w => josa(w, '을', '를'), gwaWa = w => josa(w, '과', '와');
const dictOf = t => DICT.find(d => d.t === t);
const firstSentence = s => (s.match(/^.*?(요\.|다\.)/) || [s])[0];
const pad = n => String(n).padStart(2, '0');
const hm = t => `${t.h < 12 ? '오전' : '오후'} ${t.h % 12 === 0 ? 12 : t.h % 12}시 ${t.mi}분`;
const md = t => `${t.mo}월 ${t.d}일`;
const yearGz = y => { const i = ((y - 4) % 60 + 60) % 60; return { s: i % 10, b: i % 12 }; };

/* ═══ 페이지 틀 ═══ */
const ORG = { '@type': 'Organization', '@id': `${SITE}/#org`, name: '여덟글자', url: `${SITE}/`, logo: `${SITE}/assets/icons/icon-512.png` };
function ld({ path, title, desc, crumbs, faq, type = 'Article', items, og }) {
  const url = SITE + path;
  const g = [ORG];
  g.push({
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c[0], item: SITE + c[1] })),
  });
  if (type === 'Article') {
    g.push({
      '@type': 'Article', headline: title, description: desc, inLanguage: 'ko-KR', mainEntityOfPage: url,
      image: `${SITE}/assets/img/${og}`, datePublished: PUBLISHED, dateModified: TODAY,
      author: { '@id': `${SITE}/#org` }, publisher: { '@id': `${SITE}/#org` },
    });
  } else {
    g.push({
      '@type': 'CollectionPage', name: title, description: desc, inLanguage: 'ko-KR', url,
      isPartOf: { '@type': 'WebSite', name: '여덟글자', url: `${SITE}/` },
      mainEntity: { '@type': 'ItemList', itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it[0], url: SITE + it[1] })) },
    });
  }
  if (faq?.length) g.push({
    '@type': 'FAQPage',
    mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  });
  return `<script type="application/ld+json">${J({ '@context': 'https://schema.org', '@graph': g })}</script>`;
}

function page({ path, title, h1, desc, og = 'og-home.jpg', crumbs, kicker, answer, body, faq = [], type, items, related = [] }) {
  const crumbsFull = [['여덟글자', '/'], ...crumbs];
  const crumbHtml = crumbsFull.map((c, i) => i === crumbsFull.length - 1 ? `<span aria-current="page">${ESC(c[0])}</span>` : `<a href="${c[1]}">${ESC(c[0])}</a>`).join('<span aria-hidden="true">›</span>');
  const faqHtml = faq.length ? `
    <h2 id="faq">자주 묻는 것</h2>
    <div class="faq">
${faq.map(([q, a]) => `      <details><summary>${ESC(q)}</summary><p>${ESC(a)}</p></details>`).join('\n')}
    </div>` : '';
  const relHtml = related.length ? `
    <h2>이어서 읽기</h2>
    <div class="rel-links">${related.map(([n, h]) => `<a href="${h}">${ESC(n)}</a>`).join('')}</div>` : '';
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${ESC(title)} — 여덟글자</title>
<meta name="description" content="${ESC(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${SITE}${path}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;700&family=Noto+Serif+KR:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/icons/favicon-64.png" sizes="64x64">
<link rel="apple-touch-icon" href="/assets/icons/icon-192.png">
<link rel="manifest" href="/manifest.json">
<link rel="alternate" type="application/rss+xml" title="여덟글자 읽을거리" href="${SITE}/rss.xml">
<meta name="theme-color" content="#35714F">
<meta property="og:type" content="${type === 'Collection' ? 'website' : 'article'}">
<meta property="og:site_name" content="여덟글자">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${ESC(title)} — 여덟글자">
<meta property="og:description" content="${ESC(desc)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}/assets/img/${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
${type === 'Collection' ? '' : `<meta property="article:published_time" content="${PUBLISHED}">\n<meta property="article:modified_time" content="${TODAY}">\n`}<meta name="twitter:card" content="summary_large_image">
${ld({ path, title, desc, crumbs: crumbsFull, faq, type: type === 'Collection' ? 'Collection' : 'Article', items, og })}
<link rel="stylesheet" href="/assets/css/style.css">
</head>
<body>
<a class="skip" href="#main">본문으로 건너뛰기</a>
<header class="site-head"></header>

<main class="wrap" id="main">
  <nav class="crumbs" aria-label="현재 위치">${crumbHtml}</nav>
  <article class="doc learn">
    <header class="doc-head">
      <p class="kicker">${ESC(kicker)}</p>
      <h1>${h1}</h1>
      <p class="updated">여덟글자 편집 · ${TODAY.replace(/-/g, '.')} 고침</p>
    </header>
    <div class="answer"><p>${answer}</p></div>
${body}
${faqHtml}
${relHtml}
    <div class="learn-cta">
      <p>여기까지는 누구에게나 같은 이야기예요. 내 여덟 글자를 놓으면 이 결이 나에게 어떻게 닿는지 보여요.</p>
      <div class="cta-row"><a class="btn btn-primary btn-sm" href="/saju">내 사주 무료로 보기</a><a class="btn btn-soft btn-sm" href="/">오늘의 운세 보기</a></div>
    </div>
  </article>
</main>

<footer class="site-foot"></footer>
<nav class="tabbar" aria-label="하단 메뉴"></nav>

<script type="module">
import { boot } from '/assets/js/app.js';
boot(null);
</script>
<script defer src="https://choisijun.com/k1.js" integrity="sha384-E7Xl7wiU1vNu5AUY41kJB1uV52L+UEvqwYRzRj4zdaBGAeyRfCll926ETRo39Jm6" crossorigin="anonymous"></script>
</body>
</html>
`;
}

const out = []; // { path, title, desc, cat, text, prio }
function write(file, html, meta) {
  const f = '../' + file;
  mkdirSync(f.split('/').slice(0, -1).join('/') || '..', { recursive: true });
  writeFileSync(f, html);
  out.push(meta);
}
const sec = (h, inner, id = '') => `    <h2${id ? ` id="${id}"` : ''}>${h}</h2>\n${inner}\n`;
const P = t => `    <p>${t}</p>`;
const table = (head, rows) => `    <div class="table-scroll"><table>
      <thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
const kv = rows => `    <div class="table-scroll"><table class="kv-t">${rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</table></div>`;
const a = (href, text) => `<a href="${href}">${text}</a>`;

/* ═══ 공통 계산 ═══ */
const STEM_NAME = s => D.STEM_X[s].name;                       // 갑목
const STEM_LABEL = s => `${STEMS[s]}(${STEMS_KR[s]})`;          // 甲(갑)
const GOD_SLUG = g => D.GOD_X[g].slug;
const godLink = g => a(`/sipseong/${GOD_SLUG(g)}`, g);
const stemLink = s => a(`/ilgan/${D.STEM_X[s].slug}`, `${STEM_NAME(s)}`);
const tti = b => D.TTI_X[b];
const ttiName = b => `${tti(b).animal}띠`;
const ttiLink = b => a(`/tti/${tti(b).slug}`, ttiName(b));
const REL_NAME = { yukhap: '육합(六合)', samhap: '삼합(三合)', banghap: '방합(方合)', chung: '충(沖)', hyeong: '형(刑)', pa: '파(破)', hae: '해(害)', wonjin: '원진(怨嗔)', same: '같은 글자', none: '관계 없음' };
const relKey = (b1, b2) => b1 === b2 ? 'same' : (branchRelation(b1, b2) || 'none');
const birthYears = (b, from = 1924, to = 2027) => { const r = []; for (let y = from; y <= to; y++) if (yearGz(y).b === b) r.push(y); return r; };
const gzKr = (s, b) => `${STEMS_KR[s]}${BRANCHES_KR[b]}`;
const terms27 = termsOfYear(Y);
const terms28 = termsOfYear(Y + 1);
const MONTH_START = [...[0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20].map(i => terms27[i]), terms27[22]]; // 입춘 경칩 … 대설, 소한(이듬해 1월)
const ym27 = yearMonths(Y);
const ip27 = ipchunTime(Y);
const birthLine = s => {
  if (s === 0 || s === 1) return D.BIRTH_STEM_2027.wood;
  if (s === 2) return D.BIRTH_STEM_2027.bing;
  if (s === 3) return D.BIRTH_STEM_2027.jeong;
  if (s === 4 || s === 5) return D.BIRTH_STEM_2027.earth;
  if (s === 6 || s === 7) return D.BIRTH_STEM_2027.metal;
  if (s === 8) return D.BIRTH_STEM_2027.im;
  return D.BIRTH_STEM_2027.gye;
};
const SAMJAE = { 3: true, 7: true, 11: true }; // 2027 날삼재: 卯 未 亥

/* ═══════════ 일간 10 ═══════════ */
for (let s = 0; s < 10; s++) {
  const X = D.STEM_X[s], SP = STEM_P[s], DEF = STEM_DEF[s];
  const el = STEM_EL[s];
  const path = `/ilgan/${X.slug}`;
  const name = X.name;
  const partner = (s + 5) % 10;
  const gTop = TEN_GODS[tenGod(s, Y_STEM)], gBot = TEN_GODS[tenGod(s, BONGI[Y_BRANCH])];
  const title = `${name} 일간 성격 — ${DEF.type}, 2027년 운세까지`;
  const desc = `${name}(${STEMS[s]}${EL_H[el]}) 일간은 ${DEF.type}에 빗대요. ${SP.t1} 다른 글자와의 관계(십성), 끌리는 짝, 2027년 정미년의 결까지 정리했어요.`;
  const godRows = [];
  for (let t = 0; t < 10; t++) {
    const g = TEN_GODS[tenGod(s, t)];
    godRows.push([`${STEMS[t]} ${STEMS_KR[t]}`, `${EL[STEM_EL[t]]}(${EL_H[STEM_EL[t]]})`, godLink(g), D.GROUP_X[D.GOD_X[g].group].split(' — ')[1]]);
  }
  const iljus = [];
  for (let b = s % 2; b < 12; b += 2) iljus.push(`<a href="/ilju/${S_ROM[s]}${B_ROM[b]}">${gzKr(s, b)}일주 <small>${STEMS[s]}${BRANCHES[b]} · ${BRANCH_P[b].place}의 ${SP.noun}</small></a>`);
  const body = [
    sec('이런 사람이에요', [P(`${SP.t1} ${SP.t2}`), P(`<b>일할 때</b> — ${X.work}`), P(`<b>관계에서</b> — ${X.rel}`)].join('\n')),
    sec('막힐 때와 쓰는 법', [P(X.stuck), P(`<b>쓰는 법</b> — ${SP.use}`)].join('\n')),
    sec(`${name} 한눈에 보기`, kv([
      ['글자', `${STEMS[s]}(${STEMS_KR[s]}) — ${X.yy}의 ${EL[el]}(${EL_H[el]})`],
      ['비유', `${DEF.type} · ${SP.noun}`],
      ['계절', ['봄', '봄', '여름', '여름', '환절기', '환절기', '가을', '가을', '겨울', '겨울'][s]],
      ['나를 돕는 기운', `${EL[(el + 4) % 5]}(${EL_H[(el + 4) % 5]}) — ${a(`/ohaeng/${D.EL_X[(el + 4) % 5].slug}`, D.EL_X[(el + 4) % 5].noun)}`],
      ['내가 키우는 기운', `${EL[(el + 1) % 5]}(${EL_H[(el + 1) % 5]}) — ${a(`/ohaeng/${D.EL_X[(el + 1) % 5].slug}`, D.EL_X[(el + 1) % 5].noun)}`],
      ['끌리는 짝(천간합)', `${STEMS[partner]} ${stemLink(partner)}`],
    ])),
    sec(`${name}에게 다른 글자는 이렇게 닿아요 — 십성`, [
      P(`사주에서는 일간을 기준으로 나머지 글자와의 관계를 열 가지 이름(십성)으로 불러요. 같은 글자라도 일간이 다르면 이름이 달라져요. ${name} 일간에게는 이렇게 읽혀요.`),
      table(['글자', '오행', '십성', '자리'], godRows),
    ].join('\n')),
    sec('끌리는 짝, 천간합', P(`${STEMS[s]}${pt(STEMS_KR[s], '과', '와')} ${STEMS[partner]}${pt(STEMS_KR[partner], '은', '는')} 천간합이에요. ${name}${pt(name, '과', '와')} ${stemLink(partner)}${pt(STEM_NAME(partner), '은', '는')} 설명하기 어려운 이끌림을 느끼기 쉬운 사이로 읽어요. 다만 궁합은 일간 하나보다 태어난 날의 아랫글자(일지)까지 함께 봐야 정확해요. ${a('/guide/gunghap', '궁합 보는 법')}`)),
    sec(`2027년 정미년, ${name}에게는`, [
      P(`2027년의 천간 丁은 ${name}에게 ${godLink(gTop)}, 지지 未(속 글자 己)는 ${godLink(gBot)}${pt(gBot, '이에요', '예요')}. 하늘로는 ${gTop}, 땅으로는 ${gBot}의 기운이 들어오는 해로 읽어요.`),
      P(`${YEAR_LINE[TEN_GODS.indexOf(gTop)]} ${eunNeun(gTop)} ${dictOf(gTop).d}`),
      P(`<b>올해 해 볼 한 가지</b> — ${D.GOD_X[gTop].year}`),
      P(`띠로 보는 2027년이 궁금하다면 ${a('/2027', '2027년 신년운세 — 띠별 정리')}에서 이어 읽을 수 있어요.`),
    ].join('\n'), 'y2027'),
    sec(`${name} 일간의 일주 여섯`, `    <div class="ilju-links">${iljus.join('')}</div>`),
  ].join('\n');
  const faq = [
    [`${name} 일간은 어떤 성격인가요?`, `${SP.t1} ${X.work}`],
    [`${name} 일간과 잘 맞는 일간은 무엇인가요?`, `끌리는 짝은 천간합인 ${STEM_NAME(partner)}예요. ${name}${eulReul(name).slice(-1)} 돕는 기운은 ${EL[(el + 4) % 5]}, ${name}${iga(name).slice(-1)} 키우는 기운은 ${EL[(el + 1) % 5]}${pt(EL[(el + 1) % 5], '이에요', '예요')}. 실제 궁합은 일지까지 함께 봐야 정확해요.`],
    [`2027년 ${name} 일간의 운세는 어떤가요?`, `2027년 정미년의 천간 丁은 ${name}에게 ${gTop}, 지지 未는 ${gBot}${pt(gBot, '이에요', '예요')}. ${YEAR_LINE[TEN_GODS.indexOf(gTop)]} ${D.GOD_X[gTop].year}`],
    ['내 일간은 어떻게 알 수 있나요?', '태어난 날의 윗글자가 일간이에요. 여덟글자 내 사주 화면에 생년월일을 넣으면 바로 보여요.'],
  ];
  write(`ilgan/${X.slug}.html`, page({
    path, title, desc, og: 'og-saju.jpg', kicker: `일간 · ${STEMS[s]} · ${X.yy}의 ${EL[el]}(${EL_H[el]})`,
    h1: `${name}(${STEMS[s]}${EL_H[el]}) 일간 — ${DEF.type}`,
    crumbs: [['일간 10', '/ilgan'], [`${name} 일간`, path]],
    answer: `${name} 일간은 태어난 날의 윗글자가 ${STEMS[s]}(${STEMS_KR[s]})인 사람이에요. ${DEF.type}에 빗대고, ${SP.t1} ${SP.t2}`,
    body, faq,
    related: [...[1, 2, 3].map(k => [`${STEM_NAME((s + k * 2) % 10)} 일간`, `/ilgan/${D.STEM_X[(s + k * 2) % 10].slug}`]), [`${EL[el]}(${EL_H[el]})의 뜻`, `/ohaeng/${D.EL_X[el].slug}`], ['십성 열 가지', '/sipseong'], ['사주팔자 읽는 순서', '/guide/saju-palja']],
  }), { path, title: `${name} 일간 — ${DEF.type}`, desc, cat: '일간', text: `${SP.t1} ${SP.t2} ${X.work} ${X.rel} 2027년에는 천간 丁이 ${gTop}, 지지 未가 ${gBot}으로 들어와요. ${D.GOD_X[gTop].year}`, prio: '0.7' });
}
// 일간 허브
{
  const path = '/ilgan';
  const items = D.STEM_X.map((x, s) => [`${x.name} 일간`, `/ilgan/${x.slug}`]);
  const desc = '일간은 태어난 날의 윗글자예요. 갑목부터 계수까지 열 가지 일간의 성격과 쓰는 법, 2027년 정미년의 결을 한곳에 모았어요.';
  write('ilgan.html', page({
    path, title: '일간 10 — 태어난 날의 한 글자로 보는 성격', desc, og: 'og-saju.jpg', type: 'Collection', items,
    kicker: '일간 열 가지', h1: '일간 10 — 태어난 날의 한 글자로 보는 성격',
    crumbs: [['일간 10', path]],
    answer: `일간(日干)은 사주 여덟 글자 가운데 태어난 날의 윗글자예요. ${dictOf('일간').d} 같은 해에 태어난 사람이 모두 공유하는 띠와 달리, 일간은 태어난 날마다 바뀌어요.`,
    body: [
      `    <div class="hub-grid">${D.STEM_X.map((x, s) => `<a class="hub-card" href="/ilgan/${x.slug}"><b>${x.name} <small>${STEMS[s]}${EL_H[STEM_EL[s]]}</small></b><span>${STEM_DEF[s].type} — ${firstSentence(STEM_DEF[s].line)}</span></a>`).join('')}</div>`,
      sec('일간을 읽는 순서', [P('먼저 다섯 오행 가운데 어디에 속하는지 봐요. 갑·을은 목, 병·정은 화, 무·기는 토, 경·신은 금, 임·계는 수예요. 그다음 양(갑·병·무·경·임)인지 음(을·정·기·신·계)인지 봐요. 양은 겉으로 뻗고, 음은 안으로 다지는 쪽이에요.'),
        P(`마지막으로 태어난 계절과 나머지 일곱 글자를 겹쳐 읽어요. 같은 갑목이라도 봄에 난 나무와 겨울에 난 나무는 필요한 게 달라요. 이 관계를 이름 붙인 것이 ${a('/sipseong', '십성')}이에요.`)].join('\n')),
      sec('일간과 일주는 어떻게 달라요?', P(`일간은 태어난 날의 윗글자 하나, ${a('/ilju', '일주')}는 윗글자와 아랫글자 두 글자예요. 일간이 큰 성질이라면 일주는 그 성질이 앉은 자리까지 보여 줘요. 일간 하나에는 일주가 여섯씩 있어요.`)),
    ].join('\n'),
    faq: [
      ['일간이 뭔가요?', '사주 여덟 글자 중 태어난 날의 윗글자예요. 나를 대표하는 글자라 나머지 일곱 글자를 모두 일간과의 관계로 읽어요.'],
      ['띠와 일간 중 무엇이 더 중요할까요?', '성격과 관계를 읽는 데는 일간이 훨씬 중요해요. 띠는 태어난 해의 지지 한 글자라 큰 그림에 가까워요.'],
      ['내 일간은 어떻게 찾나요?', '여덟글자 내 사주 화면에 생년월일을 넣으면 일간이 가장 먼저 보여요. 태어난 시간을 몰라도 일간은 나와요.'],
    ],
    related: [['오행 다섯 가지', '/ohaeng'], ['십성 열 가지', '/sipseong'], ['일주 60', '/ilju'], ['사주팔자란?', '/guide/saju-palja']],
  }), { path, title: '일간 10 — 태어난 날의 한 글자로 보는 성격', desc, cat: '일간', text: desc, prio: '0.8' });
}

/* ═══════════ 십성 10 ═══════════ */
TEN_GODS.forEach((g, gi) => {
  const X = D.GOD_X[g], DI = dictOf(g), DAY = TEN_GOD_DAY[g];
  const path = `/sipseong/${X.slug}`;
  const meaning = firstSentence(DI.d).replace(/이에요\.$|예요\.$/, '');
  const pair = TEN_GODS[gi % 2 ? gi - 1 : gi + 1];
  const title = `${g}(${DI.h})${pt(g, '이란', '란')}? — ${meaning}`;
  const desc = `${eunNeun(g)} ${X.rule}예요. ${DI.d} 많을 때와 없을 때, 2027년에 ${iga(g)} 들어오는 일간까지 정리했어요.`;
  const rows = [];
  for (let s = 0; s < 10; s++) {
    let t = 0; for (; t < 10; t++) if (tenGod(s, t) === gi) break;
    const bs = []; for (let b = 0; b < 12; b++) if (tenGod(s, BONGI[b]) === gi) bs.push(`${BRANCHES[b]}(${BRANCHES_KR[b]})`);
    rows.push([stemLink(s), `${STEMS[t]}(${STEMS_KR[t]})`, bs.join(' · ') || '—']);
  }
  const top = [], bot = [];
  for (let s = 0; s < 10; s++) { if (tenGod(s, Y_STEM) === gi) top.push(s); if (tenGod(s, BONGI[Y_BRANCH]) === gi) bot.push(s); }
  const who27 = [
    top.length ? `천간 丁으로는 ${top.map(s => a(`/ilgan/${D.STEM_X[s].slug}#y2027`, STEM_NAME(s))).join('·')} 일간` : '',
    bot.length ? `지지 未로는 ${bot.map(s => a(`/ilgan/${D.STEM_X[s].slug}#y2027`, STEM_NAME(s))).join('·')} 일간` : '',
  ].filter(Boolean).join(', ');
  const body = [
    sec('어떻게 정해지나요', [P(`${g}${eunNeun(g).slice(-1)} ${X.rule}예요. 일간에 따라 어떤 글자가 ${g}${iga(g).slice(-1)} 되는지는 아래와 같아요. 지지는 속에 든 중심 글자(본기)로 셌어요.`),
      table(['일간', `${g}${iga(g).slice(-1)} 되는 천간`, '지지(본기)'], rows)].join('\n')),
    sec(`${D.GROUP_X[X.group].split(' — ')[0]} — ${X.group}`, P(`${g}${pt(g, '과', '와')} ${godLink(pair)}${pt(pair, '은', '는')} 함께 ${X.group}${pt(X.group, '을', '를')} 이뤄요. ${X.group}${pt(X.group, '은', '는')} ${D.GROUP_X[X.group].split(' — ')[1]}예요. 같은 자리의 두 얼굴이라, 하나를 읽을 때 다른 하나도 같이 보면 이해가 쉬워요.`)),
    sec(`${g}이 많을 때, 없을 때`.replace(`${g}이`, iga(g)), [P(`<b>많을 때</b> — ${X.much}`), P(`<b>없을 때</b> — ${X.none}`),
      P('많고 적음은 좋고 나쁨이 아니에요. 어디에 힘이 실렸는지, 어디를 생활에서 채워 주면 좋은지 알려 주는 표시예요.')].join('\n')),
    sec(`${g}의 날`, P(`일진(오늘의 두 글자)이 내 일간에게 ${g}${iga(g).slice(-1)} 되는 날은 이렇게 읽어요. ${DAY.line} <b>해 볼 일</b> — ${DAY.action}`)),
    sec(`2027년, ${g}${iga(g).slice(-1)} 들어오는 일간`, P(who27 ? `2027년 정미년에는 ${who27}에게 ${g}의 기운이 들어와요. ${YEAR_LINE[gi]} <b>올해 해 볼 한 가지</b> — ${X.year}` : `2027년에는 ${g}${iga(g).slice(-1)} 해의 글자로 직접 들어오는 일간이 없어요. 대신 내 여덟 글자 안의 ${g}${iga(g).slice(-1)} 어떻게 쓰이는지 보는 해로 삼아 보세요.`), 'y2027'),
  ].join('\n');
  const faq = [
    [`${g}${iga(g).slice(-1)} 많으면 어떤가요?`, X.much],
    [`${g}${iga(g).slice(-1)} 없으면 어떤가요?`, `${X.none} 없다고 부족한 사주가 아니라, 그 역할을 다른 글자가 나눠 맡고 있다는 뜻이에요.`],
    [`내 사주에 ${g}${iga(g).slice(-1)} 있는지 어떻게 알아요?`, '여덟글자 내 사주 화면에서 여덟 글자를 세우면 일간과 나머지 글자의 관계를 볼 수 있어요. 위의 표로 직접 찾아봐도 돼요.'],
  ];
  write(`sipseong/${X.slug}.html`, page({
    path, title, desc, og: 'og-saju.jpg', kicker: `십성 · ${X.group} · ${DI.h}`,
    h1: `${g}(${DI.h}) — ${meaning}`,
    crumbs: [['십성 10', '/sipseong'], [g, path]],
    answer: `${g}${eunNeun(g).slice(-1)} ${X.rule}예요. ${DI.d}`,
    body, faq,
    related: [[pair, `/sipseong/${D.GOD_X[pair].slug}`], ['십성 열 가지 한눈에', '/sipseong'], ['일간 10', '/ilgan'], ['사주 용어 사전', '/dict']],
  }), { path, title: `${g}(${DI.h}) — ${meaning}`, desc, cat: '십성', text: `${DI.d} 많을 때 — ${X.much} 없을 때 — ${X.none}`, prio: '0.7' });
});
{
  const path = '/sipseong';
  const items = TEN_GODS.map(g => [g, `/sipseong/${D.GOD_X[g].slug}`]);
  const desc = '십성(십신)은 일간과 다른 글자가 맺는 열 가지 관계예요. 비견·겁재·식신·상관·편재·정재·편관·정관·편인·정인의 뜻과 많을 때·없을 때를 정리했어요.';
  const groups = ['비겁', '식상', '재성', '관성', '인성'];
  write('sipseong.html', page({
    path, title: '십성(십신) 10 — 비견부터 정인까지 뜻 정리', desc, og: 'og-saju.jpg', type: 'Collection', items,
    kicker: '십성 열 가지', h1: '십성(십신) 10 — 비견부터 정인까지',
    crumbs: [['십성 10', path]],
    answer: `${dictOf('십성').d} 십신(十神)이라고도 불러요. 일간과 오행이 같은지, 내가 낳는지, 내가 다루는지, 나를 다듬는지, 나를 돕는지 다섯 갈래에 음양이 같고 다름을 곱해 열 가지가 돼요.`,
    body: [
      table(['갈래', '자리', '음양이 같으면', '음양이 다르면'], groups.map(gr => {
        const gs = TEN_GODS.filter(g => D.GOD_X[g].group === gr);
        return [gr, D.GROUP_X[gr].split(' — ')[1], godLink(gs[0]), godLink(gs[1])];
      })),
      `    <div class="hub-grid">${TEN_GODS.map(g => `<a class="hub-card" href="/sipseong/${D.GOD_X[g].slug}"><b>${g} <small>${dictOf(g).h}</small></b><span>${firstSentence(dictOf(g).d)}</span></a>`).join('')}</div>`,
      sec('좋은 십성, 나쁜 십성이 있나요?', P('없어요. 고전에서는 편관이나 상관을 경계하는 말이 많았지만, 쓰임을 찾으면 압박을 견디는 힘과 말로 먹고사는 힘이 돼요. 여덟글자는 십성을 성격이 아니라 역할로 읽어요. 같은 사람 안에서도 강한 별과 쉬는 별이 있어요.')),
    ].join('\n'),
    faq: [
      ['십성과 십신은 같은 말인가요?', '네, 같은 개념이에요. 十星(십성), 十神(십신) 두 표기를 함께 써요.'],
      ['십성은 어떻게 계산하나요?', '일간을 기준으로 다른 글자의 오행이 같은지, 내가 낳는지, 내가 극하는지, 나를 극하는지, 나를 낳는지 보고, 음양이 같으면 편(偏)·다르면 정(正) 쪽으로 나눠요. 비견과 겁재, 식신과 상관도 같은 방식이에요.'],
      ['내 사주의 십성은 어디서 보나요?', '여덟글자 내 사주 화면에서 여덟 글자를 세우면 볼 수 있어요. 가입 없이 무료예요.'],
    ],
    related: [['일간 10', '/ilgan'], ['오행', '/ohaeng'], ['사주 용어 사전', '/dict'], ['대운이란?', '/guide/daeun']],
  }), { path, title: '십성(십신) 10 — 비견부터 정인까지', desc, cat: '십성', text: desc, prio: '0.8' });
}

/* ═══════════ 오행 5 ═══════════ */
D.EL_X.forEach((X, e) => {
  const path = `/ohaeng/${X.slug}`;
  const DI = dictOf(X.name);
  const meaning = firstSentence(DI.d).replace(/이에요\.$|예요\.$/, '');
  const title = `${X.name}(${X.hanja}) 오행 — ${meaning}, 많을 때와 없을 때`;
  const desc = `오행의 ${X.name}(${X.hanja})${pt(X.name, '은', '는')} ${meaning}${pt(meaning, '이에요', '예요')}. ${iga(X.name)} 많은 사주와 없는 사주, 채우는 법, 상생·상극 관계와 2027년의 결까지 정리했어요.`;
  const gen = (e + 1) % 5, mother = (e + 4) % 5, ctrl = (e + 2) % 5, by = (e + 3) % 5;
  const L = (i, t) => a(`/ohaeng/${D.EL_X[i].slug}`, t || `${EL[i]}(${EL_H[i]})`);
  const lack = C05_LACK[e];
  const body = [
    sec(`${X.name}${eunNeun(X.name).slice(-1)} 이런 기운이에요`, [P(X.nature), P(DI.d.split('. ').slice(1).join('. '))].join('\n')),
    sec(`${X.name}(${X.hanja}) 한눈에 보기`, kv([
      ['계절', X.season], ['방위', X.dir], ['색', X.color], ['시간대', X.time], ['수(하도)', X.num],
      ['천간', `${X.stems} — ${[0, 1].map(k => stemLink(e * 2 + k)).join(' · ')}`], ['지지', X.branches],
    ])),
    sec('상생과 상극 — 다른 오행과의 관계', [
      table(['관계', '오행', '읽는 법'], [
        [`${X.name}${iga(X.name).slice(-1)} 낳는(생)`, L(gen), `${X.name}의 힘이 ${EL[gen]}${pt(EL[gen], '으로', '로')} 흘러가요. 표현하고 내어 주는 방향이에요.`],
        [`${X.name}${eulReul(X.name).slice(-1)} 낳아 주는(생)`, L(mother), `${EL[mother]}${iga(EL[mother]).slice(-1)} ${X.name}${eulReul(X.name).slice(-1)} 밀어 줘요. 배움과 도움이 오는 방향이에요.`],
        [`${X.name}${iga(X.name).slice(-1)} 다루는(극)`, L(ctrl), `${X.name}${iga(X.name).slice(-1)} ${EL[ctrl]}${eulReul(EL[ctrl]).slice(-1)} 조여 다듬어요. 결과와 현실을 다루는 방향이에요.`],
        [`${X.name}${eulReul(X.name).slice(-1)} 다듬는(극)`, L(by), `${EL[by]}${iga(EL[by]).slice(-1)} ${X.name}${eulReul(X.name).slice(-1)} 다듬어요. 책임과 규칙이 오는 방향이에요.`],
      ]),
      P(`${dictOf('상생').d} ${dictOf('상극').d}`),
    ].join('\n')),
    sec(`${X.name}${iga(X.name).slice(-1)} 많을 때`, P(`${C05_OVER[e]} 넘치는 기운은 ${L(gen, EL[gen])}${pt(EL[gen], '으로', '로')} 흘려보내면(설기) 한결 편해져요.`)),
    sec(`${X.name}${iga(X.name).slice(-1)} 비었을 때 — 채우는 법`, [P(EMPTY_EL_TIP[e]),
      kv([['색', lack[0]], ['시간', lack[1]], ['자리', lack[2]], ['활동', lack[3]]]),
      P('비어 있는 오행은 모자란 게 아니라 생활에서 일부러 챙기면 좋은 곳이에요. 여덟글자 내 사주 화면에서 내 오행 분포를 볼 수 있어요.')].join('\n')),
    sec(`2027년 정미년의 ${X.name}`, P(X.y2027), 'y2027'),
  ].join('\n');
  const faq = [
    [`${X.name}${iga(X.name).slice(-1)} 많은 사주는 어떤가요?`, `${C05_OVER[e]} 많다고 나쁜 게 아니라 그쪽에 힘이 실렸다는 뜻이에요.`],
    [`${X.name}${iga(X.name).slice(-1)} 없는 사주는 어떤가요?`, `${EMPTY_EL_TIP[e]} 비어 있는 오행은 생활에서 채워 주면 돼요.`],
    [`${X.name} 기운을 채우려면 무엇을 하면 좋아요?`, `${lack[0]} 계열의 색, ${lack[1]} 시간, ${lack[2]}, ${lack[3]}처럼 작은 습관으로 채워요.`],
  ];
  write(`ohaeng/${X.slug}.html`, page({
    path, title, desc, og: 'og-saju.jpg', kicker: `오행 · ${X.hanja} · ${X.noun}`,
    h1: `${X.name}(${X.hanja}) — ${meaning}`,
    crumbs: [['오행', '/ohaeng'], [`${X.name}(${X.hanja})`, path]],
    answer: `오행의 ${X.name}(${X.hanja})${pt(X.name, '은', '는')} ${meaning}${pt(meaning, '이에요', '예요')}. 계절로는 ${X.season}, 방위로는 ${X.dir}, 색으로는 ${X.color}에 해당하고, 천간 ${X.stems.replace(/ · /g, '·')}${pt(STEMS_KR[e * 2 + 1], '과', '와')} 지지 ${X.branches.split(' (')[0].replace(/ · /g, '·')}가 ${X.name}의 글자예요. ${firstSentence(C05_OVER[e])}`,
    body, faq,
    related: [...[1, 2, 3, 4].map(k => [`${EL[(e + k) % 5]}(${EL_H[(e + k) % 5]})`, `/ohaeng/${D.EL_X[(e + k) % 5].slug}`]), ['일간 10', '/ilgan']],
  }), { path, title: `${X.name}(${X.hanja}) — ${meaning}`, desc, cat: '오행', text: `${X.nature} ${C05_OVER[e]} ${EMPTY_EL_TIP[e]}`, prio: '0.7' });
});
{
  const path = '/ohaeng';
  const items = D.EL_X.map(x => [`${x.name}(${x.hanja})`, `/ohaeng/${x.slug}`]);
  const desc = '오행은 목·화·토·금·수 다섯 기운이에요. 상생과 상극, 오행이 많을 때와 없을 때, 계절·색·방위까지 한눈에 정리했어요.';
  write('ohaeng.html', page({
    path, title: '오행 — 목화토금수의 뜻과 상생·상극', desc, og: 'og-saju.jpg', type: 'Collection', items,
    kicker: '오행 다섯 가지', h1: '오행 — 목·화·토·금·수의 뜻과 상생·상극',
    crumbs: [['오행', path]],
    answer: `${dictOf('오행').d} 나무는 불을 낳고, 불은 흙을, 흙은 쇠를, 쇠는 물을, 물은 다시 나무를 낳아요(상생). 반대로 나무는 흙을, 흙은 물을, 물은 불을, 불은 쇠를, 쇠는 나무를 다듬어요(상극).`,
    body: [
      table(['오행', '성질', '계절', '색', '천간'], D.EL_X.map((x, e) => [a(`/ohaeng/${x.slug}`, `${x.name}(${x.hanja})`), firstSentence(dictOf(x.name).d), x.season, x.color, x.stems])),
      sec('오행 분포를 읽는 법', [P('여덟 글자 안에서 다섯 오행이 몇 개씩 있는지 세어 봐요. 셋 이상이면 그쪽에 힘이 실렸고, 하나도 없으면 생활에서 일부러 채워 주면 좋은 곳이에요. 많고 적음이 좋고 나쁨은 아니에요.'),
        P('같은 개수라도 태어난 계절에 따라 무게가 달라요. 여름에 태어난 사람의 화 둘과 겨울에 태어난 사람의 화 둘은 느낌이 달라요.')].join('\n')),
      sec('2027년은 어떤 오행의 해인가요?', P(`2027년 정미년은 천간 丁이 화(火), 지지 未가 토(土)예요. 불이 흙을 데우는 해라 화와 토의 기운이 강해요. 내 여덟 글자에 어떤 오행이 많고 적은지에 따라 이 해가 다르게 닿아요. ${a('/2027', '2027년 신년운세 보기')}`)),
    ].join('\n'),
    faq: [
      ['오행 중 없는 게 있으면 나쁜가요?', '아니에요. 여덟 글자로 다섯 오행을 다 채우지 못하는 경우는 흔해요. 비어 있는 오행은 생활 습관으로 채워 주면 돼요.'],
      ['상극은 나쁜 관계인가요?', '상극은 조이고 다듬는 힘이에요. 쇠가 나무를 다듬어 재목을 만들듯, 쓰임이 분명하면 오히려 필요한 관계예요.'],
      ['내 오행 분포는 어디서 보나요?', '여덟글자 내 사주 화면에서 생년월일을 넣으면 다섯 오행의 개수와 비어 있는 오행을 볼 수 있어요.'],
    ],
    related: [['일간 10', '/ilgan'], ['십성 10', '/sipseong'], ['나에게 맞는 부적·배치', '/charm'], ['사주팔자란?', '/guide/saju-palja']],
  }), { path, title: '오행 — 목화토금수의 뜻과 상생·상극', desc, cat: '오행', text: desc, prio: '0.8' });
}

/* ═══════════ 띠 12 ═══════════ */
const REL_ORDER = ['yukhap', 'samhap', 'banghap', 'chung', 'hyeong', 'hae', 'wonjin', 'pa', 'none'];
const MONTH_KR = b => ['12월(대설~소한)', '1월(소한~입춘)', '2월(입춘~경칩)', '3월(경칩~청명)', '4월(청명~입하)', '5월(입하~망종)', '6월(망종~소서)', '7월(소서~입추)', '8월(입추~백로)', '9월(백로~한로)', '10월(한로~입동)', '11월(입동~대설)'][b];
for (let b = 0; b < 12; b++) {
  const X = tti(b), BP = BRANCH_P[b];
  const path = `/tti/${X.slug}`;
  const name = ttiName(b);
  const years = birthYears(b, 1924, 2032);
  const recent = years.filter(y => y >= 1960 && y <= 2020);
  const title = `${name} 성격과 출생연도 — ${BRANCHES[b]}(${BRANCHES_KR[b]})의 띠, 잘 맞는 띠`;
  const desc = `${name}${eunNeun(name).slice(-1)} 지지 ${BRANCHES[b]}(${BRANCHES_KR[b]})의 띠예요. ${recent.join('·')}년생. ${X.line} 띠 궁합과 2027년의 결까지 정리했어요.`;
  const groups = {};
  for (let o = 0; o < 12; o++) { if (o === b) continue; const k = relKey(b, o); (groups[k] ||= []).push(o); }
  const relRows = REL_ORDER.filter(k => groups[k]).map(k => [REL_NAME[k], groups[k].map(ttiLink).join(' · '), k === 'none' ? '따로 엮이지 않아 서로의 리듬대로 지내요.' : (dictOf(REL_NAME[k].slice(0, REL_NAME[k].indexOf('('))) || {}).d || '']);
  const yearRows = years.filter(y => y <= 2027).reverse().map(y => { const g = yearGz(y); return [`${y}년`, `${STEMS[g.s]}${BRANCHES[g.b]} ${gzKr(g.s, g.b)}년`, `${2027 - y}세`]; });
  const k27 = relKey(b, Y_BRANCH);
  const body = [
    sec(`${name}의 결`, [P(`${X.line} ${BP.t}`), P(`<b>오해받기 쉬운 지점</b> — ${BP.mis}`)].join('\n')),
    sec(`${BRANCHES[b]}(${BRANCHES_KR[b]}) 한눈에 보기`, kv([
      ['지지', `${BRANCHES[b]}(${BRANCHES_KR[b]}) — ${b % 2 === 0 ? '양' : '음'}의 ${EL[D.BRANCH_EL[b]]}(${EL_H[D.BRANCH_EL[b]]})`],
      ['자리', BP.place], ['시간(시진)', `${D.BRANCH_HOUR[b]} — ${BRANCHES_KR[b]}시`], ['달(절기)', `양력 ${MONTH_KR(b)}`],
      ['속 글자(본기)', `${STEMS[BONGI[b]]}(${STEMS_KR[BONGI[b]]})`],
    ])),
    sec(`${name} 출생연도`, [P(`사주에서는 입춘을 기준으로 띠가 바뀌어요. 1월 1일부터 입춘(2월 4일 무렵) 전에 태어났다면 앞 해의 띠예요. 아래 나이는 2027년에 생일이 지난 뒤의 만 나이예요. ${a('/guide/tti-ipchun', '띠가 바뀌는 기준 자세히')}`),
      table(['출생연도', '그해 간지', '2027년 만 나이'], yearRows)].join('\n')),
    sec(`${name}와 잘 맞는 띠 — 띠 궁합`.replace(`${name}와`, gwaWa(name)), [
      P(`띠 궁합은 두 사람의 태어난 해 지지가 어떤 관계인지 보는 거예요. 큰 그림이라 참고로 보고, 실제 생활의 궁합은 태어난 날(일주)에서 더 잘 드러나요. ${a('/gunghap', '일주로 궁합 보기')}`),
      table(['관계', '띠', '읽는 법'], relRows),
    ].join('\n')),
    sec(`2027년 ${name}`, P(`${firstSentence(D.TTI_2027[b])} 2027년의 지지 未와 ${name}의 ${BRANCHES[b]}${eunNeun(BRANCHES_KR[b]).slice(-1)} ${REL_NAME[k27]} 사이예요. ${a(`/2027/${X.slug}`, `2027년 ${name} 운세 자세히 →`)}`), 'y2027'),
  ].join('\n');
  const best = [...(groups.yukhap || []), ...(groups.samhap || [])].map(ttiName).join('·');
  const faq = [
    [`${name}${eunNeun(name).slice(-1)} 몇 년생인가요?`, `${years.filter(y => y <= 2027).join('·')}년생이에요. 1월부터 입춘 전에 태어났다면 앞 해의 띠로 봐요.`],
    [`${name}${gwaWa(name).slice(-1)} 잘 맞는 띠는 무엇인가요?`, `육합과 삼합으로 엮이는 ${best}가 손발이 잘 맞는 띠로 꼽혀요. 다만 실제 궁합은 태어난 날까지 봐야 정확해요.`],
    [`1월에 태어났는데 ${name}인가요?`, `사주 기준으로는 입춘(2월 4일 무렵) 전 출생이면 앞 해의 띠예요. 입춘 당일이면 시각까지 확인해야 해요.`],
  ];
  write(`tti/${X.slug}.html`, page({
    path, title, desc, og: 'og-ilju.jpg', kicker: `열두 띠 · ${BRANCHES[b]} · ${BP.animal}`,
    h1: `${name}${X.alias ? `(${X.alias})` : ''} — ${BRANCHES[b]}(${BRANCHES_KR[b]})의 띠`,
    crumbs: [['열두 띠', '/tti'], [name, path]],
    answer: `${name}${eunNeun(name).slice(-1)} 열두 지지 가운데 ${BRANCHES[b]}(${BRANCHES_KR[b]})에 태어난 해의 띠예요. 가까운 출생연도는 ${recent.join('·')}년이에요. ${X.line} 사주에서는 설날이 아니라 입춘에 띠가 바뀌어요.`,
    body, faq,
    related: [[`2027년 ${name} 운세`, `/2027/${X.slug}`], ['열두 띠 한눈에', '/tti'], ['띠는 언제 바뀔까?', '/guide/tti-ipchun'], ['궁합 보는 법', '/guide/gunghap']],
  }), { path, title: `${name} — ${BRANCHES[b]}(${BRANCHES_KR[b]})의 띠, 출생연도와 띠 궁합`, desc, cat: '띠', text: `${X.line} ${BP.t} ${BP.mis}`, prio: '0.7' });
}
{
  const path = '/tti';
  const items = D.TTI_X.map((x, b) => [ttiName(b), `/tti/${x.slug}`]);
  const desc = '쥐띠부터 돼지띠까지 열두 띠의 순서와 출생연도, 띠마다의 결과 띠 궁합을 정리했어요. 띠는 입춘을 기준으로 바뀌어요.';
  write('tti.html', page({
    path, title: '열두 띠 — 띠 순서, 출생연도, 띠 궁합', desc, og: 'og-ilju.jpg', type: 'Collection', items,
    kicker: '열두 띠', h1: '열두 띠 — 띠 순서와 출생연도, 띠 궁합',
    crumbs: [['열두 띠', path]],
    answer: '띠는 태어난 해의 지지(地支) 한 글자예요. 자(쥐)·축(소)·인(호랑이)·묘(토끼)·진(용)·사(뱀)·오(말)·미(양)·신(원숭이)·유(닭)·술(개)·해(돼지) 순서로 열두 해마다 돌아와요. 사주에서는 설날이 아니라 입춘에 띠가 바뀌어요.',
    body: [
      table(['띠', '지지', '최근 출생연도', '2027년과의 관계'], D.TTI_X.map((x, b) => [ttiLink(b), `${BRANCHES[b]}(${BRANCHES_KR[b]})`, birthYears(b, 1960, 2020).join(' · '), `${REL_NAME[relKey(b, Y_BRANCH)]} ${a(`/2027/${x.slug}`, '2027 보기')}`])),
      sec('띠로 무엇을 알 수 있나요?', P(`띠는 같은 해에 태어난 사람 모두가 공유하는 한 글자라 큰 그림에 가까워요. 성격과 관계를 자세히 읽으려면 태어난 날의 ${a('/ilgan', '일간')}과 ${a('/ilju', '일주')}까지 놓아야 해요. 띠 궁합도 같은 이유로 참고 정도로 보고, 실제 궁합은 일주로 보는 편이 정확해요.`)),
    ].join('\n'),
    faq: [
      ['띠 순서는 어떻게 되나요?', '쥐, 소, 호랑이, 토끼, 용, 뱀, 말, 양, 원숭이, 닭, 개, 돼지 순서예요.'],
      ['2027년은 무슨 띠인가요?', '2027년은 정미년, 양띠의 해예요. 사주 기준으로 2027년 2월 4일 오전 10시 47분 무렵 입춘부터 양띠가 시작돼요.'],
      ['띠는 설날 기준인가요, 입춘 기준인가요?', '사주는 입춘을 기준으로 해요. 설날을 기준으로 세는 민속도 있어서, 1~2월 초 출생은 기준에 따라 띠가 다르게 나올 수 있어요.'],
    ],
    related: [['2027년 신년운세', '/2027'], ['띠는 언제 바뀔까?', '/guide/tti-ipchun'], ['삼재란?', '/guide/samjae'], ['궁합 보는 법', '/guide/gunghap']],
  }), { path, title: '열두 띠 — 띠 순서와 출생연도, 띠 궁합', desc, cat: '띠', text: desc, prio: '0.8' });
}

/* ═══════════ 2027 정미년 ═══════════ */
const monthRows = b => ym27.months.map((m, i) => {
  const st = MONTH_START[i];
  const k = relKey(b, m.branch);
  const [lab, tip] = D.REL_TIP[k];
  return [`${st.y !== Y ? `${st.y}년 ` : ''}${md(st)}부터`, `${STEMS[m.stem]}${BRANCHES[m.branch]} ${gzKr(m.stem, m.branch)}월`, `<b>${lab}</b>`, tip];
});
for (let b = 0; b < 12; b++) {
  const X = tti(b);
  const path = `/2027/${X.slug}`;
  const name = ttiName(b);
  const k = relKey(b, Y_BRANCH);
  const years = birthYears(b, 1936, 2027).reverse();
  const goodMonths = ym27.months.map((m, i) => ({ m, i, k: relKey(b, m.branch) })).filter(x => ['yukhap', 'samhap', 'banghap'].includes(x.k));
  const moveMonths = ym27.months.map((m, i) => ({ m, i, k: relKey(b, m.branch) })).filter(x => x.k === 'chung');
  const mLabel = x => `${MONTH_START[x.i].mo}월(${gzKr(x.m.stem, x.m.branch)}월, ${md(MONTH_START[x.i])}부터)`;
  const title = `2027년 ${name} 운세 — 정미년 ${name}에게 오는 결과 달마다의 흐름`;
  const desc = `2027년 정미년, ${name}의 ${BRANCHES[b]}${gwaWa(BRANCHES_KR[b]).slice(-1)} 해의 未는 ${REL_NAME[k]} 사이예요. ${firstSentence(D.TTI_2027[b].split('. ').slice(1).join('. ') || D.TTI_2027[b])} 출생연도별 한 줄과 절기 기준 월별 흐름까지 정리했어요.`;
  const body = [
    sec('한 해의 결', [P(D.TTI_2027[b]), P(`<span class="tag">${REL_NAME[k]}</span> 2027년의 지지 未와 ${name}의 ${BRANCHES[b]}(${BRANCHES_KR[b]})의 관계${SAMJAE[b] ? ' · <span class="tag">민속 삼재 — 날삼재</span>' : ''}`)].join('\n')),
    sec('출생연도별 한 줄', [P(`같은 ${name}${pt(name, '이라도', '라도')} 태어난 해의 천간이 달라, 2027년의 천간 丁과 만나는 결이 조금씩 달라요. 나이는 2027년 생일이 지난 뒤의 만 나이예요.`),
      table(['출생연도', '그해 간지', '만 나이', '2027년의 한 줄'], years.map(y => { const g = yearGz(y); return [`${y}년생`, `${STEMS[g.s]}${BRANCHES[g.b]}`, `${2027 - y}세`, birthLine(g.s)]; }))].join('\n')),
    sec('달마다의 흐름 — 절기 기준', [P(`사주의 달은 음력 1일이 아니라 절기로 바뀌어요. 2027년 첫 달은 2월 4일 입춘부터예요. 그달의 지지가 ${name}의 ${BRANCHES[b]}${gwaWa(BRANCHES_KR[b]).slice(-1)} 맺는 관계로 읽었어요.`),
      table(['시작', '월건', '이달의 결', '써 보면 좋은 것'], monthRows(b))].join('\n'), 'months'),
    SAMJAE[b] ? sec('삼재가 마음 쓰인다면', P(`민속에서 2027년은 ${name}에게 날삼재, 곧 2025년부터 이어진 삼재가 끝나는 해예요. 삼재는 사주 원리라기보다 전해 오는 풍속이라 큰 결정을 미룰 이유는 없어요. 지난 두 해를 정리하고 다음 걸음을 고르는 해로 쓰기 좋아요. ${a('/guide/samjae', '삼재 자세히 보기')}`)) : '',
    sec('띠보다 또렷하게 보려면', P(`띠는 태어난 해의 한 글자만 본 큰 그림이에요. 같은 ${name}${pt(name, '이라도', '라도')} 태어난 날의 일간에 따라 2027년이 다르게 닿아요. ${D.STEM_X.map((x, s) => a(`/ilgan/${x.slug}#y2027`, x.name)).join(' · ')} 가운데 내 일간을 찾아 읽어 보거나, ${a('/saju', '내 사주')}에서 일간부터 확인해 보세요.`)),
  ].join('\n');
  const faq = [
    [`2027년 ${name} 운세는 어떤가요?`, `${D.TTI_2027[b].split('. ').slice(0, 3).join('. ').replace(/\.?$/, '.')}`],
    [`2027년 ${name}${eunNeun(name).slice(-1)} 삼재인가요?`, SAMJAE[b] ? `네, 민속의 셈법으로 날삼재예요. 삼재가 끝나는 해라 정리와 새 출발에 쓰기 좋아요.` : `아니에요. 2027년 삼재띠는 돼지띠·토끼띠·양띠예요.`],
    [`2027년 ${name}에게 손발이 잘 맞는 달은 언제인가요?`, goodMonths.length ? `${goodMonths.map(mLabel).join(', ')}에 그달의 지지가 ${name}의 ${BRANCHES[b]}${pt(BRANCHES_KR[b], '과', '와')} 합을 이뤄요. 함께할 일이나 부탁을 꺼내기 좋아요.` : `육합·삼합으로 엮이는 달은 없어요. 대신 평소 리듬대로 가는 달이 많아요.`],
    [`2027년 ${name}에게 움직임이 큰 달은 언제인가요?`, moveMonths.length ? `${moveMonths.map(mLabel).join(', ')}에 그달의 지지가 ${name}의 ${BRANCHES[b]}${pt(BRANCHES_KR[b], '과', '와')} 마주 서요. 충의 달이라 이동이나 자리 바꿈이 생기기 쉬우니 일정을 넉넉히 잡아 두세요.` : '충으로 부딪히는 달은 없어요.'],
  ];
  write(`2027/${X.slug}.html`, page({
    path, title, desc, og: 'og-time.jpg', kicker: `2027 정미년 · ${name}`,
    h1: `2027년 ${name} 운세 — 정미년의 결`,
    crumbs: [['2027 신년운세', '/2027'], [`2027년 ${name}`, path]],
    answer: `${firstSentence(D.TTI_2027[b])} ${D.TTI_2027[b].split('. ')[1] ? D.TTI_2027[b].split('. ')[1].replace(/\.?$/, '.') : ''}`,
    body, faq,
    related: [[`${name} 성격과 출생연도`, `/tti/${X.slug}`], ['2027년 띠별 전체 보기', '/2027'], ['2027 삼재띠', '/guide/samjae'], ...[1, 11].map(k => [`2027년 ${ttiName((b + k) % 12)}`, `/2027/${tti((b + k) % 12).slug}`])],
  }), { path, title: `2027년 ${name} 운세 — 정미년의 결`, desc, cat: '2027 신년운세', text: D.TTI_2027[b], prio: '0.9' });
}
{
  const path = '/2027';
  const items = D.TTI_X.map((x, b) => [`2027년 ${ttiName(b)} 운세`, `/2027/${x.slug}`]);
  const ip = ip27;
  const desc = `2027년은 정미년(丁未年) 붉은 양의 해예요. 입춘 2월 4일 ${hm(ip)} 무렵부터 시작해요. 띠별·일간별 2027년 운세, 삼재띠, 2027년 절기 날짜를 한곳에 정리했어요.`;
  const termRows = terms27.map(t => [`${t.name}(${t.hanja})`, `${t.y}년 ${md(t)}`, hm(t)]);
  write('2027.html', page({
    path, title: '2027년 신년운세 — 정미년 붉은 양의 해, 띠별·일간별 운세', desc, og: 'og-time.jpg', type: 'Collection', items,
    kicker: '2027 정미년 신년운세', h1: '2027년 신년운세 — 정미년(丁未年) 붉은 양의 해',
    crumbs: [['2027 신년운세', path]],
    answer: D.Y2027.lead,
    body: [
      sec('정미년은 어떤 해인가요', D.Y2027.about.map(P).join('\n')),
      kv([['간지', '丁未(정미) — 천간 丁(음의 화), 지지 未(음의 토)'], ['띠', `${a('/tti/yang', '양띠')}의 해 (붉은 양)`],
        ['시작', `${ip.y}년 ${md(ip)} ${hm(ip)} 무렵 입춘 (사주 기준)`], ['설날', '2027년 2월 7일(일) (민속·음력 기준)'],
        ['삼재', `${a('/guide/samjae', '돼지띠·토끼띠·양띠 — 날삼재')}`]]),
      sec('띠별 2027년', [P('2027년의 지지 未가 각 띠와 어떤 관계인지로 한 해의 결을 읽었어요. 띠를 누르면 출생연도별 한 줄과 달마다의 흐름까지 이어져요.'),
        table(['띠', '출생연도', '未와의 관계', '한 해의 결'], D.TTI_X.map((x, b) => [a(`/2027/${x.slug}`, ttiName(b)), birthYears(b, 1960, 2020).map(y => String(y).slice(2)).join('·') + '년생', REL_NAME[relKey(b, Y_BRANCH)], firstSentence(D.TTI_2027[b].split('. ').slice(1).join('. ') || D.TTI_2027[b])]))].join('\n'), 'tti'),
      sec('일간별 2027년 — 더 또렷하게', [P(`띠보다 정확하게 보려면 태어난 날의 윗글자, ${a('/ilgan', '일간')}으로 봐요. 해의 천간 丁과 지지 未가 내 일간에게 어떤 십성으로 닿는지가 한 해의 주제예요.`),
        table(['일간', '천간 丁', '지지 未', '한 해의 한 문장'], D.STEM_X.map((x, s) => { const gt = TEN_GODS[tenGod(s, Y_STEM)], gb = TEN_GODS[tenGod(s, BONGI[Y_BRANCH])]; return [a(`/ilgan/${x.slug}#y2027`, `${x.name} ${STEMS[s]}`), godLink(gt), godLink(gb), YEAR_LINE[TEN_GODS.indexOf(gt)]]; }))].join('\n'), 'ilgan'),
      sec('2027년 절기 날짜와 시각', [P('사주의 달은 절기로 바뀌어요. 여덟글자가 태양의 위치로 직접 계산한 2027년 스물네 절기예요(한국 시간, 분 단위는 1~2분 차이가 날 수 있어요).'),
        table(['절기', '날짜', '시각'], termRows)].join('\n'), 'jeolgi'),
    ].join('\n'),
    faq: [
      ['2027년은 무슨 해인가요?', '2027년은 정미년(丁未年), 붉은 양의 해예요. 천간 丁은 불, 지지 未는 흙이라 화와 토의 기운이 강한 해예요.'],
      ['2027년 띠는 언제부터 바뀌나요?', `사주 기준으로 2027년 2월 4일 ${hm(ip)} 무렵 입춘부터 양띠예요. 설날(2월 7일)을 기준으로 세는 민속도 있어요.`],
      ['2027년 삼재띠는 무엇인가요?', '돼지띠·토끼띠·양띠예요. 세 띠 모두 삼재가 끝나는 날삼재예요.'],
      ['2027년 입춘은 언제인가요?', `2027년 2월 4일 ${hm(ip)} 무렵(한국 시간)이에요.`],
      ['신년운세는 띠로 보나요, 사주로 보나요?', '띠는 큰 그림이고, 일간으로 보면 훨씬 또렷해요. 여덟글자 시간 화면에서는 내 여덟 글자로 2027년 열두 달 지도를 펼쳐 볼 수 있어요.'],
    ],
    related: [['내 2027년 지도 펼치기', '/time'], ['삼재란?', '/guide/samjae'], ['띠는 언제 바뀔까?', '/guide/tti-ipchun'], ['대운·세운이란?', '/guide/daeun'], ['24절기', '/jeolgi']],
  }), { path, title: '2027년 신년운세 — 정미년 붉은 양의 해', desc, cat: '2027 신년운세', text: `${D.Y2027.lead} ${D.Y2027.about.join(' ')}`, prio: '0.9' });
}

/* ═══════════ 사주 기초 안내 ═══════════ */
const TABLES = {
  pillars: () => table(['기둥', '뜻', '예시(1988.3.26 오전 10시)'], [['연주', '태어난 해 — 띠가 여기서 나와요', '戊辰 무진'], ['월주', '태어난 달 — 계절과 온도', '乙卯 을묘'], ['일주', '태어난 날 — 나와 가장 가까운 자리', '庚辰 경진 (일간 庚)'], ['시주', '태어난 시간 — 바깥으로 드러나는 모습', '辛巳 신사']]),
  hours: () => table(['시진', '시간', '띠'], BRANCHES.map((br, b) => [`${br}시(${BRANCHES_KR[b]}시)`, D.BRANCH_HOUR[b], ttiName(b)])),
  ipchun: () => table(['해', '입춘(한국 시간)', '그해의 띠'], Array.from({ length: 11 }, (_, i) => 2020 + i).map(y => { const t = ipchunTime(y), g = yearGz(y); return [`${y}년`, `${md(t)} ${hm(t)}`, `${STEMS_KR[g.s]}${BRANCHES_KR[g.b]}년 ${ttiLink(g.b)}`]; })),
  samjae: () => table(['띠 묶음(삼합)', '삼재 드는 해', '가까운 삼재 해'], [
    ['원숭이·쥐·용 (申子辰)', '호랑이·토끼·용의 해(寅卯辰)', '2022·2023·2024'],
    ['뱀·닭·소 (巳酉丑)', '돼지·쥐·소의 해(亥子丑)', '2031·2032·2033'],
    ['호랑이·말·개 (寅午戌)', '원숭이·닭·개의 해(申酉戌)', '2028·2029·2030'],
    ['돼지·토끼·양 (亥卯未)', '뱀·말·양의 해(巳午未)', '2025·2026·<b>2027 날삼재</b>'],
  ]),
};
for (const G of D.GUIDES) {
  const path = `/guide/${G.slug}`;
  const body = G.sections.map(([h, ps, tb]) => sec(h, [...ps.map(P), tb ? TABLES[tb.split(':')[1]]() : ''].filter(Boolean).join('\n'))).join('\n');
  const linkName = { '/saju': '내 사주 무료로 보기', '/calendar': '만세력', '/time': '시간 — 올해의 지도', '/gunghap': '궁합', '/jeolgi': '24절기', '/jeolgi/ipchun': '입춘', '/ilgan': '일간 10', '/ohaeng': '오행', '/sipseong': '십성 10', '/dict': '사주 용어 사전', '/tti': '열두 띠', '/2027': '2027 신년운세', '/tti/dwaeji': '돼지띠', '/tti/tokki': '토끼띠', '/tti/yang': '양띠' };
  const related = G.links.map(h => [linkName[h] || (D.GUIDES.find(x => '/guide/' + x.slug === h)?.title.split(' — ')[0].split('?')[0] + (h.startsWith('/guide/') ? '' : '')), h]);
  write(`guide/${G.slug}.html`, page({
    path, title: G.title, desc: G.desc, og: 'og-saju.jpg', kicker: `사주 기초 · ${G.kw}`,
    h1: G.title, crumbs: [['사주 기초 가이드', '/guide'], [G.title.split(' — ')[0].split('?')[0] + (G.title.includes('?') ? '?' : ''), path]],
    answer: G.lead, body, faq: G.faq, related,
  }), { path, title: G.title, desc: G.desc, cat: '사주 기초', text: `${G.lead} ${G.sections.map(s => s[1].join(' ')).join(' ')}`, prio: '0.8' });
}
{
  const path = '/guide';
  const items = D.GUIDES.map(g => [g.title, `/guide/${g.slug}`]);
  const desc = '사주팔자 뜻, 만세력 보는 법, 대운, 궁합, 태어난 시간을 모를 때, 띠 기준, 삼재까지. 처음 사주를 보는 분을 위한 기초 안내를 모았어요.';
  write('guide.html', page({
    path, title: '사주 기초 가이드 — 처음 보는 사람을 위한 일곱 편', desc, og: 'og-saju.jpg', type: 'Collection', items,
    kicker: '사주 기초 가이드', h1: '사주 기초 가이드 — 처음 보는 사람을 위한 일곱 편',
    crumbs: [['사주 기초 가이드', path]],
    answer: '사주를 처음 볼 때 가장 많이 묻는 일곱 가지를 쉬운 말로 정리했어요. 순서대로 읽으면 내 여덟 글자를 스스로 읽을 수 있게 돼요.',
    body: [
      `    <div class="hub-grid">${D.GUIDES.map(g => `<a class="hub-card" href="/guide/${g.slug}"><b>${g.title.split(' — ')[0]}</b><span>${firstSentence(g.desc)}</span></a>`).join('')}</div>`,
      sec('더 깊이 읽을거리', `    <div class="hub-grid">${[['2027 신년운세', '/2027', '정미년 띠별·일간별 운세와 절기 날짜'], ['일간 10', '/ilgan', '태어난 날의 한 글자로 보는 성격'], ['오행', '/ohaeng', '목화토금수의 뜻과 상생·상극'], ['십성 10', '/sipseong', '비견부터 정인까지'], ['열두 띠', '/tti', '띠 순서·출생연도·띠 궁합'], ['일주 60', '/ilju', '갑자부터 계해까지 일주 풀이'], ['24절기', '/jeolgi', '사주의 달을 나누는 스물네 자리'], ['사주 용어 사전', '/dict', '헷갈리는 말을 한 줄로']].map(([n, h, s]) => `<a class="hub-card" href="${h}"><b>${n}</b><span>${s}</span></a>`).join('')}</div>`),
    ].join('\n'),
    faq: [['사주 공부는 어디서부터 시작하나요?', '사주팔자의 뜻 → 만세력 보는 법 → 일간 → 오행 → 십성 순서로 읽으면 자연스럽게 이어져요.'], ['무료로 내 사주를 볼 수 있나요?', '여덟글자 내 사주 화면에서 가입 없이 무료로 볼 수 있어요.']],
    related: [['내 사주 무료로 보기', '/saju'], ['만세력', '/calendar'], ['사주 용어 사전', '/dict']],
  }), { path, title: '사주 기초 가이드 — 처음 보는 사람을 위한 일곱 편', desc, cat: '사주 기초', text: desc, prio: '0.8' });
}

/* ═══ sitemap · rss 합치기 (gen.mjs 결과 위에 덧붙임 · 다시 돌려도 중복 없음) ═══ */
const MINE = new Set(out.map(o => o.path));
{
  const sm = readFileSync('../sitemap.xml', 'utf8');
  const kept = [...sm.matchAll(/<url>[\s\S]*?<\/url>/g)].map(m => m[0]).filter(u => !MINE.has(u.match(/<loc>https:\/\/yeodeol\.kr([^<]*)<\/loc>/)?.[1] || ''));
  const mine = out.map(o => `  <url><loc>${SITE}${o.path}</loc><lastmod>${TODAY}</lastmod><changefreq>${o.path.startsWith('/2027') ? 'weekly' : 'monthly'}</changefreq><priority>${o.prio}</priority></url>`);
  writeFileSync('../sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${kept.map(u => '  ' + u.trim()).join('\n')}\n${mine.join('\n')}\n</urlset>\n`);
}
{
  const xml = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const strip = s => String(s).replace(/<[^>]+>/g, '');
  const rss = readFileSync('../rss.xml', 'utf8');
  const keptItems = [...rss.matchAll(/<item>[\s\S]*?<\/item>/g)].map(m => m[0]).filter(it => !MINE.has(it.match(/<link>https:\/\/yeodeol\.kr([^<]*)<\/link>/)?.[1] || ''));
  const PUB = new Date(`${PUBLISHED}T09:00:00+09:00`);
  const order = ['2027 신년운세', '사주 기초', '일간', '오행', '십성', '띠'];
  const mine = [...out].sort((x, y) => order.indexOf(x.cat) - order.indexOf(y.cat)).map((o, i) => `  <item>
    <title>${xml(o.title)}</title>
    <link>${SITE}${o.path}</link>
    <guid isPermaLink="true">${SITE}${o.path}</guid>
    <category>${xml(o.cat)}</category>
    <pubDate>${new Date(PUB.getTime() - i * 60e3).toUTCString()}</pubDate>
    <description>${xml(strip(o.text))}</description>
  </item>`);
  const head = rss.slice(0, rss.indexOf('<item>')).replace(/<title>[^<]*<\/title>/, '<title>여덟글자 — 사주 읽을거리</title>')
    .replace(/<description>[^<]*<\/description>/, '<description>2027 신년운세, 사주 기초, 일간·오행·십성·띠, 일주 예순 편과 절기 스물네 편</description>')
    .replace(/<lastBuildDate>[^<]*<\/lastBuildDate>/, `<lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`);
  writeFileSync('../rss.xml', `${head}${mine.join('\n')}\n${keptItems.map(i => '  ' + i.trim()).join('\n')}\n</channel>\n</rss>\n`);
}

/* ═══ llms.txt — AI 검색·에이전트용 사이트 안내 ═══ */
{
  const L = (t, p, d) => `- [${t}](${SITE}${p}): ${d}`;
  const txt = `# 여덟글자 (yeodeol.kr)

> 점수도 등급도 없이, 오늘의 색과 감정으로 읽는 한국어 사주 서비스. 생년월일로 사주팔자(여덟 글자)를 무료로 계산하고, 오늘의 운세(일진), 궁합, 신년운세, 만세력, 절기, 일주·일간·오행·십성 해설을 제공한다. 회원가입이 없고, 생년월일과 기록은 이용자 기기에만 저장된다.

계산 기준: 연주는 입춘(태양 황경 315°), 월주는 열두 절(節), 일주는 율리우스 적일 (JDN+49) mod 60, 시주는 오자둔·조자시(밤 11시부터 다음 날), 서머타임(1948~51·1955~60·1987~88) 보정. 절기는 태양 황경으로 직접 계산한다. 해석은 단정·공포 표현 없이 성질을 설명하고 할 일 하나로 끝맺는다.

## 무료 도구
${L('내 사주', '/saju', '생년월일시로 네 기둥 여덟 글자, 오행 분포, 오늘의 결')}
${L('오늘의 운세 · 오늘의 색', '/', '그날의 일진에서 계산한 오행의 색과 문장, 감정 날씨 기록')}
${L('궁합', '/gunghap', '점수 없이 두 사람의 관계를 날씨로 설명하는 궁합')}
${L('시간', '/time', '올해의 지도(12달), 이달의 결, 대운, 절기 편지')}
${L('만세력', '/calendar', '날짜를 간지와 절기로 바꾸는 계산기')}
${L('타로', '/tarot', '오늘의 타로 한 장')}
${L('주역', '/juyeok', '64괘 현대어 풀이')}

## 2027 정미년 신년운세
${L('2027년 신년운세', '/2027', `정미년(丁未) 붉은 양의 해. 입춘 2027-02-04 ${pad(ip27.h)}:${pad(ip27.mi)} KST, 설날 2027-02-07. 띠별·일간별 운세, 삼재띠(돼지·토끼·양 날삼재), 2027 절기 날짜`)}
${D.TTI_X.map((x, b) => L(`2027년 ${ttiName(b)} 운세`, `/2027/${x.slug}`, firstSentence(D.TTI_2027[b]))).join('\n')}

## 사주 기초 가이드
${D.GUIDES.map(g => L(g.title, `/guide/${g.slug}`, g.desc)).join('\n')}

## 해설 모음
${L('일간 10', '/ilgan', '갑목~계수, 태어난 날의 윗글자로 보는 성격과 십성 표')}
${D.STEM_X.map((x, s) => L(`${x.name} 일간`, `/ilgan/${x.slug}`, STEM_DEF[s].type)).join('\n')}
${L('오행', '/ohaeng', '목화토금수의 뜻, 상생·상극, 많을 때·없을 때')}
${L('십성 10', '/sipseong', '비견·겁재·식신·상관·편재·정재·편관·정관·편인·정인')}
${L('열두 띠', '/tti', '띠 순서, 출생연도, 띠 궁합')}
${L('일주 60', '/ilju', '갑자~계해 일주 풀이 60편')}
${L('24절기', '/jeolgi', '절기의 뜻과 사주의 달')}
${L('사주 용어 사전', '/dict', '사주팔자·천간·지지·대운·용신 등 용어 정의')}

## 서비스 정보
${L('서비스 소개와 자주 묻는 질문', '/about', '하지 않는 것(점수·흉일·광고), 계산 방식, 데이터 원칙')}
${L('개인정보처리방침', '/privacy', '생년월일·기록은 서버로 전송하지 않음')}
${L('사이트맵', '/sitemap.xml', '전체 주소 목록')}
`;
  writeFileSync('../llms.txt', txt);
}

console.log(`읽을거리 ${out.length}쪽 생성 · sitemap·rss 병합 · llms.txt`);
