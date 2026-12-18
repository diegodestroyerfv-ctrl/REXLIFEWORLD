/* Hábitat natural interactivo de Monsterworld */
(() => {
 const $=s=>document.querySelector(s);
 const note=$('#habitatNote'),greet=$('#habitatGreeting'),world=$('#habitatWorld');
 const api=()=>window.MonsterworldAPI;
 const say=(message,xp=0,happy=0)=>{note.textContent=message;greet.textContent=message;if(xp)api()?.awardXP?.(xp,'Momento en el hábitat');if(happy)api()?.habitatMood?.(happy);world?.classList.remove('habitat-action');void world?.offsetWidth;world?.classList.add('habitat-action')};
 $('#habitatPlay')?.addEventListener('click',()=>say('¡Qué divertido! Tu monstruo corre feliz entre las flores. +5 XP',5,5));
 $('#habitatExplore')?.addEventListener('click',()=>say('¡Encontraron una piedra brillante junto al arroyo! +4 XP',4,3));
 $('#habitatRest')?.addEventListener('click',()=>{api()?.habitatRest?.();say('Tu compañero se acurrucó bajo el árbol. Recuperó 22 puntos de energía.');});
 world?.addEventListener('click',e=>{if(e.target.closest('button'))return;const sparkle=document.createElement('span');sparkle.className='habitat-tap-spark';sparkle.textContent='✦';const r=world.getBoundingClientRect();sparkle.style.left=(e.clientX-r.left)+'px';sparkle.style.top=(e.clientY-r.top)+'px';world.appendChild(sparkle);setTimeout(()=>sparkle.remove(),850);say('¡Tu monstruo descubrió algo bonito en el bosque!',2,2)});
})();
