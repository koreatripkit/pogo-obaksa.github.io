/* 프롬프트랩 — 조립에 쓰는 값 사전 (영어 프롬프트 + 프리셋) */
window.PL = {
  suno: {
    genres: {
      pop:       { word: "pop",                prod: "polished radio-ready production, wide stereo mix" },
      ballad:    { word: "ballad",             prod: "warm analog production, intimate vocal reverb, wide strings" },
      lofi:      { word: "lo-fi",              prod: "tape saturation, vinyl crackle, dusty drums, mellow mix" },
      rnb:       { word: "R&B",                prod: "smooth groove, silky vocal layers, deep sub bass" },
      hiphop:    { word: "hip-hop",            prod: "punchy 808 drums, tight hi-hats, clean upfront vocal" },
      acoustic:  { word: "acoustic",           prod: "natural room sound, fingerstyle detail, minimal processing" },
      indie:     { word: "indie pop",          prod: "raw band energy, slightly off-kilter mix, live drums" },
      edm:       { word: "EDM",                prod: "sidechained synths, festival-sized drop, bright top end" },
      jazz:      { word: "jazz",               prod: "live quartet feel, brushed drums, warm upright bass" },
      cinematic: { word: "cinematic orchestral", prod: "orchestral swells, cinematic percussion, epic build" }
    },
    vocals: {
      female:       "female lead vocal",
      male:         "male lead vocal",
      duet:         "duet with male and female vocals",
      soft:         "soft breathy vocal, close-mic intimacy",
      powerful:     "powerful belting vocal, wide dynamics",
      instrumental: "instrumental only, no vocals"
    },
    moods: {
      warm:      "warm and cozy",
      emotional: "emotional and heartfelt",
      upbeat:    "upbeat and bright",
      dreamy:    "dreamy and atmospheric",
      energetic: "energetic and driving"
    },
    instruments: {
      piano:   "grand piano",
      guitar:  "fingerstyle acoustic guitar",
      synth:   "warm analog synth",
      strings: "string ensemble",
      lofi:    "vinyl-textured lo-fi drums"
    },
    presets: {
      kballad:   { flavor: "k-pop",    genre: "ballad",    vocal: "soft",         mood: "emotional", instruments: ["piano", "strings"], bpm: 74 },
      lofi:      { flavor: "",         genre: "lofi",      vocal: "instrumental", mood: "dreamy",    instruments: ["lofi", "piano"],   bpm: 82 },
      lullaby:   { flavor: "lullaby",  genre: "acoustic",  vocal: "soft",         mood: "warm",      instruments: ["piano", "guitar"], bpm: 68 },
      dance:     { flavor: "",         genre: "pop",       vocal: "female",       mood: "upbeat",    instruments: ["synth"],           bpm: 120 },
      cinematic: { flavor: "",         genre: "cinematic", vocal: "instrumental", mood: "emotional", instruments: ["strings", "piano"], bpm: 96 }
    },
    lyrics: {
      ko: [
        "[Intro]",
        "(잔잔한 피아노 4마디)",
        "",
        "[Verse 1]",
        "(언제, 어디서였는지 한 줄)",
        "(그때 하고 싶었던 말 한 줄)",
        "",
        "[Pre-Chorus]",
        "(마음이 조금씩 올라가는 줄)",
        "",
        "[Chorus]",
        "(가장 남기고 싶은 문장)",
        "(같은 마음으로 이어지는 줄)",
        "",
        "[Verse 2]",
        "(장면을 하나 더, 조금 더 가까이)",
        "",
        "[Chorus]",
        "(같은 후렴, 마지막 줄만 바꿔도 좋아요)",
        "",
        "[Bridge]",
        "(조용해졌다가 다시 터지는 곳)",
        "",
        "[Outro]",
        "(피아노 한 음, 여운)"
      ].join("\n"),
      en: [
        "[Intro]",
        "(soft piano, 4 bars)",
        "",
        "[Verse 1]",
        "(where and when it began)",
        "(what you wanted to say)",
        "",
        "[Pre-Chorus]",
        "(the feeling rising)",
        "",
        "[Chorus]",
        "(the line you want to keep)",
        "(echo it once more)",
        "",
        "[Verse 2]",
        "(one more scene, closer now)",
        "",
        "[Chorus]",
        "(same hook, change the last line)",
        "",
        "[Bridge]",
        "(quiet, then wide open)",
        "",
        "[Outro]",
        "(single piano note, fade out)"
      ].join("\n")
    }
  },

  kling: {
    cameras: {
      zoom:   "slow zoom in",
      pan:    "smooth lateral pan",
      drone:  "drone pull-back revealing the landscape",
      orbit:  "slow orbit around the subject",
      static: "static locked-off camera"
    },
    lights: {
      golden:  "warm golden-hour sunlight with soft backlight",
      morning: "soft diffused morning light, gentle shadows",
      neon:    "neon night lighting, colorful reflections on wet ground",
      studio:  "clean studio lighting, softbox highlights, neutral backdrop"
    },
    looks: {
      photo:     "photorealistic 4K, natural skin and material texture, shallow depth of field, 35mm lens",
      film:      "35mm film look, fine grain, soft halation, muted warm tones",
      cinematic: "cinematic feature-film look, anamorphic lens, dramatic contrast, teal and orange grade",
      anime:     "hand-painted anime and watercolor illustration, soft linework, storybook colors"
    },
    ratios: {
      "16:9": "16:9 widescreen",
      "9:16": "9:16 vertical",
      "1:1":  "1:1 square"
    },
    presets: {
      baby:  { subject: "a baby laughing on a soft blanket in a warm living room", camera: "zoom",  light: "morning", look: "photo",     ratio: "9:16" },
      cafe:  { subject: "milk being poured into a latte on a wooden cafe table, steam rising", camera: "orbit", light: "studio",  look: "photo",     ratio: "16:9" },
      drone: { subject: "misty mountain ridges at sunrise with a winding river and pine forest", camera: "drone", light: "golden",  look: "cinematic", ratio: "16:9" },
      anime: { subject: "a girl riding a bicycle along a riverside path under cherry blossoms", camera: "pan",   light: "morning", look: "anime",     ratio: "9:16" }
    },
    negativeBase: [
      "blurry", "out of focus", "distorted", "deformed hands", "extra fingers",
      "extra limbs", "watermark", "text", "logo", "low quality", "jpeg artifacts",
      "oversaturated", "flickering", "morphing"
    ],
    negativeByLook: {
      photo:     ["cartoon", "3d render", "cgi", "plastic skin"],
      film:      ["digital sharpening", "clean digital look"],
      cinematic: ["home video look", "flat lighting"],
      anime:     ["photorealistic", "3d render", "doll-like face"]
    }
  }
};
