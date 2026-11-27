/* tools/core-seo.mjs — 기존 핵심 화면의 검색 정보 보강
   제목·설명, 구조화 데이터(JSON-LD), 자바스크립트 없이도 읽히는 안내·FAQ, 목록 화면의 미리 채운 본문.
   여러 번 돌려도 같은 결과가 나오도록 <!-- seo:… --> 표시 사이만 바꿉니다.
   사용: cd tools && node --import ./assets-hook.mjs core-seo.mjs   (gen.mjs · seo.mjs 다음에) */
import { readFileSync, writeFileSync } from 'fs';
import { STEMS } from '../assets/js/saju.js';
import { DICT, HEX, TRIGRAM, STEM_P, SEASON4, typeName } from '../assets/js/content3.js';
import { TAROT } from '../assets/js/content.js';

const SITE = 'https://yeodeol.kr';
const ESC = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const J = v => JSON.stringify(v).replace(/</g, '\\u003c');
const ORG = { '@type': 'Organization', '@id': `${SITE}/#org`, name: '여덟글자', url: `${SITE}/`, logo: `${SITE}/assets/icons/icon-512.png` };
const app = (name, path, desc) => ({
  '@type': 'WebApplication', name, url: SITE + path, description: desc, inLanguage: 'ko-KR',
  applicationCategory: 'LifestyleApplication', operatingSystem: 'Web', isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' }, publisher: { '@id': `${SITE}/#org` },
});
const webpage = (type, name, path, desc, extra = {}) => ({ '@type': type, name, url: SITE + path, description: desc, inLanguage: 'ko-KR', isPartOf: { '@type': 'WebSite', name: '여덟글자', url: `${SITE}/` }, ...extra });

const LINKS = {
  '2027 신년운세': '/2027', '사주팔자란?': '/guide/saju-palja', '만세력 보는 법': '/guide/manseryeok', '대운이란?': '/guide/daeun',
  '궁합 보는 법': '/guide/gunghap', '태어난 시간을 모를 때': '/guide/birth-time', '띠는 언제 바뀔까?': '/guide/tti-ipchun', '삼재란?': '/guide/samjae',
  '일간 10': '/ilgan', '오행': '/ohaeng', '십성 10': '/sipseong', '열두 띠': '/tti', '일주 60': '/ilju', '24절기': '/jeolgi', '사주 용어 사전': '/dict',
  '사주 기초 가이드': '/guide', '내 사주': '/saju', '궁합': '/gunghap', '만세력': '/calendar', '시간 — 올해의 지도': '/time', '이용약관': '/terms',
  '오늘의 운세': '/', '부적과 배치': '/charm',
};

