# 여덟글자 (八字) — 오픈판

점수도 등급도 없이, 오늘의 색과 감정으로 읽는 사주.
이 저장소가 곧 배포본입니다. 빌드 과정이 없습니다.

- 서비스: https://yeodeol.kr  (구주소 eightletters-web.pages.dev 는 301로 넘어옴)
- 관리자: https://yeodeol.kr/admin
- 화면 167개(읽을거리 146편 포함) · 정적 파일 + Cloudflare Pages Functions(/api) + D1(yeodeol-db)
- 생년월일·감정 기록·일기는 방문자 기기에만 저장. 서버에는 익명 방문 숫자와, 방문자가 직접 보낸 문의·출시 알림 신청만 남음

---

## 0. 오픈판에서 달라진 것 (2026-11-17)

| 구분 | 내용 |
|---|---|
| 관리자 | `/admin` — 대시보드(오늘의 여덟 칸), **KPI 지표**, 방문·사용 통계, 문의함, **이메일 명단**, 출시 알림 신청자, 상품·가격, 공지·배너, 사업자·사이트 설정, 계정·권한(최고관리자/운영/조회), 활동 기록, 데이터·시스템 |
| 서버 | `functions/api/[[route]].js` 하나가 `/api/*`를 받음. 표는 첫 요청 때 스스로 만듦(SQL 붙여 넣기 불필요) |
| 결제 예고 | ‘11월에 열어요’ 문구 전부 정리. 상품 상태(준비 중/판매 중/잠시 멈춤/숨김)와 가격을 관리자에서 바꾸면 사이트 버튼이 따라감. 준비 중이면 이메일 출시 알림 신청, 판매 중이면 결제 링크로 이동 |
| 법적 고지 | `/terms` 이용약관, `/privacy` 개인정보처리방침, 푸터 사업자 정보(전자상거래법 제10조) — 값은 관리자 설정에서 |
| 새 화면 | `/about` 서비스 소개+FAQ, `/notice` 공지사항, `/contact` 문의하기 |
| 검색 | 네이버 소유확인 메타(홈), `rss.xml`(일주·절기 84편), sitemap 103 URL + lastmod, robots에서 /admin·/api 차단 |
| 신년 시즌 | 시간 화면에서 10월 15일~입춘 전에는 ‘다가오는 해’ 지도를 미리 펼쳐 볼 수 있음 |
| 고친 것 | 푸터 ‘전체 백업’ 버튼 연결 끊김, 신년 묶음 구성·합계 불일치(29,500원), 홈에서 안 쓰는 이미지 4장 선로딩, 정적 파일까지 함수를 거치던 것(_routes.json), 서버 코드·도구 파일이 주소로 열리던 것 |

## 0-1. 검색 노출 강화 (2026-11-28)

| 구분 | 내용 |
|---|---|
| 새 읽을거리 62쪽 | `/2027` 정미년 신년운세 + 띠별 12 · `/ilgan` 일간 10 · `/sipseong` 십성 10 · `/ohaeng` 오행 5 · `/tti` 띠 12(출생연도·만 나이·띠 궁합) · `/guide` 기초 가이드 7(사주팔자·만세력·대운·궁합·태어난 시간·입춘과 띠·삼재) |
| 글 구조 | 페이지마다 맨 위 ‘한 줄 답’ 상자 → 본문 → 자주 묻는 것 → 함께 읽기. 위치 표시(빵부스러기) 노출. AI 검색이 답을 그대로 인용하기 좋은 모양 |
| 구조화 데이터 | 모든 읽을거리와 핵심 화면 14곳에 JSON-LD(@graph): Organization · BreadcrumbList · Article · FAQPage · WebApplication · CollectionPage/ItemList, 사전은 DefinedTermSet |
| 핵심 화면 | 사주·궁합·시간·만세력·타로·주역·유형·사전·일주·절기 등 제목과 설명을 검색어 중심으로 다시 씀. 화면 아래 ‘자주 묻는 것’ 정적 문단 추가. 타로 22장·주역 64괘·유형 40·사전 목록은 HTML에 미리 채워 둠(자바스크립트 없이도 읽힘) |
| 내부 링크 | 홈 ‘더 읽을거리’를 12개 허브 링크로, 일주 60편 ↔ 일간 10편 ↔ 십성·오행·띠 서로 연결 |
| AI 검색 | `llms.txt`(사이트 안내서), robots.txt 에서 GPTBot·OAI-SearchBot·ClaudeBot·PerplexityBot·Google-Extended 등 명시 허용 |
| 색인 알림 | IndexNow 키 파일(루트의 32자리 `.txt`) + 관리자 > 사업자·사이트 설정 > ‘지금 알리기’ 버튼(빙·네이버·얀덱스에 사이트맵 전체 전송) |
| 소유확인 | 관리자 > 사업자·사이트 설정 > ‘검색엔진 소유확인’에 구글·빙 코드, 다음 웹마스터도구 한 줄을 넣으면 홈 `<head>`와 robots.txt 에 자동으로 붙음 |
| 사이트맵·RSS | sitemap 165 URL(lastmod), RSS 146편(전문 요약) |

