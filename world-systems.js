window.REX = window.REX || {};

(function (REX) {
  const W = 180;
  const H = 320;

  // =========================================================
  // 1. AMBIENTE: DÍA/NOCHE, 4 ESTACIONES Y 5 CLIMAS
  // =========================================================
  const WEATHERS = ["soleado", "nublado", "lluvioso", "tormenta", "nieve"];

  REX.Env = {
    weather: "soleado",
    nextWeatherAt: Date.now() + 55000,
    lightning: 0,
    particles: [],
    fireflies: Array.from({ length: 14 }, (_, i) => ({
      x: (i * 29 + 11) % W,
      y: 95 + ((i * 19) % 130),
      phase: i * 0.9,
    })),

    getSeason(hemisphere) {
      const now = new Date();
      const m = now.getMonth() + 1; // 1..12
      let south = false;
      if (hemisphere === "south") south = true;
      else if (hemisphere === "auto") {
        // Heurística simple por zona horaria/idioma; configurable en Ajustes
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
        if (/Buenos_Aires|Santiago|Montevideo|Sao_Paulo|Lima|Sydney|Auckland|Johannesburg/i.test(tz)) {
          south = true;
        }
      }
      let season = "primavera";
      if (m >= 3 && m <= 5) season = south ? "otono" : "primavera";
      else if (m >= 6 && m <= 8) season = south ? "invierno" : "verano";
      else if (m >= 9 && m <= 11) season = south ? "primavera" : "otono";
      else season = south ? "verano" : "invierno";
      return season;
    },

    getTimeOfDay() {
      const h = new Date().getHours();
      const isNight = h < 6 || h >= 19;
      const isDusk = h === 6 || h === 18;
      return { hour: h, isNight, isDusk };
    },

    update(state, frame) {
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
        this.nextWeatherAt = now + 45000 + Math.random() * 45000;
      }

      if (this.weather === "tormenta" && Math.random() < 0.008) {
        this.lightning = 8;
      }
      if (this.lightning > 0) this.lightning--;

      // Partículas climáticas optimizadas (máx 34)
      const wantCount =
        this.weather === "lluvioso"
          ? 24
          : this.weather === "tormenta"
          ? 34
          : this.weather === "nieve"
          ? 22
          : season === "primavera" || season === "otono"
          ? 8
          : 0;

      while (this.particles.length < wantCount) {
        this.particles.push({
          x: Math.random() * W,
          y: 34 + Math.random() * 200,
          vy: this.weather === "nieve" ? 0.45 : this.weather === "lluvioso" || this.weather === "tormenta" ? 3.2 : 0.35,
          vx: this.weather === "tormenta" ? -0.9 : this.weather === "nieve" ? (Math.random() - 0.5) * 0.4 : 0.25,
        });
      }
      if (this.particles.length > wantCount) this.particles.length = wantCount;

      for (const pt of this.particles) {
        pt.x += pt.vx;
        pt.y += pt.vy;
        if (pt.y > 250) {
          pt.y = 34;
          pt.x = Math.random() * W;
        }
        if (pt.x < 0) pt.x = W - 1;
        if (pt.x >= W) pt.x = 0;
      }
    },

    getPalettes(state) {
      const season = this.getSeason(state.settings ? state.settings.hemisphere : "auto");
      const tod = this.getTimeOfDay();

      let skyTop = "#1c7ed6";
      let skyBot = "#74c0fc";
      if (tod.isNight) {
        skyTop = "#050614";
        skyBot = "#131738";
      } else if (tod.isDusk) {
        skyTop = "#3b1c52";
        skyBot = "#e8590c";
      } else if (this.weather === "nublado" || this.weather === "lluvioso" || this.weather === "tormenta") {
        skyTop = "#343a40";
        skyBot = "#6c757d";
      }

      const seasons = {
        primavera: { grass: "#40c057", grassDark: "#2b8a3e", soil: "#5c4033", leaf: "#69db7c", flower: "#f783ac" },
        verano: { grass: "#2f9e44", grassDark: "#1b5e20", soil: "#6d4c3d", leaf: "#37b24d", flower: "#ffd43b" },
        otono: { grass: "#cc8b33", grassDark: "#9c5e16", soil: "#543828", leaf: "#e8590c", flower: "#ff922b" },
        invierno: { grass: "#a5d8ff", grassDark: "#74c0fc", soil: "#495057", leaf: "#d0ebff", flower: "#ffffff" },
      };

      return { season, tod, skyTop, skyBot, nat: seasons[season] };
    },
  };

  // =========================================================
  // 2. APARTADO 1: PATIO NATURAL INTERACTIVO
  // =========================================================
  REX.Patio = {
    x: 88,
    y: 194,
    tx: 88,
    ty: 194,
    flipX: false,
    anim: "idle",
    stateTimer: 90,
    treeShake: 0,
    lakeRipple: 0,
    hearts: [],
    foodFx: null, // { itemId, x, y, timer }
    moodTimer: 360,
    dragPetting: false,
    lastPetSound: 0,
    showFoodTray: false,

    interactAreas: {
      treeL: { x: 4, y: 86, w: 34, h: 66 },
      treeR: { x: 142, y: 82, w: 34, h: 66 },
      lake: { x: 112, y: 206, w: 62, h: 36 },
      petBtn: { x: 6, y: 256, w: 50, h: 24 },
      feedBtn: { x: 64, y: 256, w: 52, h: 24 },
      shopBtn: { x: 124, y: 256, w: 50, h: 24 },
      sheetBtn: { x: 4, y: 38, w: 94, h: 24 },
    },

    update(state, frame) {
      const c = REX.getActive(state);
      const sp = REX.SPECIES_MAP[c.speciesId];
      const tod = REX.Env.getTimeOfDay();

      if (this.treeShake > 0) this.treeShake--;
      if (this.lakeRipple > 0) this.lakeRipple--;

      // Corazones flotantes de caricias
      for (let i = this.hearts.length - 1; i >= 0; i--) {
        this.hearts[i].y -= 0.45;
        this.hearts[i].life--;
        if (this.hearts[i].life <= 0) this.hearts.splice(i, 1);
      }

      // Animación de comer
      if (this.foodFx) {
        this.foodFx.timer--;
        this.anim = "eat";
        if (this.foodFx.timer <= 0) this.foodFx = null;
      }

      // Cambio natural de estados de ánimo (Feliz, Triste, Hambriento, Enojado, Emocionado)
      this.moodTimer--;
      if (this.moodTimer <= 0) {
        this.moodTimer = 320 + Math.floor(Math.random() * 260);
        if (c.hp < 45) {
          c.mood = "hambriento";
        } else {
          const moods =
            sp.id === "velocicreek" || sp.id === "parascreek"
              ? ["feliz", "emocionado", "emocionado", "hambriento"]
              : sp.id === "ankycreek" || sp.id === "cryorex"
              ? ["feliz", "triste", "enojado", "feliz"]
              : ["feliz", "emocionado", "triste", "hambriento", "enojado"];
          c.mood = moods[Math.floor(Math.random() * moods.length)];
        }
        // Pequeña pérdida natural de energía con el tiempo
        c.hp = Math.max(15, c.hp - 2);
        REX.saveState(state);
      }

      // Velocidad base + multiplicador x2 de D-Cola
      const dColaActive = state.dColaUntil && Date.now() < state.dColaUntil;
      const speedMult = dColaActive ? 2 : 1;

      if (!this.foodFx) {
        const dx = this.tx - this.x;
        const dy = this.ty - this.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 2) {
          this.flipX = dx < 0;
          const baseSpd = (c.mood === "emocionado" || dColaActive ? 1.15 : 0.65) * speedMult;
          this.x += (dx / dist) * baseSpd;
          this.y += (dy / dist) * baseSpd;
          this.anim = dColaActive || c.mood === "emocionado" ? "run" : "walk";
        } else {
          this.stateTimer--;
          if (this.stateTimer <= 0) {
            // Elegir nueva acción autónoma viva
            const roll = Math.random();
            if (REX.Env.weather === "tormenta" || REX.Env.weather === "lluvioso") {
              this.anim = roll < 0.45 ? "weather" : "idle";
              this.stateTimer = 85;
            } else if (tod.isNight && roll < 0.55) {
              this.anim = "sleep";
              this.stateTimer = 140;
            } else if (c.mood === "triste" && roll < 0.5) {
              this.anim = "sad";
              this.stateTimer = 95;
            } else if (roll < 0.52) {
              this.tx = 28 + Math.random() * 116;
              this.ty = 152 + Math.random() * 84;
              this.stateTimer = 80;
            } else if (roll < 0.68) {
              // Acercarse al mini lago a beber
              this.tx = 112;
              this.ty = 204;
              this.stateTimer = 100;
            } else if (roll < 0.84) {
              this.anim = c.mood === "emocionado" ? "celebrate" : "idle";
              this.stateTimer = 70;
            } else {
              this.anim = "sleep";
              this.stateTimer = 100;
            }
          } else if (this.anim === "walk" || this.anim === "run") {
            this.anim = c.mood === "triste" ? "sad" : "idle";
          }
        }
      }
    },

    draw(ctx, state, frame) {
      const c = REX.getActive(state);
      const sp = REX.SPECIES_MAP[c.speciesId];
      const pal = REX.Env.getPalettes(state);
      const nat = pal.nat;

      // 1. Cielo dinámico
      ctx.fillStyle = pal.skyTop;
      ctx.fillRect(0, 34, W, 52);
      ctx.fillStyle = pal.skyBot;
      ctx.fillRect(0, 86, W, 44);

      if (pal.tod.isNight) {
        // Luna y estrellas
        ctx.fillStyle = "#fff9db";
        ctx.fillRect(142, 46, 12, 12);
        ctx.fillStyle = pal.skyTop;
        ctx.fillRect(148, 46, 6, 8);
        for (let i = 0; i < 18; i++) {
          ctx.fillStyle = (frame + i * 7) % 40 < 20 ? "#ffffff" : "#748ffc";
          ctx.fillRect((i * 41 + 9) % W, 38 + ((i * 17) % 46), 1, 1);
        }
      } else if (REX.Env.weather === "soleado") {
        // Sol cálido
        ctx.fillStyle = "#ffe066";
        ctx.fillRect(144, 44, 14, 14);
        ctx.fillStyle = "#fff9db";
        ctx.fillRect(147, 47, 8, 8);
      } else {
        // Nubes pixeladas
        ctx.fillStyle = REX.Env.weather === "tormenta" ? "#495057" : "#dee2e6";
        ctx.fillRect(22, 48, 36, 10);
        ctx.fillRect(30, 43, 20, 6);
        ctx.fillRect(110, 54, 44, 10);
        ctx.fillRect(120, 49, 24, 6);
      }

      // Colinas lejanas
      ctx.fillStyle = pal.tod.isNight ? "#1b263b" : nat.grassDark;
      ctx.fillRect(0, 114, W, 18);
      ctx.fillRect(12, 106, 54, 10);
      ctx.fillRect(96, 108, 68, 10);

      // 2. Suelo, pasto y detalles naturales
      ctx.fillStyle = nat.grass;
      ctx.fillRect(0, 130, W, 156);
      // Sendero / tierra natural
      ctx.fillStyle = nat.soil;
      ctx.fillRect(38, 178, 72, 48);
      ctx.fillRect(48, 172, 52, 60);

      // Matas de pasto y flores estacionales
      for (let i = 0; i < 14; i++) {
        const gx = (i * 37 + 12) % 168;
        const gy = 142 + ((i * 23) % 100);
        ctx.fillStyle = nat.grassDark;
        ctx.fillRect(gx, gy, 3, 2);
        if (i % 3 === 0) {
          ctx.fillStyle = nat.flower;
          ctx.fillRect(gx + 4, gy - 2, 2, 2);
          ctx.fillStyle = "#fff3bf";
          ctx.fillRect(gx + 4, gy - 1, 1, 1);
        }
      }

      // Rocas
      ctx.fillStyle = "#6c757d";
      ctx.fillRect(14, 214, 16, 10);
      ctx.fillStyle = "#adb5bd";
      ctx.fillRect(16, 215, 10, 4);
      ctx.fillStyle = "#6c757d";
      ctx.fillRect(88, 144, 12, 8);

      // 3. Mini Lago interactivo
      const lx = 112;
      const ly = 208;
      ctx.fillStyle = nat.soil;
      ctx.fillRect(lx - 2, ly - 2, 60, 34);
      ctx.fillStyle = pal.season === "invierno" ? "#a5f3fc" : pal.tod.isNight ? "#1864ab" : "#228be6";
      ctx.fillRect(lx, ly, 56, 30);
      ctx.fillStyle = "#74c0fc";
      const waveOff = Math.floor(frame / 16) % 2;
      ctx.fillRect(lx + 8 + waveOff * 2, ly + 8, 14, 2);
      ctx.fillRect(lx + 28 - waveOff * 2, ly + 18, 16, 2);
      if (this.lakeRipple > 0) {
        ctx.fillStyle = "#e7f5ff";
        ctx.fillRect(lx + 20, ly + 12, 16, 2);
      }

      // 4. Árboles y arbustos
      const sk = this.treeShake > 0 ? (frame % 4 < 2 ? -1 : 1) : 0;
      const drawTree = (tx, ty) => {
        ctx.fillStyle = "#5c3c28";
        ctx.fillRect(tx + 10, ty + 24, 8, 26);
        ctx.fillStyle = nat.grassDark;
        ctx.fillRect(tx + sk, ty + 6, 28, 22);
        ctx.fillStyle = nat.leaf;
        ctx.fillRect(tx + 3 + sk, ty, 22, 20);
      };
      drawTree(6, 94);
      drawTree(144, 90);

      // Arbusto
      ctx.fillStyle = nat.grassDark;
      ctx.fillRect(54, 134, 22, 12);
      ctx.fillStyle = nat.leaf;
      ctx.fillRect(56, 132, 18, 8);

      // 5. Alimento cayendo / comiendo
      if (this.foodFx) {
        REX.Art.drawShopItemIcon(ctx, this.foodFx.itemId, this.foodFx.x, this.foodFx.y, 2);
      }

      // 6. DinoCreek vivo en el Patio
      const petScale = c.stage === 0 ? 1 : c.stage === 1 ? 1.25 : 1.5; // base sobre grid 32x32
      // Usar escala entera nítida (1 o 2) + diferencia anatómica del grid
      const drawScale = c.stage === 2 ? 2 : c.stage === 1 ? 2 : 1;
      // Para Bebé usamos scale 1.5 redondeado en pixels o grid 2 con sprite bebé chibi: usamos scale 2 para claridad táctil y diferencia anatómica real
      REX.Art.drawCreature(ctx, c.speciesId, c.stage, this.x, this.y, 2, {
        anim: this.anim,
        frame: frame,
        flipX: this.flipX,
        mood: c.mood,
      });

      // Indicador pixel art de estado de ánimo encima del DinoCreek
      REX.Art.drawMoodIcon(ctx, c.mood, this.x, this.y - 36);

      // Zzz al dormir
      if (this.anim === "sleep" && frame % 30 < 20) {
        REX.Art.drawText(ctx, "Z", this.x + 14, this.y - 26 - (frame % 14) * 0.4, "#a5d8ff", 7);
      }

      // Corazones al acariciar
      for (const h of this.hearts) {
        ctx.fillStyle = "#ff4d6d";
        ctx.fillRect(Math.round(h.x), Math.round(h.y), 3, 3);
        ctx.fillRect(Math.round(h.x + 4), Math.round(h.y), 3, 3);
        ctx.fillRect(Math.round(h.x + 1), Math.round(h.y + 3), 5, 2);
      }

      // Luciérnagas nocturnas
      if (pal.tod.isNight) {
        for (const ff of REX.Env.fireflies) {
          const fx = ff.x + Math.sin(frame * 0.04 + ff.phase) * 6;
          const fy = ff.y + Math.cos(frame * 0.05 + ff.phase) * 4;
          ctx.fillStyle = Math.sin(frame * 0.1 + ff.phase) > 0 ? "#ffe066" : "#94d82d";
          ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2);
        }
      }

      // 7. Partículas de clima / estación
      for (const pt of REX.Env.particles) {
        if (REX.Env.weather === "lluvioso" || REX.Env.weather === "tormenta") {
          ctx.fillStyle = "#a5d8ff";
          ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 1, 4);
        } else if (REX.Env.weather === "nieve") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2, 2);
        } else if (pal.season === "primavera") {
          ctx.fillStyle = "#ffdeeb";
          ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2, 2);
        } else if (pal.season === "otono") {
          ctx.fillStyle = "#ff922b";
          ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2, 2);
        }
      }
      if (REX.Env.lightning > 0) {
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.fillRect(0, 34, W, 252);
      }

      // 8. Tarjeta superior de estado del DinoCreek (Nombre, Nivel, Barra de Vida, D-Cola)
      REX.Art.drawBox(ctx, 4, 38, 102, 30, "rgba(10,12,28,0.88)", REX.RARITIES[c.rarity].color);
      REX.Art.drawText(ctx, `${REX.getStageName(c)} Nv.${c.level}`, 9, 48, "#ffffff", 7);
      // Barra de vida (cuidados)
      ctx.fillStyle = "#2b2d42";
      ctx.fillRect(9, 52, 64, 5);
      ctx.fillStyle = c.hp > 50 ? "#51cf66" : c.hp > 25 ? "#fcc419" : "#ff6b6b";
      ctx.fillRect(9, 52, Math.round((c.hp / 100) * 64), 5);
      REX.Art.drawText(ctx, `${Math.round(c.hp)}%`, 77, 57, "#e9ecef", 6);
      REX.Art.drawText(ctx, `${pal.season.toUpperCase()} • ${REX.Env.weather.toUpperCase()}`, 9, 65, "#9fa8da", 5);

      // Indicador temporal D-Cola x2
      if (state.dColaUntil && Date.now() < state.dColaUntil) {
        const rem = Math.ceil((state.dColaUntil - Date.now()) / 1000);
        REX.Art.drawBox(ctx, 110, 38, 66, 16, "#1a0b2e", "#38f2ff");
        REX.Art.drawText(ctx, `D-COLA x2 ${rem}s`, 143, 49, "#38f2ff", 6, "center");
      }

      // 9. Bandeja rápida de alimentación/D-Cola si está abierta
      if (this.showFoodTray) {
        REX.Art.drawBox(ctx, 6, 210, 168, 42, "rgba(10,12,28,0.95)", "#ffd43b");
        REX.SHOP_ITEMS.forEach((it, idx) => {
          const ix = 12 + idx * 41;
          const qty = state.inventory[it.id] || 0;
          REX.Art.drawBox(ctx, ix, 215, 37, 32, qty > 0 ? "#182042" : "#111", qty > 0 ? "#51cf66" : "#495057");
          REX.Art.drawShopItemIcon(ctx, it.id, ix + 13, 218, 2);
          REX.Art.drawText(ctx, `x${qty}`, ix + 18, 243, qty > 0 ? "#ffffff" : "#868e96", 7, "center");
        });
      }

      // 10. Botones de acción limpia del Patio
      REX.Art.drawBox(ctx, 6, 256, 50, 24, "#1b2845", "#74c0fc");
      REX.Art.drawText(ctx, "FICHA", 31, 271, "#ffffff", 7, "center");

      REX.Art.drawBox(ctx, 64, 256, 52, 24, this.showFoodTray ? "#5c3c00" : "#1b4332", "#ffd43b");
      REX.Art.drawText(ctx, "COMER", 90, 271, "#fff3bf", 7, "center");

      REX.Art.drawBox(ctx, 124, 256, 50, 24, "#3b1742", "#f783ac");
      REX.Art.drawText(ctx, "TIENDA", 149, 271, "#ffdeeb", 7, "center");
    },

    hit(px, py, box) {
      return px >= box.x && px <= box.x + box.w && py >= box.y && py <= box.y + box.h;
    },

    onPointerDown(px, py, state) {
      const c = REX.getActive(state);
      // Bandeja de alimentos abierta
      if (this.showFoodTray && py >= 210 && py <= 252) {
        REX.SHOP_ITEMS.forEach((it, idx) => {
          const ix = 12 + idx * 41;
          if (px >= ix && px <= ix + 37) {
            const qty = state.inventory[it.id] || 0;
            if (qty <= 0) {
              REX.UI.toast("Sin existencias. Compra en Tienda.");
              REX.Audio.playSfx("lose");
              return;
            }
            state.inventory[it.id] -= 1;
            if (it.type === "food") {
              c.hp = Math.min(100, c.hp + it.healPct);
              c.mood = "feliz";
              this.foodFx = { itemId: it.id, x: this.x + 12, y: this.y + 4, timer: 45 };
              REX.Audio.playSfx("eat");
              REX.Audio.playRoar(c.speciesId, c.stage, "eat");
              REX.UI.toast(`${REX.getStageName(c)} comió ${it.short}!`);
            } else {
              state.dColaUntil = Date.now() + it.durationSec * 1000;
              c.mood = "emocionado";
              this.anim = "celebrate";
              this.stateTimer = 60;
              REX.Audio.playSfx("drink");
              REX.Audio.playRoar(c.speciesId, c.stage, "excited");
              REX.UI.toast("D-Cola activada: x2 rapidez!");
            }
            this.showFoodTray = false;
            REX.saveState(state);
          }
        });
        return;
      }

      if (this.hit(px, py, this.interactAreas.petBtn)) {
        REX.Audio.playSfx("tap");
        REX.UI.openSheet(c);
        return;
      }
      if (this.hit(px, py, this.interactAreas.feedBtn)) {
        REX.Audio.playSfx("tap");
        this.showFoodTray = !this.showFoodTray;
        return;
      }
      if (this.hit(px, py, this.interactAreas.shopBtn)) {
        REX.Audio.playSfx("tap");
        this.showFoodTray = false;
        REX.UI.openShop();
        return;
      }
      if (this.hit(px, py, this.interactAreas.sheetBtn)) {
        REX.Audio.playSfx("tap");
        REX.UI.openSheet(c);
        return;
      }

      // Tocar sobre el DinoCreek para acariciar / rugir
      if (Math.abs(px - this.x) < 26 && Math.abs(py - this.y) < 28) {
        this.dragPetting = true;
        this.anim = "pet";
        this.stateTimer = 45;
        REX.Audio.playRoar(c.speciesId, c.stage, c.mood === "enojado" ? "angry" : "pet");
        this.hearts.push({ x: this.x - 4, y: this.y - 24, life: 36 });
        return;
      }

      // Interactuar con árboles, mini lago o caminar hacia donde toque el jugador
      if (this.hit(px, py, this.interactAreas.treeL) || this.hit(px, py, this.interactAreas.treeR)) {
        this.treeShake = 20;
        this.tx = px < 90 ? 42 : 132;
        this.ty = 152;
        REX.Audio.playSfx("tap");
      } else if (this.hit(px, py, this.interactAreas.lake)) {
        this.lakeRipple = 30;
        this.tx = 104;
        this.ty = 206;
        REX.Audio.playSfx
