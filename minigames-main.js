window.REX = window.REX || {};

(function (REX) {
  const W = 180;
  const H = 320;
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  canvas.width = W;
  canvas.height = H;
  ctx.imageSmoothingEnabled = false;

  const state = REX.loadState();
  REX.Audio.setVolumes(state.settings.sfxVol, state.settings.musicVol);

  // =========================================================
  // 1. LOS 3 MINIJUEGOS COMPLETOS
  // =========================================================
  REX.Games = {
    active: null, // null | 'molar' | 'bj' | 'tensec'

    // --- MINIJUEGO 1: COCODRILO SACA MUELAS (T-REX VERDE) ---
    molar: {
      trap: 0, teeth: [], score: 0, state: "play", mouthY: 0, msg: "",
      init() {
        this.trap = Math.floor(Math.random() * 8);
        this.teeth = Array(8).fill(false);
        this.score = 0; this.state = "play"; this.mouthY = 0;
        this.msg = "Toca un diente sin despertar su mordida!";
      },
      draw(ctx, frame) {
        REX.Art.drawText(ctx, "T-REX SACA MUELAS", W / 2, 50, "#69db7c", 8, "center");
        REX.Art.drawText(ctx, `RACHA: ${this.score} • PREMIO: ${this.score} MET`, W / 2, 62, "#ffe066", 6, "center");

        const snap = this.state === "bit" ? 18 : Math.sin(frame * 0.08) * 1.5;
        // Cabeza T-Rex verde pixelada
        ctx.fillStyle = "#2b8a3e"; ctx.fillRect(24, 72, 132, 46);
        ctx.fillStyle = "#40c057"; ctx.fillRect(30, 76, 120, 38);
        // Ojos expresivos
        ctx.fillStyle = "#fff"; ctx.fillRect(42, 82, 14, 12); ctx.fillRect(124, 82, 14, 12);
        ctx.fillStyle = this.state === "bit" ? "#ff2a55" : "#111";
        const look = (this.score % 3) * 2;
        ctx.fillRect(46 + look, 86, 6, 6); ctx.fillRect(128 + look, 86, 6, 6);

        // Interior de la boca
        ctx.fillStyle = "#4a0e17"; ctx.fillRect(32, 118, 116, 56 - snap);
        // Mandíbula inferior móvil
        ctx.fillStyle = "#2b8a3e"; ctx.fillRect(28, 174 - snap, 124, 24);
        ctx.fillStyle = "#40c057"; ctx.fillRect(34, 178 - snap, 112, 16);

        // 8 Dientes interactivos (4 arriba, 4 abajo)
        for (let i = 0; i < 8; i++) {
          const isTop = i < 4, col = i % 4;
          const tx = 40 + col * 27, ty = isTop ? 118 : 162 - snap;
          if (!this.teeth[i]) {
            ctx.fillStyle = "#ffffff"; ctx.fillRect(tx, ty, 18, 12);
            ctx.fillStyle = "#ced4da"; ctx.fillRect(tx + 12, ty, 6, 12);
          } else {
            ctx.fillStyle = "#2b090f"; ctx.fillRect(tx + 2, ty + 2, 14, 8);
          }
        }

        REX.Art.drawText(ctx, this.msg, W / 2, 214, "#e9ecef", 6, "center");
        if (this.state === "play" && this.score > 0) {
          REX.Art.drawBox(ctx, 20, 226, 66, 26, "#1b4332", "#51cf66");
          REX.Art.drawText(ctx, "COBRAR", 53, 242, "#fff", 7, "center");
        } else if (this.state === "bit") {
          REX.Art.drawBox(ctx, 20, 226, 66, 26, "#2b1654", "#38f2ff");
          REX.Art.drawText(ctx, "OTRA VEZ", 53, 242, "#fff", 7, "center");
        }
        REX.Art.drawBox(ctx, 96, 226, 64, 26, "#2b0f1c", "#ff6b6b");
        REX.Art.drawText(ctx, "SALIR", 128, 242, "#fff", 7, "center");
      },
      onDown(px, py) {
        if (py >= 226 && py <= 252) {
          if (px >= 96) { REX.Audio.playSfx("tap"); REX.Games.active = null; return; }
          if (px <= 86 && this.state === "play" && this.score > 0) {
            const met = this.score, frag = Math.floor(this.score / 2) + 1, xp = 8 + this.score * 5;
            state.stats.molarBest = Math.max(state.stats.molarBest || 0, this.score);
            this.init();
            REX.UI.giveReward(xp, met, frag, "MUELAS SEGURAS!");
            return;
          }
          if (px <= 86 && this.state === "bit") { REX.Audio.playSfx("tap"); this.init(); return; }
        }
        if (this.state !== "play") return;
        for (let i = 0; i < 8; i++) {
          const isTop = i < 4, col = i % 4;
          const tx = 38 + col * 27, ty = isTop ? 114 : 158;
          if (px >= tx && px <= tx + 22 && py >= ty && py <= ty + 20 && !this.teeth[i]) {
            if (i === this.trap) {
              this.state = "bit"; this.msg = "ÑAM! TE MORDIO EL T-REX!";
              REX.Audio.playSfx("bite"); REX.Audio.playRoar("rexcreek", 2, "angry");
              REX.UI.giveReward(6, 0, 0, "MORDIDA T-REX");
            } else {
              this.teeth[i] = true; this.score++;
              REX.Audio.playSfx(this.score % 2 === 0 ? "tap" : "tick");
              this.msg = "Uff! Diente seguro!";
              if (this.score >= 7) {
                state.stats.molarBest = 7;
                REX.UI.giveReward(45, 8, 5, "MAESTRO DE DIENTES!");
                this.init();
              }
            }
            return;
          }
        }
      },
    },

    // --- MINIJUEGO 2: VEINTIUNO (21) CONTRA LA IA ---
    bj: {
      bet: 2, phase: "bet", deck: [], player: [], ai: [], result: "",
      init() { this.phase = "bet"; this.player = []; this.ai = []; this.result = ""; },
      val(hand) {
        let sum = 0, aces = 0;
        for (const c of hand) {
          if (c.r === "A") { sum += 11; aces++; }
          else if ("JQK".includes(c.r)) sum += 10;
          else sum += Number(c.r);
        }
        while (sum > 21 && aces > 0) { sum -= 10; aces--; }
        return sum;
      },
      deal() {
        if (state.meteoritos < this.bet) { REX.Audio.playSfx("lose"); REX.UI.toast("Faltan Meteoritos!"); return; }
        state.meteoritos -= this.bet; REX.saveState(state);
        const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
        const suits = ["♠", "♥", "♦", "♣"];
        this.deck = [];
        for (const r of ranks) for (const s of suits) this.deck.push({ r, s });
        this.deck.sort(() => Math.random() - 0.5);
        this.player = [this.deck.pop(), this.deck.pop()];
        this.ai = [this.deck.pop(), this.deck.pop()];
        this.phase = "play"; this.result = "";
        REX.Audio.playSfx("card");
      },
      drawCard(ctx, card, x, y, hidden) {
        REX.Art.drawBox(ctx, x, y, 26, 36, hidden ? "#1e164a" : "#f8f9fa", hidden ? "#7048e8" : "#495057");
        if (hidden) { REX.Art.drawText(ctx, "?", x + 13, y + 22, "#38f2ff", 10, "center", false); return; }
        const red = card.s === "♥" || card.s === "♦";
        REX.Art.drawText(ctx, card.r, x + 4, y + 11, red ? "#e03131" : "#111", 8, "left", false);
        REX.Art.drawText(ctx, card.s, x + 13, y + 27, red ? "#e03131" : "#111", 10, "center", false);
      },
      draw(ctx) {
        REX.Art.drawText(ctx, "21 CONTRA LA IA", W / 2, 50, "#ffd43b", 8.5, "center");
        if (this.phase === "bet") {
          REX.Art.drawBox(ctx, 16, 72, 148, 86, "#10142e", "#ffd43b");
          REX.Art.drawText(ctx, "ELIGE TU APUESTA VIRTUAL", W / 2, 92, "#fff", 7, "center");
          [1, 2, 4].forEach((b, idx) => {
            const bx = 26 + idx * 46;
            REX.Art.drawBox(ctx, bx, 108, 36, 26, this.bet === b ? "#1b4332" : "#1b2042", this.bet === b ? "#51cf66" : "#748ffc");
            REX.Art.drawText(ctx, `${b} M`, bx + 18, 124, "#ffd43b", 7, "center");
          });
          REX.Art.drawBox(ctx, 22, 180, 66, 28, "#2b1654", "#38f2ff");
          REX.Art.drawText(ctx, "REPARTIR", 55, 197, "#fff", 7, "center");
          REX.Art.drawBox(ctx, 96, 180, 64, 28, "#2b0f1c", "#ff6b6b");
          REX.Art.drawText(ctx, "SALIR", 128, 197, "#fff", 7, "center");
          return;
        }
        const aiShown = this.phase === "end";
        REX.Art.drawText(ctx, `IA: ${aiShown ? this.val(this.ai) : "?"}`, 14, 70, "#b197fc", 7);
        this.ai.forEach((c, i) => this.drawCard(ctx, c, 14 + i * 28, 76, !aiShown && i === 1));

        REX.Art.drawText(ctx, `TU MANO: ${this.val(this.player)}`, 14, 134, "#69db7c", 7);
        this.player.forEach((c, i) => this.drawCard(ctx, c, 14 + i * 28, 140, false));

        if (this.phase === "play") {
          REX.Art.drawBox(ctx, 14, 198, 72, 28, "#1b4332", "#51cf66");
          REX.Art.drawText(ctx, "PEDIR", 50, 215, "#fff", 7.5, "center");
          REX.Art.drawBox(ctx, 94, 198, 72, 28, "#5c3c00", "#ffd43b");
          REX.Art.drawText(ctx, "PLANTARSE", 130, 215, "#fff", 7, "center");
        } else {
          REX.Art.drawText(ctx, this.result, W / 2, 194, "#ffe066", 7.5, "center");
          REX.Art.drawBox(ctx, 16, 210, 72, 28, "#2b1654", "#38f2ff");
          REX.Art.drawText(ctx, "OTRA VEZ", 52, 227, "#fff", 7, "center");
          REX.Art.drawBox(ctx, 94, 210, 70, 28, "#2b0f1c", "#ff6b6b");
          REX.Art.drawText(ctx, "SALIR", 129, 227, "#fff", 7, "center");
        }
      },
      finish() {
        while (this.val(this.ai) < 17) this.ai.push(this.deck.pop());
        const pv = this.val(this.player), av = this.val(this.ai);
        this.phase = "end";
        if (pv > 21) { this.result = "TE PASASTE DE 21!"; REX.UI.giveReward(6, 0, 0, "DERROTA EN 21"); }
        else if (av > 21 || pv > av) {
          this.result = "GANASTE LA RONDA!";
          state.stats.bjWins = (state.stats.bjWins || 0) + 1;
          REX.UI.giveReward(26, this.bet * 2, 2, "VICTORIA EN 21!");
        } else if (pv === av) {
          this.result = "EMPATE! RECUPERAS APUESTA";
          REX.UI.giveReward(12, this.bet, 1, "EMPATE EN 21");
        } else {
          this.result = "LA IA GANO!"; REX.UI.giveReward(8, 0, 0, "DERROTA EN 21");
        }
      },
      onDown(px, py) {
        if (this.phase === "bet") {
          if (py >= 106 && py <= 136) {
            [1, 2, 4].forEach((b, idx) => { if (px >= 26 + idx * 46 && px <= 62 + idx * 46) { this.bet = b; REX.Audio.playSfx("tap"); } });
          } else if (py >= 180 && py <= 208) {
            if (px <= 88) this.deal();
            else { REX.Audio.playSfx("tap"); REX.Games.active = null; }
          }
        } else if (this.phase === "play" && py >= 198 && py <= 226) {
          if (px <= 86) {
            this.player.push(this.deck.pop()); REX.Audio.playSfx("card");
            if (this.val(this.player) >= 21) this.finish();
          } else { REX.Audio.playSfx("tap"); this.finish(); }
        } else if (this.phase === "end" && py >= 210 && py <= 238) {
          REX.Audio.playSfx("tap");
          if (px <= 88) this.init(); else REX.Games.active = null;
        }
      },
    },

    // --- MINIJUEGO 3: DETÉN LOS 10 SEGUNDOS ---
    tensec: {
      phase: "ready", startMs: 0, finalSec: 0, diffMs: 0,
      init() { this.phase = "ready"; this.finalSec = 0; this.diffMs = 0; },
      draw(ctx) {
        REX.Art.drawText(ctx, "DETEN LOS 10 SEGUNDOS", W / 2, 52, "#38f2ff", 8, "center");
        REX.Art.drawBox(ctx, 18, 66, 144, 68, "#0b0d24", "#7048e8");

        let txt = "0.00 s", sub = "Toca INICIAR y detén en 10.00s";
        if (this.phase === "running") {
          const el = (performance.now() - this.startMs) / 1000;
          txt = el < 3.5 ? `${el.toFixed(2)} s` : "??.?? s";
          sub = el < 3.5 ? "Memoriza el ritmo..." : "Calcula mentalmente!";
        } else if (this.phase === "done") {
          txt = `${this.finalSec.toFixed(2)} s`;
          sub = `Diferencia: ${(this.diffMs / 1000).toFixed(2)}s`;
        }
        REX.Art.drawText(ctx, txt, W / 2, 102, "#ffe066", 15, "center");
        REX.Art.drawText(ctx, sub, W / 2, 124, "#a5d8ff", 6, "center");

        const btnCol = this.phase === "running" ? "#c92a2a" : "#1b4332";
        const btnBd = this.phase === "running" ? "#ff6b6b" : "#51cf66";
        REX.Art.drawBox(ctx, 26, 150, 128, 56, btnCol, btnBd);
        REX.Art.drawText(ctx, this.phase === "ready" ? "INICIAR" : this.phase === "running" ? "DETENER!" : "OTRA VEZ", W / 2, 182, "#fff", 10, "center");

        REX.Art.drawBox(ctx, 52, 224, 76, 26, "#2b0f1c", "#ff6b6b");
        REX.Art.drawText(ctx, "SALIR", W / 2, 240, "#fff", 7, "center");
      },
      onDown(px, py) {
        if (py >= 224 && py <= 250 && px >= 52 && px <= 128) { REX.Audio.playSfx("tap"); REX.Games.active = null; return; }
        if (py >= 150 && py <= 206 && px >= 26 && px <= 154) {
          if (this.phase === "ready") {
            this.phase = "running"; this.startMs = performance.now(); REX.Audio.playSfx("tap");
          } else if (this.phase === "running") {
            this.finalSec = (performance.now() - this.startMs) / 1000;
            this.diffMs = Math.abs(this.finalSec * 1000 - 10000);
            this.phase = "done";
            if (state.stats.tenSecBestMs === null || this.diffMs < state.stats.tenSecBestMs) state.stats.tenSecBestMs = Math.round(this.diffMs);
            if (this.diffMs <= 180) REX.UI.giveReward(45, 6, 4, "TIEMPO PERFECTO!");
            else if (this.diffMs <= 500) REX.UI.giveReward(30, 4, 2, "EXCELENTE CALCULO!");
            else if (this.diffMs <= 1100) REX.UI.giveReward(18, 2, 1, "BUEN INTENTO!");
            else REX.UI.giveReward(10, 1, 0, "SIGUE PRACTICANDO");
          } else { this.init(); REX.Audio.playSfx("tap"); }
        }
      },
    },

    drawMenu(ctx) {
      ctx.fillStyle = "#08071a"; ctx.fillRect(0, 34, W, 252);
      REX.Art.drawText(ctx, "ARCADE DINOCREEK", W / 2, 52, "#38f2ff", 9, "center");
      REX.Art.drawText(ctx, "Juega para ganar Meteoritos, Fragmentos y XP", W / 2, 64, "#9fa8da", 5.5, "center");

      const list = [
        { id: "molar", t: "1. T-REX SACA MUELAS", d: "Evita el diente trampa y gana racha", c: "#51cf66" },
        { id: "bj", t: "2. VEINTIUNO VS IA", d: "Apuesta meteoritos virtuales sin pasarte", c: "#ffd43b" },
        { id: "tensec", t: "3. DETEN LOS 10 SEGUNDOS", d: "Calcula mentalmente el tiempo exacto", c: "#38f2ff" },
      ];
      list.forEach((g, i) => {
        const y = 78 + i * 64;
        REX.Art.drawBox(ctx, 12, y, 156, 54, "#131636", g.c);
        REX.Art.drawText(ctx, g.t, 20, y + 18, g.c, 7.5);
        REX.Art.drawText(ctx, g.d, 20, y + 31, "#e9ecef", 5.5);
        REX.Art.drawText(ctx, "TOCA PARA JUGAR >", 20, y + 44, "#b197fc", 6);
      });
    },

    onPointerDown(px, py) {
      if (this.active) { this[this.active].onDown(px, py); return; }
      if (py >= 78 && py <= 132) { REX.Audio.playSfx("tap"); this.active = "molar"; this.molar.init(); }
      else if (py >= 142 && py <= 196) { REX.Audio.playSfx("tap"); this.active = "bj"; this.bj.init(); }
      else if (py >= 206 && py <= 260) { REX.Audio.playSfx("tap"); this.active = "tensec"; this.tensec.init(); }
    },
  };

  // =========================================================
  // 2. INTERFAZ GENERAL, FICHAS, EVOLUCIÓN, AJUSTES Y LOOP
  // =========================================================
  let frame = 0;

  REX.UI = {
    screen: "loading", // loading | start | game
    loadPct: 0,
    tab: "patio", // patio | cryo | gatcha | games
    overlay: null, // null | 'shop' | 'sheet' | 'evo' | 'reward' | 'settings'
    sheetCreature: null,
    evoData: null,
    rewardData: null,
    toastMsg: "",
    toastTimer: 0,
    resetConfirm: false,

    toast(msg) { this.toastMsg = msg; this.toastTimer = 110; },
    openShop() { this.overlay = "shop"; },
    openSheet(cr) { this.sheetCreature = cr; this.overlay = "sheet"; },
    closeOverlay() { this.overlay = null; this.resetConfirm = false; },

    giveReward(xp, met, frag, title) {
      const c = REX.getActive(state);
      state.meteoritos += met;
      state.fragmentos += frag;
      const res = REX.grantXp(c, xp);
      REX.markDiscovered(state, c);
      REX.saveState(state);

      if (res.evolved) {
        this.evoData = { cr: c, from: res.fromStage, to: res.toStage, timer: 0 };
        this.overlay = "evo";
        REX.Audio.playSfx("evolve");
        REX.Audio.playRoar(c.speciesId, res.toStage, "evolve");
      } else {
        this.rewardData = { title, xp, met, frag };
        this.overlay = "reward";
        REX.Audio.playSfx(met > 0 ? "win" : "lose");
      }
    },

    drawHud(ctx) {
      ctx.fillStyle = "#09081a"; ctx.fillRect(0, 0, W, 34);
      ctx.fillStyle = "#2b2f5c"; ctx.fillRect(0, 33, W, 1);

      REX.Art.drawBox(ctx, 4, 5, 68, 22, "#121530", "#ffd43b");
      REX.Art.drawMeteorIcon(ctx, 8, 12);
      REX.Art.drawText(ctx, `${state.meteoritos}`, 22, 20, "#ffd43b", 8);

      REX.Art.drawBox(ctx, 76, 5, 68, 22, "#121530", "#9775fa");
      REX.Art.drawFragIcon(ctx, 80, 12);
      REX.Art.drawText(ctx, `${state.fragmentos}`, 94, 20, "#d0bfff", 8);

      REX.Art.drawBox(ctx, 148, 5, 28, 22, "#1b2042", "#748ffc");
      REX.Art.drawText(ctx, "CFG", 162, 19, "#fff", 6.5, "center");
    },

    drawNav(ctx) {
      ctx.fillStyle = "#09081a"; ctx.fillRect(0, 286, W, 34);
      ctx.fillStyle = "#2b2f5c"; ctx.fillRect(0, 286, W, 1);
      const tabs = [
        { id: "patio", lbl: "PATIO", c: "#51cf66" },
        { id: "cryo", lbl: "CRIO", c: "#38f2ff" },
        { id: "gatcha", lbl: "GATCHA", c: "#b197fc" },
        { id: "games", lbl: "JUEGOS", c: "#ffd43b" },
      ];
      tabs.forEach((t, i) => {
        const x = 4 + i * 44, act = this.tab === t.id && !this.overlay;
        REX.Art.drawBox(ctx, x, 290, 41, 26, act ? "#1c254a" : "#0e1024", act ? t.c : "#343a40");
        REX.Art.drawText(ctx, t.lbl, x + 20.5, 306, act ? t.c : "#adb5bd", 6.5, "center");
      });
    },

    drawOverlay(ctx) {
      if (this.overlay === "shop") { REX.Shop.draw(ctx, state); return; }

      if (this.overlay === "sheet" && this.sheetCreature) {
        const cr = this.sheetCreature, sp = REX.SPECIES_MAP[cr.speciesId], rI = REX.RARITIES[cr.rarity];
        const isAct = cr.uid === state.activeUid;
        REX.Art.drawBox(ctx, 8, 38, 164, 242, "#0b0e24", rI.color);
        REX.Art.drawText(ctx, REX.getStageName(cr).toUpperCase(), W / 2, 54, "#fff", 9, "center");
        REX.Art.drawBox(ctx, 144, 42, 24, 16, "#3b0a1e", "#ff6b6b");
        REX.Art.drawText(ctx, "X", 156, 53, "#fff", 8, "center");
        REX.Art.drawRarityBadge(ctx, cr.rarity, 56, 60, 68);
        REX.Art.drawCreature(ctx, sp.id, cr.stage, W / 2, 108, 2, { anim: "idle", frame });

        const need = REX.xpNeeded(cr.level);
        REX.Art.drawText(ctx, `Nivel ${cr.level} • XP ${cr.xp}/${need}`, W / 2, 150, "#a5d8ff", 7, "center");
        ctx.fillStyle = "#2b2d42"; ctx.fillRect(24, 156, 132, 5);
        ctx.fillStyle = "#38f2ff"; ctx.fillRect(24, 156, Math.min(132, Math.round((cr.xp / need) * 132)), 5);

        REX.Art.drawText(ctx, `Etapa: ${["Bebé", "Adolescente", "Adulto"][cr.stage]}`, W / 2, 173, "#ffe066", 6.5, "center");
        REX.Art.drawText(ctx, sp.personality, W / 2, 185, "#b2f2bb", 6, "center");
        REX.Art.drawText(ctx, sp.desc.slice(0, 34), W / 2, 198, "#ced4da", 5.5, "center");
        REX.Art.drawText(ctx, sp.desc.slice(34, 68), W / 2, 208, "#ced4da", 5.5, "center");

        REX.Art.drawBox(ctx, 18, 222, 66, 26, "#2b1654", "#b197fc");
        REX.Art.drawText(ctx, "RUGIR", 51, 238, "#fff", 7, "center");
        if (!isAct) {
          REX.Art.drawBox(ctx, 90, 222, 74, 26, "#1b4332", "#51cf66");
          REX.Art.drawText(ctx, "ACTIVAR", 127, 238, "#fff", 7, "center");
        } else {
          REX.Art.drawBox(ctx, 90, 222, 74, 26, "#162038", "#51cf66");
          REX.Art.drawText(ctx, "ACTIVO", 127, 238, "#51cf66", 7, "center");
        }
      } else if (this.overlay === "evo" && this.evoData) {
        this.evoData.timer++;
        const e = this.evoData, sp = REX.SPECIES_MAP[e.cr.speciesId], rI = REX.RARITIES[e.cr.rarity];
        ctx.fillStyle = "rgba(6,4,20,0.96)"; ctx.fillRect(0, 34, W, 252);
        for (let i = 0; i < 16; i++) {
          const a = frame * 0.1 + i * 0.4, rad = 32 + Math.sin(frame * 0.1) * 8;
          ctx.fillStyle = i % 2 === 0 ? "#ffe066" : "#38f2ff";
          ctx.fillRect(Math.round(W / 2 + Math.cos(a) * rad), Math.round(136 + Math.sin(a) * rad), 3, 3);
        }
        REX.Art.drawText(ctx, "EVOLUCION COMPLETA!", W / 2, 58, "#ffe066", 9, "center");
        const showNew = e.timer > 36 || e.timer % 8 < 4;
        REX.Art.drawCreature(ctx, sp.id, showNew ? e.to : e.from, W / 2, 136, 3, { anim: "celebrate", frame });
        REX.Art.drawText(ctx, `${sp.stages[e.from]} -> ${sp.stages[e.to]}`, W / 2, 200, rI.glow, 8, "center");
        REX.Art.drawText(ctx, `Rareza ${rI.label} conservada`, W / 2, 214, "#a5d8ff", 6.5, "center");
        REX.Art.drawBox(ctx, 42, 232, 96, 28, "#1b4332", "#51cf66");
        REX.Art.drawText(ctx, "CONTINUAR", W / 2, 249, "#fff", 8, "center");
      } else if (this.overlay === "reward" && this.rewardData) {
        const r = this.rewardData;
        REX.Art.drawBox(ctx, 20, 92, 140, 128, "#0e1029", "#ffd43b");
        REX.Art.drawText(ctx, r.title, W / 2, 112, "#ffe066", 8, "center");
        REX.Art.drawText(ctx, `+${r.met} Meteoritos`, W / 2, 136, "#ffd43b", 8, "center");
        REX.Art.drawText(ctx, `+${r.frag} Fragmentos`, W / 2, 152, "#d0bfff", 8, "center");
        REX.Art.drawText(ctx, `+${r.xp} XP para DinoCreek`, W / 2, 168, "#69db7c", 7, "center");
        REX.Art.drawBox(ctx, 46, 184, 88, 24, "#1b4332", "#51cf66");
        REX.Art.drawText(ctx, "ACEPTAR", W / 2, 199, "#fff", 7.5, "center");
      } else if (this.overlay === "settings") {
        REX.Art.drawBox(ctx, 10, 44, 160, 232, "#0b0e24", "#748ffc");
        REX.Art.drawText(ctx, "CONFIGURACION", W / 2, 60, "#fff", 8.5, "center");
        REX.Art.drawBox(ctx, 142, 48, 22, 16, "#3b0a1e", "#ff6b6b");
        REX.Art.drawText(ctx, "X", 153, 59, "#fff", 8, "center");

        REX.Art.drawBox(ctx, 20, 74, 140, 28, "#161b3d", "#38f2ff");
        REX.Art.drawText(ctx, `SONIDOS / RUGIDOS: ${Math.round(state.settings.sfxVol * 100)}%`, W / 2, 91, "#fff", 6.5, "center");

        REX.Art.drawBox(ctx, 20, 110, 140, 28, "#161b3d", "#b197fc");
        REX.Art.drawText(ctx, `MUSICA: ${Math.round(state.settings.musicVol * 100)}%`, W / 2, 127, "#fff", 6.5, "center");

        REX.Art.drawBox(ctx, 20, 146, 140, 28, "#161b3d", "#51cf66");
        REX.Art.drawText(ctx, `ESTACIONES: ${state.settings.hemisphere.toUpperCase()}`, W / 2, 163, "#fff", 6.5, "center");

        REX.Art.drawText(ctx, "20 especies • Guardado local offline", W / 2, 194, "#a5d8ff", 5.5, "center");
        REX.Art.drawText(ctx, "Inicial: " + REX.SPECIES_MAP[state.starterSpeciesId].stages[0], W / 2, 206, "#b2f2bb", 6, "center");

        REX.Art.drawBox(ctx, 28, 226, 124, 28, this.resetConfirm ? "#a61e4d" : "#2b0f1c", "#ff6b6b");
        REX.Art.drawText(ctx, this.resetConfirm ? "TOCA DE NUEVO PARA BORRAR" : "REINICIAR PARTIDA", W / 2, 243, "#fff", 6, "center");
      }
    },

    onOverlayDown(px, py) {
      if (this.overlay === "shop") { REX.Shop.onPointerDown(px, py, state); return; }
      if (this.overlay === "sheet" && this.sheetCreature) {
        if (px >= 140 && py >= 40 && py <= 62) { REX.Audio.playSfx("tap"); this.closeOverlay(); return; }
        if (py >= 220 && py <= 250) {
          if (px <= 86) {
            REX.Audio.playRoar(this.sheetCreature.speciesId, this.sheetCreature.stage, "excited");
          } else if (this.sheetCreature.uid !== state.activeUid) {
            state.activeUid = this.sheetCreature.uid;
            REX.saveState(state);
            REX.Audio.playSfx("cryo");
            REX.Audio.playRoar(this.sheetCreature.speciesId, this.sheetCreature.stage, "happy");
            this.toast(`${REX.getStageName(this.sheetCreature)} ahora vive en tu Patio!`);
            this.closeOverlay();
            this.tab = "patio";
          }
        }
      } else if (this.overlay === "evo" && py >= 230 && py <= 262) {
        REX.Audio.playSfx("tap"); this.closeOverlay();
      } else if (this.overlay === "reward" && py >= 182 && py <= 212) {
        REX.Audio.playSfx("tap"); this.closeOverlay();
      } else if (this.overlay === "settings") {
        if (px >= 138 && py >= 46 && py <= 68) { REX.Audio.playSfx("tap"); this.closeOverlay(); return; }
        if (py >= 74 && py <= 102) {
          state.settings.sfxVol = state.settings.sfxVol > 0.6 ? 0 : state.settings.sfxVol === 0 ? 0.5 : 0.85;
          REX.Audio.setVolumes(state.settings.sfxVol, state.settings.musicVol); REX.Audio.playSfx("tap"); REX.saveState(state);
        } else if (py >= 110 && py <= 138) {
          state.settings.musicVol = state.settings.musicVol > 0.3 ? 0 : state.settings.musicVol === 0 ? 0.25 : 0.5;
          REX.Audio.setVolumes(state.settings.sfxVol, state.settings.musicVol); REX.Audio.playSfx("tap"); REX.saveState(state);
        } else if (py >= 146 && py <= 174) {
          const order = ["auto", "north", "south"];
          state.settings.hemisphere = order[(order.indexOf(state.settings.hemisphere) + 1) % 3];
          REX.Audio.playSfx("tap"); REX.saveState(state);
        } else if (py >= 226 && py <= 254) {
          if (!this.resetConfirm) { this.resetConfirm = true; REX.Audio.playSfx("tap"); }
          else {
            const fresh = REX.createNewState();
            Object.assign(state, fresh);
            REX.saveState(state);
            this.closeOverlay();
            this.tab = "patio";
            this.toast("Nueva partida iniciada!");
          }
        }
      }
    },
  };

  function toCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      px: ((ev.clientX - rect.left) / rect.width) * W,
      py: ((ev.clientY - rect.top) / rect.height) * H,
    };
  }

  canvas.addEventListener("pointerdown", (ev) => {
    REX.Audio.unlock();
    const { px, py } = toCoords(ev);
    if (REX.UI.screen === "start") {
      if (py >= 222 && py <= 264) {
        REX.Audio.playSfx("tap");
        REX.UI.screen = "game";
        const c = REX.getActive(state);
        REX.Audio.playRoar(c.speciesId, c.stage, "happy");
      }
      return;
    }
    if (REX.UI.screen !== "game") return;
    if (py <= 34 && px >= 146) { REX.Audio.playSfx("tap"); REX.UI.overlay = "settings"; return; }
    if (REX.UI.overlay) { REX.UI.onOverlayDown(px, py); return; }
    if (py >= 286) {
      REX.Audio.playSfx("tap");
      const idx = Math.min(3, Math.floor(px / 45));
      REX.UI.tab = ["patio", "cryo", "gatcha", "games"][idx];
      if (REX.UI.tab !== "games") REX.Games.active = null;
      return;
    }
    if (REX.UI.tab === "patio") REX.Patio.onPointerDown(px, py, state);
    else if (REX.UI.tab === "cryo") REX.Cryo.onPointerDown(px, py, state);
    else if (REX.UI.tab === "gatcha") REX.Gatcha.onPointerDown(px, py, state);
    else if (REX.UI.tab === "games") REX.Games.onPointerDown(px, py);
  });

  canvas.addEventListener("pointermove", (ev) => {
    if (REX.UI.screen === "game" && !REX.UI.overlay && REX.UI.tab === "patio") {
      const { px, py } = toCoords(ev);
      REX.Patio.onPointerMove(px, py, state);
    }
  });
  canvas.addEventListener("pointerup", () => REX.Patio.onPointerUp());

  function loop() {
    frame++;
    ctx.fillStyle = "#060510"; ctx.fillRect(0, 0, W, H);

    if (REX.UI.screen === "loading") {
      REX.UI.loadPct = Math.min(100, REX.UI.loadPct + 4);
      REX.Art.drawText(ctx, "REXLIFEWORLD", W / 2, 130, "#38f2ff", 12, "center");
      REX.Art.drawText(ctx, "CARGANDO DINOCREEKS...", W / 2, 150, "#b197fc", 6.5, "center");
      REX.Art.drawBox(ctx, 30, 162, 120, 12, "#0d0f24", "#38f2ff");
      ctx.fillStyle = "#51cf66"; ctx.fillRect(32, 164, Math.round((REX.UI.loadPct / 100) * 116), 8);
      if (REX.UI.loadPct >= 100) REX.UI.screen = "start";
    } else if (REX.UI.screen === "start") {
      for (let i = 0; i < 36; i++) {
        ctx.fillStyle = i % 3 === 0 ? "#8cf4ff" : "#fff";
        ctx.fillRect((i * 37) % W, (i * 61 + frame * 0.2) % H, 1, 1);
      }
      REX.Art.drawText(ctx, "REXLIFEWORLD", W / 2, 44, "#38f2ff", 14, "center");
      REX.Art.drawText(ctx, "MASCOTAS PREHISTORICAS", W / 2, 58, "#b197fc", 6.5, "center");
      REX.Art.drawMechaRex(ctx, W / 2, 114, 5, frame);
      REX.Art.drawBox(ctx, 14, 168, 152, 34, "#10142e", "#38f2ff");
      REX.Art.drawText(ctx, "LOGO OFICIAL: MECHA REX", W / 2, 182, "#8cf4ff", 6.5, "center");
      REX.Art.drawText(ctx, "PROXIMA ACTUALIZACION LEGENDARIA", W / 2, 194, "#ffe066", 5.5, "center");

      REX.Art.drawBox(ctx, 28, 224, 124, 34, "#1b4332", "#51cf66");
      REX.Art.drawText(ctx, "JUGAR AHORA", W / 2, 245, "#fff", 9.5, "center");
      REX.Art.drawText(ctx, `Compañero: ${REX.getStageName(REX.getActive(state))}`, W / 2, 276, "#b2f2bb", 6.5, "center");
    } else {
      REX.Env.update(state);
      if (REX.UI.tab === "patio") { REX.Patio.update(state); REX.Patio.draw(ctx, state, frame); }
      else if (REX.UI.tab === "cryo") REX.Cryo.draw(ctx, state, frame);
      else if (REX.UI.tab === "gatcha") { REX.Gatcha.update(); REX.Gatcha.draw(ctx, state, frame); }
      else if (REX.UI.tab === "games") {
        if (REX.Games.active) {
          ctx.fillStyle = "#08071a"; ctx.fillRect(0, 34, W, 252);
          REX.Games[REX.Games.active].draw(ctx, frame);
        } else REX.Games.drawMenu(ctx);
      }
      if (REX.UI.overlay) REX.UI.drawOverlay(ctx);
      REX.UI.drawHud(ctx);
      REX.UI.drawNav(ctx);
    }

    if (REX.UI.toastTimer > 0) {
      REX.UI.toastTimer--;
      REX.Art.drawBox(ctx, 12, 254, 156, 20, "rgba(10,12,28,0.95)", "#ffe066");
      REX.Art.drawText(ctx, REX.UI.toastMsg, W / 2, 267, "#fff", 6.5, "center");
    }

    requestAnimationFrame(loop);
  }

  loop();
})(window.REX);