**새 글을 더하거나 문안을 고친 뒤 순서** — 순서가 바뀌면 사이트맵·RSS가 빠집니다.

```bash
cd tools
node --import ./assets-hook.mjs gen.mjs       # 일주 60 · 절기 24 · sitemap · rss 기본
node --import ./assets-hook.mjs seo.mjs       # 읽을거리 62쪽 + sitemap·rss 합치기 + llms.txt
node --import ./assets-hook.mjs core-seo.mjs  # 핵심 화면 제목·설명·FAQ·JSON-LD·목록 채우기
cd .. && node tools/stamp.mjs                 # 버전 꼬리표
```

읽을거리 문안은 `tools/seo-data.mjs`, 핵심 화면 문안은 `tools/core-seo.mjs` 에 있어요. 세 생성기 모두 여러 번 돌려도 결과가 같습니다(표시 주석 `<!-- seo:... -->` 사이만 바꿈).
`/2027` 묶음은 시즌 글이라, 2027년 가을에 `seo-data.mjs`의 `Y2027`·`TTI_2027`을 2028 무신년으로 바꿔 한 번 더 돌리면 됩니다.

## 1. 배포하는 법 (GitHub → Cloudflare Pages)

### 기존 저장소를 그대로 쓰는 경우 (권장)

```bash
git clone https://github.com/naadaa87/eightletters-web.git
cd eightletters-web
git rm -r .                # 옛 파일 전부 제거
# 이 압축의 내용물을 폴더에 풀어 넣고
git add -A
git commit -m "v4: 화면 복구 + 일주60/절기24 + 인프라 전체"
git push
```

Pages가 GitHub에 연결되어 있으면 push만으로 배포가 끝납니다.

### 새 저장소로 시작하는 경우

1. GitHub에 새 저장소 생성 → 이 압축의 내용물을 그대로 push
2. Cloudflare 대시보드 → Workers & Pages → Create → Pages → 저장소 연결
3. 설정은 아래 표 그대로. **빌드 명령을 비워 두는 것**이 핵심입니다.

| 항목 | 값 |
|---|---|
| Framework preset | None |
| Build command | (비움) |
| Build output directory | `/` |

### 배포 직후 확인 3가지

1. `https://<프리뷰주소>/ilju/gapja` 가 열리는지 — 클린 URL 확인
2. 없는 주소(예: `/abc`)에서 **404 화면**이 뜨는지 — 홈이 뜨면 안 됩니다
3. 카카오톡에 링크를 붙여 미리보기 이미지가 뜨는지

### 반드시 지킬 것

- **`_redirects` 파일에 `.html` 재작성 규칙을 절대 넣지 마세요.**
  Pages는 `/saju.html → /saju` 자동 리다이렉트를 하므로, 반대 방향 규칙을 넣으면
  무한 리다이렉트가 됩니다. 이 버그는 로컬 `python http.server` 에서는 보이지 않습니다.
