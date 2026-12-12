# Leeframes Studio Website

## 프로젝트 정보
- 순수 HTML/CSS/JS 정적 웹사이트
- Cloudflare Workers(정적 assets)로 배포 (master 브랜치 push 시 Workers Builds가 자동 배포)
- GitHub 저장소: xxx03592-beep/lsw-lab-site (private)
- 도메인: leeframes.com

## 주요 파일
- index.html: 메인 페이지
- lookbook.html: Lookbook 페이지 (meta.js / meta.css 사용, three.js 렌즈 갤러리). 맨 위에 검색엔진용 목록 .lb-static(h1 "AI lookbooks for DTC fashion and lifestyle brands" + 프로젝트 18개 article마다 h2·대표 이미지·한 줄 설명)이 .sr-only로 숨어 있고, JS가 꺼지면 lookbook-noscript.css(<noscript> 안 <link>, CSP 때문에 인라인 style 불가)가 갤러리를 치우고 목록을 보여줌. 이 목록과 CollectionPage JSON-LD의 hasPart는 tools/build-lookbook.mjs가 site-data.js(각 프로젝트의 coverAlt·desc)에서 만듦: LOOKBOOK_SETS를 고치면 `node tools/build-lookbook.mjs` 실행(목록은 손으로 고치지 말 것). 화면 아래 프로젝트 이름(#mc-title)은 h2. 카드를 눌러 나오는 사진 세로 줄은 한 프로젝트 안에서 모든 사진의 가로 너비가 같고 높이만 원본 비율대로 다름(meta.js detailSize: 가장 세로로 긴 사진이 화면에 다 들어오는 너비, 늘리거나 자르지 않음). 처음 열면 왼쪽부터 US Local Shoot, Identity(가운데, 01), Rebranding(Cleartype), cobalt: meta.js의 PLACE에서 정함, 나머지는 site-data.js 순서(site-data.js 순서는 메인 히어로 사진 배치에도 쓰여서 그대로 둠)
- 404.html: 없는 주소에 404 상태로 나가는 페이지(wrangler.jsonc assets.not_found_handling "404-page", 로컬은 serve.ps1). noindex, sitemap에 넣지 않음. 어느 깊이의 주소에서도 열리므로 CSS·JS·링크는 /로 시작하는 절대 경로
- meta-ad-creatives.html: Meta Ads 페이지. HTML은 Results 섹션(#results: h1 "Every cycle learns from the last.", 프로젝트 3개 article.lf-project, 각 사이클 article.lf-cycle에 picture/video·h3·CTR, 최고 사이클 .lf-cycle--top, 출처 줄 .lf-results__foot)이 원본이고 HTML 마크업은 그대로 둘 것. results-stage.js(스타일 meta-results.css)가 이 마크업을 읽어 고정 화면을 만듦(mockups/meta-ads-v1 바탕 + meta-ads-v2의 3번 One strip): 스크롤 한 칸 = 프로젝트 하나, 사이클 3장이 틈 없이 붙은 한 덩어리(위아래 미리보기도 붙어 있음). 처음 멈추면 사진이 차례로 밝아지고(0.15초) 위쪽 막대가 차고 CTR이 앞 사이클 값에서 이어서 올라감(첫 장은 0부터, playRow), 2·3번째 숫자 옆에 앞 사이클과의 차이(떨어지면 −). 세 장이 다 끝나면 CTR이 가장 높은 사진(.is-best)이 1.06배로 앞으로 나옴(meta-ads-v3의 6번, meta-results.css, 사이클을 한 장씩 보여 주는 휴대폰 화면(.mk-swipe)에서는 1.03배로 그 사진 차례가 끝났을 때). 카드 크기는 layout()에서 9:16 기준 크기의 20% 확대(화면이 모자라면 들어가는 만큼) 후 5% 축소, 카드가 스프링으로 늦게 따라오며 살짝 늘어나고 반동, 위아래 프로젝트는 88% 크기로 25px만 보이고 렌즈 번짐, 왼쪽 세로 메타 광고 머리줄(@브랜드명 + Sponsored), 카드 아래 "Client project 01 · 브랜드명"(멈춘 뒤 표시), 오른쪽 아래 룩북과 같은 진행 표시. 세로로 든 폰(폭 760px 이하, body.mk-swipe)은 사이클을 한 장씩: 좌우로 밀면 다음 사이클, 위아래로 밀면 다음 브랜드, 다음 사진이 오른쪽 끝에 조금 보이고(아직 안 본 사진은 살짝 어둡고 숫자는 앞에 왔을 때 올라감), 프로젝트 줄과 진행 표시는 카드 아래 한 줄, 마지막 프로젝트에서만 룩북과 같은 자리·크기의 Get a quote 버튼(.ma-cta). 원래 #results는 화면에서만 숨김(검색엔진·스크린리더용), 푸터도 숨김, Motion off 버튼을 누른 사람에게는 모션 없음, 큰 화면에서도 세트 사이 최소 24px. JS가 꺼지면 원래 섹션이 그대로 보임(styles.css의 .lf-results/.lf-cycle). 프로젝트 3개: YÄR(목걸이, CTR 1.6·1.9·2.2%), CLEAR, TYPE(반지, 1.5·2.4·2.1%), AkoiHaus(슬리퍼, 1.4·1.7·2.4%). 브랜드 표기는 로고 그대로, 순서·CTR은 사용자가 준 값. 미디어는 images/results/p1~p3-cycle-01~03(사진은 picture/srcset, p2·p3의 03은 mp4 영상: 540px 폭·소리 없음·약 0.5~0.7MB + 첫 프레임 -poster.jpg, autoplay 없이 preload="none"이고 results-stage.js가 그 프로젝트에 왔을 때만 받아 재생. 원본은 images-original/results/). 카드가 다 멈추면 애니메이션 루프도 멈추고 스크롤·리사이즈 때 다시 돎(kick())이고 파일 번호는 화면의 사이클 순서와 다름. 화면의 브랜드명은 .lf-results__meta .lf-label의 첫 항목에서 읽음. 프로필 동그라미 로고는 article.lf-project의 data-logo(images/clients/이름-profile.webp, 288px 정사각 흰 배경, 로고가 원 반지름 90% 안에 들어오게 가운데 배치). 카테고리·기간·이미지 수·앵글·계정 평균은 값이 없어서 HTML에서 뺌([ ] 자리표시를 넣지 말 것: 검색엔진·AI가 읽음. 절대 지어내지 말 것). 계정 평균을 받으면 .lf-results__foot에 <strong>1.3% link CTR</strong>처럼 넣으면 화면에 "vs avg" 줄이 나타남
- 견적 폼 완료 창의 "Got it, thank you!"는 제목이 아니라 div.q-done-title(모양은 CSS로 h2와 같게)
- 견적 폼: 따로 있던 quote 페이지는 없앰. 메인 페이지 맨 아래 #quote 섹션(맨 위 회색선 자리에 Let's talk 띠와 그 바로 아래 붙은 검정 "Got a product to show?" 띠, 그 아래 제목과 폼, 그 아래 관심 분야·예산 슬라이더·웹사이트/SNS 링크·이메일 4개)이고 스크립트는 quote-form.js, 스타일은 styles.css의 .q-*. 예전 /quote, /quote.html 주소는 worker.js가 /#quote로 301 넘김
- motion.js: 모션 스위치. 모든 페이지(index·lookbook·meta-ad-creatives·404) head 맨 앞에서 불러옴. 모션은 기본으로 모두에게 켜짐(OS "움직임 줄이기" 설정은 일부러 따르지 않음, 사용자 결정). 메뉴 맨 오른쪽(모바일은 메뉴 마지막 줄)에 JS가 "Motion off"/"Motion on" 버튼을 붙이고, 누르면 localStorage lf-motion에 저장하고 새로고침. 스크립트는 window.LF_MOTION_OFF, CSS는 html[data-motion-off] 선택자로 모션을 끔(prefers-reduced-motion 미디어쿼리는 쓰지 말 것). 새 모션을 넣으면 이 두 가지로 끌 수 있게 할 것. 스타일은 styles.css .motion-toggle
- worker.js: Cloudflare Worker. 정적 파일은 그대로 서빙하고 wrangler.jsonc run_worker_first에 적힌 주소만 처리: /api/quote(견적 폼), 옛 quote 주소 301, /lookbook.html·/meta-ad-creatives.html·/index.html을 깨끗한 주소로 301(새 페이지를 만들면 그 .html 주소도 run_worker_first에 추가), /images/results/*.mp4는 Range(206)로 잘라 보냄(정적 assets는 Range를 무시해 아이폰 Safari가 영상을 못 틀기 때문). not_found_handling 때문에 목록에 없는 주소는 worker까지 오지 않고 404.html이 나감. 견적 폼은 메일 발송(send_email 바인딩 EMAIL). Workers 무료 플랜이라 Email Routing에서 인증된 받는 주소로만 보낼 수 있어서, 받는 주소는 Cloudflare 대시보드의 QUOTE_TO 시크릿(Workers → lsw-lab-site → Settings)으로 지정함. 사이트에서 직접 보내는 자동 회신은 꺼둠(WORKER_AUTO_REPLY=on이면 켜짐, 유료 플랜 필요)
- apps-script/quote-auto-reply.gs: Gmail(script.google.com)에서 5분마다 돌며 견적 알림 메일의 Reply-To 고객에게 자동 회신. 사이트에 배포되지 않음(.assetsignore). 수정하면 script.google.com에도 다시 붙여넣어야 함
- wrangler.jsonc: Workers 배포 설정 (Workers Builds가 master push 시 사용)
- 파비콘(사이트 루트, 경로 고정): favicon.svg(로고 L + 사이트 그라데이션, 180 기준 좌표), favicon-96x96.png·favicon-144x144.png(svg와 같은 모양을 PIL로 그림), favicon.ico(16·32·48), apple-touch-icon.png(180), favicon-32.png(예전 파일, 링크 안 함). 모든 페이지 head에 ico·svg·96px·apple-touch-icon 링크
- .assetsignore: 공개하면 안 되는 파일 목록 (새 내부 파일을 추가하면 여기에도 추가)
- hero-field.js: 메인 히어로 "돋보기 필드" (site-data.js의 Meta 광고·룩북 사진으로 5줄 9:16 타일을 만들고 커서 가까운 타일을 키움, 저절로 아주 천천히(DRIFT 3px/s) 흐르고, 마우스·손가락으로 끌면 줄마다 번갈아 반대 방향으로 밀리고(1·3·5번째 줄은 끄는 쪽, 2·4번째는 반대쪽) 놓으면 던진 만큼 더 가서 멈춤. 쫀득한 느낌: 줄마다 손가락을 따라가는 속도가 달라(바깥 줄이 더 늦게 따라옴, FOLLOW) 늘어났다 모이고, 움직이는 속도만큼 줄이 기울고(skewX) 필드가 살짝 작아졌다 돌아옴(줄마다 타일을 두 벌 넣어 끊김 없이 반복), 한 화면 안에서는 중복 없음, 그리드형(콜라주) 이미지는 GRID_IMAGES로 제외, 터치 기기는 가상 커서 8자 자동 재생, 타일은 칸보다 1.08배 크고(GROW) 평소 크기는 그 88%(styles.css .lf-hero__tile과 hero-field.js apply() 두 곳을 같이 고칠 것)라서 줄 간격이 좁음, 메인 페이지는 맨 위에 있을 때만 메뉴 아래 그라데이션 없이 72px에서 딱 끊기고 스크롤하면 72→120px 그라데이션으로 바뀜(.has-mc:not(.is-scrolled) .header::before, script.js가 body에 is-scrolled를 붙임), 필드 여백은 위아래 6px로 같아서 메뉴~맨 윗줄과 맨 아랫줄~티커 간격이 같음). 히어로 높이는 화면 − 헤더 − 티커 − 10px라서 검정 티커 바가 첫 화면 안 맨 아래에 보이고 화면 끝과 10px 떨어짐(--ticker-h는 hero-field.js가 잼). 가운데 문구는 사진 영역 한가운데에 오도록 .lf-hero__center 위아래 여백을 필드와 같게(6px). 히어로 가운데 문구: 검정 띠 질문(Running ads but not selling? …, 고정 문구라 커서 근처 사진 이름으로 안 바뀜), h1 "Not just pretty. / Built to sell."(둘째 줄 회색 .lf-hero__title-2), 설명 .lf-hero__sub. 히어로 버튼과 상단 공지 띠는 없앰. 스타일은 styles.css의 .lf-hero
- image-data.js: 자동 생성 파일(손으로 고치지 말 것). 사진마다 원본 크기와 WebP/AVIF 사본(긴 변 300·600·1200px + 원본 크기)의 실제 너비, 그리고 <picture>/srcset을 만드는 도우미(imgPicture, imgSrcset, imgFit, imgFull, imgBackground). 사진을 추가·교체하면 사본과 이 파일을 다시 만들어야 함
- image-alt.js: 포트폴리오 사진 223장의 alt 텍스트(사진을 보고 작성해 승인받은 것). Lookbook·Meta Ads 페이지에서 사용. 사진을 추가하면 여기에도 추가
- images/: 각 사진 옆에 이름-300/-600/-1200.webp·.avif와 이름.webp·.avif(원본 크기), 이름.jpg(메타데이터 없는 대체 파일)가 있음. 파일당 250KB 이하. images/og/: SNS 공유 이미지(1200×630)
- images-original/: 최적화 전 원본 백업(이 컴퓨터에만 있음, .gitignore·.assetsignore로 제외. git 기록에도 원본이 남아 있음)
- zoom-view.js: Lookbook·Meta Ads 공용 확대 보기 (크게 보기에서 사진을 한 번 더 누르면 열림, 휠/핀치 확대·드래그 이동). 스타일은 styles.css 끝
- 숫자 박스(#receipts, "Exhibit A: the receipts"): 메인 페이지 검정 티커 바로 아래. Meta 광고 관리자 캠페인 한 줄 모양(table.adrow__table, 켜진 토글 + "All Leeframes creatives" / Active, to Oct 2026). 사용자가 준 고정 숫자: Brands 6, Ads 700+, Purchases 6,800+, Avg. link CTR 2.19%(E-com median 1.64%), Amount spent $112,000+. 박스가 60% 이상 보이면 숫자 5개가 Brands부터 0.25초 간격으로 차례로 나타남(script.js가 .is-seen을 붙임, 한 번만). 아래에 See every cycle(/meta-ad-creatives)·+ Add your brand(#quote). 저절로 늘어나는 숫자는 넣지 말 것(실제 값이 아님). 새 값을 받으면 index.html에서 숫자를 고칠 것. 모바일(≤760px)은 머리줄을 숨기고 라벨·값 2열. 스타일은 styles.css의 .adrow
- 후기(#testimonials): 메인 페이지 Why와 Plans 사이. 지금 1개(Brightbeed Co., Ltd. CEO Seung-hun Jeon, Meta Ads). 회사 심볼은 images/clients/brightbeed-mark.webp·.jpg(40px 동그라미). 스타일은 styles.css의 .lf-testi
- styles.css: 메인 스타일
- lookbook.css: lookbook 페이지 스타일
- meta.css: meta-ad-creatives 전용 스타일
- script.js: 메인 페이지 스크립트. FAQ 아코디언(하나 열면 나머지 닫힘)과 FAQ 맨 위 전후 비교 슬라이더(#lf-ba, 3:2 가로 틀. 60% 이상 보이면 막대가 오른쪽→왼쪽→가운데로 한 번 움직이고(styles.css lf-ba-sweep, 3초), 화면을 벗어났다 다시 오면 또 움직임, 방문자가 직접 움직이면 그 뒤로는 멈춤. 사진은 images/faq/black-bag-before(제품 사진)·black-bag-after(완성 이미지), 3:2 사진을 쓸 것, 바꾸려면 index.html의 그 두 <picture>만 바꾸면 됨)
- lookbook.js: 예전 Meta Ads 썸네일 페이지 스크립트(지금은 어느 페이지도 쓰지 않음)
- meta.js: meta-ad-creatives 스크립트
- site-data.js: 프로젝트/광고 데이터 (LOOKBOOK_SETS의 coverAlt·desc는 tools/build-lookbook.mjs가 씀)
- tools/: 사이트에 배포되지 않는 도구(.assetsignore). build-lookbook.mjs
- mockups/: 디자인 시안(배포 안 됨, .assetsignore). 로컬에서 http://localhost:5173/mockups/파일.html로 봄. meta-ads-v1: Meta Ads 결과 시안. 스크롤 한 칸 = 브랜드 하나, 그 브랜드의 사이클 3장이 가로로 나란히(사이클·CTR·평균 대비는 사진 위, Angle 문구는 넣지 말 것). 카드 크기는 JS가 화면에 맞춰 계산, 세트 사이 간격 96px(SET_GAP, 세트 안 간격 24px보다 넓게), 위아래 브랜드는 88% 크기로 25px만 보이고 사진 위 글자는 숨김, 룩북 같은 렌즈 번짐(CSS 대체: 위아래 가장자리 띠 .mk-lens(높이 (PEEK+40px)/2)의 backdrop blur + SVG #mk-chroma 색 번짐). 프로젝트 줄("Client project 01 · [Brand]", [Brand]만 검정, 이전 CTR 항목 없음)은 카드 아래 가로이고 카드가 모두 멈춘 뒤에 나타남, 진행 표시(01 ── 03)는 룩북과 같은 자리·크기(meta.css .mc-bottom/.mc-progress: 데스크톱 오른쪽 아래 gutter·28px, 모바일 왼쪽 아래 84px). 휠 한 칸·스와이프 한 번에 브랜드 하나씩, 즉시 점프해서 카드가 늦게 따라오며 늘어나는 게 모션. 세 카드가 각자 다른 속도의 스프링(FOLLOW·DAMP)으로 따라와 휘고 살짝 지나쳤다 되돌아옴(반동, 약 34·22·11px, 0.3~0.36초 안에 멈춤). 늘어남은 최대 6%이고 위아래 이미지 사이가 8px 밑으로 줄지 않게 제한(L.maxLag). 시안은 움직임 줄이기 설정을 무시함(이 PC가 reduce로 나와서), 실제 페이지에 옮길 때는 지킬 것. 사이클 라벨은 "Cycle 01"만(주차 없음), 왼쪽은 메타 광고 머리줄(프로필 동그라미 + @[brand] + Sponsored, 세로)(상품명·숫자·꺾은선·토글·없음 후보는 사용자가 1번으로 정해서 뺌; 오른쪽 CTR 눈금 레일은 사용자 요청으로 삭제, 레퍼런스 exp.fiddle.digital)
- mockups/meta-ads-v2(.html/.js/.css): 사이클 3장이 이어진 개선 과정으로 보이게 하는 시안 4개(3번이 실제 페이지에 적용됨). 화면 아래 버튼·숫자키 1~4·?v=번호로 전환: 1 Line(숫자끼리 선과 화살표로 연결), 2 Height = CTR(사진 높이가 CTR에 비례, 0부터), 3 One strip(한 덩어리로 붙고 위에 스토리식 진행 막대가 차례로 참. 사용자 요청으로 카드 20% 확대(화면이 모자라면 들어가는 만큼만) 후 5% 축소), 4 Stacked(앞 카드에서 다음 카드가 나와 겹침, 나중 카드일수록 큼). 공통: 카드가 멈추면 첫 CTR이 0에서 올라가고 다음 CTR은 앞 값에서부터 이어서 올라감. 2·3번째 숫자 옆에 앞 사이클과의 차이(+0.3, 떨어지면 −0.3 그대로). js는 results-stage.js 복사본(바뀐 곳은 v2 주석), css는 meta-results.css 위에 덧붙임
- mockups/meta-ads-v3(.html/.js/.css): CTR이 가장 높은 사진을 표시하는 시안 16개(사용자가 6번을 골라 실제 페이지에 적용함. 실제 파일을 불러오므로 이제 다른 번호에서도 1등 사진이 앞으로 나와 보임). 실제 results-stage.js·meta-results.css를 그대로 불러오고 표시만 얹음. 아래 버튼·숫자키 1~9·0(=10)·?v=번호(11~16은 버튼이나 ?v=)로 전환, 같은 번호를 다시 누르면 다시 재생: 1 Circled(숫자에 빨간 색연필 동그라미가 그려짐), 2 In colour(나머지 두 장이 흑백), 3 Label(사진 아래 흰 이름표 "Highest" + 검정 숫자)(1~3은 사용자가 별로라고 함), 4 Big number(1등 숫자가 사진 폭만큼 커짐), 5 Wider(한 덩어리 안에서 1등 사진이 1.4배 넓어지고 나머지는 0.8배), 6 Step forward(1등 사진이 1.06배로 앞으로 나옴), 7 Level(숫자와 선이 CTR에 비례한 높이로 올라감, 0 기준, 그 프로젝트의 최고 CTR이 사진 높이의 62%), 8 Print(1등 사진이 흰 테두리 인화 사진이 되어 살짝 기울어짐). 사용자는 7이 좋지만 사진을 가리는 게 싫다고 해서 숫자를 사진 밖 그래프로 뺀 것이 9 Line(사진 위쪽에 꺾은선, 점이 각 사진 가운데 위, 눈금은 모든 프로젝트 공통 1.2~2.4%)과 10 Podium(사진이 0부터 잰 CTR 높이의 막대 위에 섬, 1등 막대는 검정): 데스크톱은 사진이 폭 12%·높이 약 28% 작아지고, 모바일은 사진 크기 그대로 빈 공간을 씀. 움직이는 중과 위아래 미리보기에서는 사진이 원래 크기. 11 Clicks(1,000번 노출당 클릭 수를 점으로, 줄어든 만큼은 빈 점), 12 Growing(사진 아래 숫자가 CTR이 높을수록 큼, 비례는 아님), 13 Skyline(사진 묶음의 윗선이 CTR 꺾은선 모양으로 잘리고 숫자는 선 위, 사진 폭은 그대로). 14~16은 사진 아래에 세 사이클을 한 줄로 묶음: 14 Uplift(첫 사이클 → 최고 CTR 상승률을 큰 숫자로, 주어진 CTR로 계산: YÄR +38%, CLEAR, TYPE +60%, AkoiHaus +71%), 15 Ruler(렌즈 눈금 1.0~2.6% 위를 바늘이 이동), 16 Rows(0부터 잰 가로 막대 3줄). 세 장의 숫자가 다 올라간 뒤 0.4초에 나타남
- serve.ps1: 로컬 미리보기 서버 (port 5173)

## 작업 규칙
- 코드 수정 후 반드시 git add, commit, push까지 완료할 것
- 커밋 메시지는 변경 내용을 간결하게 한국어 또는 영어로 작성
- push하면 Workers Builds가 자동으로 재배포함. GitHub 체크가 "Preview creation failed"로 실패 표시돼도 실제 배포는 성공했을 수 있으니 대시보드 Deployments 또는 실제 사이트로 확인

## 텍스트 줄바꿈 (텍스트를 고치거나 새로 넣을 때마다 기본 적용)
- CSS는 이미 전역으로 설정돼 있음(styles.css 앞부분 타이포 블록): 본문 `text-wrap: pretty`, 제목 `text-wrap: balance`, 한국어 `word-break: keep-all`, 본문 최대 폭 65ch. 새 클래스도 이 규칙을 따르게 할 것(제목류 새 클래스는 balance 목록에 추가)
- 65ch 폭 때문에 가운데 정렬 구역의 문단이 왼쪽으로 쏠릴 수 있음: 가운데 정렬 문단에는 `margin-left/right: auto`, 공지 띠처럼 한 줄로 길게 가야 하는 문장은 `max-width: none`
- `<br>`로 줄을 나누지 말 것. 줄바꿈은 CSS(폭, balance)로 처리
- HTML 텍스트를 쓸 때 다음은 `&nbsp;`로 묶음(길면 `<span class="nowrap">`):
  - 이름: Seungwon&nbsp;Lee, Frieze&nbsp;Seoul, Korea&nbsp;University, Leeframes&nbsp;Studio, Meta&nbsp;Ads 등
  - 숫자+단위: 2&nbsp;weeks, 54&nbsp;images, $300&nbsp;/ collection
  - 쉼표·마침표 뒤 짧은 단어(1~3글자)와 a / an / the / I는 다음 단어와 묶음
  - 짧은 따옴표 구절은 통째로 묶음
  - 문장 끝도 마지막 단어들을 최대 3단어·24자까지 묶음(예: your&nbsp;launch&nbsp;date.). 문장 끝 단어가 다음 줄 맨 앞에 혼자 떨어지지 않게 함. 하이픈 단어가 끼면(new-year 등) 하이픈 뒤에서 꺾이므로 `<span class="nowrap">`로 감쌈
  - 문장 중간에서 새 문장이 시작되면(. ? ! 뒤) 첫 단어들을 최대 4단어·30자까지 묶음(예: The&nbsp;person&nbsp;who&nbsp;reads). 새 문장 첫머리가 윗줄 끝에 한두 단어만 걸리지 않고 통째로 다음 줄로 넘어감
  - " · " 구분점은 앞 항목에 붙여서(`앞&nbsp;· 뒤`) 줄 맨 앞에 오지 않게
- 수정 후 데스크톱(1440)·모바일(375)에서 한 단어만 남는 줄, 넘침, 윗줄 끝에 걸린 문장 첫머리, 다음 줄 맨 앞에 떨어진 문장 끝 단어, 어색한 줄바꿈이 없는지 확인하고, 남은 것은 사용자에게 보고

## 기술 SEO 체크 (페이지·문구·이미지를 추가하거나 고칠 때마다 항상 확인, 디자인과 보이는 문구는 그대로)
이미 맞으면 고치지 말고 "이미 됨"으로 보고. 바꾼 것은 파일별 표로 보고
1. robots.txt: 모든 크롤러 허용 + `Sitemap: https://leeframes.com/sitemap.xml`
2. sitemap.xml: 공개 페이지 전부 절대 URL, 내용이 바뀐 날 lastmod 갱신. 새 페이지를 만들면 여기에도 추가
- 주소는 .html 없는 깨끗한 주소로 통일(https://leeframes.com/lookbook, /meta-ad-creatives, 홈은 /). 실제 사이트가 .html 주소와 /index.html을 307로 넘기기 때문. sitemap·canonical·og:url·JSON-LD·llms.txt·내부 링크(href="/lookbook", "/#quote") 모두 같은 주소로. serve.ps1도 /lookbook을 lookbook.html로 서빙함
3. 페이지별 head: `<html lang="en">`, title(60자 이내)·description(155자 이내)·canonical·og:title·og:description·og:url·og:image·og:image:alt가 그 페이지 내용과 맞는지(다른 페이지 것 복사 금지). "AI lookbook", "Meta ad creatives", "DTC fashion" 같은 검색어를 자연스럽게
4. 제목 구조: 페이지마다 h1 정확히 하나(Lookbook은 숨은 목록 맨 위의 h1). 섹션 제목 역할 텍스트는 h2/h3(모양은 CSS 클래스로 유지, 예: Meta Ads 페이지의 h2.lf-chip, h3.lf-cycle__h). 페이지마다 `.sr-only` h2 하나(styles.css, display:none 금지)
5. 이미지 alt: 빈 alt·"[Brand]" 같은 자리표시·일반 alt 금지. 형식은 무엇 + 소재/색 + 용도(영어). 장식용·aria-hidden 영역은 alt="". 포트폴리오 사진은 image-alt.js
6. JSON-LD: index.html에 WebSite(name Leeframes Studio)·ProfessionalService(logo, email hello@leeframes.com, sameAs 인스타그램, founder, makesOffer: Meta Ads $500/2주·Lookbook $300/컬렉션 USD)와 FAQPage. 가격·FAQ 문구를 바꾸면 JSON-LD도 같이 고칠 것. FAQPage 답은 화면 문구와 글자까지 같게(첫 답의 "Here's what that looks like:" 포함). 다른 페이지는 CollectionPage + BreadcrumbList + Service(Lookbook $300/컬렉션, Meta Ads $500/2주, Plans 카드와 같은 값)
7. 이미지 성능: 히어로 아래 <img>는 loading="lazy"(히어로 타일은 lazy 없이 fetchpriority="high", 두 번째 반복 세트는 제외), 모든 <img>에 width/height. 200KB 넘는 jpg/png는 WebP/AVIF 사본 + <picture>/srcset(image-data.js 도우미)로, 원본 jpg는 대체 파일로 유지
- 확인 방법: 브라우저에서 세 페이지를 fetch해 lang·title/description 길이·canonical/og:url·h1 개수·sr-only h2·JSON-LD 파싱·alt/width/height/lazy 빠진 img를 한 번에 세어 봄
