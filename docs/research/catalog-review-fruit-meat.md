# 과일·육류 Commons 후보 엄격 검수 (seed 31~51)

- 검수일: 2026-08-11
- 범위: `scripts/ingredients/seed.json` 31~51번(사과~소시지)
- 근거: `scripts/ingredients/.cache/candidates.json`의 후보 메타데이터, `scripts/ingredients/.cache/images`의 실제 수집 파일, 각 Wikimedia Commons 파일 페이지
- 승인 기준: 56px 안팎의 작은 카드에서도 재료가 즉시 식별되고, 꽃·식물학 도판·엉뚱한 대상·완성 요리·브랜드 포장이 아니며, 상업 사용 가능한 라이선스와 저작자·출처·라이선스 메타데이터가 모두 존재해야 함
- 결과: **승인 11건 / 반려 10건**

## 판정표

| # | key / 이름 | 판정 | 캐시 파일 · Commons 원본 | 라이선스 | 육안·메타데이터 판단 |
|---:|---|---|---|---|---|
| 31 | `apple` / 사과 | **승인** | `apple.jpg` · [Red Apple.jpg](https://commons.wikimedia.org/wiki/File:Red_Apple.jpg) | CC BY 2.0 | 흰 배경에 단일 사과가 화면을 크게 채워 56px에서도 형태와 색이 명확하다. 저작자·출처·라이선스 링크·표시문이 모두 있다. |
| 32 | `banana` / 바나나 | **승인** | `banana.jpg` · [Cavendish banana from Maracaibo.jpg](https://commons.wikimedia.org/wiki/File:Cavendish_banana_from_Maracaibo.jpg) | CC BY-SA 3.0 | 바나나 더미가 프레임을 가득 채우며 노란색·곡선 실루엣이 작은 카드에서도 분명하다. 메타데이터가 완전하다. |
| 33 | `orange` / 오렌지 | **반려** | `orange.jpg` · [OrangeBloss wb.jpg](https://commons.wikimedia.org/wiki/File:OrangeBloss_wb.jpg) | CC BY-SA 3.0 | 과실보다 중앙의 흰 꽃과 잎이 강하게 보이는 재배 사진이다. 작은 카드용 식재료 대표 이미지로는 복잡하고 승인 기준의 꽃 이미지를 피하지 못한다. |
| 34 | `mandarin` / 귤 | **반려** | `mandarin.jpg` · [OrangeBloss wb.jpg](https://commons.wikimedia.org/wiki/File:OrangeBloss_wb.jpg) | CC BY-SA 3.0 | `orange`와 완전히 같은 오렌지꽃 파일이다. 귤 고유 형태를 보여 주지 못하고 꽃·잎 비중도 커 의미와 구도 모두 부적합하다. |
| 35 | `strawberry` / 딸기 | **반려** | `strawberry.jpg` · [Strawberries.JPG](https://commons.wikimedia.org/wiki/File:Strawberries.JPG) | CC BY-SA 2.0 | 열매 자체는 보이지만 후보 JSON의 `author`가 `null`이고 표시문도 `저작자 미상`이다. Commons 페이지에는 `Formulax`가 있으므로 저자 메타데이터를 정상 수집한 뒤 다시 검수해야 한다. |
| 36 | `grape` / 포도 | **반려** | `grape.jpg` · [Vitis vinifera - Köhler's Medizinal-Pflanzen-145.jpg](https://commons.wikimedia.org/wiki/File:Vitis_vinifera_-_K%C3%B6hler%E2%80%93s_Medizinal-Pflanzen-145.jpg) | Public domain | 포도 열매보다 잎·꽃·종자 단면이 함께 있는 식물학 도판이다. 56px 카드에서는 재료 사진이 아니라 삽화로 보인다. |
| 37 | `watermelon` / 수박 | **승인** | `watermelon.jpg` · [Watermelon-garden.jpg](https://commons.wikimedia.org/wiki/File:Watermelon-garden.jpg) | CC BY 2.0 | 주변 잎은 있으나 줄무늬 수박 한 통이 중앙에서 충분히 크게 보이고 실루엣과 대비가 명확하다. 메타데이터가 완전하다. |
| 38 | `korean-melon` / 참외 | **승인** | `korean-melon.jpg` · [Korean melon-Chamoe-01.jpg](https://commons.wikimedia.org/wiki/File:Korean_melon-Chamoe-01.jpg) | CC BY 2.0 | 노란 참외와 흰 줄무늬가 프레임을 가득 채워 작은 카드 식별성이 매우 높다. 포장·상표가 없고 메타데이터도 완전하다. |
| 39 | `peach` / 복숭아 | **승인** | `peach.jpg` · [Autumn Red peaches.jpg](https://commons.wikimedia.org/wiki/File:Autumn_Red_peaches.jpg) | Public domain | 통복숭아와 선명한 단면이 중앙에 크게 보여 56px에서도 재료가 명확하다. USDA 저작물의 Public domain 근거와 저작자 정보가 있다. |
| 40 | `pear` / 배 | **반려** | `pear.jpg` · [Эмбрион человека 2-е сутки развития.jpg](https://commons.wikimedia.org/wiki/File:%D0%AD%D0%BC%D0%B1%D1%80%D0%B8%D0%BE%D0%BD_%D1%87%D0%B5%D0%BB%D0%BE%D0%B2%D0%B5%D0%BA%D0%B0_2-%D0%B5_%D1%81%D1%83%D1%82%D0%BA%D0%B8_%D1%80%D0%B0%D0%B7%D0%B2%D0%B8%D1%82%D0%B8%D1%8F.jpg) | CC BY-SA 4.0 | 과일 배가 아니라 2일차 인간 배아 현미경 사진이다. 명백한 의미 오매칭이다. |
| 41 | `persimmon` / 감 | **반려** | 파일 없음 · Commons 후보 없음 | 없음 | `candidates.json` 레코드와 캐시 이미지가 모두 없다. 이미지·출처·저자·라이선스 어느 것도 검수할 수 없다. |
| 42 | `blueberry` / 블루베리 | **승인** | `blueberry.jpg` · [2021-07-20 … Blueberries … New Jersey.jpg](https://commons.wikimedia.org/wiki/File:2021-07-20_19_27_11_A_close-up_of_Hammonton_NJ_Jersey_Fruit_Blueberries_in_Rochelle_Park_Township,_Bergen_County,_New_Jersey.jpg) | CC BY-SA 4.0 | 블루베리 접사가 화면을 가득 채우고 왕관 모양 꼭지와 청회색 표면이 선명하다. 메타데이터가 완전하다. |
| 43 | `kiwi` / 키위 | **반려** | `kiwi.jpg` · [TeTuatahianui.jpg](https://commons.wikimedia.org/wiki/File:TeTuatahianui.jpg) | Public domain | 키위 과일이 아니라 뉴질랜드 키위새 사진이다. 명백한 동음이의어 오매칭이다. |
| 44 | `lemon` / 레몬 | **반려** | `lemon.jpg` · [Citrus x limon - Köhler's Medizinal-Pflanzen-041.jpg](https://commons.wikimedia.org/wiki/File:Citrus_x_limon_-_K%C3%B6hler%E2%80%93s_Medizinal-Pflanzen-041.jpg) | Public domain | 과실·꽃·잎·해부 요소가 함께 있는 식물학 도판이다. 작은 식재료 카드의 실물 사진 기준에 맞지 않는다. |
| 45 | `avocado` / 아보카도 | **승인** | `avocado.jpg` · [Persea americana fruit 2.JPG](https://commons.wikimedia.org/wiki/File:Persea_americana_fruit_2.JPG) | CC BY-SA 3.0 | 나무에 달린 아보카도 두 개가 충분히 크고 어두운 타원형 표면이 뚜렷하다. 주변 잎이 있어도 재료가 우세하며 메타데이터가 완전하다. |
| 46 | `pork` / 돼지고기 | **반려** | `pork.jpg` · [Raw pork spareribs.jpg](https://commons.wikimedia.org/wiki/File:Raw_pork_spareribs.jpg) | Public domain | 원본이 매우 긴 파노라마 구도라 `object-contain` 작은 카드에서는 고기가 가느다란 띠처럼 축소된다. 56px에서 돼지고기 식별성이 부족하므로 더 정방형에 가까운 원물 사진이 필요하다. |
| 47 | `beef` / 소고기 | **승인** | `beef.jpg` · [Standing-rib-roast.jpg](https://commons.wikimedia.org/wiki/File:Standing-rib-roast.jpg) | CC BY-SA 2.5 | 흰 배경의 생 소고기 덩어리가 중앙을 크게 채우고 붉은 살·지방 마블링이 선명하다. 메타데이터가 완전하다. |
| 48 | `chicken` / 닭고기 | **승인** | `chicken.jpg` · [Ayam kampung free range chicken meat Indonesia.JPG](https://commons.wikimedia.org/wiki/File:Ayam_kampung_free_range_chicken_meat_Indonesia.JPG) | CC BY 3.0 | 손질된 생닭 두 마리가 큰 형태로 보여 작은 카드에서도 닭고기로 인식된다. 완성 요리나 포장이 아니며 메타데이터가 완전하다. |
| 49 | `ground-meat` / 다짐육 | **승인** | `ground-meat.jpg` · [Hackfleisch-1.jpg](https://commons.wikimedia.org/wiki/File:Hackfleisch-1.jpg) | CC BY-SA 3.0 | 접시 위 생 다짐육이 중앙을 충분히 채우고 질감이 분명하다. Commons는 저자를 `Rainer Zenz`로 추정 표기하며 CC BY-SA를 선택할 수 있으므로, 현재 후보의 그 추정 문구를 누락 없이 표시하는 조건으로 승인한다. |
| 50 | `bacon` / 베이컨 | **승인** | `bacon.png` · [Made20bacon.png](https://commons.wikimedia.org/wiki/File:Made20bacon.png) | Public domain | 흰/투명 배경에 단일 베이컨 스트립만 있어 작은 카드에서도 갈색 살·지방 줄무늬가 쉽게 구분된다. 저작권자가 직접 Public domain으로 공개했고 메타데이터가 완전하다. |
| 51 | `sausage` / 소시지 | **반려** | `sausage.jpg` · [Pølse med potetmos.jpg](https://commons.wikimedia.org/wiki/File:P%C3%B8lse_med_potetmos.jpg) | CC BY-SA 3.0 | 소시지 원물 사진이 아니라 으깬 감자·케첩·튀긴 양파가 함께 담긴 완성 요리다. 범용 재료 카드 기준에 맞지 않는다. |

## 바로 적용 가능한 승인 목록

`apple`, `banana`, `watermelon`, `korean-melon`, `peach`, `blueberry`, `avocado`, `beef`, `chicken`, `ground-meat`, `bacon`

## 교체·보완이 필요한 항목

- 새 이미지 필요: `orange`, `mandarin`, `grape`, `pear`, `persimmon`, `kiwi`, `lemon`, `pork`, `sausage`
- 이미지 자체는 재검수 가능하나 후보 메타데이터 보완이 먼저 필요한 항목: `strawberry` (`author: Formulax` 수집 및 attribution 재생성)
- `ground-meat`는 Commons의 비기계판독 저자 추정 문구를 임의로 단정형 저자명으로 바꾸지 말고 그대로 보존해야 한다.

> 이 문서는 이미지 후보의 서비스 적합성과 Commons 페이지에 표시된 권리 정보를 확인한 운영 검수 기록이며 법률 자문은 아니다. CC BY/CC BY-SA 승인 파일은 배포 시 저작자·원본·라이선스 링크·변경 사실을 표시하고, BY-SA 파생 이미지에는 동일조건을 적용해야 한다.
