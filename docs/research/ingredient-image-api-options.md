# 식재료 이미지 API·데이터 소스 조사

> 작성일: 2026-08-11  
> 범위: 식재료 이미지의 오프라인 수집, 사람 검수, 정적/Supabase 카탈로그 배포에 적합한 공식 API·데이터 소스 비교  
> 주의: 아래 내용은 기술·운영 검토이며 법률 자문이 아니다. 요금제와 이용 조건은 출시 전 다시 확인해야 한다.

## 결론

현재 프로젝트에는 **TheMealDB를 기본 소스로 쓰고, 한국 고유 재료나 의미가 맞지 않는 항목만 Wikimedia Commons/Openverse로 보완하는 방식**이 가장 적합하다. 공개·상업 앱에서는 TheMealDB의 paid supporter/commercial tier를 사용하고 요구되는 출처 표기를 적용해야 한다.

Pixabay와 Pexels는 자동 일괄 수집원이 아니라 **검수자가 직접 검색·선택하는 무료 보조 경로**로 제한하는 편이 안전하다. 검색 결과의 구도와 배경이 일정하지 않아 자동 `top1` 선택은 품질이 낮고, Pixabay는 자동 대량 쿼리와 영구 hotlink도 허용하지 않는다.

런타임에는 외부 검색 API를 호출하지 않는다. 수집 단계에서 후보를 `pending`으로 저장하고 사람이 승인한 이미지만 WebP로 내려받아 정적/Supabase 카탈로그에 등록한다. 승인 항목이 없으면 이모지로 끝내는 흐름을 유지한다.

## 현재 프로젝트 기준선

- 프런트엔드는 React/TanStack, 데이터 계층은 Supabase를 사용한다.
- `scripts/ingredients` 파이프라인은 **오프라인 수집 → 사람 검수 → 정적/Supabase 카탈로그** 순서로 작동하며, 런타임 검색을 하지 않는다.
- `mealdb-validate` 결과 354건 중 TheMealDB가 305건(86.2%)을 담당하고 Commons/이모지 fallback이 49건(13.8%)이다.
- 현재 생성 카탈로그는 재검수 대기 상태라 8건만 활성화되어 있다. 전체 354건 대비 2.3%이므로, 소스 확대보다 승인 기준과 재검수 처리량을 먼저 안정화해야 한다.

이 수치는 TheMealDB가 이미 대부분의 일반 재료를 포괄한다는 점을 보여준다. 남은 문제는 더 많은 검색 API를 붙이는 일이 아니라, 영문명 매핑 오류와 한국 재료의 의미 차이를 사람이 판별하고 근거 메타데이터를 남기는 일이다.

## 후보 비교

