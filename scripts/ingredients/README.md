# 재고 이미지 카탈로그 파이프라인

런타임에 이미지 검색 API 를 호출하지 않습니다. 오프라인에서 한 번 수집하고,
사람이 눈으로 검수한 것만 224px WebP 정적 자산으로 만들어 앱이 읽습니다.

## 왜 런타임 검색이 아닌가

스톡 사진 API(Unsplash/Pexels)나 Wikidata 는 "대파"에 밭 사진, 시장 좌판 사진,
도마 위 사진을 무작위로 돌려줍니다. 40px 타일에 넣으면 무엇인지 알아볼 수 없습니다.
카드가 렌더될 때마다 외부 API 를 때리는 비용과 실패 처리도 따로 듭니다.

## 수집 파이프라인이 지원하는 두 출처

| 출처              | 스크립트             | 커버리지    | 품질                                   |
| ----------------- | -------------------- | ----------- | -------------------------------------- |
| TheMealDB         | `mealdb-collect.mjs` | 305건       | 흰 배경 통일. 신선식품은 매우 일관됨   |
| Wikimedia Commons | `collect.mjs`        | 나머지 49건 | 제각각. 한국 고유 재료는 여기밖에 없음 |

`mealdb-map.json` 의 `mealdb` 필드가 어느 쪽으로 갈지 정합니다.
`null` 이면 TheMealDB 에 없는 재료라 Commons 로 넘어갑니다.
실서비스용 무료 카탈로그 97건은 TheMealDB 이미지를 포함하지 않고 Wikimedia Commons의
CC BY, CC BY-SA, CC0, 퍼블릭 도메인 및 공공누리 제1유형 자료만 사용합니다.

### TheMealDB 이미지의 함정 — 카테고리마다 성격이 다릅니다

전수로 받아 본 결과가 갈립니다.

- **채소 · 과일 · 육류 · 수산물** — 흰 배경 원물 사진. 그대로 쓸 수 있습니다.
- **양념 · 가공식품 · 유제품** — 대부분 **특정 브랜드 포장 사진**입니다.
  고추장은 Annie Chun's 병, 케첩은 Heinz 병, 마요네즈는 Hellmann's 통으로 옵니다.

브랜드 제품컷은 두 가지가 걸립니다. 한국 사용자의 간장은 그 병이 아니고,
상용 서비스에 남의 상표가 박힌 사진을 싣는 것도 별개의 문제입니다.
**양념/가공식품/유제품은 검수에서 대부분 반려하고 Commons 나 자체 제작으로
돌리는 편이 낫습니다.** 신선식품 위주로만 TheMealDB 를 쓰세요.

## 순서

```bash
# 1. TheMealDB 재료 목록 + 이미지 존재 여부 확인 (992건 → 이미지 있는 것 893건)
node scripts/ingredients/mealdb-fetch.mjs

# 2. 매핑 검증 — 오타, key 중복, 정규화 후 별칭 충돌을 잡습니다
node scripts/ingredients/mealdb-validate.mjs

# 3. 이미지 내려받기 (.cache/images/, .cache/candidates.json)
node scripts/ingredients/mealdb-collect.mjs

# 4. TheMealDB 에 없는 재료는 Commons 에서
node scripts/ingredients/collect.mjs --only perilla-leaf,kimchi,doenjang,...

# 5. 검수 — 이 단계가 카탈로그 품질의 전부입니다
node scripts/ingredients/contact-sheet.mjs
#    .cache/contact-sheet.html 을 열고 판정 → review.json 을 .cache/ 에 저장

# 6. 승인된 무료 목록만 정적 자산으로 굽기 (기본 경로)
node scripts/ingredients/publish-static.mjs --dry-run \
  --review-file scripts/ingredients/review-free.json
node scripts/ingredients/publish-static.mjs \
  --review-file scripts/ingredients/review-free.json
```

## 등록 시 이미지가 없는 재료

앱은 승인 카탈로그에서 재료명과 별칭을 먼저 찾습니다. 일치하는 이미지가 없으면 이모지를
표시하고 `ingredient_image_requests`에 검수 요청을 추가합니다. 요청 실패는 재고 등록을
막지 않습니다. 같은 사용자가 같은 재료를 다시 등록해도 요청은 한 건만 남습니다.

대기열을 사용하려면 다음 마이그레이션을 Supabase에 적용해야 합니다.

```text
supabase/migrations/20260811041226_ingredient_image_requests.sql
supabase/migrations/20260811130000_ingredient_image_requests_idempotent.sql
```

대기열에는 재료명, 정규화 이름, 카테고리만 저장합니다. 수량과 소비기한은 저장하지 않습니다.
앱 사용자는 요청을 추가할 수 있지만 목록을 읽거나 상태를 바꿀 수 없습니다.

## 무료 라이선스 검수 목록

`review-free.json`에는 Commons에서 출처·라이선스·56px 카드 식별성을 확인한 이미지
97건이 들어 있습니다. TheMealDB 이용권 없이 정적 카탈로그를 만들 때 이 파일을 지정하세요.

