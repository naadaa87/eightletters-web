/* tools/deep.mjs — 일주 60 · 절기 24 페이지를 페이지마다 다른 내용으로 보강 (2026-12)
   서치 콘솔에서 '크롤링됨 - 현재 색인이 생성되지 않음'이 일주·절기에 몰려 있었음.
   본문이 천간 10 · 지지 12 문장의 조합이라 여섯 일주가 같은 문장을 나눠 썼기 때문.
   여기 섹션은 전부 그 일주(그 절기)에서만 나오는 계산값이라 페이지끼리 겹치지 않는다.
   gen.mjs 가 불러 씁니다. */
import { dayPillarIndex, termsOfYear, yearMonths, branchRelation, stemHap, REL_KIND, REL_HANJA } from '../assets/js/saju.js';
import { GOD_X } from './seo-data.mjs';

const STEMS = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
const BRANCHES = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
const SK = ['갑','을','병','정','무','기','경','신','임','계'];
const BK = ['자','축','인','묘','진','사','오','미','신','유','술','해'];
const S_ROM = ['gap','eul','byeong','jeong','mu','gi','gyeong','sin','im','gye'];
const B_ROM = ['ja','chuk','in','myo','jin','sa','o','mi','shin','yu','sul','hae'];
const ANIMAL = ['쥐','소','호랑이','토끼','용','뱀','말','양','원숭이','닭','개','돼지'];
const TTI_SLUG = ['jwi','so','horangi','tokki','yong','baem','mal','yang','wonsungi','dak','gae','dwaeji'];
const STEM_EL = [0,0,1,1,2,2,3,3,4,4];
const EL = ['목','화','토','금','수'];
const SITE = 'https://yeodeol.kr';
const WD = ['일','월','화','수','목','금','토'];

const jong = w => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0; };
const ye = w => w + (jong(w) ? '이에요' : '예요');
const wa = w => w + (jong(w) ? '과' : '와');
const eun = w => w + (jong(w) ? '은' : '는');
const jj = (w, a, b) => (jong(w) ? a : b);                 // 받침 따라 조사 고르기 (괄호 앞 읽기 기준)
const ESC = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const J = o => JSON.stringify(o);
const gzKr = i => SK[i % 10] + BK[i % 12];
const gzH = i => STEMS[i % 10] + BRANCHES[i % 12];
const slugOf = i => S_ROM[i % 10] + B_ROM[i % 12];
const idxOf = (s, b) => { for (let i = 0; i < 60; i++) if (i % 10 === s && i % 12 === b) return i; return -1; };
const wday = (y, m, d) => WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
const pad = n => String(n).padStart(2, '0');

export const UPDATED = '2026-12-05';

/* ── 공통 조각 ── */
export const crumbs = list => `  <nav class="crumbs" aria-label="현재 위치">${[['여덟글자', '/'], ...list].map(([n, u], k, a) =>
  k === a.length - 1 ? `<span aria-current="page">${n}</span>` : `<a href="${u}">${n}</a>`).join('<span class="sep">›</span>')}</nav>\n`;
