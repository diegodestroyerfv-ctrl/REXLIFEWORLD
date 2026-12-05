window.REX = window.REX || {};

(function (REX) {
  // =========================================================
  // 1. MOTOR DE AUDIO Y RUGIDOS ORIGINALES (60 PERFILES)
  // =========================================================
  let actx = null;
  let sfxVol = 0.85;
  let musicVol = 0.5;
  let musicTimer = null;
  let musicStep = 0;

  function ensureAudio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) actx = new AC();
    }
    if (actx && actx.state === "suspended") {
      actx.resume().catch(() => {});
    }
    return actx;
  }

  function makeNoiseBuffer(ctx, dur) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  REX.Audio = {
    unlock() {
      const ctx = ensureAudio();
      if (ctx && !musicTimer) {
        const notes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 349.23];
        musicTimer = setInterval(() => {
          if (!actx || actx.state !== "running" || musicVol <= 0.01) return;
          const now = actx.currentTime;
          const osc = actx.createOscillator();
          const g = actx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(notes[musicStep % notes.length], now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.035 * musicVol, now + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
          osc.connect(g);
          g.connect(actx.destination);
          osc.start(now);
          osc.stop(now + 0.45);
          musicStep++;
        }, 520);
      }
    },

    setVolumes(sfx, mus) {
      sfxVol = sfx;
      musicVol = mus;
    },

    playRoar(speciesId, stage, eventType) {
      const ctx = ensureAudio();
      if (!ctx || sfxVol <= 0.01) return;
      const sp = REX.SPECIES_MAP[speciesId] || REX.SPECIES[0];
      const r = sp.roar;
      const now = ctx.currentTime;

      // Variación vocal por etapa evolutiva: Bebé agudo, Adolescente medio, Adulto grave
      const stagePitch = stage === 0 ? 1.52 : stage === 1 ? 1.06 : 0.68;
      const stageDur = stage === 0 ? 0.72 : stage === 1 ? 0.95 : 1.28;

      let dur = r.dur * stageDur;
      let startF = r.base * stagePitch;
      let endF = r.end * stagePitch;
      let modF = r.mod;

      if (eventType === "pet" || eventType === "happy") {
        startF *= 1.18;
        endF = startF * 1.22;
        dur *= 0.65;
      } else if (eventType === "eat") {
        startF *= 1.1;
        endF = startF * 1.3;
        dur *= 0.55;
      } else if (eventType === "angry") {
        startF *= 0.9;
        endF *= 0.75;
        modF *= 1.8;
      } else if (eventType === "rest") {
        startF *= 0.75;
        endF *= 0.65;
        dur *= 1.1;
      } else if (eventType === "evolve" || eventType === "excited" || eventType === "gatcha") {
        dur *= 1.25;
      }

      // Oscilador principal + modulador FM para textura orgánica única por especie
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = r.wave;
      osc.frequency.setValueAtTime(startF, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(38, endF), now + dur);

      lfo.type = "sine";
      lfo.frequency.setValueAtTime(modF, now);
      lfoGain.gain.setValueAtTime(startF * 0.16, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      filter.type = sp.rarity === "epico" ? "lowpass" : "bandpass";
      filter.frequency.setValueAtTime(Math.min(3500, startF * 2.6), now);
      filter.Q.setValueAtTime(sp.id === "parascreek" ? 4.5 : 1.8, now);

      const peak = 0.24 * sfxVol;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + dur + 0.03);
      lfo.stop(now + dur + 0.03);

      // Capa extra para Raros y Épicos (energía elemental / rugido doble)
      if (sp.rarity !== "normal" || eventType === "evolve") {
        const sub = ctx.createOscillator();
        const sg = ctx.createGain();
        sub.type = sp.id === "cryorex" || sp.id === "dinosauriox" ? "sine" : "sawtooth";
        sub.frequency.setValueAtTime(startF * (sp.id === "cryorex" ? 1.5 : 0.5), now);
        sub.frequency.exponentialRampToValueAtTime(Math.max(30, endF * 0.55), now + dur);
        sg.gain.setValueAtTime(0.0001, now);
        sg.gain.linearRampToValueAtTime(0.14 * sfxVol, now + 0.05);
        sg.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        sub.connect(sg);
        sg.connect(ctx.destination);
        sub.start(now);
        sub.stop(now + dur + 0.03);
      }

      // Aliento/ruido de rugido para carnívoros, fuego o épicos
      if (sp.body === "rex" || sp.body === "dragon" || sp.body === "spino" || sp.rarity === "epico") {
        const noise = ctx.createBufferSource();
        noise.buffer = makeNoiseBuffer(ctx, dur);
        const nf = ctx.createBiquadFilter();
        nf.type = "bandpass";
        nf.frequency.setValueAtTime(stage === 2 ? 520 : 950, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.12 * sfxVol, now + 0.05);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        noise.connect(nf);
        nf.connect(ng);
        ng.connect(ctx.destination);
        noise.start(now);
      }
    },

    playSfx(name) {
      const ctx = ensureAudio();
      if (!ctx || sfxVol <= 0.01) return;
      const now = ctx.currentTime;
      const tone = (f1, f2, dur, type, vol) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type || "square";
        o.frequency.setValueAtTime(f1, now);
        o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), now + dur);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime((vol || 0.16) * sfxVol, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now);
        o.stop(now + dur + 0.02);
      };

      if (name === "tap") tone(520, 680, 0.06, "square", 0.1);
      else if (name === "buy") {
        tone(587, 880, 0.12, "triangle", 0.18);
      } else if (name === "eat") {
        tone(320, 480, 0.09, "triangle", 0.15);
      } else if (name === "drink") {
        tone(420, 960, 0.22, "sine", 0.16);
      } else if (name === "pet") {
        tone(660, 880, 0.14, "sine", 0.14);
      } else if (name === "egg1") {
        tone(360, 520, 0.16, "sine", 0.18);
      } else if (name === "egg2") {
        tone(480, 780, 0.24, "triangle", 0.2);
      } else if (name === "egg_break") {
        tone(180, 980, 0.45, "sawtooth", 0.22);
      } else if (name === "evolve") {
        [392, 523, 659, 784].forEach((f, i) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = "triangle";
          o.frequency.setValueAtTime(f, now + i * 0.09);
          g.gain.setValueAtTime(0.18 * sfxVol, now + i * 0.09);
          g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.28);
          o.connect(g);
          g.connect(ctx.destination);
          o.start(now + i * 0.09);
          o.stop(now + i * 0.09 + 0.3);
        });
      } else if (name === "bite") {
        tone(160, 55, 0.25, "sawtooth", 0.28);
      } else if (name === "card") {
        tone(740, 540, 0.07, "triangle", 0.12);
      } else if (name === "win" || name === "perfect") {
        tone(523, 1046, 0.3, "triangle", 0.22);
      } else if (name === "lose") {
        tone(240, 110, 0.32, "sawtooth", 0.18);
      } else if (name === "tick") {
        tone(880, 880, 0.04, "square", 0.08);
      } else if (name === "cryo") {
        tone(840, 420, 0.24, "sine", 0.16);
      }
    },
  };

  // =========================================================
  // 2. UTILIDADES PIXEL ART Y LOGO MECHA REX
  // =========================================================
  const MECHA_SPRITE = [
    "......dddd......",
    ".....dggggd.....",
    "....dggllggd....",
    "....dggrrrgd....",
    "....dggggggd....",
    ".....dgssgd.....",
    "...ddggggggd....",
    "..dgggccggggd...",
    ".dgggccccggggd..",
    ".dg.dgggggd.gd..",
    "....dggggd......",
    "...ddggggdd.....",
    "..dggd..dggd....",
    "..dgd....dgd....",
    ".dssd....dssd...",
    "................",
  ];
  const MECHA_PAL = {
    g: "#37b24d",
    d: "#184e24",
    l: "#8ce99a",
    r: "#ff2a55",
    c: "#38f2ff",
    s: "#adb5bd",
  };

  REX.Art = {
    drawBox(ctx, x, y, w, h, bg, border) {
      x = Math.round(x);
      y = Math.round(y);
      w = Math.round(w);
      h = Math.round(h);
      ctx.fillStyle = border;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = bg;
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(x + 1, y + 1, w - 2, 1);
    },

    drawText(ctx, text, x, y, color, size, align, shadow) {
      ctx.save();
      ctx.font = `bold ${size || 8}px monospace`;
      ctx.textAlign = align || "left";
      ctx.textBaseline = "alphabetic";
      const rx = Math.round(x);
      const ry = Math.round(y);
      if (shadow !== false) {
        ctx.fillStyle = shadow || "#05040c";
        ctx.fillText(text, rx + 1, ry + 1);
      }
      ctx.fillStyle = color || "#ffffff";
      ctx.fillText(text, rx, ry);
      ctx.restore();
    },

    drawRarityBadge(ctx, rarity, x, y, w) {
      const r = REX.RARITIES[rarity] || REX.RARITIES.normal;
      this.drawBox(ctx, x, y, w, 10, "#0b0d1f", r.color);
      this.drawText(ctx, r.label.toUpperCase(), x + w / 2, y + 7.5, r.glow, 6, "center");
    },

    drawMeteorIcon(ctx, x, y) {
      x = Math.round(x);
      y = Math.round(y);
      ctx.fillStyle = "#5c3c28";
      ctx.fillRect(x + 1, y + 1, 6, 6);
      ctx.fillStyle = "#ff922b";
      ctx.fillRect(x + 2, y + 2, 4, 4);
      ctx.fillStyle = "#ffd43b";
      ctx.fillRect(x + 2, y + 2, 2, 2);
      ctx.fillStyle = "#ff6b6b";
      ctx.fillRect(x, y, 2, 2);
    },

    drawFragIcon(ctx, x, y) {
      x = Math.round(x);
      y = Math.round(y);
      ctx.fillStyle = "#7048e8";
      ctx.fillRect(x + 2, y, 3, 2);
      ctx.fillStyle = "#9775fa";
      ctx.fillRect(x + 1, y + 2, 5, 4);
      ctx.fillStyle = "#38f2ff";
      ctx.fillRect(x + 2, y + 2, 2, 3);
    },

    drawShopItemIcon(ctx, id, x, y, s) {
      s = s || 2;
      x = Math.round(x);
      y = Math.round(y);
      const item = REX.SHOP_ITEMS.find((i) => i.id === id) || REX.SHOP_ITEMS[0];
      if (id === "d_cola") {
        ctx.fillStyle = "#495057";
        ctx.fillRect(x + s, y, s * 3, s);
        ctx.fillStyle = item.colors[0];
        ctx.fillRect(x, y + s, s * 5, s * 6);
        ctx.fillStyle = item.colors[1];
        ctx.fillRect(x, y + s * 3, s * 5, s * 2);
        ctx.fillStyle = item.colors[2];
        ctx.fillRect(x + s, y + s * 3, s, s);
      } else {
        // Pierna de oso pixelada
        ctx.fillStyle = item.colors[2];
        ctx.fillRect(x + s * 4, y + s * 3, s * 2, s * 2);
        ctx.fillStyle = item.colors[0];
        ctx.fillRect(x, y + s, s * 4, s * 4);
        ctx.fillStyle = item.colors[1];
        ctx.fillRect(x + s, y + s * 2, s * 2, s * 2);
      }
    },

    drawMoodIcon(ctx, mood, x, y) {
      x = Math.round(x);
      y = Math.round(y);
      this.drawBox(ctx, x - 7, y - 7, 14, 13, "#0d0f24", "#748ffc");
      const bg =
        mood === "feliz"
          ? "#ffd43b"
          : mood === "triste"
          ? "#74c0fc"
          : mood === "hambriento"
          ? "#ffa94d"
          : mood === "enojado"
          ? "#ff6b6b"
          : "#38f2ff";
      ctx.fillStyle = bg;
      ctx.fillRect(x - 4, y - 5, 8, 8);
      ctx.fillStyle = "#111";
      if (mood === "feliz") {
        ctx.fillRect(x - 3, y - 3, 1, 2);
        ctx.fillRect(x + 2, y - 3, 1, 2);
        ctx.fillRect(x - 2, y, 4, 1);
      } else if (mood === "triste") {
        ctx.fillRect(x - 3, y - 3, 1, 2);
        ctx.fillRect(x + 2, y - 3, 1, 2);
        ctx.fillStyle = "#228be6";
        ctx.fillRect(x - 3, y - 1, 1, 2);
        ctx.fillStyle = "#111";
        ctx.fillRect(x - 2, y + 1, 4, 1);
      } else if (mood === "hambriento") {
        ctx.fillRect(x - 3, y - 3, 1, 1);
        ctx.fillRect(x + 2, y - 3, 1, 1);
        ctx.fillStyle = "#ff4d6d";
        ctx.fillRect(x - 1, y, 2, 3);
      } else if (mood === "enojado") {
        ctx.fillRect(x - 3, y - 4, 2, 1);
        ctx.fillRect(x + 1, y - 4, 2, 1);
        ctx.fillRect(x - 3, y - 2, 1, 1);
        ctx.fillRect(x + 2, y - 2, 1, 1);
        ctx.fillRect(x - 2, y + 1, 4, 1);
      } else {
        // emocionado (ojos estrella)
        ctx.fillStyle = "#fff9db";
        ctx.fillRect(x - 3, y - 3, 2, 2);
        ctx.fillRect(x + 1, y - 3, 2, 2);
        ctx.fillStyle = "#111";
        ctx.fillRect(x - 2, y, 4, 2);
      }
    },

    drawMechaRex(ctx, cx, cy, scale, frame) {
      const pulse = Math.floor(frame / 18) % 2 === 0;
      const bob = Math.sin(frame * 0.08) > 0 ? 1 : 0;
      const ox = Math.round(cx - 8 * scale);
      const oy = Math.round(cy - 8 * scale + bob);
      for (let y = 0; y < MECHA_SPRITE.length; y++) {
        const row = MECHA_SPRITE[y];
        for (let x = 0; x < row.length; x++) {
          const ch = row[x];
          if (ch === ".") continue;
          let col = MECHA_PAL[ch];
          if (ch === "c" && pulse) col = "#b8ffff";
          if (ch === "r" && pulse) col = "#ff8599";
          ctx.fillStyle = col;
          ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
        }
      }
    },

    // =========================================================
    // 3. RENDERIZADOR ANATÓMICO PIXEL ART PARA LAS 60 FORMAS
    // =========================================================
    drawCreature(ctx, speciesId, stage, cx, cy, scale, opts) {
      const sp = REX.SPECIES_MAP[speciesId] || REX.SPECIES[0];
      const pal = sp.pal;
      opts = opts || {};
      const frame = opts.frame || 0;
      const anim = opts.anim || "idle";
      const mood = opts.mood || "feliz";
      const flip = !!opts.flipX;
      const frozen = !!opts.frozen;

      // Buffer lógico de 32x32 píxeles por criatura (para borde automático nítido)
      const G = 32;
      const grid = new Array(G * G).fill(null);

      function p(x, y, col) {
        x = Math.round(x);
        y = Math.round(y);
        if (x >= 1 && x < G - 1 && y >= 1 && y < G - 1) {
          grid[y * G + x] = col;
        }
      }
      function rect(x, y, w, h, col) {
        for (let yy = 0; yy < h; yy++) {
          for (let xx = 0; xx < w; xx++) {
            p(x + xx, y + yy, col);
          }
        }
      }

      // Offsets de animación suave sin perder pixelado
      const breath = anim === "idle" && Math.floor(frame / 16) % 2 === 1 ? 1 : 0;
      const stride =
        anim === "walk"
          ? Math.round(Math.sin(frame * 0.35) * 1.3)
          : anim === "run"
          ? Math.round(Math.sin(frame * 0.65) * 2)
          : 0;
      const jumpY =
        anim === "celebrate"
          ? -Math.abs(Math.round(Math.sin(frame * 0.35) * 3))
          : anim === "pet"
          ? -Math.abs(Math.round(Math.sin(frame * 0.4) * 2))
          : anim === "sleep"
          ? 3
          : anim === "sad"
          ? 1
          : 0;
      const headTilt = anim === "roar" ? -2 : anim === "sad" ? 2 : anim === "eat" ? (frame % 12 < 6 ? 1 : 0) : 0;
      const mouthOpen = anim === "roar" || (anim === "eat" && frame % 12 < 6);
      const blink = anim === "sleep" || anim === "pet" || frame % 95 > 90;

      // Escala anatómica progresiva real por etapa (Bebé -> Adolescente -> Adulto)
      const bodyW = stage === 0 ? 8 : stage === 1 ? 10 : 12;
      const bodyH = stage === 0 ? 6 : stage === 1 ? 8 : 10;
      const headW = stage === 0 ? 9 : stage === 1 ? 10 : 11;
      const headH = stage === 0 ? 7 : stage === 1 ? 8 : 8;

      const bx = 11 - Math.floor(bodyW / 2) + 3;
      const by = (stage === 0 ? 18 : stage === 1 ? 16 : 14) + jumpY + breath;
      const hx = bx + (sp.body === "mammo" || sp.body === "trice" || sp.body === "anky" ? 3 : 2);
      const hy = by - headH + (stage === 0 ? 2 : 1) + headTilt;

      // COLA diferenciada por especie y etapa
      const tailLen = stage === 0 ? 4 : stage === 1 ? 7 : 10;
      const tailWag = anim === "celebrate" || anim === "pet" ? (frame % 10 < 5 ? -1 : 1) : 0;
      if (sp.body === "anky") {
        rect(bx - tailLen, by + 2 + tailWag, tailLen, 2, pal.dark);
        // Maza en la punta de la cola (crece con evolución)
        const maza = stage === 0 ? 2 : stage === 1 ? 3 : 4;
        rect(bx - tailLen - maza + 1, by + 1 + tailWag, maza, maza, pal.accent);
      } else if (sp.body === "stego") {
        rect(bx - tailLen, by + 2 + tailWag, tailLen, 2, pal.main);
        // Púas defensivas (thagomizer)
        p(bx - tailLen, by + tailWag, pal.accent);
        if (stage >= 1) p(bx - tailLen + 2, by + tailWag, pal.accent);
        if (stage === 2) p(bx - tailLen + 1, by + 4 + tailWag, pal.accent);
      } else if (sp.body === "hydro" || sp.body === "spino") {
        // Cola acuática con aleta caudal
        rect(bx - tailLen, by + 2 + tailWag, tailLen, 2, pal.main);
        rect(bx - tailLen - 2, by + tailWag, 2, 5, pal.accent);
      } else {
        for (let t = 0; t < tailLen; t++) {
          const ty = by + 2 + Math.floor(t / 3) * (sp.body === "rex" || sp.body === "dragon" ? -1 : 0) + tailWag;
          rect(bx - 1 - t, ty, 2, stage === 2 && t < 4 ? 3 : 2, t % 2 === 0 ? pal.main : pal.dark);
        }
      }

      // ALAS TRASERAS (Ptero, Dragon)
      if (sp.body === "ptero" || sp.body === "dragon") {
        const wingFlap = anim === "sleep" ? 2 : Math.round(Math.sin(frame * 0.25) * (stage + 1));
        const wingSpan = stage === 0 ? 5 : stage === 1 ? 8 : 11;
        for (let w = 0; w < wingSpan; w++) {
          const wy = by - 2 - Math.floor(w * 0.45) + wingFlap;
          rect(bx - w + 2, wy, 2, 3 + Math.floor(stage / 1), w % 2 === 0 ? pal.dark : pal.accent);
        }
      }

      // PATAS (cuadrúpedos vs bípedos)
      const isQuad = ["stego", "trice", "anky", "mammo", "rock"].includes(sp.body);
      const legH = stage === 0 ? 3 : stage === 1 ? 4 : 5;
      if (isQuad) {
        rect(bx + 1 + stride, by + bodyH - 1, 2, legH, pal.dark);
        rect(bx + 3 - stride, by + bodyH - 1, 2, legH, pal.main);
        rect(bx + bodyW - 4 - stride, by + bodyH - 1, 2, legH, pal.dark);
        rect(bx + bodyW - 2 + stride, by + bodyH - 1, 2, legH, pal.main);
      } else {
        rect(bx + 2 - stride, by + bodyH - 1, 3, legH, pal.dark);
        rect(bx + bodyW - 5 + stride, by + bodyH - 1, 3, legH, pal.main);
        if (stage === 2) {
          p(bx + bodyW - 2 + stride, by + bodyH + legH - 2, pal.accent); // garra adulta
        }
      }

      // TORSO Y VIENTRE
      rect(bx, by, bodyW, bodyH, pal.main);
      rect(bx + 2, by + 2, Math.max(2, bodyW - 3), Math.max(2, bodyH - 3), pal.belly);
      if (sp.body === "mammo" && stage >= 1) {
        // Pelaje abundante
        rect(bx - 1, by + bodyH - 2, bodyW + 2, 2, pal.dark);
      }

      // DETALLES DORSALES ÚNICOS (placas, espinas, caparazón, cristales, armadura)
      if (sp.body === "stego") {
        const count = stage === 0 ? 2 : stage === 1 ? 3 : 4;
        for (let i = 0; i < count; i++) {
          const px = bx + 1 + i * 3;
          const ph = stage === 2 ? 4 : 3;
          rect(px, by - ph, 2, ph, i % 2 === 0 ? pal.accent : pal.dark);
        }
      } else if (sp.body === "spino") {
        // Vela dorsal enorme
        const sailH = stage === 0 ? 3 : stage === 1 ? 5 : 7;
        for (let i = 0; i < bodyW - 2; i++) {
          const h = Math.max(2, sailH - Math.abs(i - Math.floor(bodyW / 2)));
          rect(bx + 1 + i, by - h, 1, h, i % 2 === 0 ? pal.accent : pal.dark);
        }
      } else if (sp.body === "anky" || sp.body === "rock") {
        // Placas blindadas o minerales
        rect(bx + 1, by - 1, bodyW - 2, 2, pal.dark);
        for (let i = 1; i < bodyW - 1; i += 2) {
          p(bx + i, by - (stage === 2 ? 3 : 2), pal.accent);
        }
      } else if (sp.id === "dinosauriox" || sp.body === "cryo") {
        // Cristales luminosos dorsales
        for (let i = 0; i <= stage; i++) {
          rect(bx + 1 + i * 3, by - 3 - i, 2, 3 + i, pal.accent);
        }
      } else if (sp.body === "dragon") {
        // Espinas y reactor ardiente
        for (let i = 0; i < 3 + stage; i++) {
          p(bx + i * 2, by - 2, pal.accent);
        }
      }

      // BRAZOS DELANTEROS (bípedos)
      if (!isQuad) {
        const armLen = sp.body === "raptor" || sp.body === "dragon" ? 4 : 2 + Math.floor(stage / 2);
        rect(bx + bodyW - 1, by + 2, armLen, 2, pal.dark);
        if (stage >= 1) p(bx + bodyW + armLen - 1, by + 3, pal.accent);
      }

      // CABEZA Y MANDÍBULA
      rect(hx, hy, headW, headH, pal.main);
      if (sp.body === "rex" || sp.body === "raptor" || sp.body === "spino" || sp.body === "dragon" || sp.body === "cryo") {
        // Hocico alargado + boca expresiva
        const snoutW = stage === 0 ? 3 : stage === 1 ? 4 : 5;
        rect(hx + headW - 1, hy + 1, snoutW, 4, pal.main);
        const jawY = hy + (mouthOpen ? 6 : 5);
        rect(hx + headW - 1, jawY, snoutW - 1, 2, pal.dark);
        // Dientes visibles (emblemático de RexCreek y depredadores)
        if (sp.id === "rexcreek" || sp.body === "rex" || sp.body === "dragon" || stage >= 1) {
          p(hx + headW, hy + 5, "#ffffff");
          if (stage >= 1) p(hx + headW + 2, hy + 5, "#ffffff");
        }
      } else if (sp.body === "ptero") {
        // Pico largo aéreo
        const beak = stage === 0 ? 4 : stage === 1 ? 6 : 8;
        rect(hx + headW - 1, hy + 3, beak, 2, pal.accent);
        if (mouthOpen) rect(hx + headW - 1, hy + 5, beak - 1, 1, pal.dark);
        // Cresta trasera
        rect(hx - (2 + stage), hy, 3 + stage, 2, pal.accent);
      } else if (sp.body === "mammo") {
        // Trompa + colmillos curvos
        rect(hx + headW - 1, hy + 3, 2, 5 + stage, pal.main);
        if (stage >= 1 || sp.id === "mammocreek") {
          const tusk = stage === 0 ? 2 : stage === 1 ? 4 : 6;
          rect(hx + headW, hy + 6, tusk, 1, "#ffffff");
          if (stage === 2) p(hx + headW + tusk - 1, hy + 5, "#ffffff");
        }
      } else if (sp.body === "trice") {
        // Escudo frontal (gola) + 3 cuernos
        const frillH = stage === 0 ? 5 : stage === 1 ? 7 : 9;
        rect(hx - 1, hy - 2, 3, frillH, pal.dark);
        rect(hx, hy - 1, 1, frillH - 2, pal.accent);
        const horn = stage === 0 ? 2 : stage === 1 ? 4 : 6;
        rect(hx + headW - 2, hy - 1, horn, 1, "#ffffff");
        rect(hx + headW, hy + 2, Math.max(1, horn - 2), 1, "#ffffff");
      } else if (sp.body === "paras") {
        // Cresta musical o venenosa
        const crest = stage === 0 ? 3 : stage === 1 ? 5 : 7;
        rect(hx - crest + 2, hy - 2, crest, 2, pal.accent);
        if (stage === 2) p(hx - crest + 1, hy - 3, pal.belly);
      }

      // CUERNOS ÉPICOS / CORONAS / CRISTALES CEFÁLICOS EN ETAPA ADULTO O ÉPICO
      if (sp.body === "dragon" || sp.body === "cryo") {
        const hLen = stage === 0 ? 2 : stage === 1 ? 4 : 6;
        rect(hx + 1, hy - hLen, 2, hLen, pal.accent);
        rect(hx + 4, hy - hLen + 1, 2, hLen - 1, pal.dark);
      } else if (stage === 2 && sp.body !== "mammo") {
        p(hx + 2, hy - 1, pal.accent);
        p(hx + 5, hy - 1, pal.accent);
      }

      // ALAS FRONTALES EXTRA EN ETAPA ADULTA PARA PTERO/DRAGON
      if ((sp.body === "ptero" || sp.body === "dragon") && stage >= 1) {
        const wf = Math.round(Math.sin(frame * 0.25) * 2);
        rect(bx + 2, by + 1 + wf, 4 + stage * 2, 2, pal.accent);
      }

      // OJOS MIXTOS EXPRESIVOS SEGÚN PERSONALIDAD Y ESTADO DE ÁNIMO
      const ex = hx + headW - 4;
      const ey = hy + 2;
      if (blink) {
        rect(ex, ey + 1, 2, 1, "#111111");
      } else if (mood === "enojado" || sp.eyes === "fierce") {
        p(ex, ey, "#111111");
        p(ex + 1, ey + 1, pal.eye);
        p(ex + 2, ey + 1, "#111111");
        p(ex, ey - 1, pal.dark); // ceño marcado
      } else if (sp.eyes === "mischief" || sp.eyes === "cheeky") {
        rect(ex, ey, 2, 2, "#ffffff");
        p(ex + 1, ey + 1, "#111111");
        p(ex, ey - 1, pal.eye);
      } else if (sp.eyes === "regal" || sp.eyes === "mystic") {
        rect(ex, ey, 3, 2, pal.eye);
        p(ex + 1, ey + 1, "#111111");
        p(ex, ey, "#ffffff");
      } else {
        rect(ex, ey, 2, 2, "#ffffff");
        p(ex + 1, ey + 1, "#111111");
        p(ex, ey + 1, pal.eye);
      }

      // EFECTOS VISUALES ELEMENTALES (Raros/Épicos y evoluciones Adulto)
      if (sp.rarity !== "normal" || stage === 2) {
        const fxPhase = Math.floor(frame / 6) % 4;
        if (sp.id === "raptorx" || sp.id === "velocicreek") {
          if (fxPhase % 2 === 0) p(bx + bodyW + 2, by - 1, "#ffe066");
        } else if (sp.id === "tyrannorex" || sp.id === "dragorex") {
          p(bx + 1 + fxPhase, by - 4 - (frame % 3), "#ff922b");
          p(bx + 3, by - 5, "#ffe066");
        } else if (sp.id === "cryorex" || sp.id === "dinosauriox" || sp.id === "hydrorex") {
          p(bx - 2, by + fxPhase, pal.accent);
          p(hx + headW + 2, hy + (3 - fxPhase), "#ffffff");
        } else if (sp.id === "parasaurrex") {
          p(bx - 1, by - 2 - (frame % 4), "#94d82d");
        }
      }

      // DIBUJAR BUFFER CON BORDE NEGRO PIXELADO AUTOMÁTICO
      const totalPx = G * scale;
      const startX = Math.round(cx - totalPx / 2);
      const startY = Math.round(cy - totalPx / 2);

      // Sombra en el suelo (si no está congelado en cápsula)
      if (!frozen) {
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.fillRect(
          Math.round(cx - (bodyW * scale) / 2),
          Math.round(startY + (by + bodyH + legH) * scale),
          bodyW * scale,
          Math.max(2, scale)
        );
      }

      if (opts.alpha !== undefined) {
        ctx.save();
        ctx.globalAlpha = opts.alpha;
      }

      for (let y = 0; y < G; y++) {
        for (let x = 0; x < G; x++) {
          const col = grid[y * G + x];
          const dx = flip ? G - 1 - x : x;
          if (col) {
            ctx.fillStyle = frozen ? "#a5f3fc" : col;
            ctx.fillRect(startX + dx * scale, startY + y * scale, scale, scale);
          } else {
            // Borde oscuro si algún vecino está ocupado
            const hasNeighbor =
              (x > 0 && grid[y * G + (x - 1)]) ||
              (x < G - 1 && grid[y * G + (x + 1)]) ||
              (y > 0 && grid[(y - 1) * G + x]) ||
              (y < G - 1 && grid[(y + 1) * G + x]);
            if (hasNeighbor) {
              ctx.fillStyle = frozen ? "#1864ab" : "#0b0914";
              ctx.fillRect(startX + dx * scale, startY + y * scale, scale, scale);
            }
          }
        }
      }

      if (opts.alpha !== undefined) ctx.restore();
    },
  };
})(window.REX);
