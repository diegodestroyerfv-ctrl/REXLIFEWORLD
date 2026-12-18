/* Monsterworld Arcade: apuestas y premios conectados a la misma cartera del juego. */
(() => {
  'use strict';
  const $= (s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const ENTRY=5;
  const economy=()=>window.MonsterworldEconomy;
  const api=()=>window.MonsterworldAPI;
  const toast=t=>api()?.toast?.(t);
  const wallet=()=>economy()?.getState?.().meteorites||0;
  const refreshWallet=()=>{const el=$('#arcadeWallet');if(el)el.textContent=String(wallet())};
  const stake=()=>{if(!economy()?.spend?.(ENTRY)){toast(`Necesitas ${ENTRY} monedas meteorito para entrar. Gana monedas jugando y vuelve a intentarlo.`);return false;}refreshWallet();return true};
  const reward=(xp,met,msg)=>{economy()?.addMeteorites?.(met);api()?.awardXP?.(xp,'Premio Arcade');refreshWallet();toast(`${msg} +${xp} XP · +${met} meteoritos`)};
  const open=name=>{$$('.arcade-panel').forEach(p=>p.hidden=p.dataset.arcadePanel!==name);$('#arcadeTitle').textContent=name==='menu'?'MONSTER ARCADE':({cards:'MONSTER 21',runner:'CARRERA DEL METEORITO',memory:'ENTRENAMIENTO RELÁMPAGO'}[name]);};
  $$('.arcade-open').forEach(b=>b.addEventListener('click',()=>open(b.dataset.openArcade)));
  $$('.arcade-back').forEach(b=>b.addEventListener('click',()=>open('menu')));
  $('#arcadeNav')?.addEventListener('click',()=>open('menu'));
  $('#arcadeWallet').textContent=String(wallet());
  const recordKey='monsterworldArcadeRecord';let wins=0;try{wins=Number(localStorage.getItem(recordKey)||0)}catch{};
  const setWin=()=>{wins++;localStorage.setItem(recordKey,String(wins));const el=$('#arcadeRecordWins');if(el)el.textContent=wins};
  $('#arcadeRecordWins').textContent=wins;

  // Monster 21
  const deck=()=>{const suits=['♠','♥','♦','♣'],cards=[];for(const suit of suits)for(let v=1;v<=13;v++)cards.push({v,suit});for(let i=cards.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]]}return cards};
  const score=hand=>{let n=hand.reduce((a,c)=>a+(c.v===1?11:c.v>10?10:c.v),0),aces=hand.filter(c=>c.v===1).length;while(n>21&&aces-->0)n-=10;return n};
  const cardHTML=c=>`<div class="playing-card ${'♥♦'.includes(c.suit)?'red-suit':''}"><b>${c.v===1?'A':c.v>10?({11:'J',12:'Q',13:'K'}[c.v]):c.v}</b><span>${c.suit}</span></div>`;
  let cards=[],player=[],dealer=[],finished=true,roundPaid=false;
  const draw=hide=>{$('#playerCards').innerHTML=player.map(cardHTML).join('');$('#dealerCards').innerHTML=(hide&&!finished?'<div class="playing-card card-back"><span>✦</span><small>MONSTER</small></div>':'')+dealer.slice(hide&&!finished?1:0).map(cardHTML).join('');$('#playerPoints').textContent=score(player);$('#dealerPoints').textContent=hide&&!finished?'¿?':score(dealer)};
  const settle=()=>{finished=true;$('#hitCard').disabled=$('#standCards').disabled=true;draw(false);const p=score(player),d=score(dealer);if(p>21){$('#blackjackStatus').textContent='¡Te pasaste de 21! Perdiste la apuesta de 5 meteoritos.'}else if(d>21||p>d){$('#blackjackStatus').textContent='¡Victoria monstruosa!';setWin();reward(16,12,'¡Ganaste MONSTER 21!');return}else if(p===d){$('#blackjackStatus').textContent='¡Empate! Recuperaste parte de tu apuesta.';reward(7,3,'Empate');return}else $('#blackjackStatus').textContent='El rival ganó esta ronda. Perdiste la apuesta de 5 meteoritos.';};
  $('#newBlackjack')?.addEventListener('click',()=>{if(!finished){toast('Termina la ronda actual antes de empezar otra.');return}if(!stake())return;roundPaid=true;cards=deck();player=[cards.pop(),cards.pop()];dealer=[cards.pop(),cards.pop()];finished=false;$('#hitCard').disabled=$('#standCards').disabled=false;$('#blackjackStatus').textContent='Apuesta: 5 meteoritos. Tu turno: pide carta o plántate.';draw(true);if(score(player)===21)stand()});
  $('#hitCard')?.addEventListener('click',()=>{if(finished)return;player.push(cards.pop());draw(true);if(score(player)>=21)settle()});
  function stand(){if(finished)return;while(score(dealer)<17)dealer.push(cards.pop());settle()}
  $('#standCards')?.addEventListener('click',stand);

  // Carrera: la apuesta se paga al comenzar, el premio se acredita al terminar.
  let step=0,lives=3,loot=0,playing=false,lane=1;
  const runnerUI=()=>{$('#runnerStep').textContent=`${step} / 12` ;$('#runnerLives').textContent='❤️'.repeat(lives)+'🖤'.repeat(3-lives);$('#runnerScore').textContent=`${loot} ✦`;$$('.runner-lane').forEach((b,i)=>b.classList.toggle('chosen',i===lane));};
  const finishRunner=win=>{playing=false;$('#runnerStart').textContent='🏁 JUGAR OTRA VEZ';$('#runnerMessage').textContent=win?'¡Llegaste al final! Recuperaste tu apuesta y ganaste un premio.':'¡Se acabaron las vidas! La apuesta se perdió.';if(win){setWin();reward(18+loot*2,12+loot,'¡Carrera completada!')}else if(loot>0)reward(3+loot,Math.min(loot,3),'Premio de consolación');};
  const nextRunner=()=>{if(!playing)return;const hazard=Math.floor(Math.random()*3);step++;if(hazard===lane){lives--;$('#runnerMessage').textContent='¡Cuidado! Una roca te golpeó.'}else if(Math.random()<.55){loot++;$('#runnerMessage').textContent='¡Recogiste un meteorito brillante!'}else $('#runnerMessage').textContent='¡Buen salto! Sigue avanzando.';runnerUI();if(lives<=0)finishRunner(false);else if(step>=12)finishRunner(true)};
  $('#runnerStart')?.addEventListener('click',()=>{if(playing)return;if(!stake())return;step=0;lives=3;loot=0;lane=1;playing=true;$('#runnerStart').textContent='CARRERA EN CURSO';$('#runnerMessage').textContent='Apuesta: 5 meteoritos. Elige un carril para avanzar.';runnerUI()});
  $$('.runner-lane').forEach((b,i)=>b.addEventListener('click',()=>{if(!playing)return;lane=i;nextRunner()}));

  // Memoria: una entrada por intento completo.
  const cells=$$('.memory-cell');let pattern=[],input=[],round=0,accepting=false,sequenceTimer=[];
  const clearSequence=()=>{sequenceTimer.forEach(clearTimeout);sequenceTimer=[];cells.forEach(c=>c.classList.remove('lit'))};
  const flash=(i,delay)=>sequenceTimer.push(setTimeout(()=>{cells[i]?.classList.add('lit');sequenceTimer.push(setTimeout(()=>cells[i]?.classList.remove('lit'),330))},delay));
  const showPattern=()=>{accepting=false;input=[];cells.forEach(c=>c.disabled=true);$('#memoryRound').textContent=`RONDA ${round+1} · ${round+3} TOQUES` ;$('#memoryMessage').textContent='¡Observa la secuencia!';clearSequence();pattern=Array.from({length:round+3},()=>Math.floor(Math.random()*9));pattern.forEach((n,i)=>flash(n,500+i*650));sequenceTimer.push(setTimeout(()=>{accepting=true;cells.forEach(c=>c.disabled=false);$('#memoryMessage').textContent='¡Ahora repite el patrón!'},500+pattern.length*650));};
  $('#memoryStart')?.addEventListener('click',()=>{if(accepting)return;if(!stake())return;round=0;showPattern();$('#memoryStart').textContent='REINICIAR PRUEBA';$('#memoryReward').textContent='Entrada: 5 meteoritos · Premio al completar: 14 meteoritos y 28 XP.'});
  cells.forEach((c,i)=>c.addEventListener('click',()=>{if(!accepting)return;input.push(i);c.classList.add('lit');setTimeout(()=>c.classList.remove('lit'),180);if(input[input.length-1]!==pattern[input.length-1]){accepting=false;cells.forEach(x=>x.disabled=true);$('#memoryMessage').textContent='¡Casi! Fallaste la secuencia y perdiste la apuesta. Vuelve a intentarlo.';$('#memoryStart').textContent='INTENTAR DE NUEVO';return}if(input.length===pattern.length){accepting=false;cells.forEach(x=>x.disabled=true);round++;if(round>=3){$('#memoryMessage').textContent='¡Memoria perfecta! Completaste las tres rondas.';$('#memoryReward').textContent='Premio conseguido: +28 XP y +14 meteoritos.';setWin();reward(28,14,'¡Prueba de memoria superada!')}else{$('#memoryMessage').textContent='¡Muy bien! Siguiente ronda…';sequenceTimer.push(setTimeout(showPattern,750));}}}));
  window.addEventListener('pagehide',clearSequence);
})();
