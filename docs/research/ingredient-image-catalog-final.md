# 식재료 이미지 카탈로그 최종 검수 보고서

검수일: 2026-08-11  
대상: 냉장고 재고 카드용 식재료 이미지 97건

## 결론

- 97건 전부를 Wikimedia Commons의 상업 이용 가능한 이미지로 고정했다.
- TheMealDB 이미지는 최종 무료 카탈로그에 포함하지 않았다.
- 인물, 브랜드 포장, 식물 꽃·서식지, 독버섯, 완성 요리처럼 식재료명과 맞지 않는 자동 검색 결과를 교체했다.
- 원본과 `56×56px` 카드 표시를 함께 확인했고, 앱 배포본은 `224×224px` 이내 WebP로 만들었다.
- 생성 결과는 97개, 총 733,406바이트(약 0.70MiB)다.

## 범위

| 분류     | 건수 |
| -------- | ---: |
| 채소     |   30 |
| 과일     |   15 |
| 육류     |    6 |
| 수산물   |    9 |
| 유제품   |    5 |
| 달걀     |    1 |
| 양념     |   13 |
| 가공식품 |   14 |
| 기타     |    4 |
| 합계     |   97 |

## 라이선스 분포

| 라이선스                        | 건수 |
| ------------------------------- | ---: |
| CC BY-SA 2.0/2.0 KR/2.5/3.0/4.0 |   51 |
| CC BY 2.0/3.0/4.0               |   17 |
| CC0                             |   16 |
| Public domain                   |   12 |
| 공공누리 제1유형                |    1 |
| 합계                            |   97 |

CC BY 및 CC BY-SA 68건과 공공누리 제1유형 1건은 설정의 `재료 이미지 출처` 화면에서
저작자, Commons 원본, 라이선스 링크와 `크기 조정·WebP 변환` 사실을 표시한다.
CC BY-SA로 제공된 이미지의 변환본은 해당 항목에 표시된 동일조건 라이선스를 유지한다.

Wikimedia Commons의 공식 재사용 안내는 파일마다 표시 조건이 다르고, 저작자·라이선스·변경
사실 표시 및 ShareAlike 조건을 확인해야 한다고 설명한다.

- https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia
- https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia/licenses

공공누리 제1유형은 출처 표시를 조건으로 영리 목적 이용과 2차적 저작물 작성이 가능하다.

- https://www.kogl.or.kr/info/licenseType1.do

## 품질 기준

1. 재료 자체가 카드의 주 피사체인가
2. 중앙 `object-cover` 또는 앱의 `object-contain` 축소에서도 식별되는가
3. 브랜드·상표·사람·불필요한 포장이 없는가
4. 식용 상태 또는 냉장고에 보관하는 형태인가
5. NC, ND, 라이선스 미상, GFDL-only가 아닌가
6. 원본 URL, 저작자, 라이선스, 라이선스 URL을 저장했는가

## 세부 검수 기록

- [채소 1차 검수](./catalog-review-vegetables.md)
- [과일·육류 1차 검수](./catalog-review-fruit-meat.md)
- [수산물·유제품 1차 검수](./catalog-review-seafood-dairy.md)
- [양념·가공식품 1차 검수](./catalog-review-condiments-processed.md)
- [기존 화면 잔여 재료 12건](./remaining-ingredient-image-sources.md)

개별 원본 URL과 최종 저작자·라이선스 정보는
`src/lib/ingredient-catalog.generated.ts`에 97건 모두 포함되어 있다.

## 남은 운영 원칙

- 새 재료는 이모지로 안전하게 표시하고 `ingredient_image_requests` 대기열에 한 번만 추가한다.
- 대기열 항목은 자동 검색 결과를 즉시 노출하지 않고 같은 검수 절차를 거쳐 카탈로그에 추가한다.
- Commons의 파일 설명과 라이선스 정보에는 보증이 없으므로, 파일 교체 또는 분쟁 통지가 있을 때
  해당 항목을 재검수한다.
