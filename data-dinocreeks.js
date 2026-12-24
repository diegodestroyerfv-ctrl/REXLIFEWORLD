window.REX = window.REX || {};

(function (REX) {
  REX.RARITIES = {
    normal: { label: "Normal", color: "#51cf66", glow: "#b2f2bb", evo: [12, 24] },
    raro: { label: "Raro", color: "#5c7cfa", glow: "#b197fc", evo: [16, 28] },
    epico: { label: "Épico", color: "#ff922b", glow: "#ffe066", evo: [20, 40] },
  };

  REX.GATCHA_COST = 10;
  REX.GATCHA_RATES = { normal: 0.7, raro: 0.2, epico: 0.1 };

  REX.SHOP_ITEMS = [
    {
      id: "oso_pardo",
      name: "Pierna de oso pardo",
      short: "Oso Pardo",
      price: 2,
      type: "food",
      healPct: 25,
      desc: "Recupera 1/4 de la barra de vida.",
      colors: ["#8d5524", "#5c3317", "#e6ccb2"],
    },
    {
      id: "oso_negro",
      name: "Pierna de oso negro",
      short: "Oso Negro",
      price: 3,
      type: "food",
      healPct: 50,
      desc: "Recupera 1/2 de la barra de vida.",
      colors: ["#2b2d42", "#14151f", "#edf2f4"],
    },
    {
      id: "oso_polar",
      name: "Pierna de oso polar",
      short: "Oso Polar",
      price: 4,
      type: "food",
      healPct: 100,
      desc: "Recupera toda la barra de vida.",
      colors: ["#e9ecef", "#adb5bd", "#ffffff"],
    },
    {
      id: "d_cola",
      name: "D-Cola",
      short: "D-Cola",
      price: 1,
      type: "drink",
      durationSec: 60,
      desc: "Activa rapidez x2 en el patio (60s).",
      colors: ["#e03131", "#38f2ff", "#ffd43b"],
    },
  ];

  // 20 especies completas (8 Normales, 10 Raros, 2 Épicos) = 60 diseños evolutivos
  REX.SPECIES = [
    {
      id: "aerudramon",
      rarity: "epico",
      body: "dragon",
      eyes: "regal",
      personality: "Valiente y protector",
      desc: "Dragón dinosaurio azul con tres etapas evolutivas.",
      stages: ["Aerudramon", "Aerudramonix", "Aerudramonex"],
      pal: { main: "#40b9d8", dark: "#176b91", belly: "#fffdf5", accent: "#ffd84d", eye: "#ef6874" },
      roar: { base: 240, end: 130, wave: "sawtooth", mod: 22, dur: 0.46 },
    },
  ];
  REX.SPECIES_MAP = {};
  REX.SPECIES.forEach((sp) => {
    REX.SPECIES_MAP[sp.id] = sp;
  });

  REX.xpNeeded = function (level) {
    return 30 + (level - 1) * 18;
  };

  REX.makeCreature = function (speciesId) {
    const sp = REX.SPECIES_MAP[speciesId] || REX.SPECIES[0];
    return {
      uid: "dc_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7),
      speciesId: sp.id,
      rarity: sp.rarity,
      level: 1,
      xp: 0,
      stage: 0, // 0: Bebé, 1: Adolescente, 2: Adulto
      hp: 100,
      mood: "feliz",
      createdAt: Date.now(),
    };
  };

  REX.getStageName = function (creature) {
    const sp = REX.SPECIES_MAP[creature.speciesId];
    return sp ? sp.stages[creature.stage] : "DinoCreek";
  };

  REX.grantXp = function (creature, amount) {
    const sp = REX.SPECIES_MAP[creature.speciesId];
    const thresholds = REX.RARITIES[creature.rarity].evo; // [evo1, evo2]
    const prevStage = creature.stage;
    const prevLevel = creature.level;
    creature.xp += amount;
    while (creature.xp >= REX.xpNeeded(creature.level)) {
      creature.xp -= REX.xpNeeded(creature.level);
      creature.level += 1;
      if (creature.stage === 0 && creature.level >= thresholds[0]) {
        creature.stage = 1;
      }
      if (creature.stage === 1 && creature.level >= thresholds[1]) {
        creature.stage = 2;
      }
    }
    // La rareza jamás cambia
    creature.rarity = sp.rarity;
    return {
      leveledUp: creature.level > prevLevel,
      evolved: creature.stage > prevStage,
      fromStage: prevStage,
      toStage: creature.stage,
    };
  };

  // Sistema de guardado permanente con respaldo automático
  const SAVE_KEY = "rexlifeworld_save_v1";
  const BACKUP_KEY = "rexlifeworld_save_v1_bak";

  REX.createNewState = function () {
    const normals = REX.SPECIES.filter((s) => s.rarity === "normal");
    const pick = normals[Math.floor(Math.random() * normals.length)];
    const starter = REX.makeCreature(pick.id);
    const discovered = {};
    discovered[starter.speciesId + "_0"] = true;
    return {
      version: 1,
      starterSpeciesId: starter.speciesId,
      creatures: [starter],
      activeUid: starter.uid,
      meteoritos: 8,
      fragmentos: 10,
      inventory: {
        oso_pardo: 1,
        oso_negro: 0,
        oso_polar: 0,
        d_cola: 1,
      },
      dColaUntil: 0,
      discovered: discovered,
      stats: {
        pets: 0,
        gatchaPulls: 0,
        molarBest: 0,
        bjWins: 0,
        tenSecBestMs: null,
      },
      settings: {
        sfxVol: 0.85,
        musicVol: 0.5,
        hemisphere: "auto", // auto | north | south
      },
    };
  };

  REX.loadState = function () {
    for (const k of [SAVE_KEY, BACKUP_KEY]) {
      try {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.creatures) && parsed.creatures.length > 0) {
            return parsed;
          }
        }
      } catch (e) {}
    }
    const fresh = REX.createNewState();
    REX.saveState(fresh);
    return fresh;
  };

  REX.saveState = function (state) {
    try {
      const json = JSON.stringify(state);
      localStorage.setItem(SAVE_KEY, json);
      localStorage.setItem(BACKUP_KEY, json);
    } catch (e) {}
  };

  REX.getActive = function (state) {
    return (
      state.creatures.find((c) => c.uid === state.activeUid) || state.creatures[0]
    );
  };

  REX.markDiscovered = function (state, creature) {
    if (!state.discovered) state.discovered = {};
    state.discovered[creature.speciesId + "_" + creature.stage] = true;
  };
})(window.REX);
