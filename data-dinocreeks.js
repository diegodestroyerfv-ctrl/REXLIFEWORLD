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
    // A. NORMALES (8)
    {
      id: "rexcreek",
      rarity: "normal",
      body: "rex",
      eyes: "mischief",
      personality: "Valiente, juguetón y protector",
      desc: "Pequeño T-Rex verde con dientes visibles y expresión traviesa.",
      stages: ["Rexito", "RexFang", "RexColoso"],
      pal: { main: "#40c057", dark: "#2b8a3e", belly: "#d8f5a2", accent: "#fff9db", eye: "#ffd43b" },
      roar: { base: 240, end: 130, wave: "sawtooth", mod: 22, dur: 0.36 },
    },
    {
      id: "stegocreek",
      rarity: "normal",
      body: "stego",
      eyes: "calm",
      personality: "Tranquilo y protector",
      desc: "Placas dorsales coloridas y cola defensiva con púas.",
      stages: ["Steguito", "StegoPlaca", "StegoFortaleza"],
      pal: { main: "#20c997", dark: "#0ca678", belly: "#c3fae8", accent: "#ff6b6b", eye: "#ffe066" },
      roar: { base: 140, end: 95, wave: "triangle", mod: 10, dur: 0.45 },
    },
    {
      id: "tricecreek",
      rarity: "normal",
      body: "trice",
      eyes: "proud",
      personality: "Cariñoso y orgulloso",
      desc: "Tres cuernos definidos y gran escudo frontal.",
      stages: ["Tricito", "Tricorazón", "Tricemperor"],
      pal: { main: "#fd7e14", dark: "#d9480f", belly: "#ffe8cc", accent: "#fff3bf", eye: "#74c0fc" },
      roar: { base: 185, end: 115, wave: "sawtooth", mod: 16, dur: 0.4 },
    },
    {
      id: "pterocreek",
      rarity: "normal",
      body: "ptero",
      eyes: "curious",
      personality: "Curioso y aventurero",
      desc: "Dinosaurio volador de alas amplias y espíritu libre.",
      stages: ["Pterito", "PteroViento", "PteroSoberano"],
      pal: { main: "#4dabf7", dark: "#1c7ed6", belly: "#d0ebff", accent: "#ffd43b", eye: "#ffffff" },
      roar: { base: 640, end: 920, wave: "sine", mod: 42, dur: 0.32 },
    },
    {
      id: "ankycreek",
      rarity: "normal",
      body: "anky",
      eyes: "shy",
      personality: "Tímido pero valiente",
      desc: "Armadura natural segmentada y pesada cola de maza.",
      stages: ["Ankito", "AnkyEscudo", "AnkyBastión"],
      pal: { main: "#a98467", dark: "#6c584c", belly: "#ede0d4", accent: "#ffd166", eye: "#a5d8ff" },
      roar: { base: 120, end: 80, wave: "square", mod: 12, dur: 0.42 },
    },
    {
      id: "parascreek",
      rarity: "normal",
      body: "paras",
      eyes: "happy",
      personality: "Alegre y musical",
      desc: "Cresta colorida y expresiva que resuena como melodía.",
      stages: ["Parasi", "Parasónico", "ParasMelodía"],
      pal: { main: "#f06595", dark: "#c2255c", belly: "#ffdeeb", accent: "#66d9e8", eye: "#fff3bf" },
      roar: { base: 420, end: 580, wave: "triangle", mod: 28, dur: 0.38 },
    },
    {
      id: "velocicreek",
      rarity: "normal",
      body: "raptor",
      eyes: "cheeky",
      personality: "Inquieto, rápido y bromista",
      desc: "Cuerpo ligero y patas veloces siempre listas para correr.",
      stages: ["Velocito", "Velociflash", "Velocirayo"],
      pal: { main: "#fcc419", dark: "#e67700", belly: "#fff9db", accent: "#ff6b6b", eye: "#69db7c" },
      roar: { base: 520, end: 720, wave: "sawtooth", mod: 55, dur: 0.25 },
    },
    {
      id: "mammocreek",
      rarity: "normal",
      body: "mammo",
      eyes: "gentle",
      personality: "Dulce y protector",
      desc: "Pequeño mamut prehistórico con colmillos y pelaje abundante.",
      stages: ["Mammín", "MammoFrost", "Mammotitán"],
      pal: { main: "#9c6644", dark: "#582f0e", belly: "#ddb892", accent: "#f8f9fa", eye: "#ffd43b" },
      roar: { base: 165, end: 210, wave: "triangle", mod: 14, dur: 0.46 },
    },

    // B. RAROS (10)
    {
      id: "raptorx",
      rarity: "raro",
      body: "raptor",
      eyes: "fierce",
      personality: "Competitivo y astuto",
      desc: "Depredador ágil con detalles eléctricos chispeantes.",
      stages: ["Rapti", "RaptorVolt", "RaptorPhantom"],
      pal: { main: "#339af0", dark: "#1864ab", belly: "#a5d8ff", accent: "#ffe066", eye: "#38f2ff" },
      roar: { base: 490, end: 810, wave: "sawtooth", mod: 75, dur: 0.3 },
    },
    {
      id: "tyrannorex",
      rarity: "raro",
      body: "rex",
      eyes: "fierce",
      personality: "Dominante y orgulloso",
      desc: "Dinosaurio robusto envuelto en detalles de fuego vivo.",
      stages: ["Tyrannito", "TyrannoBlaze", "TyrannoInferno"],
      pal: { main: "#e03131", dark: "#861616", belly: "#ffa94d", accent: "#ffe066", eye: "#ffec99" },
      roar: { base: 210, end: 98, wave: "sawtooth", mod: 32, dur: 0.44 },
    },
    {
      id: "dinosauriox",
      rarity: "raro",
      body: "rex",
      eyes: "mystic",
      personality: "Misterioso y tranquilo",
      desc: "Cubierto de cristales luminosos y escamas iridiscentes.",
      stages: ["Saurito", "SaurioCristal", "SaurioPrisma"],
      pal: { main: "#9775fa", dark: "#5f3dc4", belly: "#e5dbff", accent: "#66d9e8", eye: "#f783ac" },
      roar: { base: 360, end: 520, wave: "sine", mod: 36, dur: 0.42 },
    },
    {
      id: "tricerexx",
      rarity: "raro",
      body: "trice",
      eyes: "proud",
      personality: "Noble y resistente",
      desc: "Armadura terrestre forjada y cuernos poderosos.",
      stages: ["Tricor", "TriceTerra", "TriceTitan"],
      pal: { main: "#845ef7", dark: "#4c2a85", belly: "#d0bfff", accent: "#ffd43b", eye: "#69db7c" },
      roar: { base: 160, end: 90, wave: "square", mod: 20, dur: 0.45 },
    },
    {
      id: "pterorexx",
      rarity: "raro",
      body: "ptero",
      eyes: "curious",
      personality: "Libre y explorador",
      desc: "Alas con patrones de tormenta y energía atmosférica.",
      stages: ["Pterox", "PteroTempestad", "PteroCelestia"],
      pal: { main: "#22b8cf", dark: "#0b7285", belly: "#c5f6fa", accent: "#e599f7", eye: "#ffe066" },
      roar: { base: 680, end: 1050, wave: "sawtooth", mod: 60, dur: 0.35 },
    },
    {
      id: "ankylorexx",
      rarity: "raro",
      body: "anky",
      eyes: "serious",
      personality: "Serio y leal",
      desc: "Placas metálicas naturales de resistencia imperial.",
      stages: ["Ankylito", "AnkyloFerro", "AnkyloImperial"],
      pal: { main: "#748ffc", dark: "#364fc7", belly: "#dbe4ff", accent: "#ced4da", eye: "#ff6b6b" },
      roar: { base: 115, end: 72, wave: "sawtooth", mod: 25, dur: 0.46 },
    },
    {
      id: "parasaurrex",
      rarity: "raro",
      body: "paras",
      eyes: "mischief",
      personality: "Travieso y astuto",
      desc: "Cresta venenosa y detalles verdes luminosos brillantes.",
      stages: ["Paraspark", "ParasVenom", "ParasTóxico"],
      pal: { main: "#5c940d", dark: "#2b4c05", belly: "#d8f5a2", accent: "#94d82d", eye: "#da77f2" },
      roar: { base: 390, end: 290, wave: "square", mod: 48, dur: 0.34 },
    },
    {
      id: "spinorex",
      rarity: "raro",
      body: "spino",
      eyes: "fierce",
      personality: "Independiente y poderoso",
      desc: "Grandes espinas dorsales y adaptaciones acuáticas.",
      stages: ["Spinito", "SpinoAqua", "SpinoLeviatán"],
      pal: { main: "#15aabf", dark: "#0c5a66", belly: "#99e9f2", accent: "#ff8787", eye: "#ffe066" },
      roar: { base: 260, end: 140, wave: "sawtooth", mod: 38, dur: 0.42 },
    },
    {
      id: "dinorock",
      rarity: "raro",
      body: "rock",
      eyes: "calm",
      personality: "Fuerte y paciente",
      desc: "Piel rocosa tallada y cristales minerales incrustados.",
      stages: ["Rockito", "RockGolem", "RockTitán"],
      pal: { main: "#868e96", dark: "#495057", belly: "#ced4da", accent: "#fcc419", eye: "#ff922b" },
      roar: { base: 98, end: 64, wave: "triangle", mod: 18, dur: 0.5 },
    },
    {
      id: "hydrorex",
      rarity: "raro",
      body: "hydro",
      eyes: "mystic",
      personality: "Juguetón y misterioso",
      desc: "Criatura acuática abisal con marcas bioluminiscentes.",
      stages: ["Hydrito", "HydroWave", "HydroAbismo"],
      pal: { main: "#1864ab", dark: "#0b2d52", belly: "#74c0fc", accent: "#38f2ff", eye: "#b8ffff" },
      roar: { base: 310, end: 460, wave: "sine", mod: 30, dur: 0.4 },
    },

    // C. ÉPICOS (2)
    {
      id: "dragorex",
      rarity: "epico",
      body: "dragon",
      eyes: "regal",
      personality: "Orgulloso, majestuoso y protector",
      desc: "Fusión ancestral de dinosaurio y dragón con cuernos, alas y energía ardiente.",
      stages: ["Drakito", "DragoFuria", "Dragón Rex Supremo"],
      pal: { main: "#d9480f", dark: "#6b1507", belly: "#ffd43b", accent: "#ff922b", eye: "#38f2ff" },
      roar: { base: 195, end: 88, wave: "sawtooth", mod: 44, dur: 0.58 },
    },
    {
      id: "cryorex",
      rarity: "epico",
      body: "cryo",
      eyes: "regal",
      personality: "Reservado, elegante y poderoso",
      desc: "Dinosaurio ancestral de hielo con cristales puros y energía azul.",
      stages: ["Cryito", "CryoGlaciar", "CryoEterno"],
      pal: { main: "#3bc9db", dark: "#104c6e", belly: "#e3fafc", accent: "#a5f3fc", eye: "#ffffff" },
      roar: { base: 330, end: 175, wave: "triangle", mod: 52, dur: 0.56 },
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
