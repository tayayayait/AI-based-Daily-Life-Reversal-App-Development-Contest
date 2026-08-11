# 화면 녹화를 전문가 수준으로 편집하기 위한 오픈소스 도구 조사

- 조사일: 2026-08-11
- 범위: Windows에서 화면 녹화·튜토리얼 영상을 편집하는 데 쓸 수 있는 현재 유지보수 중인 도구
- 출처 원칙: 프로젝트 공식 저장소, 공식 문서, 공식 배포·라이선스 페이지만 사용
- 주의: 이 문서는 도구와 워크플로 조사다. 제공된 영상의 실제 화면·음성·프레임레이트를 분석한 편집 진단은 별도다.

## 결론

한 번의 화면 녹화를 완성도 높게 만드는 가장 현실적인 조합은 다음과 같다.

1. **Kdenlive**를 메인 편집기로 사용한다.
2. **Subtitle Edit + Whisper 계열 엔진**으로 한국어 자막을 생성하고 사람이 교정한다. Kdenlive 안의 Whisper 기능만 사용해도 된다.
3. 원본이 길고 침묵·대기 구간이 많을 때만 **auto-editor**로 초벌 컷을 만든다.
4. 시작·끝의 긴 불필요 구간만 빠르게 덜어낼 때는 **LosslessCut**을 사용한다.
5. 포맷 검사, 변환, 최종 인코딩 자동화에는 **FFmpeg/ffprobe**를 사용한다.
6. 같은 스타일의 영상을 반복 제작하거나 브랜드 모션 그래픽을 코드로 재사용할 때만 **Remotion**을 추가한다.

즉, 단일 “마법의 GitHub 라이브러리”보다 역할이 다른 도구를 연결하는 편이 낫다. 이 영상처럼 단일 화면 녹화라면 **Kdenlive + Subtitle Edit**만으로 먼저 완성본을 만들고, 자동화가 실제로 시간을 절약할 때 auto-editor나 Remotion을 도입하는 것이 좋다.

## 빠른 비교

### 편집·렌더링 도구

