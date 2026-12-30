# 띠용이 영어 극장

고른 영상만 골라 보는 전용 PWA — **페파피그 시즌1 52편 · 세라와 덕 시즌1 40편 · ORT 63권**.

- 배포: https://iluvu817-droid.github.io/housebook/english-tv/
- 공개 페이지이므로 실명·개인정보는 넣지 않는다(앱 이름은 `띠용이 영어 극장`).

## 기능
- 탭: 오늘 볼 편(안 본 다음 편 자동 추천) · 페파피그 (52) · 세라와 덕 (40) · ORT (63)
- 권/Stage 필터(페파피그 1~5권, 세라와 덕 1~4권, ORT Stage 1+~9)
- '봤어요' 체크 + 진행률 `n / 52` — 기기별 `localStorage` (`yongtheater.v1`)
- 큰 재생 화면 + 이전 편 / 다음 편 + 부모님용 '유튜브로 열기' 보조 링크
- 부모님 안내: 아이패드 안내된 접근, 안드로이드 앱 고정, 홈 화면 추가, 진도 초기화

## 파일
- `index.html` · `styles.css` · `app.js` · `data.js` · `manifest.webmanifest` · `sw.js`
- 아이콘: `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`

## 영상 목록 (`data.js`)
- 페파피그: 링북 1~5권 에피소드 데이터(EP16 Picnic은 `7GCOGUeWaFA`로 정정된 ID)
- 세라와 덕: 링북 1~4권 에피소드 데이터(공식 채널 업로드)
- ORT: `work_ort/books.py` 기준. 원본 영상이 사라진 Stage 5 `Castle Adventure`는 같은 책의 다른 업로드(`vaEQhPb80yA`)로 교체.
- 2026-12-30 YouTube 임베드 페이지에서 Referer(배포 주소)를 보내 확인:
  - 페파피그 52/52 · 세라와 덕 40/40 · ORT 63/63 — **155편 모두 `playableInEmbed: true`**
  - 외부 재생 제한 0편 (제한이 생기면 `data.js`의 `restricted` 배열에 video ID를 넣고 카드에 '외부 재생 제한' 표시가 뜬다)

## 재생 방식
- 유튜브 IFrame Player API(`host: https://www.youtube-nocookie.com`)로 재생:
  `rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&autoplay=1`
- 영상이 끝나면(`ENDED`) 자동으로 '봤어요'로 기록하고, 유튜브 추천 화면 대신 앱의 마무리 카드(다음 편 · 다시 보기 · 목록으로)를 덮는다.
- API 스크립트를 못 불러오면 일반 iframe 임베드로 대체된다.
- 재생 오류(임베드 차단 포함)가 나면 '유튜브로 열기' 안내가 뜬다.

> iframe에 `referrerpolicy="no-referrer"`를 주면 YouTube가 Error 153을 낸다. 기본 정책을 유지할 것.

## 고칠 때
1. `data.js` 또는 `app.js`·`styles.css` 수정
2. `index.html`의 `?v=1` 쿼리와 `sw.js`의 `CACHE` 이름을 함께 올리기
3. commit & push → GitHub Pages 반영(1~2분) 확인
