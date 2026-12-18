/* Monsterworld: gacha, colección, economía compartida, tienda y reloj natural. */
(() => {
  'use strict';
  const $ = (s, r=document) => r.querySelector(s);
  const KEY = 'monsterworldEconomyV3';
  const api = () => window.MonsterworldAPI;
  const catalog = () => api()?.getCatalog?.() || [];
  const fresh = () => ({ meteorites: 40, owned: [], inventory: { bear: 3, kibble: 5 }, active: null });
  let state;
  try {
    const old = JSON.parse(localStorage.getItem(KEY) || 'null');
    const legacy = JSON.parse(localStorage.getItem('monsterworldEconomyV2') || 'null');
    state = { ...fresh(), ...(old || legacy || {}) };
  } catch { state = fresh(); }
  state.meteorites = Math.max(0, Math.floor(Number(state.meteorites) || 0));
  state.inventory = { ...fresh().inventory, ...(state.inventory || {}) };
  state.owned = Array.isArray(state.owned) ? [...new Set(state.owned)] : [];
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  const toast = msg => api()?.toast?.(msg);
  const balance = () => state.meteorites;
  const addMeteorites = n => { state.meteorites += Math.max(0, Math.floor(Number(n)||0)); save(); renderEconomy(); };
  const spend = n => { n=Math.max(0,Math.floor(Number(n)||0)); if(balance()<n) return false; state.meteorites-=n; save(); renderEconomy(); return true; };
  const consumeFood = type => { if((state.inventory[type]||0)<=0) return false; state.inventory[type]--; save(); renderEconomy(); return true; };
  const registerOwned = id => { if(!id) return; if(!state.owned.includes(id)) state.owned.push(id); if(!state.active) state.active=id; save(); renderEconomy(); };
  const awardArcade = n => addMeteorites(n);
  window.MonsterworldEconomy = { getState:()=>state, addMeteorites, spend, consumeFood, registerOwned, awardArcade, render:renderEconomy };

  function renderEconomy(){
    const n=balance();
    ['#gachaBalance','#shopBalance','#arcadeWallet'].forEach(sel=>{const el=$(sel);if(el)el.textContent=String(n)});
    const inv=$('#shopInventory');
    if(inv) inv.innerHTML=`<span>🍗 Muslo de dragón: <b>${state.inventory.bear||0}</b></span><span>🍪 Galletas monstruosas: <b>${state.inventory.kibble||0}</b></span>`;
    document.querySelectorAll('[data-eat="bear"]').forEach(b=>{b.innerHTML=`Dar alimento (${state.inventory.bear||0})`;b.disabled=(state.inventory.bear||0)<=0});
    document.querySelectorAll('[data-eat="kibble"]').forEach(b=>{b.innerHTML=`Dar alimento (${state.inventory.kibble||0})`;b.disabled=(state.inventory.kibble||0)<=0});
    const draw=$('#gachaDraw'); if(draw)draw.disabled=n<20;
    renderCollection();
  }
  const sprite=id=>api()?.getSpriteFor?.(id,'bebe')||'';
  function renderCollection(){
    const grid=$('#collectionGrid');if(!grid)return;
    const all=catalog();
    const count=$('#collectionCount');if(count)count.textContent=`${state.owned.length} / ${all.length}`;
    if(!all.length){grid.innerHTML='<div class="collection-empty">No se pudo cargar el catálogo de monstruos.</div>';return;}
    grid.innerHTML=all.map(m=>{
      const id=m.id,name=m.name,rarity=m.rarity||'normal',has=state.owned.includes(id),active=state.active===id;
      return `<article class="collection-card ${has?'owned':'locked'} ${active?'is-active':''}"><div class="collection-art">${has?`<img src="${sprite(id)}" alt="${name}" loading="lazy">`:'<span>?</span>'}</div><b>${has?name:'???'}</b><small>${has?rarity.toUpperCase():'Aún no descubierto'}</small>${has?`<button class="small-btn collection-select" data-select-monster="${id}" ${active?'disabled':''}>${active?'ACTIVO':'ELEGIR'}</button>`:'<span class="collection-lock">🔒</span>'}</article>`;
    }).join('');
    grid.querySelectorAll('[data-select-monster]').forEach(btn=>btn.addEventListener('click',()=>{
      const id=btn.dataset.selectMonster;if(!state.owned.includes(id))return;
      if(api()?.setMonster?.(id)){state.active=id;save();renderEconomy();toast('¡Tu nuevo compañero está listo!');}
    }));
  }
  function rollRarity(){const r=Math.random();return r<.70?'normal':r<.90?'raro':'epico'}
  function drawMonster(){
    if(!spend(20)){toast('Necesitas 20 monedas meteorito para invocar.');return;}
    const all=catalog(),rarity=rollRarity(),pool=all.filter(m=>m.rarity===rarity);
    const chosen=(pool.length?pool:all)[Math.floor(Math.random()*(pool.length||all.length))];
    if(!chosen){toast('El portal no pudo encontrar monstruos.');return;}
    const {id,name}=chosen,result=$('#gachaResult');
    result.classList.remove('gacha-reveal');void result.offsetWidth;result.classList.add('gacha-reveal');
    if(state.owned.includes(id)){
      addMeteorites(5);
      result.innerHTML=`<div class="duplicate-burst">✦ DUPLICADO ✦</div><div class="gacha-result-monster"><img src="${sprite(id)}" alt="${name}"></div><b>¡${name} ya estaba en tu colección!</b><p>Se convirtió en <strong>+5 monedas meteorito</strong>.</p>`;
      toast('¡Duplicado convertido en 5 meteoritos!');
    }else{
      state.owned.push(id);if(!state.active){state.active=id;api()?.setMonster?.(id)}save();
      result.innerHTML=`<div class="new-monster-label">✧ ¡NUEVO DESCUBRIMIENTO! ✧</div><div class="gacha-result-monster rarity-${rarity}"><img src="${sprite(id)}" alt="${name}"></div><b>¡${name} se une a tu colección!</b><p class="rarity-text">Rareza ${rarity.toUpperCase()}</p>`;
      toast(`¡Has conseguido a ${name}!`);
    }
    renderEconomy();
  }
  document.addEventListener('click',e=>{
    const buy=e.target.closest('[data-buy]');if(!buy)return;
    const type=buy.dataset.buy,price=type==='bear'?12:7;
    if(!spend(price)){toast('No tienes suficientes meteoritos.');return;}
    state.inventory[type]=(state.inventory[type]||0)+(type==='bear'?1:3);save();renderEconomy();
    toast(type==='bear'?'¡Compraste un muslo de dragón!':'¡Compraste 3 galletas monstruosas!');
  });
  $('#gachaDraw')?.addEventListener('click',drawMonster);

  // Vincula la mascota inicial que ya existía antes de añadir el álbum.
  const current=api()?.getGame?.();
  if(current?.hatched){registerOwned(current.species);state.active=state.active||current.species;}
  if(state.active && state.owned.includes(state.active) && current?.hatched && current.species!==state.active){api()?.setMonster?.(state.active)}

  // Cuatro estaciones y ciclo día/noche, usando fecha y hora reales del dispositivo.
  function updateHabitatClock(){
    const world=$('#habitatWorld');if(!world)return;
    const d=new Date(),month=d.getMonth(),hour=d.getHours();
    const season=month>=2&&month<=4?'spring':month>=5&&month<=7?'summer':month>=8&&month<=10?'autumn':'winter';
    const night=hour<6||hour>=18;world.dataset.season=season;world.dataset.time=night?'night':'day';
    const names={spring:'Primavera',summer:'Verano',autumn:'Otoño',winter:'Invierno'};
    let stamp=$('#habitatSeasonStamp');if(!stamp){stamp=document.createElement('div');stamp.id='habitatSeasonStamp';stamp.className='habitat-season-stamp';world.appendChild(stamp)}
    stamp.textContent=`${names[season]} · ${night?'🌙 Noche':'☀️ Día'} · ${d.toLocaleTimeString('es-CR',{hour:'2-digit',minute:'2-digit'})}`;
  }
  updateHabitatClock();setInterval(updateHabitatClock,60000);
  renderEconomy();
})();