/* ═══ 화면별 내용 ═══ */
const PAGES = {
  'saju.html': {
    path: '/saju', title: '무료 사주 풀이 — 생년월일로 보는 내 사주팔자',
    desc: '생년월일과 태어난 시간으로 내 사주팔자 여덟 글자를 무료로 세워 드려요. 일간, 오행 분포, 오늘의 결까지 점수 없이 읽어요. 가입 없이, 기록은 내 기기에만 남아요.',
    ld: d => [app('여덟글자 사주 계산기', '/saju', d)],
    h: '여덟글자 사주 풀이는 이렇게 계산해요',
    intro: ['생년월일과 태어난 시간을 넣으면 연·월·일·시 네 기둥, 여덟 글자를 세워요. 해는 입춘, 달은 절기, 하루는 자시를 기준으로 바뀌고, 절기는 표에서 베끼지 않고 태양의 위치로 직접 계산해요.',
      '결과에서는 나를 대표하는 일간, 태어난 계절, 다섯 오행의 분포를 먼저 보여 드려요. 점수나 좋고 나쁨 대신 어떤 기운에 힘이 실렸는지, 비어 있는 기운은 생활에서 어떻게 채우면 좋은지로 읽어요.',
      '입력한 생년월일은 서버로 보내지 않고 지금 쓰는 기기에만 저장돼요. 가입도 로그인도 필요 없어요.'],
    faq: [['사주 풀이는 정말 무료인가요?', '네. 여덟 글자, 오행 분포, 오늘의 결은 모두 무료예요. 더 길게 읽는 리포트만 따로 있고, 그것도 첫 부분은 먼저 열어 드려요.'],
      ['태어난 시간을 모르면요?', '시간을 비워 두면 시주를 빼고 여섯 글자로 읽어요. 일간과 오행의 큰 흐름은 그대로 보여요.'],
      ['음력 생일로 넣어도 되나요?', '양력 생일 기준이에요. 음력 생일만 알면 양력으로 바꿔서 넣어 주세요. 윤달이면 윤달 여부까지 확인해야 해요.'],
      ['다른 사이트와 결과가 달라요.', '자시 기준(조자시·야자시), 서머타임 보정, 절기 경계 시각 차이 때문인 경우가 많아요. 여덟글자는 조자시와 서머타임 보정을 써요.']],
    links: ['사주팔자란?', '만세력 보는 법', '일간 10', '오행', '십성 10', '2027 신년운세'],
  },
  'gunghap.html': {
    path: '/gunghap', title: '무료 궁합 — 점수 없이 보는 두 사람 사주 궁합',
    desc: '두 사람의 생년월일로 보는 무료 사주 궁합. 점수 대신 일간·일지·오행으로 관계의 날씨를 설명해요. 연인·동료·가족·친구로 바꿔 읽고, 상대 생일을 몰라도 링크로 초대할 수 있어요.',
    ld: d => [app('여덟글자 궁합', '/gunghap', d)],
    h: '여덟글자 궁합은 세 가지를 봐요',
    intro: ['두 사람의 일간이 서로 돕는지, 다듬는지, 끌리는 짝(천간합)인지 봐요. 그다음 태어난 날의 아랫글자(일지)끼리 붙는지(육합), 마주 서는지(충) 보고, 마지막으로 한 사람에게 비어 있는 오행을 다른 사람이 채워 주는지 봐요.',
      '결과는 점수가 아니라 맑음·구름·소나기 같은 관계의 날씨로 보여 드려요. 판정이 아니라 어디서 잘 맞고 어디서 엇갈리는지 알려 주는 사용 설명서예요. 연인뿐 아니라 동료, 가족, 친구 사이로도 바꿔 읽을 수 있어요.'],
    faq: [['궁합 점수는 왜 없나요?', '숫자 하나로 줄이면 어디서 맞고 어디서 엇갈리는지가 사라져요. 대신 관계의 날씨와 서로를 대하는 방법을 알려 드려요.'],
      ['상대 생년월일을 모르면요?', '링크로 초대해 상대가 직접 입력하게 할 수 있어요. 상대의 정보는 상대 기기에만 남아요.'],
      ['띠 궁합과 무엇이 다른가요?', '띠 궁합은 태어난 해 한 글자만 보지만, 여기서는 태어난 날(일주)을 중심으로 봐서 생활 속 궁합이 더 잘 드러나요.']],
    links: ['궁합 보는 법', '열두 띠', '일간 10', '오행'],
  },
  'time.html': {
    path: '/time', title: '2027 신년운세·이달의 운세·대운 — 사주로 펼치는 시간 지도',
    desc: '내 사주로 펼치는 올해의 지도와 이달의 결, 열 해 단위 대운, 절기마다 오는 편지. 2027년 정미년 열두 달을 미리 펼쳐 볼 수 있어요. 길일·흉일 대신 시기의 성질을 읽어요.',
    ld: d => [app('여덟글자 시간 — 신년운세·대운', '/time', d)],
    h: '시간 화면에서 볼 수 있는 것',
    intro: ['올해의 지도는 입춘부터 다음 입춘까지 열두 달에 각각 성질의 이름을 붙인 달력이에요. 그달의 간지가 내 일간과 어떤 관계인지로 읽어요. 10월 15일부터 입춘 전까지는 다가오는 해의 지도도 미리 펼칠 수 있어서, 지금은 2027년 정미년 열두 달을 볼 수 있어요.',
      '대운은 열 해마다 바뀌는 큰 흐름이에요. 지금 어느 구간에 서 있는지, 앞뒤 구간은 어떤 성질인지 보여 드려요. 절기 편지는 보름마다 계절이 바뀌는 날에 도착해요.'],
    faq: [['2027년 신년운세도 볼 수 있나요?', '네. 내 여덟 글자를 만든 뒤 이 화면에서 2027년 열두 달 지도를 펼쳐 볼 수 있어요. 띠별 2027년 운세는 2027 신년운세 페이지에 따로 정리해 두었어요.'],
      ['길일과 흉일은 알려 주지 않나요?', '좋은 날과 나쁜 날을 가르는 대신, 무엇을 하기 좋은 시기인지 성질로 읽어요.'],
      ['대운을 보려면 무엇이 필요한가요?', '생년월일, 태어난 시간(모르면 비워도 돼요), 성별이 필요해요. 대운의 방향이 성별과 태어난 해의 음양으로 정해지기 때문이에요.']],
    links: ['2027 신년운세', '대운이란?', '24절기', '띠는 언제 바뀔까?'],
  },
  'record.html': {
    path: '/record', title: '감정 기록·세 줄 일기 — 일진과 함께 쓰는 하루',
    desc: '한 번 눌러 남기는 감정 날씨와, 그날의 일진이 건네는 질문으로 쓰는 세 줄 일기. 한 달이 쌓이면 감정 달력과 월말 편지로 돌아와요. 기록은 내 기기에만 저장돼요.',
    ld: d => [app('여덟글자 기록', '/record', d)],
    h: '감정 날씨와 세 줄 일기',
    intro: ['오늘 마음의 날씨를 한 번 눌러 남기면, 그날의 일진과 함께 기록돼요. 한 달이 지나면 어떤 기운의 날에 어떤 마음이었는지 감정 달력과 월말 편지로 돌아와요.',
      '세 줄 일기의 질문은 날마다 바뀌어요. 그날의 일진이 내 일간과 맺는 관계(십성)에 따라, 편재의 날에는 스쳐 간 기회를, 상관의 날에는 삼킨 말을 물어요.'],
    faq: [['기록은 어디에 저장되나요?', '지금 쓰는 기기에만 저장돼요. 서버로 보내지 않아요. 기기를 바꿀 때는 ‘내 기록 백업’ 파일로 옮기세요.'],
      ['세 줄 일기 질문은 어떻게 정해져요?', '오늘의 일진이 내 일간에게 어떤 십성인지에 따라 열 가지 결의 질문 가운데 하나를 골라요.']],
    links: ['오늘의 운세', '십성 10', '일간 10'],
  },
  'report.html': {
    path: '/report', title: '사주 리포트 — 궁합·신년운세·대운을 깊이 읽기',
    desc: '관계 설명서, 말투 사전, 올해의 지도, 열 해의 강, 신년 묶음까지. 여덟글자 리포트는 첫 부분을 결제 전에 먼저 열어 드려요. 광고도, 겁주는 문장도 없어요.',
    ld: d => [webpage('CollectionPage', '여덟글자 리포트', '/report', d)],
    h: '리포트는 이렇게 열려요',
    intro: ['모든 리포트는 무료 구간을 먼저 드리고, 마음이 동하면 접힌 부분을 펼치는 방식이에요. 무료 구간만으로도 쓸 수 있도록 넉넉하게 열어 두었어요.',
      '리포트마다 다루는 질문이 달라요. 두 사람의 관계, 말이 상대에게 닿는 방식, 한 해 열두 달의 성질, 지금 건너는 대운 구간처럼 하나의 질문을 길게 읽어요.'],
    faq: [['결제 전에 무엇을 볼 수 있나요?', '모든 리포트의 첫 부분을 무료로 먼저 열어 드려요.'],
      ['환불은 어떻게 하나요?', '열람 전이면 결제일로부터 7일 안에 전액 환불돼요. 자세한 기준은 이용약관 제8조에 있어요.']],
    links: ['2027 신년운세', '궁합 보는 법', '대운이란?', '이용약관'],
  },
  'charm.html': {
    path: '/charm', title: '나에게 맞는 부적 — 오행으로 찾는 행운의 색과 배치',
    desc: '내 사주에서 비어 있는 오행을 찾아, 채워 주는 색·시간·자리·글자를 알려 드려요. 겁주는 부적이 아니라 생활에서 쓰는 배치표예요.',
    ld: d => [app('여덟글자 부적과 배치', '/charm', d)],
    h: '여덟글자의 부적은 배치표예요',
    intro: ['여덟 글자 가운데 비어 있거나 적은 오행을 찾아, 그 기운을 부르는 색, 시간, 자리, 활동을 한 장으로 정리해요. 액막이가 아니라 생활에서 쓰는 사용법이에요.',
      '목은 초록과 아침, 화는 다홍과 한낮, 토는 황토와 늦은 오후, 금은 흰빛과 저녁, 수는 먹빛과 밤에 가까워요.'],
    faq: [['부적이 꼭 필요한가요?', '아니요. 여덟글자의 부적은 비어 있는 기운을 생활에서 채우는 방법을 한 장에 정리한 거예요. 없다고 나쁜 일이 생기지 않아요.'],
      ['행운의 색은 어떻게 정해져요?', '여덟 글자 중 비어 있거나 적은 오행의 색을 골라요.']],
    links: ['오행', '내 사주', '사주팔자란?'],
  },
  'calendar.html': {
    path: '/calendar', title: '만세력 — 생년월일 간지·절기 무료 계산기',
    desc: '생년월일과 태어난 시간을 넣으면 연주·월주·일주·시주 여덟 글자와 그날의 절기를 바로 계산해요. 입춘·절기 경계와 서머타임까지 보정하는 무료 만세력이에요.',
    ld: d => [app('여덟글자 만세력', '/calendar', d)],
    h: '여덟글자 만세력의 계산 기준',
    intro: ['연주는 입춘(태양 황경 315°)에, 월주는 열두 절(節)에 바뀌어요. 일주는 율리우스 적일로 계산하고, 시주는 오자둔을 따라요. 밤 11시부터를 다음 날로 보는 조자시 기준이에요.',
      '절기는 표에서 베끼지 않고 태양의 위치로 직접 계산해서 연도 제한이 없어요. 1948~51년, 1955~60년, 1987~88년 여름의 서머타임 출생은 한 시간을 되돌려 계산해요.'],
    faq: [['만세력이 뭔가요?', '생년월일시를 천간·지지 여덟 글자로 바꿔 주는 달력이에요.'],
      ['음력 날짜도 되나요?', '양력 날짜를 넣어 주세요. 음력 생일은 양력으로 바꿔서 넣으면 돼요.'],
      ['절기 경계에 태어났어요.', '절기 바뀌는 시각을 분 단위로 계산해서 월주와 연주를 정해요. 경계 두 시간 안이면 화면에 알려 드려요.']],
    links: ['만세력 보는 법', '24절기', '태어난 시간을 모를 때', '내 사주'],
  },
  'tarot.html': {
    path: '/tarot', title: '오늘의 타로 한 장 — 무료 타로 운세',
    desc: '하루 한 장, 메이저 아르카나 22장 가운데 오늘의 카드를 일진에 맞춰 골라 드려요. 카드의 뜻과 오늘 해 볼 일 하나까지 무료로 볼 수 있어요.',
    ld: d => [app('여덟글자 오늘의 타로', '/tarot', d)],
    h: '오늘의 타로는 이렇게 골라요',
    intro: ['메이저 아르카나 22장 가운데 한 장을 그날의 날짜와 일진으로 골라요. 같은 날에는 같은 카드가 나와서, 아침에 본 카드를 저녁에 다시 꺼내 볼 수 있어요.',
      '카드의 뜻은 겁주는 말 없이 한 줄로 풀고, 오늘 해 볼 일 하나를 함께 건네요.'],
    faq: [['오늘의 타로는 날마다 바뀌나요?', '네, 날마다 한 장씩 바뀌어요.'],
      ['메이저 아르카나 22장은 무엇인가요?', '0번 바보부터 21번 세계까지 22장의 큰 카드예요. 이 화면 아래에 장마다 뜻을 한 줄로 정리했어요.']],
    links: ['오늘의 운세', '사주 기초 가이드'],
    prefill: { id: 'tGrid', html: () => TAROT.map((c, i) => `<div class="tarot-cell"><b>${i}. ${ESC(c[0])}</b><p>${ESC(c[1])}</p></div>`).join('') },
  },
  'juyeok.html': {
    path: '/juyeok', title: '주역 64괘 풀이 — 오늘의 괘와 괘 이름 뜻',
    desc: '주역 예순네 괘를 현대어로 풀었어요. 오늘의 일진에서 고른 괘 하나와 상괘·하괘의 뜻, 오늘 해 볼 일 하나를 무료로 볼 수 있어요.',
    ld: d => [app('여덟글자 주역', '/juyeok', d)],
    h: '주역 괘는 이렇게 읽어요',
    intro: ['주역의 괘는 위 괘(상괘)와 아래 괘(하괘), 두 개의 팔괘가 겹친 모양이에요. 팔괘는 하늘(乾)·못(兌)·불(離)·우레(震)·바람(巽)·물(坎)·산(艮)·땅(坤) 여덟 가지라, 겹치면 예순네 괘가 돼요.',
      '괘 이름은 위아래 자연물을 이어 붙여 읽어요. 화천대유는 불(화)이 하늘(천) 위에 있는 괘, 지천태는 땅(지)이 하늘(천) 위에 있는 괘예요. 오늘의 괘는 그날의 일진에서 상괘와 하괘를 정해 골라요.'],
    faq: [['오늘의 괘는 어떻게 뽑나요?', '오늘의 일진(예순 갑자 가운데 오늘의 두 글자)에서 상괘와 하괘를 정해 예순네 괘 가운데 하나를 골라요.'],
      ['괘 번호는 무엇인가요?', '전통적인 문왕 괘 순서의 번호예요. 1번 중천건, 2번 중지곤으로 시작해요.']],
    links: ['오늘의 운세', '사주 용어 사전'],
    prefill: { id: 'jGrid', html: () => { let g = ''; for (let u = 0; u < 8; u++) for (let l = 0; l < 8; l++) { const [nm, n] = HEX[`${u}${l}`]; g += `<div class="hex-cell"><span class="sym">${TRIGRAM[u].sym}<br>${TRIGRAM[l].sym}</span><b>${n}. ${nm}</b></div>`; } return g; } },
  },
  'type.html': {
    path: '/type', title: '사주 성격 유형 40가지 — 일간과 태어난 계절로 보는 나',
    desc: '일간 열 가지와 태어난 계절 네 가지를 겹친 마흔 가지 성격 유형. 봄에 난 큰 나무부터 겨울의 봄비까지, 생년월일로 내 유형을 무료로 찾아요.',
    ld: d => [webpage('CollectionPage', '여덟글자 마흔 가지 유형', '/type', d)],
    h: '마흔 가지 유형은 이렇게 나와요',
    intro: ['태어난 날의 일간 열 가지(갑목~계수)와 태어난 계절 네 가지(봄·여름·가을·겨울)를 겹쳐 마흔 가지 유형을 만들었어요. 같은 큰 나무라도 봄에 난 나무와 겨울에 난 나무는 필요한 게 달라요.',
      '계절은 태어난 달의 지지로 정해요. 인·묘·진월은 봄, 사·오·미월은 여름, 신·유·술월은 가을, 해·자·축월은 겨울이에요.'],
    faq: [['내 유형은 어떻게 알아요?', '내 사주 화면에서 생년월일을 넣으면 일간과 태어난 계절로 유형이 바로 나와요.'],
      ['MBTI와 같은 건가요?', '아니에요. 성격 검사가 아니라 태어난 날과 계절의 글자로 정해지는 분류라, 바뀌지 않는 대신 쓰는 법이 여러 갈래예요.']],
    links: ['일간 10', '내 사주', '사주팔자란?'],
    prefill: { id: 'tGrid', html: () => STEM_P.map((st, si) => SEASON4.map((se, ei) => `<div class="type-cell"><span class="tn">${typeName(si, ei)}</span><span class="ts">${STEMS[si]} 일간 · ${['봄', '여름', '가을', '겨울'][ei]}생</span></div>`).join('')).join('') },
  },
  'dict.html': {
    path: '/dict', title: '사주 용어 사전 — 일간·오행·십성·대운·용신 뜻',
    desc: '사주팔자, 천간, 지지, 일간, 오행, 십성, 합·충·형·파·해·원진, 대운·세운, 용신까지. 헷갈리는 명리 용어를 겁주는 말 없이 한 줄로 풀었어요.',
    ld: d => [webpage('WebPage', '여덟글자 사주 용어 사전', '/dict', d), {
      '@type': 'DefinedTermSet', '@id': `${SITE}/dict#terms`, name: '여덟글자 사주 용어 사전', inLanguage: 'ko-KR',
      hasDefinedTerm: DICT.map(t => ({ '@type': 'DefinedTerm', name: t.t, alternateName: t.h, description: t.d, url: `${SITE}/dict#${encodeURIComponent(t.t)}`, inDefinedTermSet: `${SITE}/dict#terms` })),
    }],
    h: '용어를 더 자세히 읽고 싶다면',
    intro: ['사전의 풀이는 한 줄이에요. 오행, 일간, 십성, 띠처럼 자주 묻는 말은 따로 자세히 정리해 두었어요. 처음이라면 사주팔자의 뜻부터 읽어 보세요.'],
    faq: [['사주 공부는 어떤 용어부터 알면 되나요?', '사주팔자 → 천간과 지지 → 일간 → 오행 → 십성 순서로 알면 대부분의 풀이를 읽을 수 있어요.']],
    links: ['사주팔자란?', '일간 10', '오행', '십성 10', '열두 띠', '대운이란?'],
    prefill: { id: 'dList', html: () => DICT.map(d => `<div class="dict-item" id="${ESC(d.t)}"><b>${ESC(d.t)}</b><span class="h">${ESC(d.h)}</span><p>${ESC(d.d)}</p></div>`).join('') },
  },
  'ilju.html': {
    path: '/ilju', title: '일주 60 — 갑자부터 계해까지 일주별 성격 풀이',
    desc: '태어난 날의 두 글자, 일주 예순 가지를 하나씩 풀었어요. 갑자일주부터 계해일주까지 자주 하는 것, 오해받기 쉬운 지점, 잘 쓰는 법을 점수 없이 읽어요.',
    ld: d => [webpage('CollectionPage', '여덟글자 일주 60', '/ilju', d)],
    h: '일주와 일간, 무엇이 다를까',
    intro: ['일간은 태어난 날의 윗글자 하나, 일주는 윗글자와 아랫글자 두 글자예요. 일간이 큰 성질이라면 일주는 그 성질이 어떤 자리에 앉았는지까지 보여 줘요. 같은 갑목이라도 갑자일주와 갑오일주는 결이 달라요.'],
    faq: [['내 일주는 어떻게 찾나요?', '내 사주나 만세력 화면에 생년월일을 넣으면 일주가 바로 나와요. 태어난 시간을 몰라도 일주는 정해져요.'],
      ['좋은 일주, 나쁜 일주가 있나요?', '없어요. 예순 일주는 각자 잘 쓰는 법이 다를 뿐이에요.']],
    links: ['일간 10', '만세력', '사주팔자란?', '궁합 보는 법'],
  },
  'jeolgi.html': {
    path: '/jeolgi', title: '24절기 — 절기의 뜻과 날짜, 사주의 달',
    desc: '입춘부터 대한까지 스물네 절기의 뜻과 풍습, 사주에서 달이 바뀌는 기준을 정리했어요. 2027년 절기 날짜와 시각도 함께 볼 수 있어요.',
    ld: d => [webpage('CollectionPage', '여덟글자 24절기', '/jeolgi', d)],
    h: '절기와 사주',
    intro: ['사주의 달은 음력 1일이 아니라 절기로 바뀌어요. 스물네 절기 가운데 입춘·경칩·청명·입하·망종·소서·입추·백로·한로·입동·대설·소한, 열두 절이 달의 경계예요. 한 해는 입춘에 시작해요.',
      '2027년 스물네 절기의 날짜와 시각은 2027 신년운세 페이지에 표로 정리해 두었어요.'],
    faq: [['2027년 입춘은 언제인가요?', '2027년 2월 4일 오전 10시 47분 무렵(한국 시간)이에요.'],
      ['절기는 음력인가요?', '아니에요. 절기는 태양의 위치로 정하는 양력 기준이라 해마다 날짜가 거의 같아요.']],
    links: ['2027 신년운세', '만세력 보는 법', '띠는 언제 바뀔까?'],
  },
  'index.html': {
    path: '/', keepTitle: true,
    ld: () => [],
    h: '여덟글자에 대해 자주 묻는 것',
    intro: [],
    faq: [['여덟글자는 어떤 서비스인가요?', '점수도 등급도 없이, 오늘의 색과 감정으로 사주를 읽는 무료 서비스예요. 오늘의 운세, 내 사주, 궁합, 신년운세, 만세력을 가입 없이 쓸 수 있어요.'],
      ['오늘의 운세는 어떻게 정해져요?', '오늘의 일진(예순 갑자 가운데 오늘의 두 글자)에서 오행의 색과 문장을 계산해요. 내 사주를 만들면 일진이 내 일간과 맺는 관계까지 더해 읽어요.'],
      ['2027년 신년운세도 있나요?', '네. 2027 정미년 띠별·일간별 운세와 삼재띠, 절기 날짜를 정리해 두었어요. 내 사주로는 시간 화면에서 2027년 열두 달 지도를 펼칠 수 있어요.'],
      ['내 정보는 안전한가요?', '생년월일과 기록은 지금 쓰는 기기에만 저장되고 서버로 가지 않아요.']],
    links: ['2027 신년운세', '사주 기초 가이드', '일간 10', '오행', '십성 10', '열두 띠'],
  },
};