- 도메인이 또 바뀌면 전체 치환 후 정적 페이지를 재생성하세요.
  ```bash
  grep -rl "yeodeol.kr" . --include="*.html" --include="*.xml" --include="*.txt" \
    --include="*.mjs" --include="*.js" | xargs sed -i 's/yeodeol\.kr/새주소/g'
  cd tools && node --import ./assets-hook.mjs gen.mjs
  ```
  `functions/_middleware.js` 의 `PRIMARY` 값도 함께 바꿔야 합니다.

### Cloudflare 설정 (이미 해 둠)

| 항목 | 값 |
|---|---|
| D1 데이터베이스 | `yeodeol-db` |
| Pages > 설정 > 바인딩 | D1 · 변수 이름 `DB` → `yeodeol-db` (Production) |
| 환경변수 | 필요 없음. `ADMIN_SETUP_KEY`를 넣으면 첫 계정 설정 키로 그 값이 우선함 |

바인딩을 바꾼 뒤에는 **다시 배포**해야 적용됩니다(배포 목록 > 최신 배포 > Retry deployment, 또는 아무 커밋이나 푸시).

### 관리자 첫 계정

1. `https://yeodeol.kr/admin` 접속 → ‘처음 한 번만 — 최고관리자 만들기’
2. 전달받은 일회용 설정 키 + 아이디 + 이름 + 비밀번호
3. 만들고 나면 설정 화면은 다시 열리지 않음. 이후 계정은 ‘계정·권한’에서 추가(임시 비밀번호 → 첫 로그인 때 변경)

### 정적 파일 버전 꼬리표

JS·CSS는 하루 캐시됩니다. 화면 코드를 고쳐 배포할 때는 꼭 꼬리표를 갱신하세요.

```bash
node tools/stamp.mjs        # 모든 /assets/js·css 주소에 ?v=새버전
```

### 방문 통계

관리자 > 방문·사용 통계에서 봅니다. 날짜별 숫자의 합만 저장하고, 쿠키·IP·기기 번호는 남기지 않습니다.
브라우저의 추적 거부(GPC/DNT)를 켠 방문은 세지 않습니다. Cloudflare Web Analytics를 함께 켜도 충돌하지 않습니다.

### KPI 지표

관리자 > KPI 지표. 숫자를 **도달 → 머무름 → 첫 경험 → 습관 → 확산 → 수익** 순서로 묶고,
같은 길이의 직전 기간과 나란히 놓아 늘었는지 줄었는지까지 보여 줍니다.

북극성 지표는 **기록을 남긴 기기**(감정 날씨·세 줄·오늘의 한 가지 중 하나라도 남긴 기기, `day_kept`)입니다.
방문자 수보다 이 숫자가 서비스의 상태를 정직하게 말해 줍니다.

이달의 목표를 적어 두면 달성률과 "이 속도면 월말에 약 N" 이 함께 보입니다 (`kpi_goals` 표, 운영 권한 이상).

머문 시간·읽어 내린 비율·이탈률은 2026-11-18 배포부터 재기 시작했습니다. 그 이전 날짜는 값이 없어 `—` 로 보입니다.
머문 시간은 **화면이 실제로 보이는 동안만** 셉니다. 다른 탭에 가 있는 동안은 멈추고, 2초 미만은 보내지 않습니다.

| 쌓이는 곳 | 무엇 |
|---|---|
| `vis` / `d2` | 방문(30분 묶음) · 그 방문에서 두 번째 화면을 연 횟수 → 이탈률 |
| `dwell` / `dwelln` | 머문 시간의 합(초)과 잰 횟수 → 평균 |
| `pdwell` / `pdwelln` | 화면별 머문 시간 |
| `scroll` / `scrolln` | 화면별 읽어 내린 비율(%) |
| `ev.day_kept` | 기록을 남긴 기기 (기기당 하루 한 번) |

