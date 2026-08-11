-- TheMealDB 를 재고 이미지 출처로 추가합니다.
--
-- Commons/Wikidata 이미지는 재료마다 촬영 배경과 구도가 제각각이라 타일에 놓으면
-- 무엇인지 알아보기 어려운 것이 섞입니다. TheMealDB 는 흰 배경으로 스타일이
-- 통일된 재료 사진을 제공해서 카드 격자에 그대로 쓰기 좋습니다.
--
-- 다만 라이선스가 Commons 처럼 개별 CC 표기가 아니라 사이트 약관을 따르므로
-- (상업 배포 시 Patreon 서포터 등록 요구) 출처와 약관 링크를 반드시 남깁니다.
-- 기존 external_needs_license 제약이 그대로 적용되어 강제됩니다.

alter table public.ingredient_images
  drop constraint ingredient_images_source_check;

alter table public.ingredient_images
  add constraint ingredient_images_source_check
  check (source in ('wikimedia', 'wikidata', 'themealdb', 'manual', 'original'));

comment on column public.ingredient_images.source is
  'wikimedia/wikidata: Commons 파일, themealdb: TheMealDB 재료 이미지, '
  'original: 직접 제작, manual: 그 외 직접 확보한 소재';