/* ═══ 적용 ═══ */
const between = (s, tag, inner) => {
  const re = new RegExp(`<!-- seo:${tag} -->[\\s\\S]*?<!-- /seo:${tag} -->`);
  return re.test(s) ? s.replace(re, `<!-- seo:${tag} -->${inner}<!-- /seo:${tag} -->`) : null;
};
let n = 0;
for (const [file, C] of Object.entries(PAGES)) {
  const f = '../' + file;
  let s = readFileSync(f, 'utf8');
  const full = C.title ? `${C.title} — 여덟글자` : null;
  if (full) {
    s = s.replace(/<title>[^<]*<\/title>/, `<title>${ESC(full)}</title>`);
    s = s.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${ESC(full)}">`);
  }
  if (C.desc) {
    s = s.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${ESC(C.desc)}">`);
    s = s.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${ESC(C.desc)}">`);
  }
  if (!/name="robots"/.test(s)) s = s.replace(/<link rel="canonical"/, '<meta name="robots" content="index, follow, max-image-preview:large">\n<link rel="canonical"');
  if (!/type="application\/rss\+xml"/.test(s)) s = s.replace(/<link rel="manifest"[^>]*>/, m => `${m}\n<link rel="alternate" type="application/rss+xml" title="여덟글자 읽을거리" href="${SITE}/rss.xml">`);

  // 구조화 데이터
  const graph = [ORG, ...C.ld(C.desc || ''),
    ...(C.path !== '/' ? [{ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: '여덟글자', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: (C.title || '').split(' — ')[0], item: SITE + C.path }] }] : []),
    { '@type': 'FAQPage', mainEntity: C.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }];
  const ldTag = `\n<script type="application/ld+json">${J({ '@context': 'https://schema.org', '@graph': graph })}</script>\n`;
  s = between(s, 'ld', ldTag) ?? s.replace(/(<link rel="stylesheet" href="\/assets\/css\/style\.css[^"]*">)/, `<!-- seo:ld -->${ldTag}<!-- /seo:ld -->\n$1`);

  // 자바스크립트 없이도 읽히는 안내 · FAQ
  const body = `
  <section class="block seo-about" aria-labelledby="seoH-${C.path.replace(/\W/g, '') || 'home'}">
    <h2 id="seoH-${C.path.replace(/\W/g, '') || 'home'}">${ESC(C.h)}</h2>
${C.intro.map(p => `    <p>${ESC(p)}</p>`).join('\n')}
    <div class="faq">
${C.faq.map(([q, a]) => `      <details><summary>${ESC(q)}</summary><p>${ESC(a)}</p></details>`).join('\n')}
    </div>
    <div class="rel-links" aria-label="함께 읽기">${C.links.map(k => `<a href="${LINKS[k]}">${ESC(k)}</a>`).join('')}</div>
  </section>
  `;
  s = between(s, 'body', body) ?? s.replace(/\n<\/main>/, `\n<!-- seo:body -->${body}<!-- /seo:body -->\n</main>`);

  // 목록 화면 미리 채우기 (자바스크립트가 돌면 같은 자리를 다시 그려요)
  if (C.prefill) {
    const re = new RegExp(`(<div[^>]*id="${C.prefill.id}"[^>]*>)(<!-- seo:pre -->[\\s\\S]*?<!-- /seo:pre -->)?(</div>)`);
    if (!re.test(s)) throw new Error(`${file}: #${C.prefill.id} 자리를 찾지 못했어요`);
    s = s.replace(re, `$1<!-- seo:pre -->${C.prefill.html()}<!-- /seo:pre -->$3`);
  }
  writeFileSync(f, s);
  n++;
}