### 이메일 명단

관리자 > 이메일 명단. **여덟글자에는 회원가입이 없습니다.** 지금 '가입자'라 부를 수 있는 사람은
출시 알림을 신청하며 스스로 이메일을 적어 준 분들뿐이고, 같은 주소는 한 사람으로 셉니다.
이메일은 가려서 보여 주고, 열어 보거나 내려받으면 활동 기록에 남습니다.
알림 발송 후 30일이 지나면 자동으로 파기되며 명단에서도 사라집니다.

---

## 2. 무엇이 들어 있나 — 화면 167개

| 구역 | 화면 |
|---|---|
| 매일 | `/` 오늘의 색 · `/record` 기록 · `/saju` 내 사주 |
| 상품 | `/gunghap` 궁합 · `/time` 시간 · `/report` 리포트 진열대 · `/charm` 부적과 배치 |
| 도구 | `/calendar` 만세력 |
| 읽을거리 | `/tarot` 타로 · `/juyeok` 주역 64괘 · `/type` 40유형 · `/dict` 지식 사전 45항목 |
| 정적 유입 | `/ilju` + 일주 60페이지 · `/jeolgi` + 절기 24페이지 · `/2027` + 띠별 12 · `/ilgan` 10 · `/sipseong` 10 · `/ohaeng` 5 · `/tti` 12 · `/guide` 7 |
| 안내 | `/about` 소개·FAQ · `/notice` 공지 · `/contact` 문의 · `/terms` 약관 · `/privacy` 방침 |
| 시스템 | `/share` 공유 뷰어(noindex) · `404.html` · `/admin` 관리자(noindex) |

인프라: `robots.txt` · `sitemap.xml`(165 URL) · `rss.xml` · `llms.txt` · IndexNow 키 파일 · `manifest.json`(PWA) · `_headers`(캐시·보안) ·
파비콘/아이콘 5종 · OG 이미지 9종.

## 3. 종합진단 68건 반영 현황

| 심각도 | 결과 |
|---|---|
| A급 12건 | **12건 해소** — 화면 7개 복구·신설, 죽은 링크 0, 404/robots/sitemap/OG/manifest, 40유형 실데이터화, 계측 안내 |
| B급 23건 | **21건 해소** — 첫 방문 맛보기, og:url/twitter/JSON-LD, 일주60·절기24, 서머타임 보정, 백업/가져오기, 삭제 확인, 키 통일(el.*, 자동 이전), 지도 3~5장, 2층 무료 개방 등. *잔여 2건은 서버 필요: 실결제 연동(B-20/23은 예고·관심저장으로 대체 완료, 결제 자체는 11월 서버 오픈 몫)* |
| C급 33건 | **33건 해소** — 대비(--mute 4.0:1), 터치 타깃 전부 36px+, skip link, aria-live, 다크 모드, 인쇄, 접힘 종이감, 인주 도장, tabular-nums, 강 자동 스크롤, 기록 재배치, 빈 상태 등 |

유료 전문(3·4층, 잠긴 달 등)은 **의도적으로 이 저장소에 없습니다**.
클라이언트에 넣는 순간 개발자 도구로 열리기 때문입니다(진단 17-2).
결제 서버가 열릴 때 서버 응답으로만 내려보내세요.

## 4. 폴더 구조

```
/                  화면 21 + 404 + 인프라 파일(_headers · _routes.json · robots · sitemap · rss · manifest)
/admin/            관리자 (index.html · admin.js · admin.css)
/ilju/ /jeolgi/    일주 60 · 절기 24 (정적 생성)
/2027/ /ilgan/ /sipseong/ /ohaeng/ /tti/ /guide/   읽을거리 62쪽 (tools/seo.mjs 생성)
/assets/           css · js(saju 엔진, app 공통, content 문안) · img · icons
/functions/        _middleware.js(301·비공개 파일 차단) · api/[[route]].js · _shared/(db·auth·http·public·admin)
/tools/            gen.mjs(일주·절기·sitemap·rss) · seo.mjs + seo-data.mjs(읽을거리·llms.txt) · core-seo.mjs(핵심 화면 검색 보강) · docs.mjs(소개·공지·문의·약관·방침) · stamp.mjs(버전 꼬리표)
serve.py           정적 화면만 볼 때 (python3 serve.py → :8021). API까지 보려면 npx wrangler pages dev . --d1 DB=local
test.mjs · t2.mjs  엔진 검증 (node test.mjs)
```