| 도구 | 주 역할 | Windows | 코딩 난이도 | 화면 녹화 적합성 | 핵심 장점 | 결정적 한계 | 라이선스·비용 주의 |
|---|---|---:|---:|---:|---|---|---|
| [Kdenlive](https://github.com/KDE/kdenlive) | 전체 비선형 편집(NLE) | 매우 좋음 | 없음, GUI 학습 중간 | **매우 높음** | 멀티트랙, 키프레임 줌·팬, 타이틀·콜아웃, 오디오 효과, 자막, 프록시를 한 프로젝트에서 처리 | 고해상도 타임라인 재생은 CPU 의존도가 높고 GUI 학습이 필요 | GPL-3.0, 무료. 공식 [Windows 빌드](https://kdenlive.org/en/download/) 제공 |
| [auto-editor](https://github.com/WyattBlue/auto-editor) | 침묵·움직임·자막 기반 자동 초벌 컷 | 좋음 | CLI 초중급 | **높음(초벌 컷)** | 긴 녹화의 무음·정지 구간을 자동 제거하고 Kdenlive 등으로 타임라인 전달 가능 | 의도적인 생각 시간, 로딩, 강조용 정적 화면도 잘못 잘라낼 수 있어 전 구간 검수가 필수 | 저장소 소스는 Unlicense이나 공식 바이너리·별도 앱에는 기능 제한과 유료 등급이 있음. 아래 주의사항 참조 |
| [FFmpeg](https://github.com/FFmpeg/FFmpeg) | 검사, 변환, 필터, 최종 인코딩, 배치 자동화 | 좋음 | 높음 | **높음(기반 도구)** | 거의 모든 미디어 처리의 기반이며 반복 작업을 정확히 자동화 | 사람이 타임라인을 보며 편집하는 도구가 아니고 명령 조합이 복잡 | 기본은 LGPL-2.1+, 선택 기능·외부 라이브러리에 따라 GPL 또는 재배포 불가가 될 수 있음 |
| [LosslessCut](https://github.com/mifi/lossless-cut) | 재인코딩 없는 빠른 컷·분할·리먹스 | 매우 좋음 | 없음 | 중간 | 원본 품질을 유지하며 시작·끝, 긴 실수 구간을 매우 빠르게 제거 | 완성용 NLE가 아님. 텍스트 오버레이, 블러, 색보정, 전환, 자막 번인, 오디오 믹싱 같은 재인코딩 작업을 지원하지 않음 | GPL-2.0-only. GitHub 수동 다운로드는 무료, 스토어판 구매는 선택 사항 |
| [Remotion](https://github.com/remotion-dev/remotion) | React 기반 코드형 모션 그래픽·영상 템플릿 | Node.js 개발환경에서 사용 | 높음 | 단일 영상은 중간, 시리즈는 **매우 높음** | CSS/SVG/Canvas/WebGL과 React 컴포넌트로 재사용 가능한 인트로, 콜아웃, 자막 스타일, 데이터 기반 영상을 제작 | 전통적인 원본 영상 컷 편집기의 대체재가 아니며 한 편만 만들 때 개발 비용이 큼 | 일반 OSS 라이선스가 아닌 특수 라이선스. 개인·3인 이하 영리조직 등만 무료 범위이며 4인 이상 영리조직은 회사 라이선스 확인 필요 |

### 자막·음성 인식 도구

| 도구 | Windows/설치 | 코딩 난이도 | 추천 상황 | 장점 | 한계·주의 | 라이선스 |
|---|---|---:|---|---|---|---|
| [Subtitle Edit](https://github.com/SubtitleEdit/subtitleedit) | Windows 10 22H2 이상, 설치형·압축형 공식 빌드 | 없음 | **가장 쉬운 권장안** | 영상 열기 → Whisper 엔진 선택 → 자동 자막 → 타이밍·줄바꿈·오탈자 교정 → SRT/ASS 저장까지 GUI에서 처리. Whisper.cpp, CTranslate2 계열 등 여러 로컬 엔진 지원 | 영상 편집기는 아니므로 결과 자막을 Kdenlive로 가져와야 함 | MIT, 무료 |
| [OpenAI Whisper](https://github.com/openai/whisper) | Python/PyTorch와 시스템 FFmpeg 필요 | 중상 | 기준 구현, Python 자동화 | 다국어 음성 인식·언어 식별·SRT/VTT/JSON 출력, 모델 선택 폭이 큼 | 설치가 비교적 무겁고 모델에 따라 약 1~10GB VRAM이 필요. 언어·녹음 품질에 따라 정확도 편차가 큼 | 코드·모델 가중치 MIT |
| [whisper.cpp](https://github.com/ggml-org/whisper.cpp) | Windows MSVC/MinGW 지원, CMake 빌드 또는 이를 포함한 GUI 사용 | 중간 | CPU 중심·완전 로컬·가벼운 배포 | CPU-only, 양자화, Vulkan/NVIDIA/AMD/OpenVINO 선택지, 낮은 메모리 사용, 오프라인 처리 | 기본 CLI는 16-bit WAV 변환 등 전처리가 필요할 수 있고 GPU 최적화 빌드는 설정이 복잡 | MIT |
| [faster-whisper](https://github.com/SYSTRAN/faster-whisper) | Python 3.9+, PyAV가 FFmpeg 라이브러리를 포함. NVIDIA GPU는 CUDA 12/cuDNN 9 설정 필요 | 중상 | NVIDIA GPU가 있고 대량·반복 처리할 때 | 프로젝트 측 벤치마크상 원본 Whisper보다 빠르고 메모리를 덜 쓰며, 단어별 타임스탬프와 Silero VAD 지원 | Windows GPU 설치가 까다롭고, VAD·배치 옵션을 공격적으로 쓰면 타이밍과 누락을 반드시 검수해야 함 | MIT |

## 후보별 검증

### 1. Kdenlive — 이 작업의 메인 편집기로 가장 적합

Kdenlive는 KDE/MLT 기반의 무료 비선형 편집기다. 공식 사이트는 Windows, Linux, macOS, BSD 지원을 명시하며, 2026-07-06에 26.04.3을 배포했다. 현재 Windows 빌드는 64비트 Windows 10 1809 이상이 필요하다. [공식 홈페이지](https://kdenlive.org/), [26.04.3 릴리스](https://kdenlive.org/news/releases/26.04.3/), [공식 다운로드](https://kdenlive.org/en/download/), [설치·시스템 요구사항](https://docs.kdenlive.org/en/getting_started/installation.html)

화면 녹화 편집에 유리한 기능은 다음과 같다.

- `Transform` 효과는 키프레임을 지원하므로 UI의 중요한 영역으로 부드럽게 확대·이동할 수 있다. [Transform 공식 문서](https://docs.kdenlive.org/en/effects_and_filters/video_effects/transform_distort_perspective/transform.html)
- Title Clip은 텍스트뿐 아니라 도형과 이미지를 포함할 수 있어 챕터 카드, 하단 제목, 화살표, 콜아웃을 만들 수 있다. 같은 스타일을 Template Title로 재사용할 수 있다. [Title Clip 문서](https://docs.kdenlive.org/en/titles_and_graphics/titles/titles.html), [Template Title 문서](https://docs.kdenlive.org/en/titles_and_graphics/titles/title_template_titles.html)
- SRT/ASS/VTT/SBV를 가져오고 ASS/SRT를 내보낼 수 있으며, 타임라인에서 자막을 수정·스타일링할 수 있다. [자막 문서](https://docs.kdenlive.org/en/effects_and_filters/subtitles.html)
- VOSK와 Whisper를 사용해 자동 자막이나 텍스트 기반 클립을 만들 수 있다. [Speech-to-Text 문서](https://docs.kdenlive.org/en/effects_and_filters/speech_to_text.html)
- 프록시를 활성화하면 편집할 때 저해상도 대체 파일을 사용하고 최종 렌더에서는 원본을 사용한다. 1440p/4K 화면 녹화나 낮은 사양 PC에서 특히 유용하다. [프록시 문서](https://docs.kdenlive.org/en/getting_started/configure_kdenlive/configuration_proxy_clips.html)
- 음성 트랙에는 loudness 기반 Normalize와 전체 트랙용 Normalize 2 Pass를 적용할 수 있다. [Normalize 문서](https://docs.kdenlive.org/en/effects_and_filters/audio_effects/volume_and_dynamics/normalize.html)

공식 요구사항은 HD 편집에 4코어·8GB RAM, 4K에 8코어·16GB RAM을 제시한다. 문서에 따르면 타임라인 재생은 주로 CPU에 의존하므로, 버벅임이 있으면 GPU만 바꾸기보다 프록시와 미리보기 해상도를 먼저 사용해야 한다. Windows에서 문제가 생길 수 있는 항목도 [Windows 문제 해결 문서](https://docs.kdenlive.org/en/troubleshooting/windows_issues.html)에 별도로 정리되어 있다.

Kdenlive는 이미 녹화된 영상을 다듬는 후반 편집기로 추천하는 것이다. 내장 Screen Grab은 공식 문서가 문제가 있고 장기간 유지보수되지 않았다며 사용하지 말라고 경고하므로 새 녹화 도구로 선택하면 안 된다. [Screen Grab 공식 경고](https://docs.kdenlive.org/en/user_interface/menu/view_menu.html)

**판단:** 이 영상의 컷, 화면 확대, 포커스 이동, 텍스트 설명, 개인정보 블러, 음성 보정, 자막, 최종 렌더를 한 프로젝트에서 관리하기에 가장 균형이 좋다.

### 2. auto-editor — 긴 녹화의 초벌 컷에만 사용

auto-editor는 음량, 움직임, 자막 등을 분석해 자동으로 구간을 유지·삭제·가속하는 CLI다. 공식 저장소의 기본 동작은 음성이 없는 구간을 잘라내는 것이고, `--margin`으로 컷 전후 여유를 줄 수 있다. 공식 Cookbook도 모션 기반 편집을 화면 녹화에 유용한 사례로 든다. Kdenlive, Shotcut, Premiere, Resolve, Final Cut용 타임라인 내보내기도 문서화되어 있다. 2026-07-31의 31.4.2 릴리스까지 활발히 갱신되었다. [공식 저장소](https://github.com/WyattBlue/auto-editor), [31.4.2 릴리스](https://github.com/WyattBlue/auto-editor/releases/tag/31.4.2), [옵션 레퍼런스](https://auto-editor.com/ref/options), [액션 문서](https://auto-editor.com/docs/actions), [공식 Cookbook](https://auto-editor.com/docs/cookbook)

화면 튜토리얼의 초벌 예시는 다음과 같다.

```powershell
auto-editor "input.mp4" --margin 0.3s,0.6s --export kdenlive
```

이 값은 정답이 아니라 시작점이다. 클릭 후 화면 변화를 기다리는 구간, 사용자가 읽어야 하는 화면, 말하지 않고 시연하는 구간은 음량만으로 판단하면 잘릴 수 있다. 자동 컷 결과를 원본과 나란히 검수하고, 과한 컷은 Kdenlive에서 복구해야 한다.

라이선스는 특히 구분해야 한다.

- GitHub 저장소의 **소스 자체는 Unlicense/Public Domain**이다. [저장소 LICENSE](https://github.com/WyattBlue/auto-editor/blob/master/LICENSE)
- 저장소 README는 릴리스 바이너리에 여러 오픈소스 라이선스가 적용될 수 있고, 별도 온라인·데스크톱 앱의 고유 자산은 독점 라이선스라고 명시한다. [README의 라이선스 설명](https://github.com/WyattBlue/auto-editor#copyright)
- 31.4.0 릴리스부터 공식 바이너리의 무라이선스 렌더·멀티소스 기능에 제한이 추가되었다. [31.4.0 릴리스 노트](https://github.com/WyattBlue/auto-editor/releases/tag/31.4.0)
- 별도 데스크톱 앱은 현재 Personal $20, Pro $75, Studio $179의 일회 구매 등급을 안내하며, NLE 왕복 내보내기·고해상도·상업 사용 조건이 등급별로 다르다. 가격과 조건은 바뀔 수 있으므로 실제 구매 전 [공식 결제 페이지](https://app.auto-editor.com/checkout)와 EULA를 다시 확인해야 한다.
- Windows x64/ARM용 공식 실행 파일이 있지만 현재 미서명 바이너리이며, `pip` 설치는 더 이상 지원하지 않는다. Windows에서 소스로 직접 빌드하려면 공식 문서상 WSL과 Nim/CMake/Meson/Ninja 도구 체인이 필요하다. [설치 문서](https://auto-editor.com/installing)

**판단:** 원본이 길고 말 사이의 침묵이 많다면 시간을 크게 줄일 수 있다. 짧거나 화면 시연이 많은 녹화라면 오히려 수동 검수 비용이 커질 수 있으므로 필수 도구는 아니다.

### 3. Subtitle Edit + Whisper — 한국어 자막의 가장 실용적인 경로

Subtitle Edit는 2026년에 Windows/macOS/Linux 네이티브 빌드를 제공하고 있으며, 2026-08-10에도 5.2.0 베타 빌드가 올라올 정도로 유지보수가 활발하다. 안정판을 원하면 릴리스 목록의 5.1.0을 선택하고, 베타 기능이 필요할 때만 5.2 베타를 사용한다. Windows 최소 요구사항은 Windows 10 22H2다. [공식 저장소 및 요구사항](https://github.com/SubtitleEdit/subtitleedit), [공식 릴리스](https://github.com/SubtitleEdit/subtitleedit/releases)

공식 Speech-to-Text 문서는 Whisper CPP, Faster Whisper 계열, CTranslate2, 원본 OpenAI Whisper 등 여러 엔진을 GUI에서 선택할 수 있다고 설명한다. 모델과 엔진은 첫 사용 때 내려받을 수 있으며, 로컬 엔진을 선택하면 영상·음성을 외부 서비스로 올리지 않고 처리할 수 있다. [Speech-to-Text 공식 문서](https://github.com/SubtitleEdit/subtitleedit/blob/main/docs/features/speech-to-text.md)

권장 흐름은 다음과 같다.

1. Subtitle Edit에서 영상을 연다.
2. `Video → Speech to text`에서 Whisper CPP 또는 Faster Whisper/CTranslate2 계열을 선택한다.
3. 언어를 Korean으로 명시한다. 속도 우선이면 turbo 계열로 1차 생성하고, 인식이 어려운 부분만 더 큰 모델로 다시 처리한다.
4. 제품명, 사람 이름, 숫자, 단축키, 화면에 표시된 UI 문구를 직접 대조해 수정한다.
5. 너무 긴 줄을 나누고, 화면의 중요한 버튼을 가리지 않도록 자막 위치를 확인한다.
6. SRT 또는 ASS로 저장해 Kdenlive로 가져온다.

Whisper 공식 저장소도 모델별 속도·VRAM 절충과 언어별 성능 편차를 명시한다. 공식 모델 카드에는 환각·반복, 언어와 억양에 따른 품질 편차, 기본 상태에서 실시간 전사에 적합하지 않다는 한계가 적혀 있다. 따라서 “AI 자막 생성 완료”는 완성이 아니라 **사람이 교정할 초안 생성 완료**로 봐야 한다. [OpenAI Whisper 모델·언어 문서](https://github.com/openai/whisper#available-models-and-languages), [공식 모델 카드](https://github.com/openai/whisper/blob/main/model-card.md)

엔진을 직접 고른다면 `whisper.cpp`는 조사일 기준 v1.9.2이며 Windows용 빌드, CPU-only 실행, 양자화와 NVIDIA·AMD·Vulkan·OpenVINO 가속 선택지를 제공하는 MIT 프로젝트다. 가벼운 완전 로컬 처리가 장점이다. `faster-whisper`는 Python에서 배치 처리, 단어 타임스탬프, Silero VAD가 필요할 때 유리하지만 NVIDIA GPU 사용 시 CUDA 12와 cuDNN 9 구성이 필요해 Windows 초보자에게는 더 어렵다. 두 프로젝트 모두 영상 편집기가 아니라 자막 생성 엔진이다. [whisper.cpp 공식 저장소](https://github.com/ggml-org/whisper.cpp), [whisper.cpp v1.9.2](https://github.com/ggml-org/whisper.cpp/releases/tag/v1.9.2), [faster-whisper 공식 저장소](https://github.com/SYSTRAN/faster-whisper)

**판단:** 코딩 없이 자막 품질과 타이밍을 세밀하게 다듬기에는 Kdenlive 내장 기능보다 전용 Subtitle Edit 창이 편하다. 한 앱만 쓰고 싶다면 Kdenlive의 Whisper 자동 자막으로 시작해도 충분하다.

### 4. FFmpeg/ffprobe — 보이지 않는 기반과 최종 품질 관리

FFmpeg는 오디오·비디오·자막·메타데이터를 처리하는 라이브러리와 CLI 집합이다. 공식 문서는 매일 최신 소스 기준으로 다시 생성되며, 조사일 기준 최신 안정판은 2026-06-17의 8.1.2이다. [공식 홈페이지](https://ffmpeg.org/), [공식 문서](https://ffmpeg.org/documentation.html), [공식 다운로드](https://ffmpeg.org/download.html)

편집 전 파일 특성을 확인하는 예시는 다음과 같다.

```powershell
ffprobe -v error `
  -show_entries format=duration:stream=index,codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,sample_rate,channels `
  -of json "input.mp4"
```

`r_frame_rate`와 `avg_frame_rate`가 크게 다르거나 Kdenlive가 가변 프레임레이트 경고·싱크 문제를 보일 때만 편집 친화 포맷으로 변환한다. 문제가 없다면 원본을 다시 인코딩하지 말고 Kdenlive 프록시를 쓰는 편이 품질과 시간을 아낀다. Kdenlive에도 `Transcode to Edit Friendly Format` 기능이 있다. [Project Bin 공식 문서](https://docs.kdenlive.org/en/project_and_asset_management/project_bin/project_bin_use.html)

FFmpeg는 다음 작업에 적합하다.

- 입력 코덱·프레임레이트·오디오 샘플레이트 검사
- 여러 영상의 동일 규격 변환
- EBU R128 loudness normalization, 리사이즈, 패딩, 자막 번인 같은 반복 필터
- 최종 H.264/AAC 또는 보관용 파일 생성
- 렌더 결과를 다시 ffprobe로 검사하는 자동 QA

Windows에서는 FFmpeg 프로젝트가 직접 EXE를 배포하지 않고 공식 다운로드 페이지에서 gyan.dev와 BtbN 빌드를 연결한다. 따라서 출처와 빌드 구성을 확인해야 한다. 라이선스도 빌드 옵션에 따라 달라진다. 대부분은 LGPL-2.1+이지만 `--enable-gpl` 구성이나 x264/x265 같은 외부 라이브러리를 포함하면 GPL이 적용될 수 있고, `--enable-nonfree` 조합은 결과 바이너리를 재배포할 수 없다. 개인이 CLI로 영상을 편집하는 것과 FFmpeg를 자신의 소프트웨어에 포함해 배포하는 것은 다른 문제다. [공식 LICENSE](https://github.com/FFmpeg/FFmpeg/blob/master/LICENSE.md), [공식 법률 안내](https://ffmpeg.org/legal.html)

**판단:** 전문가용 결과를 만드는 핵심 기반이지만, 한 편의 영상을 사람이 보며 컷 편집하는 메인 UI로 추천하지는 않는다.

### 5. LosslessCut — 빠른 선행 정리에는 좋지만 최종 편집기는 아님

LosslessCut은 FFmpeg를 이용해 코덱 데이터를 거의 직접 복사하므로 재인코딩 없이 빠르게 컷·분할·병합·리먹스할 수 있다. 2026-06-04에 3.69.0이 배포되었고 Windows x64/ARM 빌드를 제공한다. 다만 v3.69.0의 Windows ARM64 패키지는 `ffmpeg.exe` 누락 경고가 있어 공식 릴리스 노트가 nightly 사용을 권한다. GitHub 실행 파일 수동 다운로드는 무료이며, 개발 지원과 자동 업데이트를 원하면 스토어판을 살 수 있다. [공식 저장소](https://github.com/mifi/lossless-cut), [3.69.0 릴리스](https://github.com/mifi/lossless-cut/releases/tag/v3.69.0), [설치 문서](https://github.com/mifi/lossless-cut/blob/master/docs/installation.md)

공식 FAQ는 LosslessCut이 비선형 편집기가 아니며, 크롭·리사이즈·텍스트/이미지 오버레이·워터마크·블러·재인코딩·자막 번인·색보정·전환·오디오 믹스·볼륨 변경 같은 손실 작업을 지원하지 않는다고 명시한다. [공식 FAQ](https://github.com/mifi/lossless-cut/blob/master/docs/index.md)

또한 일반적인 무손실 컷은 키프레임에 묶이므로 컷 시작점이 프레임 단위로 정확하지 않을 수 있고, Smart Cut은 공식적으로 experimental이다. 전문가급 리듬의 점프컷을 만들려면 결국 Kdenlive 같은 재인코딩 가능한 NLE가 필요하다.

**판단:** 녹화 전후의 긴 빈 구간, 명백한 대형 실수 구간, 불필요한 트랙 제거에는 유용하다. 자막·확대·콜아웃까지 필요한 최종 프로젝트에는 적합하지 않다.

### 6. Remotion — 반복 제작용 디자인 시스템에는 강력

Remotion은 React로 MP4와 이미지를 프로그램 방식으로 만드는 프레임워크다. CSS, SVG, Canvas, WebGL, React 컴포넌트와 데이터를 활용할 수 있고, 브라우저에서 프리뷰한 뒤 로컬·서버·브라우저에서 렌더할 수 있다. 2026-08-07의 4.0.507까지 매우 활발히 갱신되었다. 별도 Recorder는 얼굴+화면 기술 콘텐츠, 스크린캐스트, 강좌를 공식 사용 사례로 들지만 CLI와 코드 편집기를 요구하며 전통적인 NLE보다 편집 기능이 적다고 명시한다. [공식 저장소](https://github.com/remotion-dev/remotion), [4.0.507 릴리스](https://github.com/remotion-dev/remotion/releases/tag/v4.0.507), [공식 홈페이지](https://www.remotion.dev/), [Recorder 문서](https://www.remotion.dev/docs/recorder), [Recorder 적합성 안내](https://www.remotion.dev/docs/recorder/is-it-for-me)

화면 녹화 시리즈에서 특히 가치가 있는 용도는 다음과 같다.

- 브랜드 색·폰트·간격이 고정된 인트로와 챕터 카드
- 동일한 방식으로 반복되는 화면 확대, 버튼 강조, 커서 링, 단축키 팝업
- 데이터나 JSON에서 자동 생성하는 타임코드·콜아웃
- 단어 단위 애니메이션 자막과 여러 영상에 재사용하는 컴포넌트
- 같은 템플릿으로 다수 영상을 자동 렌더

Remotion은 SRT 가져오기, 자막 표시·내보내기, Whisper.cpp 로컬 설치 도우미와 OpenAI Whisper API 변환 유틸리티를 공식 제공한다. [Captions 문서](https://www.remotion.dev/docs/captions), [Whisper.cpp 연동 문서](https://www.remotion.dev/docs/install-whisper-cpp), [OpenAI Whisper 연동 문서](https://www.remotion.dev/docs/openai-whisper)

하지만 라이선스는 일반적인 MIT가 아니다. 공식 라이선스는 개인, 직원 3명 이하 영리조직, 비영리조직 등에 무료·상업 사용을 허용하지만, 그 밖의 영리조직은 Company License가 필요하다고 규정한다. 조사일 기준 공식 가격은 Creator 좌석당 월 $25, Automator는 렌더당 $0.01에 월 최소 $100이며 인프라 비용은 별도다. 조건과 금액이 바뀔 수 있으므로 도입 시점에 다시 확인해야 한다. [공식 LICENSE](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md), [라이선스 FAQ](https://www.remotion.dev/docs/license/faq), [공식 가격](https://www.remotion.dev/docs/license/pricing)

**판단:** 한 편의 원본 화면 녹화를 다듬기 위해 처음부터 Remotion 프로젝트를 만드는 것은 과하다. 같은 형식의 영상이 계속 생길 예정이고 React/TypeScript에 익숙할 때는 시간이 갈수록 가장 큰 자동화 이득을 준다.

## 이 영상 유형에 권장하는 실전 워크플로

### 1단계: 원본 보존과 기술 검사

- 원본 MP4는 수정하지 않고 별도 작업 폴더에 복사한다.
- ffprobe로 해상도, 코덱, 평균·표시 프레임레이트, 오디오 채널·샘플레이트를 확인한다.
- Kdenlive 프로젝트 프로필은 원본의 해상도와 프레임레이트에 맞춘다.
- 타임라인이 버벅이면 원본을 무조건 저화질로 변환하지 말고 Kdenlive 프록시를 활성화한다.
- 가변 프레임레이트로 실제 싱크 문제가 확인될 때만 편집 친화적인 고품질 CFR 중간 파일을 만든다.

### 2단계: 초벌 컷

- 짧은 녹화: Kdenlive에서 직접 컷한다.
- 긴 녹화이며 말 사이 침묵이 많음: auto-editor로 초벌 타임라인을 만들고 원본과 전 구간 비교한다.
- 시작·끝에 매우 긴 빈 구간만 있음: LosslessCut으로 먼저 제거해 저장 공간과 로딩 시간을 줄인다.
- 자동 컷은 결과물이 아니라 편집 제안으로 취급한다. UI가 변하는 순간, 클릭 후 반응, 사용자가 내용을 읽을 시간은 음성이 없어도 남긴다.

### 3단계: 내용과 리듬 편집

- 같은 말을 반복한 부분, 실패 후 다시 시도한 부분, 목적 없는 마우스 이동을 제거한다.
- 모든 침묵을 0으로 만들지 않는다. 문장과 주제 전환에 필요한 짧은 호흡은 남긴다.
- 점프컷이 너무 잦으면 화면이 떨리는 느낌이 생기므로 컷을 문장·행동 단위로 묶는다.
- 긴 로딩은 완전 삭제, 짧은 가속, 결과 화면으로 점프 중 목적에 맞는 방식을 선택한다.

### 4단계: 화면 집중과 그래픽

- 중요한 버튼·설정으로만 Transform 키프레임 줌을 사용한다. 모든 클릭마다 확대하지 않는다.
- 줌 시작·끝은 완만한 easing을 사용하고, 다음 포커스 이동 전에 잠시 정지해 시청자가 위치를 이해하게 한다.
- Title Template 하나를 만들어 챕터 제목, 단축키, 경고, 핵심 요약의 폰트·색·모서리·여백을 통일한다.
- 민감한 알림, 계정명, 이메일, 키, 개인정보는 블러·마스크 처리 후 전체 영상을 다시 확인한다.
- 세로 쇼츠가 필요하면 가로 본편을 단순 크롭하지 말고 중요한 UI가 보이도록 별도 시퀀스로 재구성한다.

### 5단계: 자막

- Subtitle Edit 또는 Kdenlive Whisper로 한국어 SRT 초안을 만든다.
- 고유명사, 숫자, 영문 명령, 파일명, 버튼 레이블을 화면과 대조한다.
- 한 자막에 너무 많은 내용을 넣지 말고 발화 의미 단위로 나눈다.
- 중요한 UI를 가리면 자막 위치를 조정하고, 밝고 복잡한 화면에서도 읽히도록 배경 박스·외곽선·그림자를 일관되게 사용한다.
- 접근성과 재사용을 위해 SRT 파일도 보관하고, 플랫폼에서 자막 파일을 받을 수 없을 때만 스타일 자막을 영상에 번인한다.

### 6단계: 오디오

- 음성이 음악·효과음보다 항상 우선하도록 레벨을 잡는다.
- 먼저 불필요한 지속 노이즈와 클릭음을 줄이고, 그다음 EQ/컴프레서, 마지막에 전체 트랙 loudness normalization을 적용한다.
- 노이즈 제거를 과하게 걸어 금속성·물속 같은 음성이 되지 않도록 원본과 A/B 비교한다.
- 배경음악은 저작권이 명확한 자산만 사용하고, 말이 시작되면 자동 또는 수동으로 낮춘다.
- 최종 타깃 loudness는 게시 플랫폼 기준에 맞추고, 단순 peak normalization만으로 끝내지 않는다.

### 7단계: 렌더와 검수

- 일반 웹 업로드라면 H.264 + AAC, `yuv420p`, 원본과 같은 프레임레이트를 호환성 높은 기본값으로 사용한다.
- 업로드용 파일과 별도로 높은 품질의 마스터를 보관한다.
- 렌더 후 시작·끝, 모든 컷, 줌 경계, 자막 겹침, 개인정보 블러, 오디오 피크와 싱크를 1배속으로 전 구간 확인한다.
- 다른 플레이어와 휴대폰에서도 한 번 재생하고 ffprobe로 최종 코덱·프레임레이트·오디오 스트림을 확인한다.

## 선택 기준

- **코딩 없이 무료로 가장 높은 완성도:** Kdenlive + Subtitle Edit
- **한 앱에서 끝내고 싶음:** Kdenlive 내장 Whisper + Kdenlive 편집
- **원본이 15분 이상이고 침묵이 매우 많음:** auto-editor 초벌 → Kdenlive 마무리
- **앞뒤와 큰 실수 구간만 빨리 제거:** LosslessCut → Kdenlive
- **수십 편을 같은 디자인으로 제작:** Remotion 템플릿 + Whisper + FFmpeg 자동화
- **배치 변환·규격 검사·서버 렌더:** FFmpeg + faster-whisper
- **낮은 사양 또는 완전 로컬 자막:** Subtitle Edit의 Whisper CPP 또는 직접 whisper.cpp

## 라이선스와 비용에서 놓치기 쉬운 점

1. FFmpeg는 사용하는 **정확한 빌드 옵션과 포함 코덱**에 따라 라이선스가 달라진다. 자신의 앱에 포함해 배포할 때는 별도 검토가 필요하다.
2. Remotion은 소스가 공개되어 있어도 일반적인 오픈소스 라이선스가 아니다. 조직 규모와 사용 방식에 따라 유료다.
3. auto-editor는 GitHub 소스와 공식 바이너리·별도 데스크톱 앱의 조건이 같다고 가정하면 안 된다. 2026년 버전은 기능·해상도·NLE 내보내기·상업 사용 등급을 다시 확인해야 한다.
4. Kdenlive와 LosslessCut의 GPL은 소프트웨어의 재배포·수정 배포에 관한 조건이다. 편집 결과물에 사용한 **음악, 폰트, 이미지, 영상 클립**의 저작권은 별개이며, 실제 게시 시에는 이 자산 라이선스가 더 직접적인 위험이다.
5. 이 문서는 법률 자문이 아니다. 상업 납품이나 앱 번들 배포라면 각 프로젝트의 최신 원문 라이선스를 기준으로 판단해야 한다.

## 최종 추천

이 한 편을 지금 전문가 수준으로 끌어올리는 데는 새 라이브러리를 개발 프로젝트에 억지로 붙일 필요가 없다. **Kdenlive 26.04.3을 중심으로 편집하고, Subtitle Edit 5.1.0의 로컬 Whisper 계열로 자막을 만든 뒤, FFmpeg/ffprobe를 검사와 최종 자동화에만 사용하는 경로**가 비용·학습·품질의 균형이 가장 좋다.

auto-editor는 긴 침묵이 실제로 많은지 확인된 뒤 초벌 컷에만, Remotion은 이와 같은 영상을 앞으로 여러 편 반복 제작할 계획이 생겼을 때 도입하는 것이 적절하다. 전문가다운 차이는 도구 수보다 **불필요한 시간을 과감히 덜어내는 리듬, 시선이 가야 할 곳만 보여 주는 줌, 정확히 교정된 자막, 깨끗한 음성, 일관된 그래픽과 꼼꼼한 최종 검수**에서 난다.
