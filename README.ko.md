


# Oscilla

[![npm](https://img.shields.io/npm/v/oscilla-mcp)](https://www.npmjs.com/package/oscilla-mcp) [![license](https://img.shields.io/npm/l/oscilla-mcp)](LICENSE) [![node](https://img.shields.io/node/v/oscilla-mcp)](package.json) [![Oscilla-Sound/Oscilla MCP server](https://glama.ai/mcp/servers/Oscilla-Sound/Oscilla/badges/score.svg)](https://glama.ai/mcp/servers/Oscilla-Sound/Oscilla)

[English](README.md) | 한국어

**[▶ 브라우저에서 바로 들어보기](https://oscilla-sound.github.io/Oscilla/)**: 세 가지 스타일 비교, 44개 악기와 add-on 연주, 악보와 함께 듣는 전곡. 모두 페이지에서 실시간으로 합성하며 오디오 파일은 없다.

https://github.com/user-attachments/assets/9a04d776-79bc-42a0-b8ff-809d158f61b5

> **Oscilla는 AI 음악 생성 모델이 아니다.** 신경망이 소리를 만들지 않고, 누구의 녹음도 학습하지 않았다. 악보는 AI 에이전트(또는 사람)가 쓰고, Oscilla는 그 악보를 연주하는 악기다.
>
> - **수학으로 만드는 최상급 소리.** 줄의 떨림, 관 속의 공기, 북의 막, 오실레이터를 수식으로 풀어 모든 악기 소리를 샘플 하나하나 계산한다. 녹음 샘플을 쓰지 않고, 생성된 오디오에서 흔한 뭉개지고 압축된 듯한 소리도 없다.
> - **고음질 파일.** MP3가 아닌 무손실 44.1 kHz / 16-bit 스테레오 `.wav`(CD 음질)로 나온다.
> - **음 하나까지 고칠 수 있다.** 결과물이 완성된 녹음이 아니라 읽을 수 있는 악보라서 음 하나, 악기 하나, 빠르기만 바꾸고 나머지는 그대로 둘 수 있다. 같은 악보는 항상 같은 파일을 만든다.
> - **연주곡이 기본이다.** 노래하는 목소리는 발음이 아직 또렷하지 않은 초기 베타라서, 사용자가 요청할 때만 쓰도록 에이전트에게 안내한다.

**음악 생성 MCP 서버: AI 코딩 에이전트를 위한 headless 신시사이저.** Claude Code, Cursor, Codex CLI, Gemini CLI, Antigravity 같은 에이전트가 게임 BGM, 오케스트라 큐, 피아노곡, 레트로 효과음을 JSON으로 작성하고 무손실 `.wav`로 렌더링할 수 있다. 스타일은 8-bit, 16-bit, 물리 모델 어쿠스틱 중에서 고른다. 렌더링은 오프라인에서 돌고 결정론적이다. 합성은 순수 TypeScript 수학으로만 이루어진다. FFmpeg도, 사운드폰트도, 네이티브 모듈도 쓰지 않는다.

```
agent ──JSON score──▶ render_music ──▶ 44.1 kHz / 16-bit stereo .wav
agent ──"coin"─────▶ generate_sfx ──▶ 44.1 kHz / 16-bit mono .wav
```

- **세 가지 사운드 스타일.** 하나의 악보를 `chip`(NES 8-bit), `retro`(16-bit 신스), `model`(어쿠스틱 악기의 물리 모델, 연주 기교와 add-on 포함, 아래 참고)로 렌더링한다. 스타일끼리 음량이 맞춰져 있어서 스타일을 바꿔도 믹스 밸런스가 유지된다. 스타일은 악보 단위, 트랙 단위로 지정하거나 렌더링할 때 `--style`로 지정한다.
- **합성 코드로 만든 44개 악기** (샘플 없음):
  - **레트로와 건반:** 25% 펄스 칩튠 리드, 스윕 신스 브라스, 레트로 베이스, 스테레오 패드, DX7 스타일 FM 일렉트릭 피아노, 드로바 오르간, FM 벨, FM 실로폰, General MIDI 음높이에 매핑된 드럼 킷.
  - **오케스트라:** 바이올린, 첼로, 콘트라베이스, 현악 섹션(활로 켜는 waveguide 현), 호른, 트럼펫, 트롬본(입술이 관을 울림), 플루트(에어젯), 오보에, 클라리넷(리드), 콘서트 하프, 피치카토 현, 팀파니, 합창 패드.
  - **피아노:** 어쿠스틱 피아노 모델 (비조화 현, 해머, 댐퍼, 향판).
  - **밴드:** 어쿠스틱 기타, 일렉트릭 기타(픽업, 진공관 앰프, 스피커), 베이스 기타. 팜 뮤트, 피킹, 드라이브, 프렛 버즈, 슬랩/팝을 지원한다.
  - **국악기:** 가야금, 거문고(술대 주법 포함), 태평소(겹리드 관악기), 장구.
  - **일본 악기:** 고토(13현, 단단한 손톱 피크로 뜯고 왼손으로 음을 내리거나 튕겨 올리는 주법 포함), 샤미센(윙윙 울리는 사와리 줄과 쓰가루식 강타), 샤쿠하치(고개로 음을 휘는 대나무 피리), 타이코(북 3종), 츠즈미(음이 휘는 손북), 소형 타악기(아타리가네, 효시기, 모쿠교, 린).
  - **전자 악기:** 슈퍼소우, 신스 플럭, 808 베이스, 워블 베이스, 드럼 머신(클럽부터 트랩까지), 전환 효과음(라이저, 리버스 심벌, 임팩트, 서브 드롭). 필터, 드라이브, 워블 설정을 조절한다.
  - **목소리 (베타):** `voice`. 성대와 성도의 물리 모델로 노래하는 솔로와 작은 합창. 프리셋 24개(여성, 남성, 4인 합창, 팝, 어린이, 노인)를 고르고 성별, 나이, 울림 깊이, 숨, 단단함, 비브라토, 음 흔들림, 발음, 인원수를 조절하고, 음마다 따로 바꿀 수도 있습니다. 구절 앞에서 숨을 들이쉬고, 첫소리와 끝소리도 다듬을 수 있습니다. 음마다 한 음절씩 한글("별")이나 로마자("la")로 부릅니다. 쉬운 낱말도 아직 일부만 또렷하게 들려서, 사용자가 노래를 요청할 때만 쓰도록 안내합니다.
- **표현력 있는 오케스트라 작곡:** 트랙별 다이내믹(`pp`→`ff` 크레셴도), 아티큘레이션(`staccato`, `legato`, `accent`, `marcato`, `tremolo`/롤), 리타르단도와 아첼레란도가 들어간 템포 맵.
- **8가지 절차적 SFX 프리셋:** coin, jump, laser, explosion, hit, powerup, select, heal. 시드를 주면 반복 가능한 변형이 나온다.
- **배치:** `pan`이 없는 `model` 트랙은 무대에서 그 악기가 보통 앉는 자리에 놓인다(좌우, 앞뒤). 편성이 크면 더 넓게 앉는다. 뒤쪽 연주자는 조금 더 작고, 늦고, 어둡고, 잔향이 많다. 트랙마다 `pan`/`row`를 지정하거나 `"seating": "none"`으로 끌 수 있다.
- **믹싱:** constant-power 패닝, Schroeder/Freeverb 리버브 또는 **절차적으로 생성한 임펄스 응답을 쓰는 컨볼루션 홀/룸 리버브**(FFT partitioned, IR 파일 없음), 휴머나이즈된 타이밍, 템포 동기 핑퐁 딜레이, 글루 컴프레서, `tanh` 소프트 리미터. 검증 스위트는 12트랙 포르티시모 스트레스 테스트를 렌더링하고 클리핑된 샘플이 0개인지 확인한다.
- **루프:** `loop: true`는 리버브와 릴리스 꼬리를 파일 시작 부분으로 되감아 넣어서, 게임 엔진에서 클릭 없이 루프된다.
- **LLM을 위해 설계한 악보 포맷:** 절대 박 위치, 음높이 배열로 쓰는 화음, 드럼 패턴용 `repeat`, 읽기 쉬운 검증 오류. 렌더링할 때마다 음량 통계와 경고를 돌려주므로 에이전트가 듣지 않고도 결과를 점검할 수 있다.
- **런타임 의존성:** `@modelcontextprotocol/sdk`와 `zod`뿐이다.

## 활용 사례

- **게임 오디오:** 루프 가능한 BGM(`"loop": true`가 꼬리를 되감아서 파일이 클릭 없이 루프된다)과 절차적 SFX 프리셋. 렌더링은 오프라인이고 결정론적이다. 같은 악보는 항상 같은 파일을 만든다.
- **노래와 편곡:** 에이전트와 함께 곡 전체를 JSON으로 쓰고 렌더링한 다음, MIDI로 내보내서(`oscilla midi`) DAW에서 작업을 이어간다.
- **숏폼 영상:** Shorts, Reels, TikTok용 배경 음악과 스팅어를 필요한 길이 그대로(`length_beats`) 만든다.
- **프로토타이핑:** 하나의 악보로 세 가지 사운드 스타일(`chip`, `retro`, `model`)에서 아이디어를 시험한다.
- **학습과 연구:** 모든 악기가 읽을 수 있는 코드이고 물리와 출처가 문서화되어 있어서, 소리가 어떻게 만들어지는지 볼 수 있다.

## 빠른 시작

```bash
git clone https://github.com/Oscilla-Sound/Oscilla.git oscilla && cd oscilla
npm install && npm run build

node dist/cli.js demo out          # renders examples/*.json + every SFX into ./out
npm test                           # build + quick checks: a short clip of every instrument in every style
```

### 에이전트에서 사용하기 (MCP)

Claude Code:
```bash
claude mcp add oscilla -- node /absolute/path/to/oscilla/dist/mcp.js
```

모든 MCP 클라이언트: `.mcp.json`, Cursor `mcp.json`, Gemini CLI `.gemini/settings.json`, Antigravity `mcp_config.json`(`~/.gemini/config/` 아래) 등:
```json
{
  "mcpServers": {
    "oscilla": { "command": "node", "args": ["/absolute/path/to/oscilla/dist/mcp.js"] }
  }
}
```

그다음 에이전트에게 **[SKILL.md](SKILL.md)** 를 준다. 악보 포맷, 음악 이론 요약, 레이어링 규칙, 자가 점검 체크리스트가 들어 있다. Claude Code라면 `.claude/skills/oscilla-composer/SKILL.md`에 복사한다.

예시 프롬프트:
> *픽셀 RPG에서 고양이 상인을 만나는 장면에 쓸, 플루트 + 실로폰 + 하프로 된 30초짜리 경쾌한 테마를 만들어서 merchant.wav로 저장해줘.*

### 도구

| Tool | 입력 | 출력 |
|---|---|---|
| `list_instruments` | — | 악기, 설명, 권장 음역, 아티큘레이션, 다이내믹 기호, 드럼 맵, SFX 프리셋 |
| `get_guide` | `instruments?`, `mood?` | 악기 연주 가이드: 프레이즈, 음 연결, 음역, 피할 것, 예시 악보. `mood`를 주면 장면·분위기·장르 가이드도 함께 (22개, 예: `village`, `boss`, `horror`, `jazz`, `edm`) |
| `generate_sfx` | `preset`, `output_path`, `seed?`, `volume?` | 모노 `.wav` + 길이 |
| `edit_score` | `score_path`, `edits` / `undo` / `redo` / `show` | 저장된 악보의 음, 마디, 트랙, 빠르기를 짧은 명령으로 고치고, 새로 생긴 충돌을 알려 주며, 되돌릴 수 있음 |
| `check_score` | `score` **또는** `score_path`, `section_bars?` | 렌더링 없이 트랙·구간별 밀도와 의심 지점을 마디 번호로 표시 (반음 충돌, 음역 이탈, 숨 쉴 곳 없는 관악기, 다음 화음까지 울리는 음, 긴 침묵, 작게 나는 스타카토, 곡 길이를 넘는 음, 잘못된 `bar` 태그) |
| `render_music` | `score` **또는** `score_path`, `output_path` | 스테레오 `.wav` + 통계 (`duration_sec`, `peak_dbfs`, `rms_dbfs`, `clipped_samples`, `limiter_max_reduction_db`) + `warnings` + `score_check` (`check_score`가 찾는 의심 지점 몇 개) + 실제 소리를 측정한 `audio_check` (트랙별로 잘 들리는지, 음정이 틀리거나 거의 안 들리는 음, 구간별 음량, 루프 이음새) |

### CLI

```bash
oscilla render examples/boss_battle_7_4.json -o boss.wav
oscilla render examples/epic_overture.json -o overture_model.wav --style model
oscilla midi examples/frost_palace_waltz.json -o waltz.mid   # Standard MIDI File
oscilla sfx explosion -o boom.wav --seed 42
oscilla list            # JSON catalog
oscilla guide flute     # playing guide
oscilla play song.json                           # 렌더링하는 동안 브라우저에서 바로 듣기
oscilla check song.json # density + suspect notes, no rendering
oscilla edit song.json '{"op":"change","where":{"track":"flute","bars":9},"transpose":1}'
oscilla edit song.json --undo
oscilla demo out/
```

**빠른 렌더링.** 음을 여러 CPU 코어에서 동시에 만들고(macOS, Windows, Linux), 이전 렌더에서 바뀌지 않은 음은 다시 쓴다.
그래서 조금 고친 곡은 1~2초면 다시 나온다. 소리는 코어 하나로 만들 때와 비트 단위까지 같다. 만든 음은 시스템 캐시
폴더(`~/Library/Caches/oscilla`, `%LOCALAPPDATA%\oscilla\Cache`, `~/.cache/oscilla`)에 최대 1GB까지 저장하며, 언제든 지워도 된다 (`history` 폴더에는 `edit_score`로
되돌릴 수 있는 이전 악보가 들어 있다). 긴 오케스트라 곡은 1GB를 넘기도 하는데, 그러면 조금만 고쳐도 렌더링이 오래 걸린다. 이때는
`oscilla check`가 알려 준다. `OSCILLA_CACHE_MB`로 한도를 올릴 수 있지만 그만큼 디스크를 더 쓴다.

**스트리밍.** `oscilla play song.json`을 실행하면 뒷부분을 렌더링하는 동안 앞부분부터 바로 들을 수 있다(`-o song.wav`를 붙이면
파일도 저장한다). `oscilla stream song.json | ffplay -nodisp -autoexit -`는 같은 소리를 다른 프로그램으로 보낸다. 코드에서는
이렇게 쓴다.

```ts
import { parseScore, streamScore } from "oscilla-mcp";

const stream = streamScore(parseScore(score));
for await (const channels of stream) play(channels); // 채널마다 Float32Array, stream.sampleRate
const { channels, stats } = await stream.result;     // 완성된 곡, renderScore의 결과와 같음
```

소리는 전체 음량만 빼고 파일과 샘플 하나까지 같다. 파일은 가장 큰 순간이 −1 dBFS가 되도록 전체를 키우는데, 그 순간은 끝까지
만들어야 알 수 있기 때문이다. 그래서 처음 듣는 곡은 파일보다 작게 들릴 수 있고, 그다음부터는 음량을 기억한다. 곡 중간에
음량이 바뀌지는 않는다. `loop` 악보는 한 번 연주하고 여운까지 들려준다.

| 환경 변수 | 기본값 | |
|---|---|---|
| `OSCILLA_WORKERS` | 코어 수 − 2, 최대 8 | 스레드 수, `0` = 사용 안 함 |
| `OSCILLA_CACHE` | 시스템 캐시 폴더 | 다른 폴더, 또는 `off` |
| `OSCILLA_CACHE_MB` | `1024` | 용량 제한 |

## 악보 포맷

```json
{
  "bpm": 120,
  "time_signature": "4/4",
  "reverb": 0.25,
  "loop": true,
  "length_beats": 16,
  "tracks": [
    { "instrument": "lead_8bit", "volume": 0.8, "pan": -0.1, "notes": [
      { "pitch": "E5", "start_beat": 0, "duration_beats": 0.5, "velocity": 0.9 },
      { "pitch": "G5", "start_beat": 0.5, "duration_beats": 0.5 },
      { "pitch": "C6", "start_beat": 1, "duration_beats": 2 }
    ]},
    { "instrument": "fm_ep", "volume": 0.6, "notes": [
      { "pitch": ["C4", "E4", "G4"], "start_beat": 0, "duration_beats": 4 }
    ]},
    { "instrument": "drum_kit", "repeat": { "times": 4, "every_beats": 4 }, "notes": [
      { "pitch": "C2", "start_beat": 0 }, { "pitch": "D2", "start_beat": 1 },
      { "pitch": "C2", "start_beat": 2 }, { "pitch": "D2", "start_beat": 3 }
    ]}
  ]
}
```

- `pitch`: `"C4"`(가운데 도, MIDI 60), `"F#5"`, `"Bb3"`, MIDI 번호, 쉼표는 `"R"`, 화음은 배열.
- `start_beat`는 곡 시작부터의 절대 위치다. 한 박은 박자표 분모의 음표 길이다.
- 선택 악보 필드: `tempo_changes [{beat, bpm, ramp}]`, `delay {mix, time_beats, feedback}`, `loop`, `length_beats`, `normalize`, `master_volume`, `stereo`, `seed`.
- 선택 악보 필드 (계속): `seating` (`"auto"` 또는 `"none"`).
- 선택 트랙 필드: `dynamics [{beat, level: "pp".."ff"}]`, `vibrato`, `transpose`, `repeat {times, every_beats}`, `reverb_send`, `delay_send`, `pan`, `row` (`"front"`, `"middle"`, `"back"` 또는 0..1), `addons`, `vowel`.
- 선택 노트 필드: `articulation` (`staccato`, `legato`, `accent`, `marcato`, `tremolo`), `vibrato`, `glide_beats`, `pitch_bend [{t, cents}]`, `addons`, `vowel`.
- 슬라이드(`glide_beats`, `pitch_bend`)는 실제로 미끄러지듯 음을 옮길 수 있는 악기(현악기, 트롬본, 목소리, 신스. 기타와 한국 현악기는 벤드 범위 안에서)에서만 음높이가 연속으로 움직인다. 관악기와 건반악기에서는 글라이드가 슬러가 된다.

전체 레퍼런스는 [SKILL.md](SKILL.md)에, Zod 스키마는 [src/schema.ts](src/schema.ts)에 있다.

## 예제

| 파일 | 보여주는 것 |
|---|---|
| [`examples/boss_battle_7_4.json`](examples/boss_battle_7_4.json) | 168 bpm, 7/4 (2+2+3), A 화성단음계. 바이올린 리드, 옥타브 더블링으로 바뀌는 8-bit 아르페지오, 브라스 스탭, 현악 패드, 몰아치는 베이스, 변박 드럼. 끊김 없는 루프. |
| [`examples/epic_overture.json`](examples/epic_overture.json) | 풀 신스 오케스트라를 위한 84 bpm D단조 서곡. 인트로에서 팀파니 롤과 합창/현악 크레셴도, 첼로 오스티나토 위에 호른 테마, 이어서 트럼펫, 마르카토 트롬본, 현악 트레몰로가 들어간 투티. 리타르단도로 D장조 화음에 도착하며 끝난다. |
| [`examples/piano_ballad.json`](examples/piano_ballad.json) | 72 bpm 피아노 발라드(vi–IV–I–V). 굴러가는 왼손 아르페지오, 첼로 대선율, 부드러운 현악 섹션, 마지막 리타르단도. |
| [`examples/frost_palace_waltz.json`](examples/frost_palace_waltz.json) | 20트랙, 약 2분 46초: 차가운 북방 궁정을 떠올리게 하는 D단조 오리지널 겨울 궁전 왈츠. 눈 내리는 인트로(하프, 벨, 현악 트레몰로, 합창)에서 오보에, 이어서 바이올린 솔로의 로맨스 테마로 넘어가고, 나폴리 화음과 심벌 롤이 있는 아첼레란도를 지나 풀 오케스트라의 그랜드 왈츠가 된다. 마에스토소 클라이맥스에서 브라스, 합창, 오르간, 팀파니가 들어오고 조용한 코다로 끝난다. |
| [`examples/model_techniques.json`](examples/model_techniques.json) | `"style": "model"`: 설계 모델과 그 기교를 둘러보는 32박 투어. 트럼펫 오픈, 이어서 스트레이트 뮤트와 하먼 뮤트, 플러터 텅잉. 슬러, 트릴, 피치카토, 술 폰티첼로, 하모닉스를 쓰는 바이올린. 약음기를 낀 첼로(트랙 `addons`)와 트레몰로. 플루트 플러터와 트릴. 초크되는 하프 화음. 초크되는 크래시. 팀파니 크레셴도 롤. |
| [`examples/cozy_village.json`](examples/cozy_village.json) | 96 bpm C장조 마을 테마(I–vi–IV–V). 플루트 멜로디, 통통 튀는 오프비트 실로폰, 굴러가는 하프 아르페지오, 부드러운 베이스, 가벼운 타악기, 핑퐁 딜레이. 끊김 없는 루프. |

## 사운드 스타일

| | `chip` | `retro` (기본값) | `model` |
|---|---|---|---|
| 개념 | NES 2A03 | 16-bit 콘솔 신스 | 어쿠스틱 악기의 물리 모델 |
| 오실레이터 | 12.5/25/50% 펄스, 4-bit 32단계 삼각파, 15-bit LFSR 노이즈(long/short 모드) | PolyBLEP 톱니/펄스/삼각파, FM, Karplus-Strong | 활, 피크, 리드, 입술, 에어젯, 성대가 구동하는 waveguide 현과 관, 막과 바의 모드, 신스는 설계한 부분음 |
| 엔벨로프 | 60 Hz 프레임 단위, 16단계 볼륨, 11-bit 주기 레지스터에 맞춘 음높이 | 부드러운 ADSR | 물리(활 압력, 숨, 타격)에서 나오고, add-on으로 비브라토, 약음기, 트릴, 트레몰로, 팜 뮤트 등을 더한다 |
| 공간 | 클래식 리버브 | 클래식 리버브 | 컨볼루션 홀, 무대 배치, 휴머나이즈 타이밍 |

**`model`의 작동 방식.** `model`은 새 엔진이다. 모든 값은 설계 값이다. 음향 원리와 귀로 하는 튜닝에서 나오며, 녹음에서 측정한 것은 하나도 없다. 각 노트는 고정된 파이프라인을 거친다.

1. **소스**는 부분음을 번호(비율과 레벨)로 주므로 음높이를 따라 움직인다.
2. **공명기**는 절대 Hz 기준이라 제자리에 있다. 각 부분음의 순간 주파수에서 값을 찾기 때문에, 비브라토가 현악기 몸통을 반짝이게 만든다.
3. **Add-on**은 음높이(cents), 스펙트럼(부분음별 dB), 노이즈, 레벨에 대한 시간 함수다. 예를 들면 어택, 온셋 바이트, 비브라토, 흔들림, 숨소리와 활 노이즈, 감쇠, 타격, 뮤트, 트릴, 트레몰로가 있다.

기교(아티큘레이션)는 add-on의 묶음이다. 악보에서 트랙이나 노트 단위로 add-on을 켜거나 가중치를 줄 수 있다(`"addons": {"mute.cup": 1}`). 슬롯, 패밀리, 배제 규칙을 검사하며 충돌은 오류가 된다. 부분음은 패밀리 규칙(saw, pulse, square, random)으로 위상을 정한 복소 회전자다. 0.45·sr 위와 가장 강한 부분음 대비 −60 dB 아래는 잘라낸다. 설계 노트는 `docs/SOUND_MODEL_PLAN.md`에, 코드 가이드는 `docs/MODEL_INTERFACE.md`에 있다. 코드는 `src/model/`에 있다. 합창은 아직 모델이 없어서 예전 가산 합성 목소리로 연주한다.

**물리 모델.** 대부분의 `model` 악기는 위의 부분음 파이프라인 대신 물리 모델이다. 찰현악기, 기타, 한국 현악기는 활, 피크, 술대로 움직이는 waveguide 현이다. 관악기는 관을 구동하는 리드와 에어젯 모델이다. 드럼과 팀파니는 공기와 동체에 결합된 막 모드다. 목소리는 성도 관을 구동하는 성대 모델이다. 여전히 녹음이 아니라 발표된 음향학에서 나온 설계 값이다. "출력에 필터를 걸지 않는다"는 원칙의 유일한 예외는 뮤트다. `mute.straight`, `mute.cup`, `mute.harmon`, `mute.string`은 물리 모델이 방사하는 소리에 고정된 전달 곡선을 적용한다(가중치가 그 양을 정한다). `mute.horn`은 구조적이다. 모델 안에서 호른 벨을 막고 음정을 다시 맞춘다. 악기 모델이 아직 쓰지 않는 add-on은 음을 바꾸지 않고 "had no effect" 경고를 남긴다. 각각의 설명과 출처, 측정 검증은 [docs/PHYSICAL_MODELS.md](docs/PHYSICAL_MODELS.md)에 있다.

## 표현

아래 악보 필드는 모두 선택 사항이고, 이 필드가 없는 악보는 예전과 똑같이
렌더링된다. 악기마다 모든 기교를 하나씩 들어보려면
[`examples/techniques/`](examples/techniques/)의 기교 시연 악보를 렌더링하면 된다
(악기당 악보 하나, 기교별 시작 시각은 `.cues.txt`에 있다).

**다이내믹이 음색을 바꾼다.** 각 보이스는 노트의 다이내믹을 시간 함수로
받는다(`NoteContext.dynAt`). 물리 모델 관악기, 금관악기, 찰현악기, 목소리는
이것을 숨, 입술, 활 압력으로 바꾸므로, 지속음 안의 크레셴도는 소리도 밝게
만든다. 음량은 여전히 믹서의 다이내믹 곡선이 정한다.

**비브라토와 음높이.**

- `vibrato`(트랙 또는 노트), `glide_beats`, `pitch_bend`는 모든 악기에서
  동작한다. 연속으로 미끄러지는 것은 실제로 미끄러질 수 있는 악기뿐이다
  (악보 포맷 참고).
- 물리 모델은 비브라토와 슬라이드를 모델 안에서 연주한다(현 길이, 입술,
  성대가 바뀐다). 그래서 `"none"`이면 곧은 음이 된다.
- 그 밖의 보이스는 렌더러가 완성된 노트를 큐빅 보간기로 리샘플링한다.
  악기에 내장된 비브라토는 남아 있으므로, 이 경우 `"none"`으로 없앨 수
  없다.

| 비브라토 프리셋 | 깊이 | 속도 | 지연 | 진폭 |
|---|---|---|---|---|
| none | 0 | | | 0 |
| subtle | ±8 cents | 5.0 Hz | 0.35 s | 2 % |
| normal | ±16 cents | 5.4 Hz | 0.25 s | 4 % |
| expressive | ±32 cents | 5.8 Hz | 0.15 s | 8 % |

## `retro` 악기를 만드는 방법

| 악기 | 기법 |
|---|---|
| violin | 디튠한 PolyBLEP 톱니파 2개, 지연된 5.5 Hz 비브라토, 0.18 s 어택, 몸통 피크와 2.4 kHz 공진 로우패스, 활 노이즈 |
| flute | 2·3배음을 더한 사인파, 처음 60 ms의 밴드패스 숨소리 "chiff", 5.2 Hz 음높이·진폭 비브라토(retro). |
| xylophone | 3.5:1 비조화 모듈레이터와 빠른 인덱스 감쇠를 쓰는 FM, 튜닝된 3배음 모드, 말렛 클릭 |
| fm_ep | 벨로시티에 비례하는 인덱스 감쇠를 쓰는 2-오퍼레이터 1:1 FM, 14:1 틴 트랜지언트 |
| harp / pizzicato | Karplus-Strong: 노이즈 버스트, 평균 루프 필터, all-pass 분수 지연 튜닝, 음높이별 T60 |
| lead_8bit | 대역 제한 25% 펄스, 40센트 피치 스쿱, 지연된 비브라토 |
| synth_brass | 디튠한 톱니파 2개, 어택에서 컷오프가 올라가고 엔벨로프를 따르는 공진 로우패스 |
| bass_synth | 삼각파 + 한 옥타브 아래 사각파, 어택에서 짧은 컷오프 버스트가 있는 400 Hz 로우패스, 가벼운 `tanh` 드라이브 |
| pad_strings | 보이스 3개(톱니파 L, 톱니파 R, 삼각파 가운데), 느린 코러스 디튠, 0.4 s 어택과 0.5 s 릴리스 |
| cello / contrabass | 바이올린의 찰현 엔진에 더 낮은 몸통 공명과 더 어두운 로우패스 |
| string_section | 각자 디튠, 비브라토 속도, 시작 타이밍이 다른 톱니파 "연주자" 5명을 스테레오로 펼침 |
| french_horn / trumpet / trombone | 진폭 엔벨로프를 따라 컷오프가 움직이는 공진 로우패스를 거친 이중 톱니파(클수록 밝음), 입술 스쿱, 벨 공명 |
| oboe / clarinet | 비음 섞인 리드 포먼트를 거친 톱니파(오보에) · 음역에 따른 로우패스를 거친 홀수 배음 사각파(클라리넷) |
| timpani | 비조화 막 모드 6개 (1 : 1.50 : 1.74 : 2.00 : 2.24 : 2.49), 타격 후 음높이 안착, 말렛 노이즈, 자체 롤 |
| choir | 병렬 모음 포먼트 필터("ah": 800 / 1150 / 2900 / 3900 Hz)를 거친 디튠 톱니파 보이스 6개, 스테레오 |
| drum_kit | 킥: 150→45 Hz로 떨어지는 사인파 + 클릭 · 스네어: 200 Hz 삼각파와 하이패스 노이즈 · 하이햇과 심벌: 808 비율 사각파 6개 + 노이즈, 하이패스 · 탐: 음높이가 떨어지는 사인파 |

마스터 체인: 모든 트랙의 합 → 리버브와 딜레이 리턴 → (루프 접기) → 24 Hz 하이패스 → 3:1 글루 컴프레서 → 0.98 상한의 soft-knee `tanh` 리미터 → 선택적 −1 dBFS 노멀라이즈 → 16-bit PCM.

## 프로젝트 구조

```
src/
  engine/
    types.ts         NoteContext, InstrumentDef, the style list (STYLES)
    styles.ts        style lookup (styleRenderer, stylesOf)
    instruments/     one file per instrument + index.ts registry
    voices/          shared sound engines, reused across instruments:
      common.ts        helpers: velocity curve, attack, vibrato ramp, harmonic voice
      retro.ts         "retro" bowed / brass / pluck engines; retroDrums.ts: kit + GM drum map
      chip.ts          "chip" style: NES-style pulse, triangle, LFSR noise
      choir.ts         the choir's additive formant voices (it has no physical model yet)
    wav.ts           RIFF/WAVE 16-bit PCM encoder
    oscillators.ts   PolyBLEP oscillators, noise, RBJ biquads, ADSR, PRNG
    convolver.ts     FFT partitioned convolution + procedural hall/room IRs
    sfx.ts           8 procedural SFX
    renderer.ts      sequencer, tempo map, dynamics, articulations, panning, reverb/delay, compressor + limiter
    stream.ts        같은 렌더를 앞에서부터 내보냄 (렌더링하면서 듣기)
    parallel.ts      같은 렌더를 여러 코어로; voiceWorker.ts, voiceCache.ts (디스크에 저장한 음)
  model/           "model" style (design values, no recordings)
    types.ts         ModelSpec, AddOnDef, InstrumentModel
    engine.ts        6-stage pipeline: source → pitch → spectrum (+resonator) → sines + noise → amp
    lib.ts           source/resonator helpers, smooth noise, band noise
    addons/          generic.ts + family add-ons; index.ts registry
    instruments/     winds, strings, percussion, guitars, Korean, voice, electronic: design parameters + builders
    physical/        physical models: bowed and plucked strings, reeds, air jet, brass, drums, zithers, guitar, voice
    techniques.ts    articulation → add-on table
    midi.ts          Score → Standard MIDI File (type 1, 480 PPQ, GM programs, tempo map, CC7/10/11)
    notation.ts      Score → ABC notation (key inference, spelling, voices, ties, dynamics)
    pitch.ts         note-name parsing
    index.ts         public API (renderMusicToFile, renderSfxToFile, …)
  schema.ts          Zod schemas (Score, SFX request)
  edit.ts            악보 수정과 되돌리기 (edit_score, oscilla edit); scoreText.ts는 바뀐 부분만 파일에 씀
  voiceRule.ts       요청 없이 베타 목소리를 쓰지 않도록 에이전트에게 알림
  player.ts          `oscilla play`의 재생 화면
  mcp.ts             MCP stdio server
  cli.ts             CLI
scripts/verify.mjs   end-to-end checks: RIFF headers, non-silence, zero clipping, determinism, tempo/dynamics/articulation, MIDI structure, ABC parse, every instrument × style, MCP round-trip
```

악기, `model` 악기, 스타일을 추가하는 방법은 [CONTRIBUTING.md](CONTRIBUTING.md)를 참고한다.

## 문의

질문, 아이디어, 버그 제보는 [GitHub Issues](https://github.com/Oscilla-Sound/Oscilla/issues)나 이메일 [dev.oscillasound@gmail.com](mailto:dev.oscillasound@gmail.com)으로 보내 주세요.

## 라이선스

[Apache License 2.0](LICENSE). Copyright 2026 Oscilla contributors. [NOTICE](NOTICE)도 참고.
