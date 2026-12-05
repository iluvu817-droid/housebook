# 🐵 오늘 뭐 하고 놀지?

1~36개월 **개월수별 놀이 144가지**와 **우리 동네(대구 달성군·다사읍) 장난감도서관·놀이공간 16곳**을 한 화면에 모은 육아 놀이 앱(PWA).

- 주소: https://iluvu817-droid.github.io/housebook/play/
- 아이폰 사파리 → 공유 → **홈 화면에 추가**로 설치

## 폴더에 있는 것

| 파일 | 설명 |
| --- | --- |
| `index.html` | 화면 뼈대 (헤더·두 탭) |
| `styles.css` | 디자인 (크림 도트 배경 · 둥근 흰 카드 · 파스텔) |
| `data.js` | **놀이 36개월 데이터 + 장난감도서관 정보 + 공식 자료 링크** |
| `app.js` | 그리기·체크 저장·탭 전환 |
| `manifest.json` | `start_url`·`scope` = `/housebook/play/` |
| `sw.js` | 오프라인 캐시 (`ddiane-play-*` 캐시만 사용) |
| `fonts/Jua-Regular.woff2` | 제목 폰트 |
| `icon-*.png` · `apple-touch-icon.png` | 앱 아이콘 |

## 고칠 때

- **놀이 내용**은 `data.js` 의 `PLAY_MONTHS` 만 고치면 돼요. 한 달 = `{ m, band, dev, plays:[{n,p,h,t}] }`, 태그는 `대근육·소근육·언어·감각·사회성`.
- **장난감도서관 정보**는 `PLAY_PLACES` (지역별 그룹 → 장소). `src: "official"` 은 공식 홈페이지 확인, `"notice"` 는 안내자료 기준.
- 파일을 고친 뒤에는 `index.html` 의 `?v=` 와 `sw.js` 의 `CACHE` 이름(`ddiane-play-v2` → `v3`)을 **함께** 올려야 아이폰에 새 버전이 보여요.
- 개인정보(실명·생년월일·집 주소)는 넣지 않고 애칭(`아띠`, `띠용이`)만 써요. 이 저장소는 공개 저장소예요.

## 확인한 출처 (2026-12-05)

- 달성군 장난감도서관 안내 — https://www.dalseong.daegu.kr/index.do?menu_id=00002186
- 달성군교육문화복지센터 장난감도서관 — http://www.dsecw.or.kr/dsecw/bbs/page.php?hid=sub02_02
- 달성군육아종합지원센터 — https://dscare.or.kr/
- 대구육아종합지원센터 이용안내 — https://daegu.childcare.go.kr/ldaegu/10000/d4_10011.jsp
- 동구육아종합지원센터 장난감도서관 — https://dong.daegu.kr/dgicare/portal/contents.do?mid=0304010000
- 수성구육아종합지원센터 장난감 나라 — https://www.suseong.kr/childcare/m3/sub3_1.asp
- 아이사랑 놀이와 학습 — https://www.childcare.go.kr (월령 구간별)