const crumbLd = list => ({ '@type': 'BreadcrumbList', itemListElement: [['여덟글자', '/'], ...list].map(([n, u], k) => ({ '@type': 'ListItem', position: k + 1, name: n, item: SITE + u })) });
const faqHtml = faq => `    <section class="ilju-sec">
      <h2>자주 묻는 것</h2>
      <div class="faq">
${faq.map(([q, a]) => `        <details><summary>${ESC(q)}</summary><p>${ESC(a)}</p></details>`).join('\n')}
      </div>
    </section>
`;
const faqLd = faq => ({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const graph = (path, headline, desc, list, faq, published) => `<script type="application/ld+json">
${J({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'Article', '@id': SITE + path + '#article', headline, description: desc, inLanguage: 'ko', datePublished: published, dateModified: UPDATED,
    author: { '@id': SITE + '/#org' }, publisher: { '@id': SITE + '/#org' }, mainEntityOfPage: SITE + path },
  { '@type': 'Organization', '@id': SITE + '/#org', name: '여덟글자', url: SITE + '/' },
  crumbLd(list), faqLd(faq)] })}
</script>`;

/* ════════ 일주 ════════ */
const REL_GOD = {
  비견: '배우자 자리에 나와 같은 기운이 앉아 있어요. 친구 같은 관계를 편하게 느끼고, 서로의 영역을 지켜 주는 사이에서 오래가요.',
  겁재: '배우자 자리에 나와 닮았지만 결이 다른 기운이 있어요. 서로 자극을 주고받는 관계가 맞고, 주도권을 나눠 갖는 연습이 관계를 지켜 줘요.',
  식신: '배우자 자리에 내가 아끼고 길러 주는 기운이 있어요. 잘 챙겨 주고, 함께 먹고 노는 시간이 관계를 단단하게 해요.',
  상관: '배우자 자리에 솔직하고 날 선 표현의 기운이 있어요. 말이 잘 통하는 사람에게 끌리고, 서운한 건 그때그때 부드럽게 꺼내는 편이 오래가요.',
  편재: '배우자 자리에 넓게 움직이는 재물의 기운이 있어요. 함께 다니고 새로운 걸 같이 해 보는 관계에서 활기가 살아나요.',
  정재: '배우자 자리에 안정된 재물의 기운이 있어요. 생활을 함께 꾸리는 감각이 맞는 사람과 편안하고, 작은 약속을 지키는 데서 믿음이 쌓여요.',
  편관: '배우자 자리에 나를 단련하는 센 기운이 있어요. 기준이 분명한 사람에게 끌리고, 서로의 짐을 나눠 드는 사이가 될 때 든든해져요.',
  정관: '배우자 자리에 나를 바르게 잡아 주는 기운이 있어요. 믿을 수 있는 사람, 서로 예의를 지키는 관계를 소중하게 여겨요.',
  편인: '배우자 자리에 비껴서 나를 돕는 기운이 있어요. 혼자만의 시간을 이해해 주는 사람과 잘 맞고, 말보다 분위기로 통하는 편이에요.',
  정인: '배우자 자리에 나를 보살펴 주는 기운이 있어요. 서로 기댈 수 있는 관계에서 편안해지고, 고마움을 말로 꺼낼수록 관계가 따뜻해져요.',
};
const WORK_GOD = {
  비견: '혼자 판단하고 책임지는 일에서 힘이 나요. 내 이름을 걸고 하는 일, 오래 다듬는 기술이 잘 맞아요.',
  겁재: '경쟁이 있는 자리, 목표가 분명한 일에서 속도가 붙어요. 함께 뛰는 동료가 있으면 더 멀리 가요.',
  식신: '만들고 가르치고 먹이는 일처럼, 무언가를 꾸준히 내놓는 일에서 재능이 보여요.',
  상관: '말과 글, 기획처럼 표현이 필요한 일에서 반짝여요. 낡은 틀을 고치고 새로 짜는 역할도 잘해요.',
  편재: '사람을 만나고 흐름을 읽는 일, 움직이면서 기회를 잡는 일에 감각이 있어요.',
  정재: '숫자와 살림, 꼼꼼한 관리가 필요한 일에서 믿음을 얻어요. 차곡차곡 쌓는 일이 잘 맞아요.',
  편관: '책임이 무거운 자리, 어려울 때 버텨 줘야 하는 일에서 진가가 드러나요.',
  정관: '규칙과 절차가 있는 조직에서 신뢰를 얻어요. 맡은 자리를 바르게 지키는 힘이 있어요.',
  편인: '남다른 관점이 필요한 일 — 연구, 기획, 상담, 기술 — 에서 깊이가 생겨요.',
  정인: '배우고 정리해서 전하는 일, 사람을 돌보는 일에서 편안하게 오래 일해요.',
};
const STAGE_WORK = {
  장생: '처음 배우는 자리에서 흡수가 빨라요.', 목욕: '새 환경에 들어가면 오히려 생기가 돌아요.',
  관대: '자기 색을 드러낼 수 있는 자리에서 의욕이 커져요.', 건록: '남에게 기대지 않고 제 몫을 해내는 걸 중요하게 여겨요.',
  제왕: '앞에서 이끄는 역할을 맡으면 힘이 나요.', 쇠: '서두르지 않고 경험으로 판단하는 노련함이 있어요.',
  병: '남의 사정을 헤아리는 섬세함이 일에서도 드러나요.', 사: '한 분야를 깊게 파고드는 집중력이 있어요.',
  묘: '모으고 정리하고 지키는 일에서 꼼꼼해요.', 절: '방향을 바꿔야 할 때 미련 없이 새로 시작해요.',
  태: '아이디어를 구상하는 단계에서 특히 빛나요.', 양: '준비하고 기르는 일, 사람을 키우는 일에 마음을 써요.',
};

/* i: 0~59, F: gen.mjs 의 iljuFacts 결과(god, stage, nm), tenGod: gen.mjs 의 십성 함수, extra: { alias, noun, el } */
export function iljuDeep(i, F, tenGod, x) {
  const s = i % 10, b = i % 12, kr = gzKr(i), gz = gzH(i);
  const B = `${BRANCHES[b]}(${BK[b]})`;
  const bA = ANIMAL[b];

  // 합·충 짝 지지
  const hap = (13 - b) % 12, chung = (b + 6) % 12, sam = [(b + 4) % 12, (b + 8) % 12].sort((p, q) => p - q);
  const tl = k => `<a href="/tti/${TTI_SLUG[k]}">${BRANCHES[k]}(${ANIMAL[k]})</a>`;

  // 천지합 짝 일주 · 납음 짝 일주
  const pi = idxOf((s + 5) % 10, hap), ni = i ^ 1;
  // 공망 (旬空)
  const xs = i - (i % 10), void1 = (xs + 10) % 12, void2 = (xs + 11) % 12;
  const xun = gzKr(xs);

  // 2027 정미년
  const g27 = tenGod(s, 3), r27 = branchRelation(b, 7), h27 = stemHap(s, 3);
  const rel27 = r27 ? `${REL_KIND[r27]}(${REL_HANJA[r27]}) 사이` : '서로 간섭이 적은 사이';

  // 2027년의 이 일주 날짜
  const days = [];
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= 31; d++) {
    const dt = new Date(Date.UTC(2027, m - 1, d)); if (dt.getUTCMonth() !== m - 1) break;
    if (dayPillarIndex(2027, m, d) === i) days.push([m, d]);
  }
  const dayList = days.map(([m, d]) => `${m}월 ${d}일(${wday(2027, m, d)})`).join(', ');
  const lastWd = days.length ? wday(2027, ...days[days.length - 1]) : '';
  const dayListYe = dayList + jj(lastWd, '이에요', '예요');

  const answer = `${kr}일주(${gz})는 ${x.el}의 ${x.noun}${jj(x.noun, '이', '가')} ${bA}의 자리에 앉은 날이에요. 아랫글자의 본기로 보면 일지 십성은 ${F.god}, 십이운성은 ${F.stage}, 납음오행은 ${F.nm}이고, 천지합으로 맞물리는 짝은 ${gzKr(pi)}일주예요.`;

  const html = `
    <section class="ilju-sec">
      <h2>${kr}일주의 관계 — 배우자 자리</h2>
      <p>일주의 아랫글자(일지)는 예부터 배우자 자리, 곧 가장 가까운 사람과의 자리로 읽었어요. ${REL_GOD[F.god]}</p>
      <p>아랫글자 ${B}${jong(BK[b]) ? '과' : '와'} 붙는(육합) 글자는 ${tl(hap)}, 같은 곳을 보는(삼합) 글자는 ${tl(sam[0])} · ${tl(sam[1])}${jj(ANIMAL[sam[1]], '이에요', '예요')}. 이 글자를 일지나 띠로 가진 사람과는 손발이 잘 맞는다고 봐요. 마주 서는(충) 글자는 ${tl(chung)}${jj(ANIMAL[chung], '이라서', '라서')}, 이 글자를 가진 사람과는 서로 자극이 되는 사이예요. 좋고 나쁨이 아니라 만났을 때 생기는 온도 차이예요.</p>
    </section>

    <section class="ilju-sec">
      <h2>${kr}일주의 일과 재능</h2>
      <p>일지 ${F.god}의 자리라 ${WORK_GOD[F.god]} 십이운성 ${F.stage}의 결도 함께 있어서, ${STAGE_WORK[F.stage]}</p>
    </section>

    <section class="ilju-sec">
      <h2>${kr}일주와 맞물리는 일주</h2>
      <p><a href="/ilju/${slugOf(pi)}">${gzKr(pi)}일주(${gzH(pi)})</a>는 ${kr}일주와 윗글자끼리 천간합(${STEMS[Math.min(s, (s + 5) % 10)]}${STEMS[Math.max(s, (s + 5) % 10)]}), 아랫글자끼리 육합(${BRANCHES[Math.min(b, hap)]}${BRANCHES[Math.max(b, hap)]})을 이루는 천지합 짝이에요. 두 글자가 모두 서로를 끌어당기는 드문 조합이라, 궁합 이야기에서 자주 나와요. 다만 실제 궁합은 두 사람의 여덟 글자를 다 놓아야 보여요 — <a href="/gunghap">궁합 보기</a>.</p>
      <p>납음오행 ${F.nm}${jong(F.nm) ? '을' : '를'} 함께 나누는 일주는 <a href="/ilju/${slugOf(ni)}">${gzKr(ni)}일주(${gzH(ni)})</a>예요. 예순 갑자는 두 개씩 짝을 지어 서른 개의 납음 이름을 나눠 가져요.</p>
    </section>

    <section class="ilju-sec">
      <h2>${kr}일주의 공망</h2>
      <p>${kr}일주는 ${xun}에서 시작하는 열 날 묶음(${xun}순)에 속하고, 이 묶음의 공망은 ${BRANCHES[void1]}(${BK[void1]}) · ${BRANCHES[void2]}(${BK[void2]})${jj(BK[void2], '이에요', '예요')}. 열 개의 천간이 열두 지지를 다 채우지 못해 남는 두 글자라는 뜻이에요. 사주의 다른 자리에 이 글자가 있으면 그 자리의 힘이 조금 비어 있다고 보는데, 나쁘다는 뜻이 아니라 채우는 데 시간이 더 든다는 뜻으로 읽어요.</p>
    </section>

    <section class="ilju-sec">
      <h2>2027 정미년과 ${kr}일주</h2>
      <p>2027년의 윗글자 丁(정화)은 ${kr}일주에게 ${ye(g27)}. ${GOD_X[g27].year}${h27 ? ' 게다가 일간과 丁이 천간합을 이루는 해라, 묶이고 맺어지는 일이 많아져요.' : ''} 아랫글자 未(양)과 ${B}${jong(BK[b]) ? '은' : '는'} ${ye(rel27)}.</p>
      <p>2027년에 ${kr}일이 돌아오는 날은 ${dayListYe}. 내 일주와 같은 날은 하루의 결을 돌아보기 좋은 날로 써 보세요. 띠별 흐름은 <a href="/2027">2027년 신년운세</a>, 일간별 흐름은 <a href="/ilgan/${S_ROM[s]}#y2027">${SK[s]}${EL[STEM_EL[s]]} 일간 풀이</a>에 있어요.</p>
    </section>
`;
  const faq = [
    [`${kr}일주의 일지 십성은 무엇인가요?`, `${ye(F.god)}. 아랫글자 ${BRANCHES[b]}의 본기를 일간 ${STEMS[s]}에서 본 관계예요. ${WORK_GOD[F.god]}`],
    [`${kr}일주의 십이운성은 무엇인가요?`, `${ye(F.stage)}. 일간 ${STEMS[s]}${jong(SK[s]) ? '이' : '가'} 아랫글자 ${BRANCHES[b]}에서 어떤 단계에 있는지를 나타내요. ${STAGE_WORK[F.stage]}`],
    [`${kr}일주와 잘 맞는 일주는 무엇인가요?`, `천간합과 육합이 함께 이루어지는 천지합 짝은 ${gzKr(pi)}일주(${gzH(pi)})예요. 다만 실제 궁합은 두 사람의 여덟 글자를 다 놓고 봐야 해요.`],
    [`${kr}일주의 공망은 무엇인가요?`, `${xun}순에 속해서 공망은 ${BRANCHES[void1]}(${BK[void1]}) · ${BRANCHES[void2]}(${BK[void2]})${jj(BK[void2], '이에요', '예요')}.`],
    [`2027년에 ${kr}일은 언제인가요?`, `${dayListYe}. 예순 날마다 한 번씩 돌아와요.`],
  ];
  const path = `/ilju/${slugOf(i)}`;
  const list = [['일주 60', '/ilju'], [`${kr}일주`, path]];
  return {
    answer: `    <div class="answer"><p>${answer}</p></div>\n`,
    html, faqHtml: faqHtml(faq),
    crumbs: crumbs(list),
    ld: graph(path, `${kr}일주 성격·특징 — ${x.alias}`, answer, list, faq, '2026-11-16'),
  };
}

/* ════════ 절기 ════════ */
const SEASON_SLUG = { 0: 'mok', 1: 'hwa', 3: 'geum', 4: 'su' };
/* 달력 연도 Y 에 드는 그 절기 */
export const termIn = (name, Y) => [...termsOfYear(Y - 1), ...termsOfYear(Y)].find(t => t.name === name && t.y === Y);
const when = t => `${t.y}년 ${t.mo}월 ${t.d}일(${wday(t.y, t.mo, t.d)}) ${pad(t.h)}:${pad(t.mi)}`;

/* name: 절기 이름, i: 입춘=0 … 대한=23, prev: 앞 절기 이름, se: 계절 번호, meaning: TERM_MEANING */
export function termDeep(name, i, prev, se, meaning, hanja) {
  const years = [2025, 2026, 2027, 2028, 2029, 2030];
  const rows = years.map(Y => termIn(name, Y)).filter(Boolean);
  const t27 = termIn(name, 2027);
  const lon = (315 + i * 15) % 360;
  const m = i >> 1;
  const isJeol = i % 2 === 0;

  // 이 절기가 들어 있는 달의 간지 (2026~2028 달력 연도)
  const mrows = [2026, 2027, 2028].map(Y => {
    const t = termIn(name, Y); if (!t) return null;
    const sy = i >= 22 ? Y - 1 : Y;                         // 소한·대한은 앞 해(사주 연도)에 속함
    const mm = yearMonths(sy).months[m];
    return { t, sy, kr: SK[mm.stem] + BK[mm.branch], h: STEMS[mm.stem] + BRANCHES[mm.branch] };
  }).filter(Boolean);

  const answer = `${name}(${hanja})${jong(name) ? '은' : '는'} 스물네 절기 중 ${i + 1}번째로, 태양이 황경 ${lon}도를 지나는 때예요. 2027년에는 ${t27.mo}월 ${t27.d}일 ${pad(t27.h)}시 ${pad(t27.mi)}분(한국 시간)에 들어요.`;

  const html = `
    <section class="ilju-sec">
      <h2>${name} 날짜와 시각 (2025~2030)</h2>
      <p>절기는 하루가 아니라 태양이 그 자리를 지나는 '시각'이에요. 아래는 한국 시간으로 계산한 ${name}의 시각이에요.</p>
      <table class="tbl" style="width:100%;border-collapse:collapse;font-size:14px;margin-top:8px;">
        <thead><tr><th style="text-align:left;padding:8px 6px;border-bottom:1px solid var(--line);">연도</th><th style="text-align:left;padding:8px 6px;border-bottom:1px solid var(--line);">${name} 드는 시각</th></tr></thead>
        <tbody>
${rows.map(t => `          <tr><td style="padding:8px 6px;border-bottom:1px solid var(--line);">${t.y}년</td><td style="padding:8px 6px;border-bottom:1px solid var(--line);font-variant-numeric:tabular-nums;">${t.mo}월 ${t.d}일(${wday(t.y, t.mo, t.d)}) ${pad(t.h)}:${pad(t.mi)}</td></tr>`).join('\n')}
        </tbody>
      </table>
      <p class="sec-note" style="margin-top:8px;">천문 계산으로 구한 값이라 한국천문연구원 발표와 몇 분 차이가 날 수 있어요. 태어난 시각이 이 근처라면 <a href="/calendar">만세력</a>에서 직접 확인해 보세요.</p>
    </section>

    <section class="ilju-sec">
      <h2>${name}${isJeol ? '부터 시작하는 달' : jj(name, '이', '가') + ' 들어 있는 달'}의 글자</h2>
      <p>${isJeol
        ? `${name}${jong(name) ? '이' : '가'} 드는 시각부터 사주의 달(월주)이 바뀌어요. 해마다 그 달의 윗글자가 달라져요.`
        : `${name}${jong(name) ? '은' : '는'} 달의 한가운데라 월주가 바뀌지 않아요. 앞선 ${prev}에 시작한 달의 글자가 그대로 이어져요.`}</p>
      <ul style="margin:8px 0 0;padding-left:18px;line-height:2;">
${mrows.map(r => `        <li>${r.t.y}년 ${name}(${r.t.mo}월 ${r.t.d}일) — ${r.kr}월(${r.h}月)${r.sy !== r.t.y ? ` · ${r.sy}년 사주 연도의 마지막 달` : ''}</li>`).join('\n')}
      </ul>
    </section>
`;
  const faq = [
    [`2027년 ${name}${jong(name) ? '은' : '는'} 언제인가요?`, `${when(t27)}(한국 시간)이에요.`],
    [`${name}${jong(name) ? '은' : '는'} 무슨 뜻인가요?`, `${ye(meaning)}. 태양이 황경 ${lon}도를 지나는 때를 가리켜요.`],
    isJeol
      ? [`${name} 무렵에 태어나면 사주가 달라지나요?`, `네. ${name}${jong(name) ? '이' : '가'} 드는 시각 전후로 월주가 바뀌어요.${i === 0 ? ' 입춘은 해가 바뀌는 기준이기도 해서 띠와 연주까지 달라질 수 있어요.' : ''} 태어난 시각까지 넣어 만세력에서 확인하는 게 정확해요.`]
      : [`${name}에 월주가 바뀌나요?`, `아니요. ${name}${jong(name) ? '은' : '는'} 달 한가운데의 절기(중기)라 월주는 앞선 ${prev}에 이미 바뀌어 있어요.`],
  ];
  return {
    answer: `    <div class="answer"><p>${answer}</p></div>\n`,
    html, faqHtml: faqHtml(faq), faq, t27,
    season: SEASON_SLUG[se],
    ld: (path, headline, desc) => graph(path, headline, desc, [['24절기', '/jeolgi'], [name, path]], faq, '2026-11-16'),
    crumbs: path => crumbs([['24절기', '/jeolgi'], [name, path]]),
  };
}