| 후보 | 비용·호출 조건 | 이미지와 검색 특성 | 상업 사용·표기·저장 조건 | 현재 프로젝트 적합성 |
|---|---|---|---|---|
| **TheMealDB** | 개발 키 `1`은 무료. 공개·상업 앱은 paid supporter/commercial tier 필요 | 투명 배경의 ingredient artwork로 작은 타일의 일관성이 높음. 영문 ingredient name 매핑 필요 | API 반환 콘텐츠를 복사·수정할 수 있음. paid usage에는 요구되는 source 표기 적용 | **1순위**. 현재 305/354건을 이미 매칭하며 기존 파이프라인과 가장 잘 맞음 |
| **Wikimedia Commons / Openverse** | 무료. Openverse에서 `license_type=commercial` 필터 사용 가능 | 한국 고유 재료와 세부 품종을 찾기 좋지만 사진별 구도·배경이 다름 | 파일마다 저작자, 원본 URL, CC/PD 라이선스, 상업 허용 여부, SA 조건을 확인해야 함. Openverse는 라이선스를 보증하지 않음 | **2순위 보완재**. 자동 승인 금지, 파일 단위 검수 필수 |
| **Pixabay** | 기본 100 requests/60s. 응답은 24시간 캐시. `lang=ko`, `category=food`, `colors=transparent` 지원 | 한국어 검색과 투명 배경 필터 가능. 검색 결과의 의미·스타일 편차가 큼 | 콘텐츠는 무료 상업 사용 가능하나 standalone 재배포, 상표 등 제한 존재. 자동 대량 쿼리 금지, 영구 hotlink 금지이므로 서버에서 파일을 내려받아야 함 | **사람이 실행하는 fallback**. 자동 batch/top1 수집에는 부적합 |
| **Pexels** | 기본 무료 한도 200 requests/hour, 20,000/month. `locale=ko-KR` 지원 | 일반 스톡 사진 중심이라 작은 식재료 타일의 구도·배경 일관성이 낮음 | 상업 사용 가능. API를 사용한 화면에 Pexels 링크 필요, photographer credit 권장 | **사람이 실행하는 fallback**. 후보 미리보기와 선택 UI에 적합 |
| **Spoonacular** | 무료 50 points/day와 backlink 조건. 유료는 월 $29부터 | 영어만 지원. 100/250/500 크기의 일관된 ingredient image 제공 | user-requested data는 1시간만 캐시할 수 있고 사용 종료 시 삭제해야 함 | **제외**. 영구 로컬/Supabase 카탈로그와 충돌 |
| **Fruits-360** | 무료 GitHub 데이터셋, API 없음 | 과일·채소·견과·씨앗 일부를 흰 배경으로 일관되게 제공 | CC BY-SA 4.0. 상업 사용 가능하나 저작자 표기와 변경물의 동일조건변경허락 의무 존재 | **제한적 보완재**. 커버리지가 좁고 SA 배포 설계가 필요 |
| **Unsplash** | 무료 API | 고품질 스톡 사진이지만 재료 단독 타일에 맞지 않는 구도가 많음. 한국어 검색은 beta이며 별도 contact 필요 | API는 이미지 hotlink와 Unsplash/photographer attribution을 요구 | **비추천**. 현재의 로컬 WebP 카탈로그 방식과 맞지 않음 |
| **Edamam** | 월 $14부터 | Food Database 응답에 image 필드 제공 | 자동 수집·저장 제한과 attribution 의무 존재 | **제외**. 영구 카탈로그 목적과 맞지 않음 |
| **Open Food Facts** | 무료 | 일반 식재료가 아니라 상품 패키지 사진 중심 | 이미지는 CC BY-SA 조건 | **제외**. generic ingredient 대표 이미지로 의미가 맞지 않음 |

### 공식 출처

