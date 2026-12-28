/*
 * Korean translation for the demo site, shared by every page (the build inlines it before </body>).
 * The pages are written in English. This walks their text nodes (and placeholder/title/aria-label), swaps known
 * strings for Korean, and keeps watching, so text the page sets later (status lines, lists) is translated too.
 * Switching back restores the English it replaced. The choice is kept in localStorage; the first visit follows
 * the browser language. Score JSON values (articulations, add-on ids, instrument ids) stay as they are: they are
 * what an agent writes.
 */
(() => {
  const NAMES = {
    "Violin": "바이올린", "Cello": "첼로", "Contrabass": "콘트라베이스", "String Section": "현악 합주", "String section": "현악 합주",
    "Pizzicato": "피치카토 현악", "Harp": "하프", "Flute": "플루트", "Oboe": "오보에", "Clarinet": "클라리넷",
    "French Horn": "호른", "French horn": "호른", "Trumpet": "트럼펫", "Trombone": "트롬본", "Piano": "피아노",
    "FM Piano": "FM 전자 피아노", "Electric piano": "FM 전자 피아노", "Organ": "오르간", "Acoustic Guitar": "어쿠스틱 기타",
    "Acoustic guitar": "어쿠스틱 기타", "Electric Guitar": "일렉트릭 기타", "Electric guitar": "일렉트릭 기타",
    "Bass Guitar": "베이스 기타", "Bass guitar": "베이스 기타", "Gayageum": "가야금", "Geomungo": "거문고", "Koto": "고토", "Shamisen": "샤미센", "Shakuhachi": "샤쿠하치", "Taiko": "타이코", "Tsuzumi": "츠즈미", "Japanese Percussion": "일본 소형 타악기", "Japanese percussion": "일본 소형 타악기",
    "Taepyeongso": "태평소", "Janggu": "장구", "Timpani": "팀파니", "Drum Kit": "드럼 킷", "Drum kit": "드럼 킷",
    "Xylophone": "실로폰", "Bell": "벨", "Choir Pad": "합창 패드", "Choir pad": "합창 패드", "Voice": "목소리", "Voice (beta)": "목소리 (베타)", "Female Voice": "여성 보컬", "Female voice": "여성 보컬",
    "8-bit Lead": "8비트 리드", "8-bit lead": "8비트 리드", "Synth Brass": "신스 브라스", "Synth brass": "신스 브라스",
    "Supersaw": "슈퍼소우", "Synth Pluck": "신스 플럭", "Synth pluck": "신스 플럭", "808 Bass": "808 베이스", "808 bass": "808 베이스",
    "Wobble Bass": "워블 베이스", "Wobble bass": "워블 베이스", "Drum Machine": "드럼 머신", "Drum machine": "드럼 머신",
    "Risers & Impacts": "라이저 & 임팩트", "Risers & impacts": "라이저 & 임팩트",
    "Bass Synth": "신스 베이스", "Synth bass": "신스 베이스", "String Pad": "스트링 패드", "String pad": "스트링 패드",
  };
  const ID_NAMES = {
    violin: "바이올린", cello: "첼로", contrabass: "콘트라베이스", string_section: "현악 합주", pizzicato: "피치카토 현악",
    harp: "하프", flute: "플루트", oboe: "오보에", clarinet: "클라리넷", french_horn: "호른", trumpet: "트럼펫",
    trombone: "트롬본", piano: "피아노", fm_ep: "FM 전자 피아노", organ: "오르간", acoustic_guitar: "어쿠스틱 기타",
    electric_guitar: "일렉트릭 기타", bass_guitar: "베이스 기타", gayageum: "가야금", geomungo: "거문고", koto: "고토", shamisen: "샤미센", shakuhachi: "샤쿠하치", taiko: "타이코", tsuzumi: "츠즈미", japanese_perc: "일본 소형 타악기",
    taepyeongso: "태평소", janggu: "장구", timpani: "팀파니", drum_kit: "드럼 킷", xylophone: "실로폰", bell: "벨",
    choir: "합창 패드", voice: "목소리", pad_strings: "스트링 패드", lead_8bit: "8비트 리드",
    synth_brass: "신스 브라스", bass_synth: "신스 베이스",
    supersaw: "슈퍼소우", synth_pluck: "신스 플럭", bass_808: "808 베이스", wobble_bass: "워블 베이스", drum_machine: "드럼 머신", transition_fx: "라이저 & 임팩트",
  };
  const FAMILIES = { Strings: "현악기", Plucked: "발현악기", Keys: "건반", Winds: "목관", Brass: "금관", Percussion: "타악기", Synths: "신스", Electronic: "전자 악기", Voices: "목소리" };

  const KO = {
    // nav & shared
    "Overview": "개요", "Instruments": "악기", "Full Songs": "전곡 듣기", "GitHub": "GitHub", "Copy": "복사", "Copied": "복사됨",
    "Oscilla — Headless Synthesizer for AI Coding Agents": "Oscilla — AI 코딩 에이전트를 위한 헤드리스 신시사이저",
    "Oscilla — Instrument Studio": "Oscilla — 악기 스튜디오",
    "Oscilla — Full Songs & Score Viewer": "Oscilla — 전곡 듣기 & 악보 보기",
    "Oscilla — Violin (3D ASCII Prototype)": "Oscilla — 바이올린 (3D ASCII 시제품)",

    // overview
    "01 SYNTHESIS · PURE TYPESCRIPT · ZERO SAMPLES": "01 합성 · 순수 TYPESCRIPT · 샘플 0개",
    "A headless synthesizer built for AI coding agents.": "AI 코딩 에이전트를 위한 헤드리스 신시사이저.",
    "Let Claude Code, Cursor, Codex, or Gemini CLI compose game BGM, orchestral cues, Korean traditional music, and retro SFX as readable JSON scores — then deterministically render lossless 44.1 kHz WAV files with zero native dependencies.":
      "Claude Code, Cursor, Codex, Gemini CLI가 게임 BGM, 오케스트라 큐, 국악, 레트로 효과음을 읽기 쉬운 JSON 악보로 작곡하고, 네이티브 의존성 없이 무손실 44.1 kHz WAV로 결정론적 렌더링.",
    "Try 44 Instruments": "악기 44종 연주해 보기", "Listen to Full Songs": "전곡 듣기", "View Source": "소스 보기",
    "One score, three engines": "하나의 악보, 세 가지 엔진",
    "Synthesized live in your browser from the same JSON phrase.": "동일 JSON 악구를 브라우저에서 실시간 합성.",
    "Live DSP": "실시간 DSP", "8-bit chip": "8비트 칩", "NES pulse & tri": "NES 펄스 & 삼각파", "16-bit retro": "16비트 레트로",
    "FM & synth console": "FM & 신스 콘솔", "Physical model": "물리 모델", "Physical Model": "물리 모델",
    "Strings, winds & hall": "현악기, 관악기 & 홀",
    "▶ Play Preview": "▶ 미리 듣기", "■ Stop": "■ 정지",
    "Pick a style and press Play to synthesize in real time.": "스타일 선택 후 재생 시 실시간 합성.",
    "Stopped. Pick a style and press Play.": "정지됨. 스타일 선택 후 재생.",
    "Stopped.": "정지됨.",
    "Render time": "렌더 시간", "Peak dBFS": "피크 dBFS", "RMS dBFS": "RMS dBFS", "Clipped": "클리핑",
    "44 pure-math instruments": "순수 수학으로 만든 악기 44종",
    "No soundfonts or audio samples. Orchestra, piano, guitars, retro synths, drums, 6 electronic instruments for EDM and K-pop, 4 Korean traditional instruments, 6 Japanese instruments, and a singing voice (beta) with 24 singers who breathe in before a phrase.":
      "사운드폰트·오디오 샘플 미사용. 오케스트라, 피아노, 기타, 레트로 신스, 드럼, EDM·케이팝용 전자 악기 6종, 국악기 4종, 일본 악기 6종, 구절 앞에서 숨을 들이쉬는 가수 24명의 노래 목소리(베타) 포함.",
    "Deterministic offline rendering": "결정론적 오프라인 렌더링",
    "The same JSON score always yields the exact same waveform sample-for-sample, making iterative editing reliable for both humans and LLMs.":
      "동일 JSON 악보는 샘플 단위까지 동일한 파형 생성. 사람과 LLM 모두 반복 수정 시 결과 재현 보장.",
    "Seamless loops & 8 SFX": "끊김 없는 루프 & 효과음 8종",
    "Set": "",
    "to fold reverb and release tails cleanly back onto beat zero for game engines, plus seedable retro SFX presets.":
      "설정 시 리버브·잔향 꼬리를 0박으로 되감아 게임 엔진에서 끊김 없는 반복 재생. 시드 기반 레트로 효과음 프리셋 제공.",
    "Agent self-check feedback": "에이전트 자체 점검 피드백",
    "LLMs cannot hear audio, so": "LLM은 소리를 듣지 못하므로, 렌더 전에는",
    "looks at density and clashes before rendering, and every render measures loudness, balance, masking and pitch.":
      "로 밀도와 음 충돌을 살피고, 렌더할 때마다 음량, 균형, 묻히는 트랙, 음정을 측정.",
    "Playing guides": "연주 가이드",
    "44 instrument guides and 22 guides for scenes, moods and genres teach agents phrasing, density and form, each with a short example score.":
      "악기 가이드 44개와 장면·분위기·장르 가이드 22개로 프레이즈, 밀도, 구성을 안내. 가이드마다 짧은 예시 악보 포함.",
    "Groove & movement": "그루브 & 움직임",
    "Swing, sidechain ducking and filter sweeps for hip-hop and EDM, plus white-key glissandi and slurred or tongued winds.":
      "힙합과 EDM을 위한 스윙, 사이드체인 덕킹, 필터 스윕. 흰건반 글리산도, 관악기 슬러와 텅잉도 지원.",
    "Instrument gallery": "악기 갤러리", "Instrument lab ↗": "악기 실험실 ↗", "All 44": "전체 44",
    "02 AI COMPOSITION": "02 AI 작곡", "Quickstart for MCP & CLI": "MCP & CLI 빠른 시작",
    "Only two runtime dependencies:": "런타임 의존성 2개:", "and": "·", ", and": ",",
    "AGENT": "에이전트", "Claude Code / MCP Server": "Claude Code / MCP 서버", "YOU": "직접 실행", "CLI Render & MIDI Export": "CLI 렌더 & MIDI 내보내기",
    "Oscilla — Apache-2.0 License · 44.1 kHz / 16-bit pure-math synthesis in the browser": "Oscilla — Apache-2.0 라이선스 · 브라우저에서 돌아가는 44.1 kHz / 16비트 순수 수학 합성",
    "Preview failed · Retry": "미리 듣기 실패 · 다시 시도",
    "Sound style": "사운드 스타일", "Live waveform oscilloscope": "실시간 파형 오실로스코프", "Instrument families": "악기 분류", "Instrument catalog": "악기 목록",
    "Techniques": "주법", "Special effects": "특수 효과", "Singer": "가수", "Vowels": "모음", "Way of singing": "창법", "Singer's own": "가수 그대로", "Airy": "숨 섞어서", "Falsetto": "가성으로", "Powerful": "힘 있게", "Opera": "성악처럼", "Slide in": "끌어 올리기", "▶ Play phrase": "▶ 들어 보기",
    "Ready": "준비됨", "Playing": "재생 중", "Synthesizing…": "합성 중…",
    "Previous instrument": "이전 악기", "Next instrument": "다음 악기", "Close": "닫기",
    "Accent": "악센트", "Marcato": "마르카토", "Sul Ponticello": "술 폰티첼로", "Col Legno": "콜 레뇨", "Flutter": "플러터 텅잉",
    "Woman, clear": "맑은 여성", "Woman, warm": "따뜻한 여성", "Man, clear": "맑은 남성", "Man, deep": "낮은 남성",
    "Girl group": "걸그룹", "Boy group": "보이그룹", "Choir, high": "높은 합창", "Choir, low": "낮은 합창",
    "Children's choir": "어린이 합창", "Old man": "할아버지", "A E I O U": "아 에 이 오 우", "Ah": "아", "Eh": "에", "Ee": "이", "Oh": "오", "Oo": "우",
    "All 24 singers and 19 voice settings ↗": "가수 24명, 목소리 설정 19가지 ↗",
    "Muted string": "현 뮤트", "Straight mute": "스트레이트 뮤트", "Harmon mute": "하몬 뮤트", "Cup mute": "컵 뮤트",
    "Hand-stopped": "손으로 막기", "Sharp attack": "날카로운 어택", "Rough bow": "거친 활",
    "Palm mute": "팜 뮤트", "Hard pick": "딱딱한 피크", "Overdrive": "오버드라이브", "Bridge pickup": "브리지 픽업",
    "Fret buzz": "프렛 버즈", "Slap": "슬랩", "Finger pop": "팝", "Filter sweep": "필터 스윕", "Thick unison": "두꺼운 유니즌",
    "FM tone": "FM 음색", "Open hi-hat": "하이햇 열기", "Snare wires off": "스네어 줄 풀기", "Buzz stroke": "버즈 스트로크",
    "Flam": "플램", "Drag": "드래그", "Muted kick": "킥 뮤트", "Deep nonghyeon": "깊은 농현", "Pressed nonghyeon": "누른 채 떨기",
    "Up-scoop (sukui)": "스쿠이 (올려 뜯기)", "Pitch dip (hiki-iro)": "히키이로 (음 내렸다 올리기)", "Pitch jump (tsuki-iro)": "쓰키이로 (음 튕겨 올리기)", 
    "Buzz (sawari)": "지잉 울림 (사와리)", "Tune to the key": "조에 맞춰 조율", "Up-stroke (sukui)": "올려 치기 (스쿠이)", "Tsugaru stroke": "쓰가루식 강타", "Left-hand pluck (hajiki)": "왼손 튕기기 (하지키)", "Left-hand hammer (uchi)": "왼손 때리기 (우치)", "Slide in (suri)": "밀어 올리기 (스리)", "Stopped (keshi)": "줄 막기 (게시)", "Vibrato (yuri)": "비브라토 (유리)",
    "Head vibrato (yuri)": "고개 비브라토 (유리)", "Chin down (meri)": "턱 숙이기 (메리)", "Chin up (kari)": "턱 들기 (가리)", "Rise in (nayashi)": "아래에서 올라오기 (나야시)", "Explosive breath (muraiki)": "터뜨리는 숨 (무라이키)", "Breath pulses (komibuki)": "숨 두드리기 (고미부키)", "Rolling fingers (korokoro)": "손가락 굴리기 (고로고로)", "Finger start (atari)": "손가락으로 시작 (아타리)",
    "Accelerating roll (oroshi)": "점점 빨라지는 연타 (오로시)", "Deep pitch fall": "음 크게 내리기", "Playful rise": "거꾸로 올라가는 폰",
    "Up-pluck (tteul)": "뜰 (올려 뜯기)",
    "Left-hand pluck (jachul)": "자출 (왼손 뜯기)", "Pipe chiff": "파이프 발음 소리",
    "Soft pad": "부드러운 패드", "Very wide": "아주 넓게", "Dark filter": "어두운 필터", "Long tail": "긴 여운", "Ringing": "길게 울리기", "Short tick": "짧게 끊기", "Bright": "밝게",
    "Distorted": "찌그러뜨리기", "Clean sine": "깨끗한 사인파", "Long boom": "긴 울림", "Short thump": "짧은 울림",
    "Slow wobble": "느린 워블", "Triplet wobble": "셋잇단 워블", "Fast wobble": "빠른 워블", "No wobble (reese)": "워블 없음 (리스)", "Trap kit": "트랩 킷",
    "Hard kick": "하드 킥", "Cowbell": "카우벨", "Noise riser": "노이즈 라이저", "Synth riser": "신스 라이저", "Reverse cymbal": "리버스 심벌", "Downlifter": "다운리프터", "Impact": "임팩트", "Sub drop": "서브 드롭",
    "Kick": "킥", "Snare": "스네어", "Clap": "클랩", "Rim": "림", "Hat C": "하이햇 (닫음)", "Hat O": "하이햇 (엶)", "Tom": "탐", "Crash": "크래시",
    "Deong": "덩", "Kung": "쿵", "Hand": "손", "Deok": "덕", "Gideok": "기덕", "Rim deok": "변죽", "Choke": "소리 막기",
    "Odaiko don": "큰북 가운데", "Odaiko ka": "큰북 테", "Nagado don": "중간북 가운데", "Nagado rim": "중간북 림 샷", "Nagado ka": "중간북 테",
    "Shime ten": "작은북 가운데", "Shime rim": "작은북 림 샷", "Shime ka": "작은북 테", "Pon": "폰", "Pu": "푸", "Ta": "타", "Chi": "치", "Chon": "촌", "Tsu": "쓰",
    "Atarigane": "아타리가네", "Hyoshigi L": "효시기 (큰)", "Hyoshigi S": "효시기 (작은)", "Mokugyo L": "모쿠교 (큰)", "Mokugyo S": "모쿠교 (작은)", "Rin L": "린 (큰)", "Rin S": "린 (작은)",

    // instruments
    "02 INSTRUMENTS · WEB WORKER + LIVE FX": "02 악기 · 웹 워커 + 실시간 이펙트",
    "Instrument Test Studio": "악기 테스트 스튜디오",
    "Pick any of the 44 pure-math instruments, choose techniques and add-ons, render clean dry buffers off the main thread, and shape reverb, delay, tone, and pan live.":
      "순수 수학 기반 악기 44종 중 선택 후 주법·add-on 지정 시 메인 스레드 외부에서 원음 렌더링. 리버브, 딜레이, 톤, 팬은 실시간 조정 가능.",
    "Woodwinds": "목관", "Guitars": "기타", "Korean Traditional": "국악기", "Japanese Traditional": "일본 전통 악기", "Pads": "패드", "Retro Synth": "레트로 신스", "EDM & K-pop": "EDM & 케이팝",
    "Velocity": "세기(Velocity)", "Note Length": "음 길이", "Short (0.35 s)": "짧게 (0.35초)", "Normal (1.0 s)": "보통 (1.0초)",
    "Long (2.5 s)": "길게 (2.5초)", "Sustained (4.0 s)": "지속 (4.0초)", "Articulation": "주법(Articulation)",
    "Vibrato": "비브라토", "Default": "기본", "None": "없음", "Subtle": "약하게", "Normal": "보통", "Expressive": "풍부하게",
    "Singer (beta)": "가수 (베타)", "Syllable (beta)": "글자 (베타)", "Apply": "적용", "Solo": "솔로", "Choir": "합창", "Pop": "팝", "Children & old voices": "어린이 & 노인",
    // voice settings
    "Build": "체형",
    "man": "남성",
    "woman": "여성",
    "Age": "나이",
    "child": "어린이",
    "old": "노인",
    "Size of the sound": "소리 크기감",
    "small, bright": "작고 밝게",
    "big, dark": "크고 어둡게",
    "Throat": "목 넓이",
    "narrow: open, forward": "좁게: 앞으로 열린 소리",
    "wide: hollow, covered": "넓게: 울림이 깊은 소리",
    "Larynx": "후두 높이",
    "low: opera": "낮게: 성악",
    "high: pop, speech": "높게: 팝, 말소리",
    "Breath in the tone": "숨 섞기",
    "clear": "맑게",
    "very breathy": "숨소리 많이",
    "Firmness": "단단함",
    "soft, round": "부드럽게",
    "strong, bright": "강하고 밝게",
    "Nasal": "콧소리",
    "none": "없음",
    "strong": "강하게",
    "Vibrato depth": "비브라토 깊이",
    "straight": "떨림 없이",
    "wide": "넓게",
    "Pitch drift": "음정 흔들림",
    "exact": "정확하게",
    "out of tune": "많이 벗어나게",
    "Move between notes": "음 넘어가기",
    "jumps": "바로",
    "long slide": "길게 미끄러지듯",
    "Head voice": "가성 전환",
    "late: belting": "늦게: 내지르기",
    "early: light": "일찍: 가볍게",
    "Diction": "발음",
    "crisp": "또렷하게",
    "slurred": "흘리듯",
    "Start of a phrase": "첫소리",
    "breath first": "숨 먼저",
    "firm": "단단하게",
    "Rise into a phrase": "아래에서 올라오기",
    "straight on the pitch": "바로 제 음으로",
    "from two semitones below": "온음 아래에서",
    "Breathing in": "들숨 소리",
    "not heard": "안 들리게",
    "close to the microphone": "마이크 가까이",
    "Length of breath": "호흡 길이",
    "tires soon": "금방 힘 빠짐",
    "even to the end": "끝까지 고르게",
    "End of a phrase": "끝소리",
    "cut off": "딱 끊기",
    "dissolves into breath": "숨으로 사라지기",
    "Singers": "인원수",
    "one": "1명",
    "six": "6명",
    "Voice settings (start at the singer's own)": "목소리 설정 (고른 가수의 값에서 시작)",
    "Sing a phrase": "한 소절 부르기",
    "aw (all)": "aw (벌어진 오)",
    "Type one syllable: Hangul, or Latin letters such as la, ha, byeol.": "한 글자를 입력하세요: 한글, 또는 la, ha, byeol 같은 로마자.",
    "a (father)": "a (아)", "e (bed)": "e (에)", "i (see)": "i (이)", "o (go)": "o (오)", "u (who)": "u (우)", "m (hum)": "m (허밍)",
    "The 16-bit and model styles play the same sound here. The 8-bit chip has its own version.": "16비트와 모델 스타일의 소리가 같은 악기. 8비트 칩은 별도 버전.",
    "Detune": "디튠", "Filter": "필터", "Attack": "어택", "Release": "릴리스", "Decay": "감쇠", "Drive": "드라이브", "Wobble length": "워블 길이", "Wobble depth": "워블 깊이", "Kit": "킷",
    "one saw": "톱니파 하나", "very wide": "아주 넓게", "dark": "어둡게", "bright": "밝게", "at once": "바로", "slow swell": "천천히", "stops": "바로 멈춤", "3 s tail": "3초 여운",
    "short": "짧게", "long": "길게", "clean": "깨끗하게", "distorted": "찌그러지게", "none (reese)": "없음 (리스)", "quarter note": "4분음표", "steady": "고정", "deep": "깊게",
    "tight club": "단단한 클럽", "deep trap": "깊은 트랩",
    "no wobble": "워블 없음", "sixteenths": "16분음표", "triplets": "셋잇단음표", "eighths": "8분음표", "quarters": "4분음표",
    "Tight snare": "단단한 스네어", "Rimshot": "림 샷", "Closed hat": "닫힌 하이햇", "Short hat": "짧은 하이햇", "Open hat": "열린 하이햇", "Ride": "라이드",
    "Tom 1 (low)": "탐 1 (낮음)", "Tom 2": "탐 2", "Tom 3": "탐 3", "Tom 4": "탐 4", "Tom 5": "탐 5", "Tom 6 (high)": "탐 6 (높음)",
    "Model Add-ons": "모델 Add-on", "Reset": "초기화", "Sweep range": "음역 훑기", "Compare styles": "스타일 비교",
    "Press any key or quick action button to synthesize and play.": "건반 또는 빠른 실행 버튼 입력 시 합성 후 재생.",
    "Live Post-Processing FX": "실시간 후처리 이펙트", "Reset FX": "이펙트 초기화",
    "Runs in real time on the Web Audio graph. Adjust sliders even while a note is ringing.": "Web Audio 그래프에서 실시간 처리. 발음 중에도 슬라이더 조정 가능.",
    "Reverb (Oscilla Procedural IR)": "리버브 (Oscilla 절차적 IR)", "Space": "공간", "Off": "끔", "Classic (Schroeder)": "클래식 (Schroeder)",
    "Room (Convolution)": "룸 (컨볼루션)", "Hall (Convolution)": "홀 (컨볼루션)", "Mix": "믹스", "Ping-Pong Delay": "핑퐁 딜레이",
    "Time": "시간", "Feedback": "피드백", "Output": "출력", "Tone (LPF)": "톤 (LPF)", "Pan": "팬", "Master Volume": "마스터 볼륨",
    "Keyboard · 88 keys (A0 – C8)": "건반 · 88건 (A0 – C8)",
    "Green bar = recommended range. Hatched keys are playable outside it. Computer keys A–K play notes; Z/X shift octave.":
      "초록 막대 = 권장 음역. 빗금 건반은 권장 음역 외이나 연주 가능. 키보드 A–K로 연주, Z/X로 옥타브 이동.",
    "Recommended": "권장", "Procedural Retro SFX (8 presets)": "절차적 레트로 효과음 (프리셋 8종)",
    "Each press uses a fresh seed for subtle variation and runs through the live FX chain above.": "입력마다 신규 시드로 미세 변화 적용, 상단 실시간 이펙트 체인 경유.",
    "Coin": "코인", "Jump": "점프", "Laser": "레이저", "Explosion": "폭발", "Hit": "타격", "Power-up": "파워업", "Menu select": "메뉴 선택", "Heal": "회복",
    "Oscilla Instrument Studio — 44.1 kHz pure-math synthesis streamed from a Web Worker": "Oscilla 악기 스튜디오 — 웹 워커에서 스트리밍하는 44.1 kHz 순수 수학 합성",
    "Mute": "음소거", "View sheet music": "악보 보기", "Real-time output oscilloscope": "실시간 출력 오실로스코프",

    // songs
    "03 FULL SONGS · READ-ONLY SCORE": "03 전곡 · 읽기 전용 악보",
    "Listen to finished songs, look inside the scores, mute single tracks, or drop your own score JSON.":
      "완성곡 듣기, 악보 들여다보기, 트랙별 음소거, 내 악보 JSON 열기.",
    "Finished songs": "완성곡", "Your browser makes each song from its score when you press play, so there is a short wait. No audio files.":
      "재생을 누르면 브라우저가 악보로 곡을 직접 만들어서 잠깐 기다려야 해요. 음원 파일은 없어요.",
    "Your browser is making this song now. Hold on a moment…": "지금 브라우저가 곡을 만들고 있어요. 잠시만 기다려 주세요…",
    "Live scores": "실시간 악보", "Rendered in your browser. Look inside the score and mute single tracks.": "브라우저에서 바로 렌더링. 악보를 들여다보고 트랙별로 음소거.",
    "A blanket on the washing line fills with wind, and the whole house floats up.": "빨랫줄에 널어 둔 이불이 바람에 부풀어 집이 통째로 둥실 떠올라요.",
    "An astronaut wants to go home, but no star will let the feet touch the ground.": "우주인이 집에 가려는데 어느 별에도 발이 안 닿아요.",
    "The office clock has ticked straight all its life. At six it slips off the beat and dances.": "평생 정박으로만 똑딱이던 회사 시계가 6시가 되자 박자를 벗어나 춤춰요.",
    "Asleep on the last train, awake in old Seoul under neon lights.": "막차에서 졸다 눈을 떠 보니 네온 켜진 옛날 한양.",
    "A probe lost in space finds its way back home.": "우주에서 길을 잃은 탐사선이 집으로 돌아와요.",
    "Drag and drop any Oscilla": "Oscilla", "here, or pick a file from disk.": "파일을 이곳에 드래그 앤 드롭 또는 디스크에서 선택.",
    "Upload score JSON": "악보 JSON 올리기", "Key": "조성", "Tempo": "템포", "Style": "스타일", "Parts": "파트", "Bars": "마디",
    "Score default": "악보 기본값", "Download WAV": "WAV 다운로드", "Download MIDI": "MIDI 다운로드", "Arrangement": "편곡",
    "Full score": "총보", "Download this part as MIDI": "이 파트를 MIDI로 다운로드", "Mute all": "모두 음소거",
    "Space = play/pause · click the timeline to seek · M = instant mute": "Space = 재생/일시정지 · 타임라인 클릭 = 이동 · M = 즉시 음소거",
    "Read-only score view. Notation is transcribed on a sixteenth-note grid and key signatures are estimated from pitch content. Contrabass is written an octave above sounding pitch. Muting cancels a track sample-accurately with its phase-inverted stem rendered off the main thread.":
      "읽기 전용 악보. 16분음표 격자 기준으로 채보, 조표는 음 구성 기반 추정. 콘트라베이스는 실음보다 한 옥타브 위로 기보. 음소거는 메인 스레드 외부에서 렌더링한 위상 반전 스템으로 해당 트랙을 샘플 단위로 상쇄.",
    "Oscilla Full Songs — read-only arrangement, abcjs notation, MIDI & WAV export": "Oscilla 전곡 듣기 — 읽기 전용 편곡, abcjs 악보, MIDI & WAV 내보내기",
    "Buffering chunk…": "구간 버퍼링 중…", "Buffering chunk at seek position…": "이동한 위치의 구간 버퍼링 중…",
    "Preparing the sound…": "소리 준비 중…", "Loading…": "준비 중…",

    // violin card
    "Drag to rotate · Live 3D ASCII": "끌어서 회전 · 실시간 3D ASCII", "Pause": "일시정지",
    "04 INSTRUMENT CARD · PROTOTYPE": "04 악기 카드 · 시제품",
    "Modeled as a bowed waveguide driven by Helmholtz stick-slip rosin friction — no audio samples. The bow draws across the string near the bridge (":
      "헬름홀츠 스틱-슬립 송진 마찰로 구동하는 찰현 웨이브가이드 모델. 오디오 샘플 미사용. 활은 브리지 근처(",
    "), exciting a damped virtual string coupled through a dense wooden body resonator and a 2–3 kHz bridge hill.":
      ")에서 현을 마찰하며, 감쇠를 가진 가상 현이 고밀도 목재 몸통 공명기와 2–3 kHz 브리지 힐을 거쳐 발음.",
    "Excitation": "여기(Excitation)", "Stick-slip bow": "스틱-슬립 활", "Bow position β": "활 위치 β", "Bridge hill": "브리지 힐",
    "Body / noise": "몸통 / 잡음", "Modal + rosin": "모드 + 송진", "Techniques & Add-ons": "주법 & Add-on",
    "Physical bowed strings control all playing techniques through": "물리 모델 찰현악기는 전 주법을",
    "— no separate": "로 제어. 별도", "are needed.": "불필요.",
    "Listen · On-Demand Technique Tour (0 KB WAV in Git)": "듣기 · 요청 시 합성하는 주법 투어 (Git에 WAV 0 KB)",
    "Phrase (normal)": "악구 (normal)", "Legato": "레가토", "Staccato": "스타카토", "Accent & Marcato": "악센트 & 마르카토", "attack": "어택",
    "Messa di voce": "메사 디 보체", "Vibrato (expressive)": "비브라토 (풍부하게)", "Tremolo": "트레몰로", "Trill": "트릴",
    "Fast run": "빠른 패시지", "16ths @ 120": "16분음표 @ 120", "Glide (portamento)": "글라이드 (포르타멘토)", "Pitch bend": "피치 벤드",
    "scoop & fall": "스쿱 & 폴", "plucked": "뜯기", "Col legno": "콜 레뇨", "bow stick": "활대로", "Sul ponticello": "술 폰티첼로",
    "glassy": "유리 같은 소리", "Harmonics": "하모닉스", "flageolet": "플래절렛", "full span": "전체 음역",
    "Click any technique above to synthesize directly from": "상단 주법 선택 시 웹 워커가", "in a Web Worker.": "에서 즉시 합성.",
    "Oscilla — 3D ASCII Violin Prototype · Zero WAV files stored in Git": "Oscilla — 3D ASCII 바이올린 시제품 · Git에 저장된 WAV 0개",
    "Drag to rotate the 3D ASCII violin": "끌어서 3D ASCII 바이올린 회전",
  };

  const DESC = {
    violin: "솔로 바이올린. model: 물리 찰현 모델(웨이브가이드 현, 활의 스틱-슬립, 몸통). 피치카토, 콜 레뇨, 술 폰티첼로, 하모닉스, 약음기(con sordino). retro: 두 개의 디튠 톱니파, 늦게 시작하는 5.5 Hz 비브라토, 2.4 kHz 몸통 필터. 웅장하거나 감성적인 멜로디의 표현력 있는 리드.",
    cello: "오케스트라 첼로: 따뜻한 찰현 음색, 늦게 시작하는 비브라토. model: 물리 찰현 모델(웨이브가이드 현, 활의 스틱-슬립, 몸통). 테너 음역 멜로디, 대선율, 오스티나토.",
    contrabass: "오케스트라 더블베이스: 어두운 찰현 저음. model: 물리 찰현 모델(웨이브가이드 현, 활의 스틱-슬립, 몸통). 오케스트라 베이스 라인용(기보음 그대로 발음).",
    string_section: "현악 합주(스테레오로 펼친 여러 연주자, 각자 다른 비브라토와 타이밍). model: 타이밍과 비브라토가 제각각인 여러 물리 찰현 모델. 지속 화음, 풍성한 선율, 트레몰로.",
    pizzicato: "현을 뜯는 오케스트라 현악기(짧은 Karplus-Strong). 살금살금, 익살맞거나 장난스러운 베이스·오스티나토.",
    harp: "콘서트 하프. model: 물리 발현 현 모델, 하모닉스와 choke. retro: Karplus-Strong. 아르페지오, 글리산도, 분산 화음.",
    flute: "플루트. model: 관을 구동하는 물리 에어젯 모델. 세게 불수록(세기, 다이내믹) 밝아지고, 한 음 내에서도 호흡이 다이내믹을 추종. retro: 사인파 + 약한 2·3배음, 숨소리 섞인 어택, 5.2 Hz 비브라토. 부드럽고 목가적인 리드.",
    oboe: "오보에: 콧소리 섞인, 노래하는 겹리드. model: 원뿔관을 구동하는 물리 겹리드 모델. 목가적이거나 애잔한 솔로.",
    clarinet: "클라리넷: 속이 빈 듯한 나무 소리(저음역은 홀수 배음), 비브라토 없음. model: 원통관을 구동하는 물리 홑리드 모델. 부드러운 멜로디와 내성 화음.",
    french_horn: "호른: 따뜻하고 고귀하며 둥근 금관. 강하게 불면 영웅적인 금빛 음색으로 확장. 측정한 지속음(p/mf/f)과 또렷한 텅잉 스타카토.",
    trumpet: "트럼펫: 밝고 뚫고 나오는 금관, 영웅적인 팡파르의 날카로움과 노래하는 비브라토. model: 관과 벨을 구동하는 물리 입술 모델. 크게 불수록 밝아지고, 약음기는 add-on으로. 팡파르, 클라이맥스, 승리의 멜로디.",
    trombone: "트롬본: 넓고 힘 있는 저음 금관. 호른·트럼펫 아래의 화음과 스탭, 불길한 저음 선율.",
    piano: "어쿠스틱 피아노. model: 물리 피아노 모델(강성 있는 현, 해머, 댐퍼, 향판; 악보의 `pedals`로 서스테인·소프트·소스테누토 페달). retro: 16비트 콘솔 피아노. 화음, 아르페지오, 멜로디.",
    fm_ep: "DX7 스타일 2-오퍼레이터 FM 전자 피아노. 종소리 같은 틴 어택과 부드러운 감쇠. 화음과 반주.",
    organ: "가산 합성 드로바 오르간(16'/8'/4'/2⅔'/2'), 키 클릭과 트레몰로. 교회, 성, 으스스한 던전.",
    acoustic_guitar: "피크로 치는 스틸 현 어쿠스틱 기타. model: 물리 모델(프렛 위의 웨이브가이드 현, 피크 접촉, 몸통 모드; 녹음 없음). 현은 적힌 길이보다 오래 울리고, 스타카토는 왼손 뮤트. 화음 스트럼은 줄마다 start_beat를 15–30 ms씩 어긋나게. 주법: legato = 해머온/풀오프, 하모닉스, 트레몰로 피킹, 벤딩(pitch_bend), 슬라이드(glide_beats). Add-on: guitar.palm_mute, guitar.pick. retro: Karplus-Strong.",
    electric_guitar: "튜브 앰프와 12인치 스피커로 연결한 솔리드 바디 일렉트릭 기타. model: 물리 모델(웨이브가이드 현, 놓인 자리에서 읽는 마그네틱 픽업, 픽업 코일 회로, 튜브 단, 스피커; 녹음 없음). 기본은 클린. add-on guitar.drive 0..1 = 앰프 게인, guitar.pickup 0 넥 … 1 브리지, guitar.palm_mute, guitar.pick. 주법: legato = 해머온/풀오프, 하모닉스, 트레몰로 피킹, 온음까지 벤딩(pitch_bend), 슬라이드(glide_beats). retro: Karplus-Strong.",
    bass_guitar: "손가락으로 치는 4현 일렉트릭 베이스, 픽업에서 DI로. model: 물리 모델(길고 강성 있는 웨이브가이드 현, 손가락 접촉, 마그네틱 픽업, 코일 회로, 튜브 DI 프리앰프; 녹음 없음). Add-on: guitar.pick(1 = 피크로 연주), guitar.pickup 0 넥 … 1 브리지, guitar.palm_mute, guitar.drive. legato = 해머온, glide_beats로 슬라이드. retro: Karplus-Strong.",
    gayageum: "가야금: 산조 가야금 12현, 움직이는 안족 위의 명주실을 손끝으로 탄현. model: 물리 모델(명주 웨이브가이드 현, 긴 오동나무 몸통; 녹음 없음). 5음 음계 A2 D3 E3 G3 A3 B3 D4 E4 G4 A4 B4 D5로 조율하고, 그 외 음은 안족 옆을 눌러 발음(장력 상승으로 다소 짧고 어두워짐). 긴 음에는 농현(위로만 흔드는 느린 떨림)이 기본 적용되며, korean.nonghyeon으로 깊이 지정. gayageum.press는 줄을 눌러 음을 올린 채 떨기. 추성·퇴성·전성은 pitch_bend, glide_beats, vibrato로. retro: Karplus-Strong.",
    geomungo: "거문고: 6현, 굵은 명주실을 대나무 술대로 연주. 2–3현은 16괘 위에서 짚고, 1·5·6현은 개방현(E♭3, B♭2). 가야금 대비 저음·어두운 음색. 내려치면 술대가 가죽 대모를 함께 타격해 목재 몸통음 발생, 세기에 비례해 증가(약타 시 어둡고 미미, marcato = 대점, 강타). Add-on geomungo.stroke(1 = 뜰, 올려 뜯기, 대모 소리 없음), geomungo.jachul(왼손 자출), geomungo.sweep(여러 줄을 한 번에 긋는 화음). model: 물리 모델(녹음 없음). 긴 음에는 위로 흔드는 농현이 기본 적용되며, korean.nonghyeon으로 깊이 지정. retro: Karplus-Strong.",
    koto: "고토: 일본의 13현 악기. 손가락에 낀 단단한 피크(쓰메)로 뜯어 가야금보다 또렷하고 밝으며 더 오래 울림. model: 물리 모델(웨이브가이드 현, 긴 오동나무 몸통; 녹음 없음). 히라조시 음계 D3 G3 A3 B♭3 D4 E♭4 G4 A4 B♭4 D5 E♭5 G5 A5로 조율하고, 그 외 음은 줄을 눌러 발음(조금 짧고 어두워짐). koto.sukui는 피크 뒷면으로 올려 뜯기, koto.hikiiro는 음이 내려갔다 돌아오기, koto.tsukiiro는 음이 튀어 올랐다 돌아오기. 뜯은 뒤 눌러 올리는 소리는 pitch_bend로. 비브라토는 위로만 흔들림. retro: Karplus-Strong.",
    shamisen: "샤미센: 일본의 3현 악기. 프렛 없는 긴 목과 가죽을 씌운 몸통. 큰 채(바치)이 줄과 가죽을 함께 때려 마른 타격음이 나고, 가장 낮은 줄은 턱에 스쳐 지잉 울림(사와리). model: 물리 모델(녹음 없음). 개방현 C3 F3 C4, shamisen.root로 곡의 조에 맞춤. shamisen.tataki(쓰가루식 강타), sukui(올려 치기), hajiki(왼손 튕기기), uchi(왼손 때리기), suri(밀어 올리기), keshi(줄 막기), yuri(비브라토). retro: Karplus-Strong.",
    shakuhachi: "샤쿠하치: 구멍 5개의 일본 대나무 세로 피리(D조). 차분하고 숨결이 섞이며, 플루트보다 어둡고 음이 많이 휨. model: 물리 모델(얼굴로 덮는 입구, 구멍이 있는 관; 녹음 없음). D F G A C는 꽉 찬 소리, 사이 음은 작고 흐릿함. 고개를 흔드는 비브라토(shaku.yuri)가 기본. shaku.meri(턱 숙이기), shaku.kari(턱 들기), shaku.nayashi(아래에서 올라오기), shaku.muraiki(터뜨리는 숨) 등. retro: 배음을 더한 사인파.",
    taiko: "타이코: 나무 채로 치는 일본 북 3종. 음은 타법으로 구분: 오다이코(큰북) C1–F1, 나가도다이코(중간) C2–F2, 시메다이코(작고 팽팽함) C3–F3. 옥타브마다 C 가운데, C# 왼손, D 약하게, D# 림 샷, E 나무 테, F 막기. tremolo = 고른 연타, taiko.oroshi = 점점 빨라지는 연타. model: 물리 모델(녹음 없음). retro: 감쇠하는 사인파 + 클릭.",
    tsuzumi: "츠즈미: 노와 가부키의 손북 2종. 음은 타법으로 구분: 코츠즈미 C3 폰(끈을 쥐었다 놓아 음이 내려감), C#3 푸, D3 타, D#3 치, 오츠즈미 F3 촌(마르고 날카로움), F#3 쓰. tsuzumi.squeeze = 음이 내려가는 폭, tsuzumi.rise = 거꾸로 올라가는 장난스러운 소리. 타격 사이에 여백을 둘 것. model: 물리 모델(녹음 없음). retro: 사인파 + 클릭.",
    japanese_perc: "일본 소형 타악기: 아타리가네(손 꽹과리) C2 열린 소리, C#2·D2 안쪽 가장자리, D#2 막기. 효시기(나무 딱딱이) E2 큰 것, F2 중간, F#2 작은 것. 모쿠교(목탁) G2·A2·B2. 린(그릇 모양 종, 몇 초간 울림) C3·D3. tremolo = 고른 연타, taiko.oroshi = 점점 빨라지는 타격. model: 물리 모델(녹음 없음). retro: 사인파 + 클릭.",
    taepyeongso: "태평소: 금속 나팔이 달린 원뿔관 겹리드 악기. 날카롭고 금관에 가까운 대음량. 대취타와 농악의 야외 악기. model: 물리 모델(입 안에서 자유롭게 떠는 겹리드, 손가락 구멍이 있는 넓은 원뿔관, 금속 벨; 녹음 없음). 긴 음에는 지연 시작되는 넓은 비브라토 적용. 꺾는 소리와 시김새는 pitch_bend / glide_beats로 200센트까지, 그보다 넓으면 계단식으로. 위 옥타브는 오버블로잉으로 발음. retro: 리드 공명을 넣은 톱니파.",
    janggu: "장구: 좁은 허리로 이어진 두 가죽면의 모래시계 모양 북. 음은 타법(구음)으로 구분: B1 덩(양면), C2 쿵(궁편, 낮은 면, 궁채), C#2 손바닥으로 치는 궁편, D2 덕(채편, 높은 면, 얇은 열채), D#2 기덕(가벼운 앞꾸밈 뒤 덕, 덕은 음 시작 85 ms 뒤), E2 변죽 덕(테 가까이: 얇고 날카롭게). tremolo = 더러러러(D2/E2는 열채 굴리기, C2는 궁채 굴리기). staccato / choke = 손으로 막기, accent / marcato = 더 세게. model: 물리 모델(가죽 막, 허리를 통한 공기 결합, 오동나무 울림통; 녹음 없음). retro: 감쇠하는 사인파 + 클릭.",
    timpani: "팀파니: 모드 합성으로 만든 조율된 케틀 드럼. 으뜸음/딸림음 타격용. 주법 \"tremolo\" = 롤(트랙 다이내믹과 함께 쓰면 크레셴도 롤).",
    drum_kit: "음높이로 나뉜 합성 드럼 킷(GM 방식): C2 킥, D2 스네어, D#2 클랩, F#2 클로즈드 하이햇, G#2 페달 하이햇, A#2 오픈 하이햇, G2/A2/C3 탐, C#3 크래시, D#3 라이드. model: 물리 킷(공기·셸과 결합한 드럼 막, 심벌 판; 녹음 없음), hat.open, snare.off, drum.flam 같은 add-on.",
    xylophone: "FM 말렛 타악기: 나무 같은 비조화 타격, 즉각적인 어택, ~0.25초의 빠른 감쇠. 통통 튀는 오스티나토와 대선율.",
    bell: "FM 첼레스타/글로켄슈필 벨, 반짝이며 길게 남는 감쇠. 마법, 반짝임, 오르골 멜로디.",
    choir: "합창 패드 \"아\", 스테레오: 배경에 까는 지속 화음용, 트랙 하나로 화음 전체 연주. 가사나 진짜 합창은 voice를 사용. 웅장하거나 성스럽거나 불길한 분위기.",
    voice: "솔로 가수 또는 작은 합창(베타). 음마다 한 음절씩: \"syllable\": \"별\", \"la\". 트랙 \"voice\"로 가수를 고릅니다(여성, 남성, 4인 합창, 팝, 어린이, 노인). model: 성대, 기관, 목, 입, 코의 물리 모델(녹음 사용 안 함). 이어진 음은 한 호흡으로 부르고, 구절 앞에서 숨을 들이쉽니다. 숨, 단단함, 비브라토 등은 음마다 바꿀 수 있고, 첫소리와 끝소리도 다듬을 수 있습니다. 가사는 아직 일부만 또렷하며, 받침 없는 쉬운 글자가 가장 잘 들립니다. retro / chip: 모음만.",
    pad_strings: "따뜻한 스테레오 스트링 패드: 디튠된 톱니파/삼각파 3성부, 어택 0.4초, 릴리스 0.5초, 앙상블 코러스. 지속 화음.",
    lead_8bit: "칩튠 리드: 25% 펄스파, 빠른 피치 스쿱, 늦게 시작하는 비브라토, 또렷한 ADSR. 전형적인 NES/게임보이 멜로디.",
    synth_brass: "16비트 레트로 브라스: 어택에서 로우패스가 훑고 지나가는 '뿌왁' 소리의 두 톱니파. 영웅적인 스탭과 팡파르.",
    supersaw: "슈퍼소우: 좌우로 톱니파 7개씩 살짝 어긋나게 겹친 아주 넓은 소리. EDM 드롭, 트랜스, 케이팝 후렴의 큰 화음. 리드로도 쓰고, 어택을 늘리면 패드. 트랙 하나로 화음 전체 연주. 설정: saw.detune, synth.cutoff, synth.attack, synth.release.",
    synth_pluck: "신스 플럭: 필터가 재빨리 닫히는 짧은 신스 음. 트로피컬 하우스, 퓨처 베이스, 케이팝 벌스의 아르페지오와 훅. 설정: synth.decay(길이), synth.cutoff(밝기).",
    bass_808: "808 베이스: 시작에 '툭' 치는 소리와 따뜻한 오버드라이브가 있는 길고 깊은 사인파. 누르고 있어도 천천히 사라짐. 트랩, 힙합, 케이팝의 베이스. 한 번에 한 음. 음을 붙이고 glide_beats를 쓰면 다시 치지 않고 미끄러짐. 설정: synth.drive, synth.decay.",
    wobble_bass: "워블 / 리스 베이스: 어긋난 톱니파와 오버드라이브, 박자에 맞춰 여닫히는 필터, 깨끗한 서브. 덥스텝과 드럼 앤 베이스 드롭, 어두운 케이팝. 한 번에 한 음. 설정: wobble.beats(0.5 = 8분, 0.333 = 셋잇단, 0 = 흔들림 없는 리스), wobble.depth, synth.cutoff. 이 페이지에서는 140 bpm 기준.",
    drum_machine: "전자 드럼 머신, 음 배치는 drum_kit과 같음: B1 하드 킥, C2 킥, C#2 림, D2 스네어, D#2 클랩, E2 단단한 스네어, F#2 닫힌 하이햇, G#2 짧은 하이햇, A#2 열린 하이햇, 탐 6개, C#3 크래시, D#3 라이드, G#3 카우벨. 하우스, 트랩, 테크노, 케이팝의 드럼. 설정: kit.deep(0 = 단단한 클럽 킷, 1 = 길고 깊은 트랩 킷), synth.drive.",
    transition_fx: "구간 사이의 전환 효과: C2 노이즈 라이저, D2 신스 라이저(두 옥타브를 오르며 점점 잘게 끊김), E2 리버스 심벌, F2 다운리프터(떨어지는 노이즈), G2 임팩트(3초 울림), A2 서브 드롭. 음 길이가 곧 효과의 길이. 라이저는 음 끝에서 정점이므로 드롭 첫 박에서 끝내고 그 자리에 임팩트를 배치.",
    bass_synth: "레트로 베이스: 삼각파 + 한 옥타브 아래 사각파를 단단한 400 Hz 로우패스에 통과. 모든 베이스 라인에.",
  };

  const KEYS = { major: "장조", minor: "단조" };
  // the same English word meaning something else in one place: CSS selector → { English: Korean }
  const CONTEXT = { "#meta": { Time: "박자" }, "#gallery .g-arts": { Pizzicato: "피치카토", Normal: "기본" } };
  const RULES = [
    [/^(.+) ↗$/, (m) => (NAMES[m[1]] ? NAMES[m[1]] + " ↗" : null)],
    [/^(Strings|Plucked|Keys|Winds|Brass|Percussion|Synths|Electronic|Voices) · (.+)$/, (m) => `${FAMILIES[m[1]]} · ${m[2]}`],
    [/^(Strings|Plucked|Keys|Winds|Brass|Percussion|Synths|Electronic|Voices)$/, (m) => FAMILIES[m[1]]],
    [/^(.+) pads$/, (m) => (NAMES[m[1]] ? `${NAMES[m[1]]} 패드` : null)],
    [/^Playing · (\w+)$/, (m) => (FAMILIES[m[1]] ? `재생 중 · ${FAMILIES[m[1]]}` : null)],
    [/^Stop (.+)$/, (m) => (NAMES[m[1]] ? `${NAMES[m[1]]} 정지` : null)],
    [/^Preview (.+)$/, (m) => (NAMES[m[1]] ? `${NAMES[m[1]]} 미리 듣기` : null)],
    [/^(.+) details$/, (m) => (NAMES[m[1]] ? `${NAMES[m[1]]} 자세히` : null)],
    [/^Range (.+)$/, (m) => `음역 ${m[1]}`],
    [/^Range \((.+)\)$/, (m) => `음역 (${m[1]})`],
    [/^(Low|Mid|High) (\S+)$/, (m) => `${{ Low: "낮은 음", Mid: "중간 음", High: "높은 음" }[m[1]]} ${m[2]}`],
    [/^(\d+) (pads|effects|strokes)$/, (m) => `${{ pads: "패드", effects: "효과", strokes: "타법" }[m[2]]} ${m[1]}개`],
    [/^(\d+) instruments$/, (m) => `악기 ${m[1]}종`],
    [/^Your browser is making this song now\. About (\d+) (s|min) to go…$/, (m) => `지금 브라우저가 곡을 만들고 있어요. 약 ${m[1]}${m[2] === "s" ? "초" : "분"} 남았어요…`],
    [/^(\d+) episodes$/, (m) => `${m[1]}곡`],
    [/^(\d+) parts$/, (m) => `${m[1]}개 파트`],
    [/^(\d+) tracks · (\d+) bars$/, (m) => `${m[1]}트랙 · ${m[2]}마디`],
    [/^(\d+) bpm · (\S+) · (\d+) tracks$/, (m) => `${m[1]} bpm · ${m[2]} · ${m[3]}트랙`],
    [/^(.+) · (\d+) notes$/, (m) => `${NAMES[m[1]] || ID_NAMES[m[1]] || m[1]} · ${m[2]}음`],
    [/^([A-G][#b♯♭]?) (major|minor)$/, (m) => `${m[1]} ${KEYS[m[2]]}`],
    [/^Synthesizing "(.+)" style in Web Worker…$/, (m) => `웹 워커에서 "${m[1]}" 스타일 합성 중…`],
    [/^Playing "(.+)" style · synthesized in (\d+) ms \(0 samples used\)\.$/, (m) => `"${m[1]}" 스타일 재생 중 · ${m[2]} ms 만에 합성 (샘플 0개 사용)`],
    [/^Finished "(.+)" \(([\d.]+) s\)\. Switch styles to compare\.$/, (m) => `"${m[1]}" 완료 (${m[2]}초). 스타일 변경 후 비교 가능.`],
    [/^Synthesizing "(.+)" in Web Worker…$/, (m) => `웹 워커에서 "${m[1]}" 합성 중…`],
    [/^Finished "(.+)"\. Click another technique to compare\.$/, (m) => `"${m[1]}" 완료. 다른 주법 선택 후 비교 가능.`],
    [/^▶ (.+) · ([\d.]+) s \(rendered in (\d+) ms\)$/, (m) => `▶ ${m[1]} · ${m[2]}초 (${m[3]} ms 만에 렌더)`],
    [/^Ready \((\d+) chunks\) · (.+)$/, (m) => `준비 완료 (${m[1]}개 구간) · ${tr(m[2]) ?? m[2]}`],
    [/^Streaming (\d+)% \((\d+)\/(\d+)\) · playing live · M = instant mute$/, (m) => `스트리밍 ${m[1]}% (${m[2]}/${m[3]}) · 실시간 재생 중 · M = 즉시 음소거`],
    [/^Streaming (\d+)% \((\d+)\/(\d+)\)…$/, (m) => `스트리밍 ${m[1]}% (${m[2]}/${m[3]})…`],
    [/^Streaming failed: (.+)$/, (m) => `스트리밍 실패: ${m[1]}`],
    [/^Could not load episode: (.+)$/, (m) => `곡 로드 실패: ${m[1]}`],
    [/^Could not open file: (.+)$/, (m) => `파일 열기 실패: ${m[1]}`],
    [/^Error: (.+)$/, (m) => `오류: ${m[1]}`],
    [/^Rendered in (\d+) ms · adjust FX sliders while tail rings$/, (m) => `${m[1]} ms 만에 렌더 · 소리가 남아 있는 동안 이펙트 조정 가능`],
    [/^(\d+) years$/, (m) => `${m[1]}세`],
    [/^Volume (\d+)% · Pan (.+)$/, (m) => `볼륨 ${m[1]}% · 팬 ${m[2]}`],
  ];

  function tr(s) {
    if (Object.prototype.hasOwnProperty.call(KO, s)) return KO[s];
    if (Object.prototype.hasOwnProperty.call(NAMES, s)) return NAMES[s];
    const singer = Object.values(window.OscillaStudio?.VOICE_PRESETS ?? {}).find((v) => v.label === s);
    if (singer) return singer.ko;
    for (const [re, f] of RULES) {
      const m = re.exec(s);
      if (m) { const r = f(m); if (r != null) return r; }
    }
    return null;
  }

  const SKIP = new Set(["SCRIPT", "STYLE", "CODE", "PRE", "TEXTAREA", "KBD", "SAMP"]);
  const ATTRS = ["placeholder", "title", "aria-label", "label"];
  const origText = new WeakMap(); // text node → English it had before we touched it
  const origAttr = new WeakMap(); // element → { attr: English }
  let lang = "en";
  let busy = false;

  const skipped = (el) => {
    for (let e = el; e; e = e.parentElement) {
      if (SKIP.has(e.tagName) || e.closest?.("svg") || e.hasAttribute?.("data-no-i18n")) return true;
      if (e.classList?.contains("abcjs-container")) return true; // engraved score
    }
    return false;
  };

  function doText(n) {
    const p = n.parentElement;
    if (!p || skipped(p)) return;
    const raw = n.nodeValue;
    if (!raw || !/[A-Za-z]/.test(raw)) return;
    if (p.id === "desc") return; // the instrument blurb: doDesc
    const key = raw.trim().replace(/\s+/g, " ");
    const ctx = Object.keys(CONTEXT).find((sel) => p.closest(sel) && key in CONTEXT[sel]);
    const t = ctx ? CONTEXT[ctx][key] : tr(key);
    if (t == null || t === key) return; // unchanged: writing it would only queue another mutation
    origText.set(n, raw);
    const lead = raw.match(/^\s*/)[0], tail = raw.match(/\s*$/)[0];
    n.nodeValue = lead + t + tail;
  }
  function doAttrs(el) {
    if (skipped(el)) return;
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (!v || !/[A-Za-z]/.test(v)) continue;
      const t = tr(v.trim());
      if (t == null || t === v.trim()) continue;
      const o = origAttr.get(el) || {};
      if (!(a in o)) o[a] = v;
      origAttr.set(el, o);
      el.setAttribute(a, t);
    }
  }
  // the instrument studio shows the selected instrument's blurb in #desc
  function doDesc() {
    const d = document.getElementById("desc");
    if (!d) return;
    const en = d.textContent;
    const id = Object.keys(ID_NAMES).find((k) => window.OscillaStudio?.INSTRUMENTS?.[k]?.description === en);
    if (!id || !DESC[id]) return;
    d.dataset.en = en;
    d.textContent = DESC[id];
  }
  function walk(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const ns = [];
    while (w.nextNode()) ns.push(w.currentNode);
    ns.forEach(doText);
    if (root.nodeType === 1) doAttrs(root);
    root.querySelectorAll?.("[placeholder],[title],[aria-label],optgroup[label]").forEach(doAttrs);
  }
  function translateAll() {
    busy = true;
    walk(document.body);
    doDesc();
    const t = tr(document.title);
    if (t) { document.documentElement.dataset.enTitle ??= document.title; document.title = t; }
    document.documentElement.lang = "ko";
    busy = false;
  }
  function restoreAll() {
    busy = true;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const n = w.currentNode; const o = origText.get(n); if (o != null) { n.nodeValue = o; origText.delete(n); } }
    document.querySelectorAll("[placeholder],[title],[aria-label],optgroup[label]").forEach((el) => {
      const o = origAttr.get(el);
      if (o) { for (const a in o) el.setAttribute(a, o[a]); origAttr.delete(el); }
    });
    const d = document.getElementById("desc");
    if (d?.dataset.en) { d.textContent = d.dataset.en; delete d.dataset.en; }
    if (document.documentElement.dataset.enTitle) document.title = document.documentElement.dataset.enTitle;
    document.documentElement.lang = "en";
    busy = false;
  }

  const obs = new MutationObserver((ms) => {
    if (lang !== "ko" || busy) return;
    busy = true;
    for (const m of ms) {
      if (m.type === "characterData") doText(m.target);
      else if (m.type === "attributes") doAttrs(m.target);
      else m.addedNodes.forEach(walk);
      if (m.target.id === "desc" || m.target.parentElement?.id === "desc") doDesc();
    }
    busy = false;
  });

  function setLang(l) {
    lang = l;
    try { localStorage.setItem("oscilla-lang", l); } catch {}
    if (l === "ko") translateAll(); else restoreAll();
    btn.textContent = l === "ko" ? "EN" : "한국어";
    btn.setAttribute("aria-label", l === "ko" ? "Switch to English" : "한국어로 보기");
  }

  // language switch in the nav, styled like the GitHub button
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "osc-gh osc-lang";
  btn.setAttribute("data-no-i18n", "");
  btn.style.cssText = "margin-right:8px;cursor:pointer;font:inherit";
  btn.addEventListener("click", () => setLang(lang === "ko" ? "en" : "ko"));
  const gh = document.querySelector(".osc-nav .osc-gh");
  if (gh) {
    // keep it beside the GitHub button (the nav spreads its children apart)
    const box = document.createElement("div");
    box.style.cssText = "display:flex;align-items:center";
    gh.parentNode.insertBefore(box, gh);
    box.append(btn, gh);
  } else document.body.appendChild(btn);
  // Korean wraps between words, not inside them
  const css = document.createElement("style");
  css.textContent = "html[lang='ko'] body{word-break:keep-all;overflow-wrap:anywhere}";
  document.head.appendChild(css);

  obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  let saved = null;
  try { saved = localStorage.getItem("oscilla-lang"); } catch {}
  setLang(saved || ((navigator.language || "").toLowerCase().startsWith("ko") ? "ko" : "en"));
})();
