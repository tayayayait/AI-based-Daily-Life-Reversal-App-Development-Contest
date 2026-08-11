# 식재료 카탈로그 이미지 검수 — 채소 1~30

- 검수 범위: `scripts/ingredients/seed.json`의 1~30번 (`cabbage`~`lotus-root`)
- 검수 대상: `scripts/ingredients/.cache/candidates.json` 메타데이터와 `scripts/ingredients/.cache/images/<localFile>` 원본
- 승인 기준: 56px 카드에서도 대상 식재료/식용 부위가 즉시 식별되고, 요리·브랜드 포장·엉뚱한 피사체가 아니며, CC0/PD/CC BY/CC BY-SA/KOGL 계열의 상업 이용 가능한 라이선스와 출처·저작자·표시 정보가 갖춰진 경우
- 결과: **approve 15 / reject 15**

| # | key / 이름 | 판정 | 로컬 파일 (원본 제목) | 라이선스 | 검수 이유 |
|---:|---|---|---|---|---|
| 1 | `cabbage` / 양배추 | **approve** | `cabbage.jpg` (`Witte kool.jpg`) | CC BY-SA 3.0 | 중앙의 결구 양배추가 크게 보여 56px에서도 명확하다. 벌레 먹은 잎이 조금 있으나 대상 식재료 식별에는 지장이 없다. 저작자·출처·라이선스 URL·표시문이 모두 있다. |
| 2 | `napa-cabbage` / 배추 | **approve** | `napa-cabbage.jpg` (`ChineseCabbage.jpg`) | CC BY-SA 3.0 | 통배추 한 포기가 단독으로 크게 배치되어 작게 축소해도 명확하다. 해상도는 낮지만 56px 카드 용도로는 충분하며 메타데이터가 완전하다. |
| 3 | `radish` / 무 | **reject** | `radish.jpg` (`Radish 3371103037 4ab07db0bf o.jpg`) | Public domain | 사진은 한국 식재료 카드가 기대하는 흰 무/조선무가 아니라 빨강·보라·흰색의 작은 서양 래디시 무리다. 라이선스는 허용되지만 품목 이미지가 맞지 않는다. |
| 4 | `broccoli` / 브로콜리 | **reject** | `broccoli.jpg` (`Broccoli and cross section edit.jpg`) | **GFDL 1.2** | 피사체는 매우 선명하지만 후보 메타데이터상 GFDL-only다. 지정된 허용 라이선스 범위가 아니므로 반려한다. |
| 5 | `onion` / 양파 | **approve** | `onion.jpg` (`Onion.jpg`) | CC BY-SA 3.0 | 통양파와 절단면이 크게 보여 매우 쉽게 식별된다. 포장·브랜드가 없고 저작자·출처·라이선스·표시문이 완전하다. |
| 6 | `green-onion` / 대파 | **approve** | `green-onion.jpg` (`Spring Onion.jpg`) | CC BY-SA 3.0 | 잎부터 흰 줄기와 뿌리까지 한 단이 선명하게 보여 56px에서도 대파로 식별 가능하다. 고정 밴드는 있으나 브랜드 포장이 아니며 메타데이터가 완전하다. |
| 7 | `chive` / 부추 | **reject** | `chive.jpg` (`Allium tuberosum1.jpg`) | CC BY-SA 3.0 | 꽃이 만개한 재배 식물 군락으로, 식재료로 판매·조리하는 부추 잎/단이 아니다. 작은 카드에서는 흰 꽃밭처럼 보여 품목 식별이 어렵다. |
| 8 | `garlic` / 마늘 | **approve** | `garlic.jpg` (`Garlic bulbs and cloves.jpg`) | CC BY-SA 4.0 | 통마늘·분리된 쪽·깐마늘이 스튜디오 배경에서 크게 보이며 즉시 식별된다. 라이선스 및 표시 메타데이터도 완전하다. |
| 9 | `ginger` / 생강 | **reject** | `ginger.jpg` (`Ginger Plant vs.jpg`) | CC BY-SA 3.0 | 먹는 생강 뿌리줄기가 아니라 밭의 생강 꽃눈과 잎을 촬영했다. 56px에서는 일반 녹색 식물로만 보여 재료 카드에 부적합하다. |
| 10 | `potato` / 감자 | **approve** | `potato.jpg` (`Potatoes 2.jpg`) | CC BY-SA 3.0 | 흰 배경에 감자 덩이들이 화면 대부분을 차지해 작게 축소해도 명확하다. 출처·저작자·라이선스·표시문이 완전하다. |
| 11 | `sweet-potato` / 고구마 | **reject** | `sweet-potato.jpg` (`Ipomoea batatas (Sweet Potato) Flower.jpg`) | CC BY-SA 3.0 | 고구마 자체가 전혀 없고 고구마 꽃만 크게 촬영되어 있다. 식용 부위 불일치로 반려한다. |
| 12 | `carrot` / 당근 | **reject** | `carrot.jpg` (`Daucus carota.jpg`) | CC BY-SA 3.0 | 야외의 당근 지상부와 꽃만 보이고 주황색 뿌리는 없다. 56px 식재료 카드에서 당근으로 인식할 수 없다. |
| 13 | `zucchini` / 애호박 | **approve** | `zucchini.jpg` (`Aehobak.jpg`) | CC BY-SA 2.5 | 재배 중인 애호박 열매가 화면 중심에 크고 선명하다. 작게 축소해도 열매 형태가 유지되며 제목·출처·저작자·라이선스 정보가 갖춰져 있다. |
| 14 | `cucumber` / 오이 | **approve** | `cucumber.jpg` (`Cucumis sativus20090812 497.jpg`) | CC BY-SA 3.0 | 오이 열매가 중앙에 크게 잡혀 있고 꽃도 함께 보여 식별력이 좋다. 포장·브랜드가 없고 메타데이터가 완전하다. |
| 15 | `eggplant` / 가지 | **approve** | `eggplant.png` (`Eggplant 3.png`) | CC BY-SA 3.0 | 통가지 절단면과 여러 장의 슬라이스가 배경에서 분리되어 56px에서도 명확하다. 라이선스 및 귀속 정보가 완전하다. |
| 16 | `bell-pepper` / 파프리카 | **reject** | `bell-pepper.jpg` (`Paprika Steen.jpg`) | CC BY-SA 3.0 | 파프리카 채소가 아니라 덴마크 배우 **Paprika Steen의 인물 사진**이다. 검색어 동명이인 오매칭이므로 즉시 교체해야 한다. |
| 17 | `chili-pepper` / 고추 | **reject** | `chili-pepper.jpg` (`Capsicum annuum - Köhler–s Medizinal-Pflanzen-027.jpg`) | Public domain | 역사 식물도감 한 장으로 잎·꽃·해부도가 대부분을 차지하고 고추 열매는 좌하단의 작은 일부뿐이다. 56px에서는 재료 자체가 명확하지 않다. |
| 18 | `lettuce` / 상추 | **reject** | `lettuce.jpg` (`Iceberg lettuce in SB.jpg`) | CC BY 1.0 | 사진은 밭 전체의 아이스버그 양상추 군락이며, 한국식 상추 잎/포기와 품종·표현이 맞지 않는다. 개별 대상도 작아 별도 `iceberg-lettuce` 후보와 중복·혼동된다. |
| 19 | `iceberg-lettuce` / 양상추 | **approve** | `iceberg-lettuce.jpg` (`AlfaceDSC7265.jpg`) | CC BY-SA 4.0 | 검은 배경의 아이스버그 양상추 한 통이 크게 보여 56px에서도 형태가 뚜렷하다. 귀속·출처·라이선스 정보가 완전하다. |
| 20 | `salad` / 샐러드 | **approve** | `salad.jpg` (`Food Portions (Team Nutrition) (20210902-FNS-UNC-0022).jpg`) | Public domain | 흰 배경에 잎채소·토마토·당근 샐러드가 크게 분리되어 있어 메뉴/재료 카드에서 즉시 인식된다. USDA 저작물의 PD 및 출처 정보가 명시되어 있다. |
| 21 | `perilla-leaf` / 깻잎 | **approve** | `perilla-leaf.jpg` (`Perilla leaves.jpg`) | CC BY 2.0 | 시장에 묶어 진열한 깻잎 다발이 중앙을 차지하고 잎 결·톱니와 줄기가 보인다. 56px에서도 녹색 잎 다발로 충분히 식별되며 출처와 Flickr 원출처, 저작자, 표시문이 있다. |
| 22 | `spinach` / 시금치 | **reject** | `spinach.jpg` (`Spinacia oleracea Spinazie bloeiend.jpg`) | CC BY-SA 3.0 | 꽃이 핀 시금치 식물의 근접 사진으로, 식재료로 쓰는 어린 잎 묶음과 모습이 다르다. 작은 카드에서는 일반 잎과 꽃으로만 보인다. |
| 23 | `bean-sprout` / 콩나물 | **approve** | `bean-sprout.jpg` (`Kongnamul (soybean sprout) 2.jpg`) | CC BY 2.0 | 채반에 담긴 노란 콩머리와 흰 줄기가 화면 가득 선명해 56px에서도 콩나물로 즉시 식별된다. 원출처·저작자·라이선스·표시문이 완전하다. |
| 24 | `mushroom` / 버섯 | **reject** | `mushroom.jpg` (`Amanita muscaria (fly agaric).JPG`) | CC BY-SA 2.5 | 빨간 갓의 광대버섯(Amanita muscaria)으로 **식용 재료가 아닌 독버섯**이다. 일반 식용 버섯 카드에 쓰면 안전·의미상 심각한 오인이 생긴다. |
| 25 | `tomato` / 토마토 | **approve** | `tomato.jpg` (`Pomodorini sulla pianta.jpg`) | CC BY-SA 3.0 | 붉고 덜 익은 토마토 송이가 중앙에 크게 보여 축소 후에도 확실하다. 포장·브랜드가 없고 메타데이터가 완전하다. |
| 26 | `corn` / 옥수수 | **reject** | `corn.jpg` (`Corntassel 7095.jpg`) | CC BY-SA 3.0 | 먹는 옥수수 이삭이나 알갱이가 없고 수꽃 이삭(수술)과 잎만 보인다. 식재료 카드의 식용 부위 기준을 충족하지 못한다. |
| 27 | `pumpkin` / 단호박 | **reject** | `pumpkin.png` (`Pumpkin`) | **TheMealDB Terms of Use** | 이미지 자체도 한국에서 단호박으로 통용되는 녹색 카보차가 아닌 주황색 펌프킨이며, 라이선스가 CC/PD/KOGL이 아닌 모호한 서비스 약관 표기뿐이다. Commons 후보도 아니고 상업 사용 권리 메타데이터가 불충분하다. |
| 28 | `leek` / 쪽파 | **reject** | `leek.jpg` (`Allium fistulosum bulbifera0.jpg`) | CC BY-SA 3.0 | 쪽파 한 단이나 식용 줄기가 아니라 밭의 꽃대와 주아가 화면 중심이다. 56px에서는 일반 파속 식물로 보이며 재료 식별에 부적합하다. |
| 29 | `burdock` / 우엉 | **reject** | `burdock.jpg` (`Arctium lappa02.jpg`) | CC BY-SA 3.0 | 식용 우엉 뿌리가 전혀 없고 꽃과 가시 열매만 촬영됐다. 또한 후보의 `author`와 `credit`이 비어 있어 CC BY-SA 귀속 메타데이터도 불완전하다. |
| 30 | `lotus-root` / 연근 | **approve** | `lotus-root.jpg` (`Lotus root.jpg`) | CC BY-SA 2.0 | 통연근·손질한 절단면·슬라이스가 함께 크게 보여 56px에서도 특유의 구멍 패턴이 뚜렷하다. Flickr 원출처, 저작자, 라이선스, 표시문이 완전하다. |

## 교체 우선순위

1. **즉시 교체**: `bell-pepper`(인물 오매칭), `mushroom`(독버섯), `broccoli`(GFDL-only), `pumpkin`(허용 여부 불명 약관 및 품종 불일치)
2. **식용 부위가 전혀 다른 후보**: `ginger`, `sweet-potato`, `carrot`, `corn`, `burdock`
3. **작은 카드 식별력/품종 불일치 후보**: `radish`, `chive`, `chili-pepper`, `lettuce`, `spinach`, `leek`

승인 후보 가운데 CC BY/CC BY-SA 이미지는 서비스 노출 시 `attributionText`, 원본 파일 페이지, 라이선스 링크를 함께 보존해야 한다. Public domain 후보도 출처 페이지와 제작자 정보를 유지하는 편이 안전하다.