일주·절기 문안을 고치려면 `assets/js/content3.js` 수정 후:

```bash
cd tools && node --import ./assets-hook.mjs gen.mjs && node --import ./assets-hook.mjs seo.mjs && node --import ./assets-hook.mjs core-seo.mjs && node docs.mjs && cd .. && node tools/stamp.mjs
# 일주·절기 84 + 읽을거리 62 + 핵심 화면 보강 + sitemap·rss·llms.txt + 문서 5화면 → 버전 꼬리표
```

## 5. 계산 방식 (전부 공개)

- 연주: 입춘(태양 황경 315°) · 월주: 12절 오호둔 · 일주: 율리우스 적일 (JDN+49)%60 · 시주: 오자둔 **조자시**
- **서머타임 자동 보정**: 1948–51 · 1955–60 · 1987–88 시행 구간 출생은 시계 시각에서 1시간을 되돌려 계산하고 화면에 알립니다
- 절기는 표가 아니라 태양 황경 직접 계산 — 연도 제한 없음
- 검증: `node test.mjs && node t2.mjs` (지지관계 14쌍 · 기상도 · 대운 역행 · 세운/월건)

## 6. 데이터 원칙

- 생년월일·감정 기록·일기는 `localStorage`의 `el.*` 키에만 저장 (구버전 `yeodeol.*`는 첫 방문 시 자동 이전)
- 회원가입 없음 · 백업은 기록 화면·푸터의 "내 기록 백업"(JSON 파일)으로
- 서버(D1)에 남는 것: 날짜별 익명 숫자(`stats_daily`), 문의(`inquiries`), 출시 알림 이메일(`waitlist`), 운영 설정·상품·공지·KPI 목표, 관리자 계정·활동 기록
- 머문 시간·읽어 내린 비율도 날짜별 **합계와 잰 횟수**로만 쌓습니다. 누가 얼마나 머물렀는지는 어디에도 남지 않습니다
- 자동 파기: 알림 이메일은 발송 후 30일·신청 후 1년, 문의는 처리 후 3년, 활동 기록 2년 (대시보드를 열 때 정리)

## 6-1. API

| 주소 | 하는 일 |
|---|---|
| `GET /api/config` | 공지·띠 배너·상품 상태·사업자 정보 (엣지 60초 캐시) |
| `POST /api/e` | 익명 방문·기능 사용 숫자 (sendBeacon) |
| `POST /api/inquiry` | 문의 접수 (숨은 칸·속도 제한) |
| `POST /api/notify` | 출시 알림 신청 (동의 필수) |
| `/api/admin/kpi?days=` | KPI — 현재 기간과 직전 같은 기간을 함께 계산 (7·30·90·180일) |
| `/api/admin/kpi/goals` | 이달의 목표 저장 (PUT, 운영 이상) |
| `/api/admin/members` | 이메일 명단 — 같은 주소를 한 사람으로 묶어 돌려줌 |
| `/api/admin/*` | 관리자 — HttpOnly 세션 쿠키, 같은 출처 + `x-admin` 헤더, 역할별 권한, 로그인 15분 잠금 |

## 7. 브랜드 문구 규칙 (수정 시 유지)

점수·등급·퍼센트 없음 / 액운·흉일·"조심하세요" 없음 / 느낌표 없음 /
"결제하고 보기" 대신 "이어서 읽기" / 모든 해석의 끝은 오늘 할 수 있는 한 가지.