```bash
node scripts/ingredients/publish-static.mjs --dry-run \
  --review-file scripts/ingredients/review-free.json
node scripts/ingredients/publish-static.mjs \
  --review-file scripts/ingredients/review-free.json
```

현재 무료 목록은 채소 30, 과일 15, 육류 6, 수산물 9, 유제품 5, 달걀 1,
양념 13, 가공식품 14, 기타 4건으로 구성됩니다. 새 이미지를 추가할 때는 실물 일치,
작은 카드 식별성, 상표 노출, 저작자와 라이선스를 직접 확인한 뒤 승인 키를 넣으세요.

## 정적 배포 vs Supabase

기본은 **정적**입니다. 카탈로그는 런타임에 바뀌지 않는 데이터라 DB 에 둘 이유가 적습니다.
현재 97장을 224px WebP로 구우면 약 0.70MB라 정적 자산으로 바로 서빙할 수 있습니다.

|               | 정적 (`publish-static.mjs`)             | Supabase (`publish.mjs`) |
| ------------- | --------------------------------------- | ------------------------ |
| 산출물        | `public/ingredients/*.webp` + 생성된 TS | Storage 버킷 + 테이블 행 |
| 앱 부팅       | 네트워크 왕복 없음                      | 카탈로그 쿼리 1회        |
| 비용          | 0 (정적 호스팅)                         | Storage 대역폭           |
| 카탈로그 수정 | 재배포 필요                             | 재배포 없이 가능         |

Supabase 경로를 쓰려면 `.env` 에 `VITE_INGREDIENT_CATALOG_SOURCE=supabase` 를 넣으세요.
두 경로 모두 동적 import 라, 쓰지 않는 쪽은 번들에 들어가지 않습니다.

### 낡은 판정 방지

`publish-static.mjs` 는 `review.json` 을 저장한 시각보다 이미지 파일이 나중에
바뀌었거나 승인 항목의 후보·로컬 파일이 없으면 전체 배포를 실패시킵니다. 검증을 모두
통과한 다음에만 변환 결과를 기록하므로 일부 항목만 남은 카탈로그가 배포되지 않습니다.
같은 `key` 의 사진을 교체했을 때 예전 승인이 새 사진에 따라붙는 사고도 막습니다.

## 파일

| 파일                             | 역할                                                |
| -------------------------------- | --------------------------------------------------- |
| `mealdb-map.json`                | 한글 재료명 → TheMealDB 이름 매핑. 354건            |
| `seed.json`                      | 검수 완료한 Commons 파일명을 고정한 원본 시드. 97건 |
| `normalize.mjs`                  | `src/lib/ingredient-catalog.ts` 의 정규화 규칙 사본 |
| `.cache/mealdb-ingredients.json` | TheMealDB 992건 + 이미지 존재 여부                  |
| `.cache/candidates.json`         | 수집 결과. 두 출처가 같은 모양으로 씁니다           |
| `.cache/review.json`             | 사람이 내린 판정                                    |

## mealdb-map.json 에 항목을 추가할 때

```json
{
  "key": "kebab-case",
  "name": "한글명",
  "category": "채소",
  "emoji": "🥬",
  "aliases": ["별칭"],
  "mealdb": "TheMealDB Name"
}
```

`mealdb` 이름은 반드시 `mealdb-validate.mjs` 로 확인하세요. 손으로 쓰면 틀립니다.
실제로 `lettuce`(→`Iceberg Lettuce`), `Hazlenuts`(오타가 원본에 있음),
`Tomato Ketchup`(`Ketchup` 아님)처럼 짐작이 빗나가는 이름이 많습니다.

### 별칭 충돌 주의

정규화가 수식어를 떼어냅니다. `슬라이스치즈` → `치즈` 가 되어 `치즈` 항목과
부딪히므로 별도 항목으로 둘 수 없습니다. `다진돼지고기` → `돼지고기` 도 같습니다.
`mealdb-validate.mjs` 가 이런 충돌을 경고로 알려줍니다.

## 라이선스

| 출처              | 상업적 사용                                 | 표기            |
| ----------------- | ------------------------------------------- | --------------- |
| TheMealDB         | **Patreon 서포터 등록 요구**                | 권장            |
| Wikimedia Commons | 파일마다 다름 (CC BY / CC BY-SA / CC0 / PD) | BY/BY-SA는 필수 |
| 공공누리 제1유형  | 출처 표시 조건으로 상업·변경 이용 가능      | 필수            |

생성 카탈로그에는 이미지마다 원본 URL, 저작자, 라이선스 및 라이선스 URL을 보관합니다.
설정의 `재료 이미지 출처` 화면에서 표시 의무가 있는 69건의 저작자·원본·라이선스를
확인할 수 있으며, 크기 조정과 WebP 변환 사실도 함께 알립니다. CC BY-SA 변형본에는
각 항목에 표시된 동일조건 라이선스가 적용됩니다.

**배포 전 확인:** TheMealDB 이미지를 실제 서비스에 쓰려면 서포터 등록이 먼저입니다.
