window.REX = window.REX || {};

(function (REX) {
  const W = 180;
  const H = 320;

  // =========================================================
  // 1. AMBIENTE: DÍA/NOCHE, 4 ESTACIONES Y 5 CLIMAS
  // =========================================================
  REX.Env = {
    weather: "soleado",
    nextWeatherAt: Date.now() + 50000,
    lightning: 0,
    particles: [],
    fireflies: Array.from({ length: 12 }, (_, i) => ({
      x: (i * 31 + 11) % W,
      y: 95 + ((i * 19) % 130),
      phase: i * 0.9,
    })),

    getSeason(hemisphere) {
      const m = new Date().getMonth() + 1;
      let south = hemisphere === "south";
      if (hemisphere === "auto") {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
        if (/Buenos_Aires|Santiago|Montevideo|Sao_Paulo|Lima|Sydney|Auckland/i.test(tz)) south = true;
      }
      if (m >= 3 && m <= 5) return south ? "otono" : "primavera";
      if (m >= 6 && m <= 8) return south ? "invierno" : "verano";
      if (m >= 9 && m <= 11) return south ? "primavera" : "otono";
      return south ? "verano" : "invierno";
    },

    getTimeOfDay() {
      const hour = new Date().getHours();
      return { hour, isNight: hour < 6 || hour >= 19, isDusk: hour === 6 || hour === 18 };
    },

    update(state) {
      const season = this.getSeason(state.settings ? state.settings.hemisphere : "auto");
      const now = Date.now();
      if (now >= this.nextWeatherAt) {
        const pool =
          season === "invierno"
            ? ["soleado", "nublado", "nieve", "nieve", "tormenta"]
            : season === "otono"
            ? ["soleado", "nublado", "lluvioso", "tormenta"]
            : ["soleado", "soleado", "nublado", "lluvioso", "tormenta"];
        this.weather = pool[Math.floor(Math.random() * pool.length)];
        this.nextWeatherAt = now + 45000 + Math.random() * 40000;
      }
      if (this.weather === "tormenta" && Math.random() < 0.008) this.lightning = 7;
      if (this.lightning > 0) this.lightning--;

      const want =
        this.weather === "lluvioso" ? 22 : this.weather === "tormenta" ? 30 : this.weather === "nieve" ? 20 : season === "primavera" || season === "otono" ? 8 : 0;
      while (this.particles.length < want) {
        this.particles.push({
          x: Math.random() * W,
          y: 34 + Math.random() * 200,
          vy: this.weather === "nieve" ? 0.45 : this.weather === "lluvioso" || this.weather === "tormenta" ? 3.2 : 0.35,
          vx: this.weather === "tormenta" ? -0.9 : this.weather === "nieve" ? (Math.random() - 0.5) * 0.4 : 0.25,
        });
      }
      if (this.particles.length > want) this.particles.length = want;
      for (const pt of this.particles) {
        pt.x = (pt.x + pt.vx + W) % W;
        pt.y += pt.vy;
        if (pt.y > 250) {
          pt.y = 34;
          pt.x = Math.random() * W;
        }
      }
    },

    getPalettes(state) {
      const season = this.getSeason(state.settings ? state.settings.hemisphere : "auto");
      const tod = this.getTimeOfDay();
      let skyTop = "#1c7ed6", skyBot = "#74c0fc";
      if (tod.isNight) { skyTop = "#050614"; skyBot = "#131738"; }
      else if (tod.isDusk) { skyTop = "#3b1c52"; skyBot = "#e8590c"; }
      else if (this.weather !== "soleado") { skyTop = "#343a40"; skyBot = "#6c757d"; }
      const sMap = {
        primavera: { grass: "#40c057", grassDark: "#2b8a3e", soil: "#5c4033", leaf: "#69db7c", flower: "#f783ac" },
        verano: { grass: "#2f9e44", grassDark: "#1b5e20", soil: "#6d4c3d", leaf: "#37b24d", flower: "#ffd43b" },
        otono: { grass: "#cc8b33", grassDark: "#9c5e16", soil: "#543828", leaf: "#e8590c", flower: "#ff922b" },
        invierno: { grass: "#a5d8ff", grassDark: "#74c0fc", soil: "#495057", leaf: "#d0ebff", flower: "#ffffff" },
      };
      return { season, tod, skyTop, skyBot, nat: sMap[season] };
    },
  };

  // =========================================================
  // 2. APARTADO 1: PATIO NATURAL INTERACTIVO
  // =========================================================
  REX.Patio = {
    x: 88, y: 194, tx: 88, ty: 194,
    flipX: false, anim: "idle", stateTimer: 90,
    treeShake: 0, lakeRipple: 0, hearts: [],
    foodFx: null, moodTimer: 340, dragPetting: false,
    lastPetSound: 0, showFoodTray: false,

    update(state) {
      const c = REX.getActive(state);
      const sp = REX.SPECIES_MAP[c.speciesId];
      const tod = REX.Env.getTimeOfDay();
      if (this.treeShake > 0) this.treeShake--;
      if (this.lakeRipple > 0) this.lakeRipple--;

      for (let i = this.hearts.length - 1; i >= 0; i--) {
        this.hearts[i].y -= 0.45;
        if (--this.hearts[i].life <= 0) this.hearts.splice(i, 1);
      }
      if (this.foodFx) {
        this.anim = "eat";
        if (--this.foodFx.timer <= 0) this.foodFx = null;
      }

      if (--this.moodTimer <= 0) {
        this.moodTimer = 320 + Math.floor(Math.random() * 240);
        if (c.hp < 40) c.mood = "hambriento";
        else {
          const pool = sp.id === "velocicreek" || sp.id === "parascreek"
            ? ["feliz", "emocionado", "emocionado", "hambriento"]
            : ["feliz", "emocionado", "triste", "hambriento", "enojado"];
          c.mood = pool[Math.floor(Math.random() * pool.length)];
        }
        c.hp = Math.max(15, c.hp - 2);
        REX.saveState(state);
      }

      const dColaOn = state.dColaUntil && Date.now() < state.dColaUntil;
      const mult = dColaOn ? 2 : 1;

      if (!this.foodFx) {
        const dx = this.tx - this.x, dy = this.ty - this.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 2) {
          this.flipX = dx < 0;
          const spd = (c.mood === "emocionado" || dColaOn ? 1.1 : 0.65) * mult;
          this.x += (dx / dist) * spd;
          this.y += (dy / dist) * spd;
          this.anim = dColaOn || c.mood === "emocionado" ? "run" : "walk";
        } else {
          if (--this.stateTimer <= 0) {
            const r = Math.random();
            if ((REX.Env.weather === "tormenta" || REX.Env.weather === "lluvioso") && r < 0.45) {
              this.anim = "weather"; this.stateTimer = 85;
            } else if (tod.isNight && r < 0.5) {
              this.anim = "sleep"; this.stateTimer = 140;
            } else if (c.mood === "triste" && r < 0.45) {
              this.anim = "sad"; this.stateTimer = 95;
            } else if (r < 0.55) {
              this.tx = 28 + Math.random() * 114;
              this.ty = 152 + Math.random() * 82;
              this.stateTimer = 80;
            } else if (r < 0.72) {
              this.tx = 108; this.ty = 204; this.stateTimer = 100;
            } else {
              this.anim = c.mood === "emocionado" ? "celebrate" : "idle";
              this.stateTimer = 75;
            }
          } else if (this.anim === "walk" || this.anim === "run") {
            this.anim = c.mood === "triste" ? "sad" : "idle";
          }
        }
      }
    },

    draw(ctx, state, frame) {
      const c = REX.getActive(state);
      const pal = REX.Env.getPalettes(state);
      const nat = pal.nat;

      ctx.fillStyle = pal.skyTop; ctx.fillRect(0, 34, W, 52);
      ctx.fillStyle = pal.skyBot; ctx.fillRect(0, 86, W, 44);

      if (pal.tod.isNight) {
        ctx.fillStyle = "#fff9db"; ctx.fillRect(142, 46, 12, 12);
        ctx.fillStyle = pal.skyTop; ctx.fillRect(148, 46, 6, 8);
        for (let i = 0; i < 16; i++) {
          ctx.fillStyle = (frame + i * 7) % 40 < 20 ? "#fff" : "#748ffc";
          ctx.fillRect((i * 41 + 9) % W, 38 + ((i * 17) % 44), 1, 1);
        }
      } else if (REX.Env.weather === "soleado") {
        ctx.fillStyle = "#ffe066"; ctx.fillRect(144, 44, 14, 14);
        ctx.fillStyle = "#fff9db"; ctx.fillRect(147, 47, 8, 8);
      } else {
        ctx.fillStyle = REX.Env.weather === "tormenta" ? "#495057" : "#dee2e6";
        ctx.fillRect(22, 48, 36, 10); ctx.fillRect(30, 43, 20, 6);
        ctx.fillRect(110, 54, 44, 10); ctx.fillRect(120, 49, 24, 6);
      }

      ctx.fillStyle = pal.tod.isNight ? "#1b263b" : nat.grassDark;
      ctx.fillRect(0, 114, W, 18); ctx.fillRect(12, 106, 54, 10); ctx.fillRect(96, 108, 68, 10);

      ctx.fillStyle = nat.grass; ctx.fillRect(0, 130, W, 156);
      ctx.fillStyle = nat.soil; ctx.fillRect(38, 178, 72, 48); ctx.fillRect(48, 172, 52, 60);

      for (let i = 0; i < 14; i++) {
        const gx = (i * 37 + 12) % 166, gy = 142 + ((i * 23) % 98);
        ctx.fillStyle = nat.grassDark; ctx.fillRect(gx, gy, 3, 2);
        if (i % 3 === 0) {
          ctx.fillStyle = nat.flower; ctx.fillRect(gx + 4, gy - 2, 2, 2);
          ctx.fillStyle = "#fff3bf"; ctx.fillRect(gx + 4, gy - 1, 1, 1);
        }
      }

      // Rocas y Mini Lago
      ctx.fillStyle = "#6c757d"; ctx.fillRect(14, 214, 16, 10); ctx.fillRect(88, 144, 12, 8);
      ctx.fillStyle = "#adb5bd"; ctx.fillRect(16, 215, 10, 4);
      ctx.fillStyle = nat.soil; ctx.fillRect(110, 206, 60, 34);
      ctx.fillStyle = pal.season === "invierno" ? "#a5f3fc" : pal.tod.isNight ? "#1864ab" : "#228be6";
      ctx.fillRect(112, 208, 56, 30);
      const wOff = Math.floor(frame / 16) % 2;
      ctx.fillStyle = "#74c0fc";
      ctx.fillRect(120 + wOff * 2, 216, 14, 2);
      ctx.fillRect(140 - wOff * 2, 226, 16, 2);
      if (this.lakeRipple > 0) { ctx.fillStyle = "#e7f5ff"; ctx.fillRect(132, 220, 16, 2); }

      // Árboles y arbusto
      const sk = this.treeShake > 0 ? (frame % 4 < 2 ? -1 : 1) : 0;
      const drawTree = (tx, ty) => {
        ctx.fillStyle = "#5c3c28"; ctx.fillRect(tx + 10, ty + 24, 8, 26);
        ctx.fillStyle = nat.grassDark; ctx.fillRect(tx + sk, ty + 6, 28, 22);
        ctx.fillStyle = nat.leaf; ctx.fillRect(tx + 3 + sk, ty, 22, 20);
      };
      drawTree(6, 94); drawTree(144, 90);
      ctx.fillStyle = nat.grassDark; ctx.fillRect(54, 134, 22, 12);
      ctx.fillStyle = nat.leaf; ctx.fillRect(56, 132, 18, 8);

      if (this.foodFx) REX.Art.drawShopItemIcon(ctx, this.foodFx.itemId, this.foodFx.x, this.foodFx.y, 2);

      // DinoCreek activo
      REX.Art.drawCreature(ctx, c.speciesId, c.stage, this.x, this.y, 2, {
        anim: this.anim, frame, flipX: this.flipX, mood: c.mood,
      });
      REX.Art.drawMoodIcon(ctx, c.mood, this.x, this.y - 36);

      if (this.anim === "sleep" && frame % 30 < 20) {
        REX.Art.drawText(ctx, "Z", this.x + 14, this.y - 26 - (frame % 14) * 0.4, "#a5d8ff", 7);
      }
      for (const h of this.hearts) {
        ctx.fillStyle = "#ff4d6d";
        ctx.fillRect(Math.round(h.x), Math.round(h.y), 3, 3);
        ctx.fillRect(Math.round(h.x + 4), Math.round(h.y), 3, 3);
        ctx.fillRect(Math.round(h.x + 1), Math.round(h.y + 3), 5, 2);
      }
      if (pal.tod.isNight) {
        for (const ff of REX.Env.fireflies) {
          ctx.fillStyle = Math.sin(frame * 0.1 + ff.phase) > 0 ? "#ffe066" : "#94d82d";
          ctx.fillRect(Math.round(ff.x + Math.sin(frame * 0.04 + ff.phase) * 6), Math.round(ff.y + Math.cos(frame * 0.05 + ff.phase) * 4), 2, 2);
        }
      }
      for (const pt of REX.Env.particles) {
        ctx.fillStyle = REX.Env.weather === "nieve" ? "#fff" : REX.Env.weather === "lluvioso" || REX.Env.weather === "tormenta" ? "#a5d8ff" : pal.season === "primavera" ? "#ffdeeb" : "#ff922b";
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), REX.Env.weather === "lluvioso" || REX.Env.weather === "tormenta" ? 1 : 2, REX.Env.weather === "lluvioso" || REX.Env.weather === "tormenta" ? 4 : 2);
      }
      if (REX.Env.lightning > 0) { ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.fillRect(0, 34, W, 252); }

      // Tarjeta HUD del DinoCreek
      REX.Art.drawBox(ctx, 4, 38, 102, 30, "rgba(10,12,28,0.88)", REX.RARITIES[c.rarity].color);
      REX.Art.drawText(ctx, `${REX.getStageName(c)} Nv.${c.level}`, 9, 48, "#fff", 7);
      ctx.fillStyle = "#2b2d42"; ctx.fillRect(9, 52, 64, 5);
      ctx.fillStyle = c.hp > 50 ? "#51cf66" : c.hp > 25 ? "#fcc419" : "#ff6b6b";
      ctx.fillRect(9, 52, Math.round((c.hp / 100) * 64), 5);
      REX.Art.drawText(ctx, `${Math.round(c.hp)}%`, 77, 57, "#e9ecef", 6);
      REX.Art.drawText(ctx, `${pal.season.toUpperCase()} • ${REX.Env.weather.toUpperCase()}`, 9, 65, "#9fa8da", 5);

      if (state.dColaUntil && Date.now() < state.dColaUntil) {
        const rem = Math.ceil((state.dColaUntil - Date.now()) / 1000);
        REX.Art.drawBox(ctx, 110, 38, 66, 16, "#1a0b2e", "#38f2ff");
        REX.Art.drawText(ctx, `D-COLA x2 ${rem}s`, 143, 49, "#38f2ff", 6, "center");
      }

      if (this.showFoodTray) {
        REX.Art.drawBox(ctx, 6, 210, 168, 42, "rgba(10,12,28,0.95)", "#ffd43b");
        REX.SHOP_ITEMS.forEach((it, idx) => {
          const ix = 12 + idx * 41, qty = state.inventory[it.id] || 0;
          REX.Art.drawBox(ctx, ix, 215, 37, 32, qty > 0 ? "#182042" : "#111", qty > 0 ? "#51cf66" : "#495057");
          REX.Art.drawShopItemIcon(ctx, it.id, ix + 13, 218, 2);
          REX.Art.drawText(ctx, `x${qty}`, ix + 18, 243, qty > 0 ? "#fff" : "#868e96", 7, "center");
        });
      }

      REX.Art.drawBox(ctx, 6, 256, 50, 24, "#1b2845", "#74c0fc");
      REX.Art.drawText(ctx, "FICHA", 31, 271, "#fff", 7, "center");
      REX.Art.drawBox(ctx, 64, 256, 52, 24, this.showFoodTray ? "#5c3c00" : "#1b4332", "#ffd43b");
      REX.Art.drawText(ctx, "COMER", 90, 271, "#fff3bf", 7, "center");
      REX.Art.drawBox(ctx, 124, 256, 50, 24, "#3b1742", "#f783ac");
      REX.Art.drawText(ctx, "TIENDA", 149, 271, "#ffdeeb", 7, "center");
    },

    onPointerDown(px, py, state) {
      const c = REX.getActive(state);
      if (this.showFoodTray && py >= 210 && py <= 252) {
        REX.SHOP_ITEMS.forEach((it, idx) => {
          const ix = 12 + idx * 41;
          if (px >= ix && px <= ix + 37) {
            if ((state.inventory[it.id] || 0) <= 0) {
              REX.UI.toast("Sin existencias. Ve a Tienda."); REX.Audio.playSfx("lose"); return;
            }
            state.inventory[it.id] -= 1;
            if (it.type === "food") {
              c.hp = Math.min(100, c.hp + it.healPct); c.mood = "feliz";
              this.foodFx = { itemId: it.id, x: this.x + 12, y: this.y + 4, timer: 45 };
              REX.Audio.playSfx("eat"); REX.Audio.playRoar(c.speciesId, c.stage, "eat");
              REX.UI.toast(`${REX.getStageName(c)} recuperó vida!`);
            } else {
              state.dColaUntil = Date.now() + it.durationSec * 1000; c.mood = "emocionado";
              this.anim = "celebrate"; this.stateTimer = 60;
              REX.Audio.playSfx("drink"); REX.Audio.playRoar(c.speciesId, c.stage, "excited");
              REX.UI.toast("D-Cola x2 rapidez activada!");
            }
            this.showFoodTray = false; REX.saveState(state);
          }
        });
        return;
      }
      if (py >= 256 && py <= 280) {
        REX.Audio.playSfx("tap");
        if (px <= 58) REX.UI.openSheet(c);
        else if (px <= 118) this.showFoodTray = !this.showFoodTray;
        else { this.showFoodTray = false; REX.UI.openShop(); }
        return;
      }
      if (px <= 98 && py >= 38 && py <= 68) { REX.Audio.playSfx("tap"); REX.UI.openSheet(c); return; }
      if (Math.abs(px - this.x) < 26 && Math.abs(py - this.y) < 28) {
        this.dragPetting = true; this.anim = "pet"; this.stateTimer = 45;
        REX.Audio.playRoar(c.speciesId, c.stage, c.mood === "enojado" ? "angry" : "pet");
        this.hearts.push({ x: this.x - 4, y: this.y - 24, life: 36 }); return;
      }
      if ((px < 38 || px > 142) && py >= 82 && py <= 148) {
        this.treeShake = 20; this.tx = px < 90 ? 42 : 132; this.ty = 152; REX.Audio.playSfx("tap");
      } else if (px >= 110 && py >= 204 && py <= 242) {
        this.lakeRipple = 30; this.tx = 104; this.ty = 206; REX.Audio.playSfx("tap");
      } else if (py >= 140 && py <= 248) {
        this.tx = Math.max(20, Math.min(160, px)); this.ty = Math.max(146, Math.min(240, py));
        this.showFoodTray = false;
      }
    },

    onPointerMove(px, py, state) {
      if (!this.dragPetting) return;
      if (Math.abs(px - this.x) < 34 && Math.abs(py - this.y) < 34) {
        this.anim = "pet"; this.stateTimer = 45;
        const now = Date.now();
        if (now - this.lastPetSound > 340) {
          this.lastPetSound = now;
          const c = REX.getActive(state);
          c.mood = "feliz"; state.stats.pets += 1;
          REX.Audio.playSfx("pet");
          this.hearts.push({ x: this.x + (Math.random() * 18 - 9), y: this.y - 22, life: 40 });
          REX.saveState(state);
        }
      }
    },

    onPointerUp() { this.dragPetting = false; },
  };

  // =========================================================
  // 3. APARTADO 3: GATCHA METEÓRICO (3 TOQUES / 70-20-10)
  // =========================================================
  REX.Gatcha = {
    phase: "idle", taps: 0, timer: 0, pulled: null, particles: [],

    update() {
      if (this.phase === "nova") {
        this.timer--;
        for (const pt of this.particles) { pt.x += pt.vx; pt.y += pt.vy; }
        if (this.timer <= 0) {
          this.phase = "reveal";
          REX.Audio.playRoar(this.pulled.speciesId, 0, "gatcha");
        }
      }
    },

    rollCreature() {
      const r = Math.random();
      const rarity = r < 0.7 ? "normal" : r < 0.9 ? "raro" : "epico";
      const pool = REX.SPECIES.filter((s) => s.rarity === rarity);
      return REX.makeCreature(pool[Math.floor(Math.random() * pool.length)].id);
    },

    drawEgg(ctx, cx, cy, taps, frame) {
      const x = Math.round(cx), y = Math.round(cy);
      if (taps >= 1) {
        ctx.fillStyle = taps === 1 ? "#ffd43b" : "#38f2ff";
        for (let i = 0; i < taps * 6; i++) {
          const ang = frame * 0.08 + i * 1.1, rad = 22 + taps * 4;
          ctx.fillRect(Math.round(x + Math.cos(ang) * rad), Math.round(y + Math.sin(ang) * rad), 2, 2);
        }
      }
      ctx.fillStyle = "#1f164a"; ctx.fillRect(x - 16, y - 22, 32, 44);
      ctx.fillStyle = "#5f3dc4"; ctx.fillRect(x - 14, y - 20, 28, 40);
      ctx.fillStyle = "#9775fa"; ctx.fillRect(x - 10, y - 24, 20, 44);
      ctx.fillStyle = "#38f2ff"; ctx.fillRect(x - 6, y - 10, 6, 8); ctx.fillRect(x + 2, y + 4, 6, 6);
      if (taps >= 1) { ctx.fillStyle = "#ffe066"; ctx.fillRect(x - 4, y - 16, 2, 12); }
      if (taps >= 2) { ctx.fillStyle = "#ffffff"; ctx.fillRect(x - 8, y - 2, 16, 2); ctx.fillRect(x + 2, y - 12, 2, 18); }
    },

    draw(ctx, state, frame) {
      ctx.fillStyle = "#060414"; ctx.fillRect(0, 34, W, 252);
      for (let i = 0; i < 30; i++) {
        ctx.fillStyle = i % 3 === 0 ? "#8cf4ff" : "#b197fc";
        ctx.fillRect((i * 43 + frame * 0.1) % W, 40 + ((i * 29) % 230), 1, 1);
      }

      if (this.phase === "idle") {
        REX.Art.drawText(ctx, "GATCHA METEORICO", W / 2, 54, "#38f2ff", 9, "center");
        REX.Art.drawBox(ctx, 14, 64, 152, 48, "#100d29", "#7048e8");
        REX.Art.drawText(ctx, "PROBABILIDADES REALES", W / 2, 76, "#d0bfff", 6, "center");
        REX.Art.drawText(ctx, "70% NORMAL  •  20% RARO", W / 2, 90, "#b2f2bb", 7, "center");
        REX.Art.drawText(ctx, "10% EPICO", W / 2, 103, "#ffe066", 7, "center");

        this.drawEgg(ctx, W / 2, 164 + Math.sin(frame * 0.08) * 3, 0, frame);
        const can = state.fragmentos >= REX.GATCHA_COST;
        REX.Art.drawBox(ctx, 20, 224, 140, 36, can ? "#2b1654" : "#1e1e28", can ? "#38f2ff" : "#555");
        REX.Art.drawText(ctx, "INVOCAR HUEVO", W / 2, 240, can ? "#fff" : "#888", 8, "center");
        REX.Art.drawText(ctx, `CUESTA ${REX.GATCHA_COST} FRAGMENTOS`, W / 2, 252, "#b197fc", 6, "center");
      } else if (this.phase === "egg") {
        const shake = this.taps > 0 ? Math.sin(frame * 0.8) * (this.taps * 1.6) : 0;
        this.drawEgg(ctx, W / 2 + shake, 150 + Math.sin(frame * 0.08) * 2, this.taps, frame);
        REX.Art.drawText(ctx, `TOCA EL HUEVO (${this.taps}/3)`, W / 2, 226, "#ffe066", 8, "center");
        REX.Art.drawText(ctx, this.taps === 0 ? "1er toque: destellos" : this.taps === 1 ? "2do toque: energia!" : "3er toque: SUPERNOVA!", W / 2, 242, "#8cf4ff", 6, "center");
      } else if (this.phase === "nova") {
        if (this.timer > 24) { ctx.fillStyle = "#fff"; ctx.fillRect(0, 34, W, 252); }
        else {
          for (const pt of this.particles) { ctx.fillStyle = pt.col; ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size); }
          if (this.pulled.rarity === "epico") {
            ctx.strokeStyle = "#ffe066";
            const s = (38 - this.timer) * 3;
            ctx.strokeRect(W / 2 - s, 150 - s, s * 2, s * 2);
          }
        }
      } else if (this.phase === "reveal" && this.pulled) {
        const sp = REX.SPECIES_MAP[this.pulled.speciesId];
        const rI = REX.RARITIES[this.pulled.rarity];
        REX.Art.drawText(ctx, "DINOCREEK OBTENIDO!", W / 2, 52, rI.glow, 8, "center");
        REX.Art.drawRarityBadge(ctx, this.pulled.rarity, 56, 60, 68);
        REX.Art.drawBox(ctx, W / 2 - 30, 82, 60, 60, "#0e0c24", rI.color);
        REX.Art.drawCreature(ctx, sp.id, 0, W / 2, 112, 2, { anim: "celebrate", frame });
        REX.Art.drawText(ctx, sp.stages[0].toUpperCase(), W / 2, 158, "#fff", 9, "center");
        REX.Art.drawText(ctx, `Nivel 1 • ${sp.personality}`, W / 2, 170, "#a5d8ff", 6, "center");
        REX.Art.drawBox(ctx, 10, 178, 160, 38, "#10122b", rI.color);
        REX.Art.drawText(ctx, sp.desc.slice(0, 34), W / 2, 192, "#e9ecef", 5.5, "center");
        REX.Art.drawText(ctx, sp.desc.slice(34, 68), W / 2, 203, "#e9ecef", 5.5, "center");
        REX.Art.drawBox(ctx, 30, 226, 120, 30, "#1b4332", "#51cf66");
        REX.Art.drawText(ctx, "GUARDADO EN CRIOGENIA", W / 2, 244, "#fff", 7, "center");
      }
    },

    onPointerDown(px, py, state) {
      if (this.phase === "idle") {
        if (py >= 220 && py <= 264 && px >= 20 && px <= 160) {
          if (state.fragmentos < REX.GATCHA_COST) {
            REX.Audio.playSfx("lose"); REX.UI.toast("Necesitas 10 Fragmentos!"); return;
          }
          state.fragmentos -= REX.GATCHA_COST;
          state.stats.gatchaPulls += 1;
          this.pulled = this.rollCreature();
          state.creatures.push(this.pulled);
          REX.markDiscovered(state, this.pulled);
          REX.saveState(state);
          this.phase = "egg"; this.taps = 0; REX.Audio.playSfx("tap");
        }
      } else if (this.phase === "egg") {
        this.taps++;
        if (this.taps === 1) REX.Audio.playSfx("egg1");
        else if (this.taps === 2) REX.Audio.playSfx("egg2");
        else if (this.taps >= 3) {
          REX.Audio.playSfx("egg_break");
          this.phase = "nova"; this.timer = 34;
          const cols = this.pulled.rarity === "epico" ? ["#ffe066", "#ff922b", "#38f2ff", "#fff"]
            : this.pulled.rarity === "raro" ? ["#5c7cfa", "#b197fc", "#38f2ff", "#fff"]
            : ["#51cf66", "#ffd43b", "#ffffff"];
          this.particles = Array.from({ length: this.pulled.rarity === "epico" ? 48 : 28 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2, spd = 1.4 + Math.random() * 3.2;
            return { x: W / 2, y: 150, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, col: cols[i % cols.length], size: this.pulled.rarity === "epico" ? 3 : 2 };
          });
        }
      } else if (this.phase === "reveal") {
        REX.Audio.playSfx("tap");
        this.phase = "idle"; this.pulled = null;
      }
    },
  };

  // =========================================================
  // 4. APARTADO 2: COLECCIÓN CRIOGÉNICA Y DINODEX 20/60
  // =========================================================
  REX.Cryo = {
    subTab: "capsules", // capsules | dex
    page: 0,
    dexPage: 0,

    draw(ctx, state, frame) {
      // Laboratorio futurista oscuro
      ctx.fillStyle = "#040814"; ctx.fillRect(0, 34, W, 252);
      ctx.fillStyle = "#0b1a36"; ctx.fillRect(0, 58, W, 2); ctx.fillRect(0, 248, W, 2);

      // Sub-pestañas
      REX.Art.drawBox(ctx, 8, 39, 80, 17, this.subTab === "capsules" ? "#103b66" : "#0a1024", "#38f2ff");
      REX.Art.drawText(ctx, `CAPSULAS (${state.creatures.length})`, 48, 50, "#fff", 6, "center");
      REX.Art.drawBox(ctx, 92, 39, 80, 17, this.subTab === "dex" ? "#103b66" : "#0a1024", "#748ffc");
      const discCount = Object.keys(state.discovered || {}).length;
      REX.Art.drawText(ctx, `DINODEX ${discCount}/60`, 132, 50, "#d0bfff", 6, "center");

      if (this.subTab === "capsules") {
        const perPage = 4;
        const maxPage = Math.max(0, Math.ceil(state.creatures.length / perPage) - 1);
        if (this.page > maxPage) this.page = maxPage;
        const list = state.creatures.slice(this.page * perPage, this.page * perPage + perPage);

        list.forEach((cr, idx) => {
          const col = idx % 2, row = Math.floor(idx / 2);
          const x = 10 + col * 82, y = 64 + row * 90;
          const isAct = cr.uid === state.activeUid;
          const rI = REX.RARITIES[cr.rarity];

          // Cápsula de cristal criogénica
          REX.Art.drawBox(ctx, x, y, 78, 84, "#061529", isAct ? "#51cf66" : "#38f2ff");
          ctx.fillStyle = "#0c2d52"; ctx.fillRect(x + 6, y + 6, 66, 46);
          // Vapor frío animado
          ctx.fillStyle = "rgba(165,243,252,0.35)";
          ctx.fillRect(x + 8 + (frame % 12), y + 46, 18, 3);

          REX.Art.drawCreature(ctx, cr.speciesId, cr.stage, x + 39, y + 30, 1, { anim: "idle", frame, frozen: !isAct });
          REX.Art.drawText(ctx, REX.getStageName(cr), x + 39, y + 62, "#fff", 6.5, "center");
          REX.Art.drawText(ctx, `Nv.${cr.level} • ${rI.label}`, x + 39, y + 71, rI.glow, 5.5, "center");
          REX.Art.drawText(ctx, isAct ? "ACTIVO EN PATIO" : "CONGELADO", x + 39, y + 80, isAct ? "#51cf66" : "#74c0fc", 5, "center");
        });

        REX.Art.drawBox(ctx, 10, 254, 46, 22, "#0b1a36", "#38f2ff");
        REX.Art.drawText(ctx, "< ANT", 33, 268, "#fff", 6, "center");
        REX.Art.drawText(ctx, `PAG ${this.page + 1}/${maxPage + 1}`, W / 2, 268, "#a5d8ff", 7, "center");
        REX.Art.drawBox(ctx, 124, 254, 46, 22, "#0b1a36", "#38f2ff");
        REX.Art.drawText(ctx, "SIG >", 147, 268, "#fff", 6, "center");
      } else {
        // DinoDex de las 20 especies y sus 60 evoluciones (2 especies por página)
        const perPage = 2;
        const maxPage = Math.ceil(REX.SPECIES.length / perPage) - 1;
        const list = REX.SPECIES.slice(this.dexPage * perPage, this.dexPage * perPage + perPage);

        list.forEach((sp, idx) => {
          const y = 64 + idx * 92;
          const rI = REX.RARITIES[sp.rarity];
          REX.Art.drawBox(ctx, 8, y, 164, 86, "#081024", rI.color);
          REX.Art.drawText(ctx, `${sp.id.toUpperCase()} (${rI.label})`, 14, y + 11, rI.glow, 6.5);
          for (let st = 0; st < 3; st++) {
            const cx = 34 + st * 54, cy = y + 42;
            const seen = !!(state.discovered && state.discovered[sp.id + "_" + st]);
            REX.Art.drawBox(ctx, cx - 22, y + 18, 44, 44, "#040814", seen ? "#38f2ff" : "#343a40");
            REX.Art.drawCreature(ctx, sp.id, st, cx, cy, 1, { anim: "idle", frame, alpha: seen ? 1 : 0.16 });
            REX.Art.drawText(ctx, seen ? sp.stages[st] : "???", cx, y + 72, seen ? "#fff" : "#6c757d", 5, "center");
          }
          REX.Art.drawText(ctx, sp.personality, 14, y + 81, "#a5d8ff", 5);
        });

        REX.Art.drawBox(ctx, 10, 254, 46, 22, "#0b1a36", "#748ffc");
        REX.Art.drawText(ctx, "< ANT", 33, 268, "#fff", 6, "center");
        REX.Art.drawText(ctx, `ESPECIES ${this.dexPage * 2 + 1}-${Math.min(20, this.dexPage * 2 + 2)}/20`, W / 2, 268, "#d0bfff", 6, "center");
        REX.Art.drawBox(ctx, 124, 254, 46, 22, "#0b1a36", "#748ffc");
        REX.Art.drawText(ctx, "SIG >", 147, 268, "#fff", 6, "center");
      }
    },

    onPointerDown(px, py, state) {
      if (py >= 38 && py <= 58) {
        REX.Audio.playSfx("tap");
        this.subTab = px < 90 ? "capsules" : "dex";
        return;
      }
      if (py >= 252 && py <= 278) {
        REX.Audio.playSfx("tap");
        if (this.subTab === "capsules") {
          const maxP = Math.max(0, Math.ceil(state.creatures.length / 4) - 1);
          if (px < 65 && this.page > 0) this.page--;
          else if (px > 115 && this.page < maxP) this.page++;
        } else {
          const maxP = Math.ceil(REX.SPECIES.length / 2) - 1;
          if (px < 65 && this.dexPage > 0) this.dexPage--;
          else if (px > 115 && this.dexPage < maxP) this.dexPage++;
        }
        return;
      }
      if (this.subTab === "capsules" && py >= 64 && py <= 246) {
        const col = px < 90 ? 0 : 1, row = py < 154 ? 0 : 1;
        const idx = this.page * 4 + row * 2 + col;
        const cr = state.creatures[idx];
        if (cr) { REX.Audio.playSfx("cryo"); REX.UI.openSheet(cr); }
      }
    },
  };

  // =========================================================
  // 5. TIENDA Y ALIMENTACIÓN
  // =========================================================
  REX.Shop = {
    draw(ctx, state) {
      REX.Art.drawBox(ctx, 6, 38, 168, 242, "#0d091f", "#f783ac");
      REX.Art.drawText(ctx, "TIENDA PREHISTORICA", W / 2, 53, "#ffdeeb", 8, "center");
      REX.Art.drawBox(ctx, 140, 42, 28, 16, "#3b0a1e", "#ff6b6b");
      REX.Art.drawText(ctx, "X", 154, 53, "#fff", 8, "center");

      REX.SHOP_ITEMS.forEach((it, idx) => {
        const y = 64 + idx * 51;
        const can = state.meteoritos >= it.price;
        const qty = state.inventory[it.id] || 0;
        REX.Art.drawBox(ctx, 12, y, 156, 46, "#161233", can ? "#ffd43b" : "#495057");
        REX.Art.drawShopItemIcon(ctx, it.id, 18, y + 12, 2);
        REX.Art.drawText(ctx, it.name, 40, y + 14, "#fff", 6.5);
        REX.Art.drawText(ctx, it.desc, 40, y + 25, "#a5d8ff", 5);
        REX.Art.drawText(ctx, `Tienes: ${qty}`, 40, y + 36, "#b2f2bb", 5.5);

        REX.Art.drawBox(ctx, 128, y + 12, 34, 22, can ? "#1b4332" : "#222", can ? "#51cf66" : "#555");
        REX.Art.drawMeteorIcon(ctx, 132, y + 19);
        REX.Art.drawText(ctx, `${it.price}`, 152, y + 26, can ? "#ffd43b" : "#888", 8, "center");
      });
    },

    onPointerDown(px, py, state) {
      if (px >= 136 && py >= 40 && py <= 60) {
        REX.Audio.playSfx("tap"); REX.UI.closeOverlay(); return;
      }
      REX.SHOP_ITEMS.forEach((it, idx) => {
        const y = 64 + idx * 51;
        if (py >= y && py <= y + 46 && px >= 120) {
          if (state.meteoritos >= it.price) {
            state.meteoritos -= it.price;
            state.inventory[it.id] = (state.inventory[it.id] || 0) + 1;
            REX.Audio.playSfx("buy");
            REX.saveState(state);
            REX.UI.toast(`Compraste ${it.short}!`);
          } else {
            REX.Audio.playSfx("lose");
            REX.UI.toast("Faltan Meteoritos!");
          }
        }
      });
    },
  };
})(window.REX);
