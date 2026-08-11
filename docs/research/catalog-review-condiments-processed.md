# 식재료 카탈로그 이미지 검수 — 양념·가공식품 67~97

- 검수 범위: `scripts/ingredients/seed.json`의 67~97번 (`soy-sauce`~`water`)
- 검수 대상: `scripts/ingredients/.cache/candidates.json` 메타데이터와 `scripts/ingredients/.cache/images/<localFile>` 실제 원본
- 승인 기준: 56px 카드에서도 대상 식재료가 즉시 식별되고, 엉뚱한 음식·브랜드 포장이 아니며, CC0/PD/CC BY/CC BY-SA/KOGL 계열의 상업 이용 가능한 라이선스와 출처·저작자·표시 정보가 갖춰진 경우
- 판정 방식: 라이선스가 허용되어도 피사체가 다른 품목과 구분되지 않거나, 브랜드 포장 의존도가 높거나, 귀속 메타데이터가 빠진 후보는 반려
- 결과: **approve 18 / reject 13** (reject 중 **후보 없음 4건**)

| # | key / 이름 | 판정 | 로컬 파일 (원본 제목) | 라이선스 | 검수 이유 |
|---:|---|---|---|---|---|
| 67 | `soy-sauce` / 간장 | **approve** | `soy-sauce.jpg` (`Soja Sauce zum Sushi (25966205154).jpg`) | CC BY 2.0 | 흰 종지에 담긴 흑갈색 간장이 화면 중앙을 크게 차지해 작은 카드에서도 액체와 색이 뚜렷하다. 브랜드·포장이 없고 저작자·출처·라이선스 URL·표시문이 모두 있다. |
| 68 | `gochujang` / 고추장 | **approve** | `gochujang.jpg` (`Korean chili pepper paste GOCHUJANG.jpg`) | KOGL Type 1 | 그릇에 담긴 윤기 있는 붉은 고추장이 단독으로 크게 보여 56px에서도 명확하다. 포장이 없고 KOGL 제1유형의 출처·저작자·표시 정보가 갖춰져 있다. 단, 서비스 표시 전 저작자 문자열의 `&amp;`는 `&`로 디코딩하는 편이 좋다. |
| 69 | `doenjang` / 된장 | **approve** | `doenjang.jpg` (`Doenjangwithbeans.jpg`) | CC BY 3.0 | 콩알이 남은 갈색 된장 덩어리가 그릇 중앙에 크게 보여 재료의 질감이 분명하다. 포장·브랜드가 없고 귀속 메타데이터가 완전하다. |
| 70 | `ssamjang` / 쌈장 | **reject** | `ssamjang.jpg` (`Korean condiment-Ssamjang-01.jpg`) | CC BY-SA 3.0 | 쌈장 자체보다 상표와 제품명이 인쇄된 초록색 시판 용기가 핵심 피사체다. 라이선스는 허용되지만 브랜드 포장 금지 기준을 충족하지 못한다. |
| 71 | `gochugaru` / 고춧가루 | **reject** | `gochugaru.jpg` (`BolivianChilePowder2.JPG`) | CC BY-SA 3.0 | 볼리비아 시장의 여러 색 향신료 자루를 함께 찍은 사진이며 한국 고춧가루 한 품목이 아니다. 56px에서는 시장 진열 장면으로만 보여 대상 재료를 특정할 수 없다. |
| 72 | `sesame-oil` / 참기름 | **reject** | `sesame-oil.png` (`SesameSeedOil.png`) | Public domain | 무라벨 실험용 바이알에 든 옅은 기름으로, 참깨나 특징적인 색·용기가 없다. 작은 카드에서는 일반 식용유나 시약과 구분되지 않아 참기름 식별력이 부족하다. |
| 73 | `cooking-oil` / 식용유 | **approve** | `cooking-oil.jpg` (`Olive oil from Oneglia.jpg`) | CC BY-SA 4.0 | 투명한 유리병을 가득 채운 황금색 올리브유가 크게 보여 일반 식용유 카드로 즉시 이해된다. 씨앗·제품 포장은 없고 저작자·출처·라이선스 정보가 완전하다. |
| 74 | `vinegar` / 식초 | **reject** | `vinegar.jpg` (`Vinegar infused with oregano.jpg`) | CC BY-SA 2.0 | 허브를 넣은 투명 병 네 개라 물·오일과 쉽게 혼동되며 56px에서 식초임을 확인할 단서가 약하다. 더구나 후보의 `author`가 비어 있고 표시문도 `저작자 미상`이어서 CC BY-SA 귀속 메타데이터가 불완전하다. |
| 75 | `sugar` / 설탕 | **approve** | `sugar.jpg` (`Sugar 2xmacro.jpg`) | CC BY-SA 3.0 | 반투명한 작은 정육면체 결정이 화면을 가득 채워 축소 후에도 설탕 결정의 형태가 유지된다. 브랜드가 없고 출처·저작자·라이선스·표시문이 완전하다. |
| 76 | `salt` / 소금 | **approve** | `salt.jpg` (`Salt - close-up.jpg`) | CC BY-SA 2.5 | 검은 배경 위 굵고 불규칙한 소금 결정이 강한 대비로 크게 보여 작은 카드에서도 식별 가능하다. 귀속 메타데이터도 완전하다. |
| 77 | `mayonnaise` / 마요네즈 | **approve** | `mayonnaise.jpg` (`Zaanse mayonaise.jpg`) | CC BY-SA 3.0 | 마요네즈가 굵은 소용돌이 형태로 중앙에 크게 짜여 있어 감자튀김이 함께 있어도 주 피사체가 분명하다. 브랜드 포장이 없고 라이선스 표시 정보가 완전하다. |
| 78 | `ketchup` / 케첩 | **approve** | `ketchup.jpg` (`Ketchup-01.jpg`) | CC BY 2.0 | 흰 종지의 선명한 붉은 케첩이 화면 대부분을 차지해 56px에서도 즉시 알아볼 수 있다. 포장·상표가 없고 귀속 정보가 완전하다. |
| 79 | `oyster-sauce` / 굴소스 | **reject** | `oyster-sauce.jpg` (`OysterSauce2.jpg`) | CC BY-SA 3.0 | 잘린 무라벨 병에서 숟가락으로 붓는 짙은 갈색 소스만 보여 간장·바비큐 소스·당밀 등과 구분할 수 없다. 라이선스는 허용되지만 56px 카드에서 굴소스 자체가 명확하지 않다. |
| 80 | `tofu` / 두부 | **approve** | `tofu.jpg` (`Japanese SilkyTofu (Kinugoshi Tofu).JPG`) | CC BY-SA 3.0 | 접시 위 흰 두부 한 모가 단독으로 크고 선명하게 잡혀 축소해도 형태가 확실하다. 브랜드·포장이 없고 메타데이터가 완전하다. |
| 81 | `kimchi` / 김치 | **approve** | `kimchi.jpg` (`Gimchi.jpg`) | CC BY-SA 2.0 | 붉게 양념된 배추김치 잎과 줄기가 화면을 가득 채워 작은 카드에서도 즉시 식별된다. 다른 음식이나 포장이 없고 원출처·저작자·라이선스 정보가 갖춰져 있다. |
| 82 | `bread` / 식빵 | **approve** | `bread.jpg` (`Shokupan.jpg`) | CC BY-SA 3.0 | 흰 배경에 식빵 한 덩어리와 절단선이 단독으로 보여 56px에서도 식빵 형태가 선명하다. 포장·브랜드가 없고 귀속 정보가 완전하다. |
| 83 | `rice` / 쌀 | **approve** | `rice.jpg` (`White, Brown, Red & Wild rice.jpg`) | CC BY-SA 3.0 | 백미·현미·적미·야생쌀의 혼합이지만 낟알이 화면 가득 선명해 일반 `쌀` 품목으로 식별 가능하다. 특정 브랜드가 없고 메타데이터가 완전하다. |
| 84 | `ramen` / 라면 | **approve** | `ramen.jpg` (`Instantnoodles.jpg`) | CC BY-SA 3.0 | 포장 없는 사각 인스턴트 라면 면블록이 단독으로 크게 보여 56px에서도 라면으로 명확하다. 출처·저작자·라이선스·표시문이 완전하다. |
| 85 | `noodle` / 국수 | **approve** | `noodle.png` (`Noodles 2.png`) | CC BY-SA 3.0 | 배경에서 분리된 면발 더미가 화면 대부분을 차지해 작은 카드에서도 국수/면류임을 즉시 알 수 있다. 조리된 상태지만 다른 음식이나 브랜드 포장이 없고 귀속 메타데이터가 완전하다. |
| 86 | `pasta` / 파스타면 | **reject** | **후보 없음** | — | `candidates.json`에 해당 키의 후보가 없고 검수할 로컬 파일도 없다. 상업 이용 가능한 출처·라이선스·귀속 정보가 확보된 파스타면 사진이 필요하다. |
| 87 | `tteok` / 떡 | **approve** | `tteok.jpg` (`Tteok.jpg`) | CC BY-SA 3.0 | 접시에 담긴 여러 종류의 한국 떡이 중앙에 모여 있어 56px에서도 색과 형태가 유지된다. 브랜드 포장이 없고 귀속 정보가 완전하다. |
| 88 | `fish-cake` / 어묵 | **reject** | **후보 없음** | — | `candidates.json`에 후보가 없고 로컬 이미지 파일도 없다. 어묵 자체가 크게 보이며 상업 이용 라이선스가 명확한 사진을 새로 확보해야 한다. |
| 89 | `canned-tuna` / 참치캔 | **reject** | **후보 없음** | — | `candidates.json`에 후보가 없고 로컬 이미지 파일도 없다. 무상표 개봉 캔이나 그릇에 담긴 참치처럼 브랜드 의존성이 없는 후보가 필요하다. |
| 90 | `ham` / 햄 | **reject** | `ham.jpg` (`Jamón ibérico de bellota Gran Reserva Or.jpg`) | CC BY-SA 3.0 | 한국 서비스에서 일반적으로 기대하는 슬라이스/가공 햄이 아니라 거치대에 놓인 통 이베리코 하몽 다리이며 목 부분에 상표 띠도 보인다. 품목 표현과 브랜드 포장 기준 모두 맞지 않는다. |
| 91 | `dumpling` / 만두 | **reject** | `dumpling.jpg` (`Gnocchi di ricotta burro e salvia.jpg`) | CC BY 2.0 | 사진과 원본 제목 모두 리코타 뇨키 요리로, 한국식 만두나 피로 속을 감싼 dumpling이 아니다. 검색 오매칭이므로 라이선스와 무관하게 반려한다. |
| 92 | `flour` / 밀가루 | **approve** | `flour.jpg` (`Wheat-flour.jpg`) | CC BY-SA 4.0 | 그릇과 나무 숟가락의 밀가루가 밀 이삭·낟알과 함께 크게 보여 56px에서도 의미가 분명하다. 포장·브랜드가 없고 메타데이터가 완전하다. |
| 93 | `nori-gim` / 김가루 | **reject** | **후보 없음** | — | `candidates.json`에 후보가 없고 로컬 이미지 파일도 없다. 잘게 부순 김가루 자체가 크게 보이고 출처·라이선스·저작자가 명확한 후보가 필요하다. |
| 94 | `peanut` / 땅콩 | **reject** | `peanut.jpg` (`Arachis hypogaea - Köhler–s Medizinal-Pflanzen-163.jpg`) | Public domain | 세로형 식물도감 전체로 잎·줄기·꽃이 대부분을 차지하고 식용 땅콩은 하단의 작은 삽화에 불과하다. 56px 카드에서는 땅콩 알이나 꼬투리를 식재료로 식별하기 어렵다. |
| 95 | `honey` / 꿀 | **approve** | `honey.jpg` (`Runny hunny.jpg`) | Public domain | 꿀이 든 투명 병과 꿀 디퍼에서 떨어지는 황금색 꿀이 크게 보여 빵이 함께 있어도 주재료가 확실하다. USDA 제작자·출처·PD 표시 정보가 있다. |
| 96 | `coffee` / 커피 | **approve** | `coffee.jpg` (`A small cup of coffee.JPG`) | CC BY-SA 2.0 | 흰 잔에 담긴 블랙커피가 단독으로 중앙에 크게 배치되어 작은 카드에서도 즉시 식별된다. 브랜드가 없고 귀속·라이선스 정보가 완전하다. |
| 97 | `water` / 생수 | **reject** | `water.jpg` (`Kirkland Signature Drinking Water 1.5L 20050508.jpg`) | CC BY-SA 3.0 | 병 중앙에 `KIRKLAND Signature` 상표가 매우 크게 노출된 시판 생수 제품 사진이다. 생수 자체는 보이지만 실제 서비스의 무상표 식재료 카드로 사용할 수 없다. |

## 교체 우선순위

1. **즉시 교체**: `dumpling`(뇨키 오매칭), `water`·`ssamjang`·`ham`(브랜드 노출 및 품목 표현 불일치)
2. **후보 확보 필요**: `pasta`, `fish-cake`, `canned-tuna`, `nori-gim`
3. **56px 식별력이 부족한 후보**: `gochugaru`, `sesame-oil`, `vinegar`, `oyster-sauce`, `peanut`

승인 후보 중 CC BY/CC BY-SA/KOGL 이미지는 실제 서비스 노출 시 `attributionText`, 원본 파일 페이지, 라이선스 링크를 함께 보존해야 한다. Public domain 후보도 출처 페이지와 제작자 정보를 유지하는 편이 안전하다.