/* 홈의 ‘더 읽을거리’ — 새 읽을거리까지 */
{
  const f = '../index.html';
  let s = readFileSync(f, 'utf8');
  const inner = `
    <p style="font-size:14px;color:var(--sub);line-height:2;margin:0;">
      새해를 앞두고 <a href="/2027" style="color:var(--brand-deep);font-weight:700;">2027 정미년 신년운세</a> ·
      처음이라면 <a href="/guide" style="color:var(--brand-deep);font-weight:700;">사주 기초 가이드</a> ·
      태어난 날의 한 글자 <a href="/ilgan" style="color:var(--brand-deep);font-weight:700;">일간 10</a> ·
      목화토금수 <a href="/ohaeng" style="color:var(--brand-deep);font-weight:700;">오행</a> ·
      비견부터 정인까지 <a href="/sipseong" style="color:var(--brand-deep);font-weight:700;">십성</a> ·
      출생연도와 띠 궁합 <a href="/tti" style="color:var(--brand-deep);font-weight:700;">열두 띠</a> ·
      태어난 날 두 글자의 이야기 <a href="/ilju" style="color:var(--brand-deep);font-weight:700;">일주 예순 편</a> ·
      계절이 바뀔 때마다 한 통 <a href="/jeolgi" style="color:var(--brand-deep);font-weight:700;">절기 스물네 통</a> ·
      용어가 낯설 때 <a href="/dict" style="color:var(--brand-deep);font-weight:700;">지식 사전</a> ·
      하루 한 장 <a href="/tarot" style="color:var(--brand-deep);font-weight:700;">타로</a> ·
      오늘의 괘 <a href="/juyeok" style="color:var(--brand-deep);font-weight:700;">주역</a> ·
      여덟 글자 계산기 <a href="/calendar" style="color:var(--brand-deep);font-weight:700;">만세력</a>
    </p>
  `;
  const re = /(<div class="sec-head"><h2>더 읽을거리<\/h2>[^\n]*\n)(?:<!-- seo:more -->[\s\S]*?<!-- \/seo:more -->\n*|\s*<p style="font-size:14px;color:var\(--sub\);line-height:2;margin:0;">[\s\S]*?<\/p>\n)/;
  if (!re.test(s)) throw new Error('홈의 더 읽을거리 자리를 찾지 못했어요');
  s = s.replace(re, `$1<!-- seo:more -->${inner}<!-- /seo:more -->\n`);
  writeFileSync(f, s);
}
console.log(`핵심 화면 ${n}개 보강 · 홈 읽을거리 갱신`);
