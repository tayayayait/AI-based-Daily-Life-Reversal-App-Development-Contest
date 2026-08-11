# 수산물·유제품 후보 이미지 엄격 검수

- 검수일: 2026-08-11
- 범위: `scripts/ingredients/seed.json`의 1-based 순서 52~66 (`shrimp` 새우 ~ `egg` 달걀)
- 확인 자료: `scripts/ingredients/.cache/candidates.json` 메타데이터, `scripts/ingredients/.cache/images`의 실제 수집 파일, 각 Wikimedia Commons 파일 상세 페이지 및 TheMealDB 이용약관
- 화면 기준: 원본뿐 아니라 실제 서비스 카드와 같은 56×56px 중앙 `object-fit: cover` 축소본을 육안 확인
- 승인 기준: 56px에서도 식재료 자체가 즉시 식별되고, 생물학 표본·서식지 사진·완성 요리·브랜드 포장이 아니며, CC0/PD/CC BY/CC BY-SA/공공누리처럼 상업 이용 가능한 라이선스와 완전한 출처 메타데이터를 갖춘 후보
- 결과: **승인 3건 / 반려 11건 / 후보 없음 1건**. 승인 후보는 `salted-shrimp`, `milk`, `egg`다.

## 판정표

| 순서 | key / 이름 | 판정 | 로컬 파일 | 라이선스 | 엄격 검수 사유 |
| ---: | --- | --- | --- | --- | --- |
| 52 | `shrimp` / 새우 | **REJECT** | `shrimp.jpg` | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | 라이선스와 메타데이터는 적합하다. 그러나 56px 중앙 크롭에서는 회백색의 껍질 벗긴 냉동 새우 조각이 콩·견과류 같은 덩어리로 뭉개져 새우 실루엣이 즉시 읽히지 않는다. 기존 224px 검수와 달리 이번 56px 서비스 기준에는 미달한다. [Commons 원본 정보](https://commons.wikimedia.org/wiki/File:Raw_shrimp.jpg) |
| 53 | `salted-shrimp` / 새우젓 | **APPROVE** | `salted-shrimp.jpg` | [CC BY-SA 2.0 KR](https://creativecommons.org/licenses/by-sa/2.0/kr/deed.en) | 흰 배경 중앙에 작은 새우가 촘촘히 모여 있고 붉은 수염과 몸통 형태가 56px에서도 남는다. 음식 완성품이나 포장이 아니며 `국립국어원`, 원출처, 라이선스 URL, 표시문구가 모두 있다. 배포 시 저작자·라이선스·변경 사실 표시 및 동일조건을 지켜야 한다. [Commons 원본 정보](https://commons.wikimedia.org/wiki/File:Saeu-jeot.jpg) |
| 54 | `mackerel` / 고등어 | **REJECT** | `mackerel.png` | Public domain | 식재료 사진이 아니라 NOAA의 통고등어 생물 도감형 투명 배경 이미지다. 또한 수집본은 248×150px로 작고 `licenseUrl`이 `null`, 저작자가 `Unknown authorUnknown author`로 중복·오염되어 메타데이터 완전성 기준에도 실패한다. [Commons 원본 정보](https://commons.wikimedia.org/wiki/File:Scomber_japonicus.png) |
| 55 | `squid` / 오징어 | **REJECT** | `squid.jpg` | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | Commons 설명상 플랑크톤에서 채집한 **Cranchiidae 유생** 사진이다. 투명한 유생 표본은 식용 오징어 원물과 형태가 전혀 다르고, 56px 카드에서는 낯선 해양생물로 보인다. [Commons 원본 정보](https://commons.wikimedia.org/wiki/File:Squidu.jpg) |
| 56 | `anchovy` / 멸치 | **REJECT** | `anchovy.jpg` | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | 오사카 수족관에서 촬영한 살아 있는 일본멸치 한 마리다. 앱의 재료로 기대되는 건멸치·손질 멸치가 아니라 생물 관찰 사진이며, 흐린 수조 배경까지 포함되어 56px 식재료 카드에 맞지 않는다. [Commons 원본 정보](https://commons.wikimedia.org/wiki/File:Engraulis_japonicus_01.JPG) |
| 57 | `clam` / 바지락 | **REJECT** | `clam.png` | [TheMealDB Terms of Use](https://www.themealdb.com/terms_of_use.php) | `Panamei Seafood` 상표가 큰 냉동 조개 포장 상품이고 패키지에는 완성 요리 사진도 들어 있다. 허용 대상인 표준 자유 라이선스가 아니며, 메타데이터의 `mime`, `thumbUrl`, `credit`도 비어 있다. 바지락 종 자체를 보여 주는 사진도 아니다. |
| 58 | `salmon` / 연어 | **REJECT** | `salmon.jpg` | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | 라이선스와 메타데이터는 적합하지만 물속을 헤엄치는 살아 있는 연어의 자연 관찰 사진이다. 필렛·토막 등 식재료 형태가 아니므로 생물학 피사체 제외 기준에 해당한다. [Commons 원본 정보](https://commons.wikimedia.org/wiki/File:Oncorhynchus_keta_336282130.jpg) |
| 59 | `seaweed` / 김 | **REJECT — 후보 없음** | 없음 | 없음 | `candidates.json`에 `key: seaweed` 항목이 없고 대응 로컬 파일·출처·라이선스도 없다. 승인할 후보가 없다. |
| 60 | `kelp` / 다시마 | **REJECT** | `kelp.jpg` | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | 태즈메이니아 해안의 살아 있는 젖은 켈프 군락 사진이다. 조리용 건다시마가 아니며 56px에서는 반짝이는 황갈색 해조 질감으로만 보여 재료 식별성이 낮다. [Commons 원본 정보](https://commons.wikimedia.org/wiki/File:Kelp_In_Freycinet_Tasmania.jpg) |
| 61 | `milk` / 우유 | **APPROVE** | `milk.jpg` | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) | 파란 단색 배경 앞의 유리병·주전자·잔에 담긴 흰 우유가 56px에서도 명확하다. 상표나 포장이 없고 `Daria-Yakovleva`, Commons 원본, CC0 URL과 출처 이력이 모두 기록되어 있다. [Commons 원본 정보](https://commons.wikimedia.org/wiki/File:Milk_2.jpg) |
| 62 | `cheese` / 치즈 | **REJECT** | `cheese.jpg` | [GFDL 1.2](https://www.gnu.org/licenses/old-licenses/fdl-1.2.html) (캐시 기록) | 사진 속 치즈는 식별 가능하지만 수집 메타데이터가 `GFDL 1.2`로만 기록되어 이번 허용 목록에 들지 않는다. 원본 페이지에는 FAL과 CC BY-NC-ND 대안도 있으나, FAL은 승인 목록 밖이고 NC는 상업 서비스에 부적합하다. [Commons 원본 정보](https://commons.wikimedia.org/wiki/File:Hartkaese_HardCheeses.jpg) |
| 63 | `butter` / 버터 | **REJECT** | `butter.jpg` | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) | 시장 진열대의 여러 버터 덩어리, 가격·종류 표지, 우측의 브랜드 포장 제품이 함께 잡힌 혼잡한 사진이다. 56px에서는 노란 덩어리가 치즈나 마가린과 구분되지 않고 브랜드 포장 제외 기준에도 걸린다. [Commons 원본 정보](https://commons.wikimedia.org/wiki/File:Butter_at_the_Borough_Market.jpg) |
| 64 | `yogurt` / 요거트 | **REJECT** | `yogurt.png` | [TheMealDB Terms of Use](https://www.themealdb.com/terms_of_use.php) | `LALA` 로고와 제품 문구가 전면을 차지하는 브랜드 요거트 통이다. 일반 식재료 자체가 아니라 상품 패키지이며, 표준 자유 라이선스가 아니고 `mime`, `thumbUrl`, `credit` 메타데이터도 비어 있다. |
| 65 | `cream` / 생크림 | **REJECT** | `cream.jpg` | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | 라이선스와 메타데이터는 적합하지만 흰 액체가 유리잔에서 튀는 순간만 보여 우유와 시각적으로 구분되지 않는다. 특히 56px에서는 생크림·휘핑크림이라는 의미가 전혀 남지 않아 대표 이미지로 부적합하다. [Commons 원본 정보](https://commons.wikimedia.org/wiki/File:Cream_Drop.jpg) |
| 66 | `egg` / 달걀 | **APPROVE** | `egg.png` | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | 투명 배경의 흰 달걀 한 개가 화면을 꽉 채워 56px에서도 즉시 식별된다. 포장·상표·요리 요소가 없고 저작자·출처·라이선스 메타데이터가 완전하다. 배포 크레딧은 원본 페이지 지정문구인 `Photography by User: MrX`를 포함하고, 크롭·변환 사실과 동일조건을 표시해야 한다. [Commons 원본 정보](https://commons.wikimedia.org/wiki/File:Chicken_egg.png) |

## 적용 결론

- 즉시 승인 가능: `salted-shrimp.jpg`, `milk.jpg`, `egg.png`
- 새 후보가 필요한 항목: `shrimp`, `mackerel`, `squid`, `anchovy`, `clam`, `salmon`, `seaweed`, `kelp`, `cheese`, `butter`, `yogurt`, `cream`
- 특히 `shrimp`는 기존 문서가 224px 카드 기준으로 적합 판정했지만, 이번 실제 56px 중앙 크롭에서는 대비와 실루엣이 무너져 반려했다. 더 큰 통새우 1~3마리가 단순 배경 위에 놓인 후보가 필요하다.
- 수산물은 살아 있는 개체·서식지 사진 대신 손질된 생원물 또는 건재료를 우선 검색한다. 유제품은 무상표 용기나 단순 배경의 원물 사진을 우선하고, 브랜드 포장과 액체 스플래시 연출은 제외한다.

> 이 기록은 구현용 후보 승인 검수이며 법률 자문이 아니다. CC BY/CC BY-SA 자산을 실제 배포할 때는 저작자, 원본 링크, 라이선스 링크, 변경 사실을 크레딧 화면에 보존해야 한다.
