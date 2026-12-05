# 학습지 카드함 (worksheets)

아이(27개월)와 함께 엄마표 학습지를 뽑을 때 쓰는 카드함입니다.
무료 프린트 학습지 **7곳**을 카드로 모아 두고, 카드를 눌러 뽑는 법을 보고 `바로 열기`로 그 사이트를 새 창에서 엽니다.

## 들어 있는 곳

| # | 사이트 | 주소 | 가입 | 나이 |
|---|---|---|---|---|
| 1 | 미래엔 맘티처 | https://mom.mirae-n.com/ | 회원가입(무료) | 만 2세~취학 전 |
| 2 | 펀맘 | https://funmom.tistory.com/ | 필요 없음 | 3~6세 |
| 3 | 일일수학 | https://www.11math.com/ | 필요 없음 | 예비초등~초6 |
| 4 | 참잘했어요 | https://www.chamjal.com/ | 필요 없음(무료분) | 유아~초등 |
| 5 | 5분프린트 | https://5minprint.com/ | 필요 없음 | 만 3세~초2 |
| 6 | Kiz Phonics | https://www.kizphonics.com/ | 일부 유료 | 4~7세 |
| 7 | KIZCLUB | https://www.kizclub.com/ | 필요 없음 | 4~8세 |

주소는 2026-12-06에 직접 열어 HTTP 200을 확인했습니다.

## 기능

- 나이(전체 / 유아 2–5세 / 예비초등–초등), 과목(한글·수학·영어·색칠·놀이) 필터
- `가입 없이` · `완전 무료` · `★ 즐겨찾기` 토글
- 카드마다 `바로 열기`(새 창), `오늘 뽑음` 도장, 즐겨찾기 별
- 요일별 `오늘의 한 장` 추천
- 27개월(띠용이) 지금 쓸 수 있는 곳에 `27개월 OK` 표시
- 저장: 즐겨찾기 `ws.fav.<id>`, 오늘 뽑은 것 `ws.prints.v1` (localStorage, 기기 안에만)

## 배포

GitHub Pages — https://iluvu817-droid.github.io/housebook/worksheets/

## 고칠 때

- `index.html`의 파일 주소에 `?v=1` 쿼리가 있습니다. `styles.css`/`app.js`를 고치면
  `?v=` 숫자와 `sw.js`의 `CACHE`(`ddiane-worksheets-v1`)를 함께 올리세요.
- 서비스워커는 `/housebook/worksheets/` 안의 요청만 다룹니다(다른 앱과 캐시 분리).
- 아이폰에서 이미 설치했다면, 새 버전은 앱을 완전히 껐다 켜면 보입니다.