- TheMealDB: [API](https://www.themealdb.com/api.php), [Terms of Use](https://www.themealdb.com/terms_of_use.php), [FAQ](https://www.themealdb.com/faq.php)
- Pixabay: [API documentation](https://pixabay.com/api/docs/), [Content License summary](https://pixabay.com/service/license-summary/)
- Pexels: [API documentation](https://www.pexels.com/api/documentation/), [License](https://www.pexels.com/license/), [공식 JavaScript SDK](https://github.com/pexels/pexels-javascript)
- Wikimedia/Openverse: [Commons 재사용 안내](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia), [Openverse API](https://api.openverse.org/), [MediaWiki Imageinfo API](https://www.mediawiki.org/wiki/API:Imageinfo)
- Spoonacular: [Food API documentation](https://spoonacular.com/food-api/docs), [Pricing](https://spoonacular.com/food-api/pricing)
- Fruits-360: [원본 이미지 저장소](https://github.com/fruits-360/fruits-360-original-size)
- Unsplash: [API documentation](https://unsplash.com/documentation), [API Terms](https://unsplash.com/api-terms)
- Edamam: [Food Database API](https://developer.edamam.com/food-database-api)
- Open Food Facts: [라이선스 안내](https://openfoodfacts.github.io/openfoodfacts-server/api/tutorials/license-be-on-the-legal-side/)

## 권장 소스 전략

### 1. TheMealDB를 기본 카탈로그로 유지

TheMealDB의 투명 배경 artwork는 크기가 작은 재료 카드에서 가장 일관된 결과를 낸다. 현재 검증에서도 86.2%를 포괄하므로 교체보다 영문 canonical name과 한국어 alias의 정확도를 높이는 편이 효율적이다.

공개·상업 서비스 전환 전에는 supporter/commercial tier 등록과 필수 source 표기를 완료한다. 각 레코드에는 최소한 `provider`, `providerKey`, `sourceUrl`, `retrievedAt`, `reviewStatus`를 남겨 접근 등급과 출처를 추적할 수 있게 한다.

### 2. 한국 고유 재료는 Commons/Openverse로 보완

대파, 깻잎, 미나리처럼 영문 일반명 하나로 형태를 정확히 표현하기 어려운 재료는 Openverse에서 상업 이용 가능 후보를 찾고 Commons 원본 페이지에서 라이선스를 다시 확인한다. Openverse의 `license_type=commercial`은 후보 축소용 필터일 뿐 승인 근거가 아니다.

승인 시 저작자, 작품 제목, 원본 파일 URL, 라이선스명·URL, 변경 여부를 함께 저장한다. CC BY-SA 파일을 자르거나 배경 제거한 결과물은 동일조건변경허락 의무가 배포 방식에 미치는 영향을 별도로 검토해야 한다.

### 3. Pixabay/Pexels는 검수자 주도 fallback으로 제한

자동화 작업이 미매칭 재료마다 두 API를 순회하거나 첫 검색 결과를 채택해서는 안 된다. 검수자가 특정 재료의 검색을 요청하고, 후보를 비교한 뒤 하나를 승인하는 흐름으로 제한한다.

Pixabay는 응답을 24시간 캐시하고, 승인한 원본을 서버에서 내려받아 처리한다. 영구 hotlink는 사용하지 않는다. Pexels 결과를 API 기반 화면에 표시할 때는 Pexels 링크를 제공하고 photographer credit을 함께 노출하는 방식을 기본값으로 삼는다.

## 권장 수집·승인 흐름

```text
한국어 canonical ingredient
  → 승인된 alias 조회
  → TheMealDB 영문명 후보 생성
  → 정확 일치 후보를 pending 저장
  → 의미·형태·배경·권리 사람 검수
  → 불일치하면 Commons/Openverse 후보 검수
  → 그래도 없으면 검수자가 Pixabay/Pexels 검색
  → 승인 이미지를 서버에서 다운로드·WebP 변환
  → 출처/라이선스/저작자 메타데이터와 함께 정적/Supabase 등록
  → 승인 이미지가 없으면 emoji fallback
```

핵심 상태는 `pending`, `approved`, `rejected`로 분리한다. 런타임은 `approved` 레코드만 읽으며, 외부 검색 결과나 `pending` 이미지는 사용자에게 제공하지 않는다.

권장 레코드 필드는 다음과 같다.

| 필드 | 목적 |
|---|---|
| `canonicalKey` | 앱 내부에서 바뀌지 않는 식재료 키 |
| `displayNameKo` | 한국어 표시명 |
| `aliasesKo`, `aliasesEn` | 계란/달걀처럼 입력 표현을 canonical key로 통합 |
| `provider`, `providerKey` | 소스와 소스 측 영문명·ID 추적 |
| `sourcePageUrl`, `sourceFileUrl` | 출처 확인과 재검수 |
| `author`, `license`, `licenseUrl` | 표기와 라이선스 준수 |
| `localWebpPath` | 런타임이 읽는 로컬/스토리지 자산 |
| `reviewStatus`, `reviewedAt` | 미검수 이미지 노출 방지 |
| `transformNotes` | 크롭, 배경 제거, 리사이즈 등 변경 기록 |

## 매핑 예시

아래 값은 alias와 우선 검색어의 예시다. 실제 활성화는 이미지 자체를 확인한 뒤 승인한다.

| 한국어 canonical | 입력 alias | TheMealDB 우선 매핑 | 보완 검색어 | 검수 포인트 |
|---|---|---|---|---|
| 달걀 | `계란`, `달걀` | `Eggs` | Commons/Openverse: `chicken egg ingredient` | 날계란/삶은 달걀/프라이 이미지를 혼동하지 않고 범용 대표 이미지인지 확인 |
| 대파 | `대파` | `Spring Onions` 후보 | Commons/Openverse: `Welsh onion`, `대파` | spring onion과 한국 대파는 굵기·형태가 다를 수 있으므로 자동 승인 금지. 쪽파 alias는 별도 canonical로 유지 |
| 돼지고기 | `돼지고기`, `돈육` | `Pork` | Commons/Openverse: `raw pork ingredient` | 삼겹살·목살 등 특정 부위를 일반 `Pork`에 합치지 않음. 생고기 대표 이미지인지 확인 |
| 양상추 | `양상추` | `Iceberg Lettuce` | Commons/Openverse: `iceberg lettuce`, `양상추` | 배추·로메인·잎상추와 구분. 서비스의 canonical 정의가 결구 양상추라면 iceberg 형태를 우선 |

대파처럼 번역어가 일대일로 대응하지 않는 재료는 `providerKey`를 그대로 정답으로 취급하지 않는다. 한국어 canonical과 영어 검색어를 분리하고, 검수자가 승인한 연결만 alias lookup에 넣어야 한다.

## 주요 위험과 대응

| 위험 | 영향 | 대응 |
|---|---|---|
| 영문명은 일치하지만 실제 재료가 다름 | 잘못된 이미지가 전체 alias에 전파됨 | 문자열 일치와 이미지 승인을 분리하고, 형태가 다른 재료는 canonical key도 분리 |
| 자동 `top1` 결과의 품질 편차 | 음식 완성 사진, 포장 상품, 엉뚱한 품종이 노출됨 | 모든 신규 이미지를 `pending`으로 저장하고 사람 승인 전에는 비노출 |
| 라이선스·표기 메타데이터 누락 | 상업 배포 또는 재사용 조건 위반 가능 | 원본 URL·저작자·라이선스·변경 내역을 이미지와 함께 저장하고 배포 시 attribution 생성 |
| CC BY-SA 변경물 처리 오류 | 가공 WebP의 배포 조건이 제품 정책과 충돌할 수 있음 | SA 자산을 별도 표시하고, 변경·배포 조건을 검토한 뒤 승인 |
| API 약관과 영구 카탈로그 충돌 | 캐시 만료 후에도 자산이 남거나 hotlink 의무 위반 | Spoonacular·Edamam·Unsplash를 제외하고, 허용된 소스만 서버 다운로드 |
| 요금제·약관 변경 | 기존 수집 방식이 새 조건과 어긋남 | `provider`, `retrievedAt`, 약관 검토일을 기록하고 출시 전·정기적으로 재검토 |
| 현재 승인 데이터 부족 | fallback보다 이모지가 과도하게 노출됨 | 354건 전량을 자동 활성화하지 말고, 사용 빈도가 높은 재료부터 8건 단위로 재검수 확대 |

## 최종 권고

1. TheMealDB 305건은 상업 등급과 출처 표기 조건을 충족한 뒤 우선 재검수한다.
2. 남은 49건은 한국 고유 재료를 먼저 분류하고 Commons/Openverse의 파일별 권리를 확인한다.
3. Pixabay/Pexels는 검수 화면에서 사용자가 직접 실행하는 검색으로만 제공한다.
4. 모든 후보는 `pending → 사람 검수 → WebP 저장 → alias lookup`을 거치며, 미승인 항목은 이모지로 표시한다.
5. Spoonacular, Unsplash, Edamam, Open Food Facts는 캐시·hotlink·저장 조건 또는 이미지 성격이 현재 영구 카탈로그와 맞지 않으므로 도입하지 않는다.
