/* Tablero de entrenamiento Monster Adventure: recompensas reales del juego. */
(() => {
  const $=s=>document.querySelector(s);
  const api=()=>window.MonsterworldAPI;
  const economy=()=>window.MonsterworldEconomy;
  const spaces=[
    ['INICIO','¡Vuelta completada! +5 XP',5,0,'start'],['XP','¡Buen entrenamiento! +8 XP',8,0,'xp'],['METEORITO','¡Encontraste un meteorito! +4',3,4,'coin'],['DESCANSO','Tu monstruo recupera energía.',0,0,'rest'],
    ['ENERGÍA','¡Respira y recarga! +10 energía',0,0,'energy'],['TESORO','¡Cofre encontrado! +6 meteoritos',5,6,'coin'],['RETO','¡Superaste un reto! +12 XP',12,0,'xp'],['PREMIO','¡Gema brillante! +8 meteoritos',6,8,'coin'],
    ['XP+','¡Gran avance! +15 XP',15,0,'xp'],['METEORITO','¡Meteorito plateado! +5',4,5,'coin'],['SUERTE','¡La suerte te sonríe! +3 meteoritos',4,3,'coin'],['CAMPEÓN','¡Premio de campeón! +12 meteoritos',10,12,'coin']
  ];
  let position=0,turns=0,rolling=false;
  const wallet=()=>economy()?.getState?.().meteorites||0;
  const render=()=>{document.querySelectorAll('.monopoly-space').forEach(el=>{const n=Number(el.dataset.space);el.classList.toggle('player-here',n===position);let marker=el.querySelector('.monopoly-marker');if(marker)marker.remove();if(n===position){marker=document.createElement('span');marker.className='monopoly-marker';marker.textContent='🐾';el.appendChild(marker)}});$('#monopolyPosition').textContent=spaces[position][0];$('#monopolyWallet').textContent=wallet();$('#monopolyRound').textContent=`VUELTA ${Math.floor(turns/12)+1}`};
  const energy=amount=>{const g=api()?.getGame?.();if(!g)return false;if(g.energy<amount)return false;g.energy=Math.max(0,g.energy-amount);api()?.render?.();return true};
  const addEnergy=amount=>{const g=api()?.getGame?.();if(!g)return;g.energy=Math.min(100,g.energy+amount);api()?.render?.()};
  $('#monopolyRoll')?.addEventListener('click',()=>{
    if(rolling)return;
    const g=api()?.getGame?.();if(!g?.hatched){api()?.toast?.('Primero debe nacer tu monstruo.');return}
    if(!energy(4)){api()?.toast?.('Tu monstruo necesita descansar antes de entrenar.');return}
    rolling=true;const btn=$('#monopolyRoll');btn.disabled=true;
    const dice=1+Math.floor(Math.random()*6),diceEl=$('#monopolyDice');diceEl.classList.remove('dice-roll');void diceEl.offsetWidth;diceEl.classList.add('dice-roll');
    const faces=['⚀','⚁','⚂','⚃','⚄','⚅'];diceEl.textContent=faces[dice-1];
    setTimeout(()=>{
      position=(position+dice)%spaces.length;turns++;const [name,message,xp,coins,type]=spaces[position];
      if(xp)api()?.awardXP?.(xp,'Entrenamiento de tablero');
      if(coins)economy()?.addMeteorites?.(coins);
      if(type==='energy')addEnergy(position===15?8:10);
      if(type==='rest')addEnergy(15);
      if(position===0&&turns>0){economy()?.addMeteorites?.(2)}
      $('#monopolyStatus').textContent=`Dado: ${dice}. ${message}${position===0&&turns>0?' +2 meteoritos por completar la vuelta.':''}`;
      render();btn.disabled=false;rolling=false;
    },520);
  });
  render();
})();
