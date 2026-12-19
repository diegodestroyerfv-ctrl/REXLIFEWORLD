/* Interacciones visuales ligeras y seguras para Monsterworld 2.2. */
(() => {
  'use strict';
  const $ = (selector, root=document) => root.querySelector(selector);
  const api = () => window.MonsterworldAPI;
  const note = $('#habitatNote'), greeting = $('#habitatGreeting'), world = $('#habitatWorld');
  const say = (message, xp=0, happy=0) => {
    if(note) note.textContent = message;
    if(greeting) greeting.textContent = message;
    if(xp) api()?.awardXP?.(xp, 'Momento en el hábitat');
    if(happy) api()?.habitatMood?.(happy);
    world?.classList.remove('habitat-action');
    if(world){ void world.offsetWidth; world.classList.add('habitat-action'); }
  };
  $('#habitatPlay')?.addEventListener('click', () => say('¡Qué divertido! Tu monstruo corre feliz entre las flores. +5 XP',5,5));
  $('#habitatExplore')?.addEventListener('click', () => say('¡Encontraron una piedra brillante junto al arroyo! +4 XP',4,3));
  $('#habitatRest')?.addEventListener('click', () => { api()?.habitatRest?.(); say('Tu compañero se acurrucó bajo el árbol. Recuperó 22 puntos de energía.'); });
  world?.addEventListener('click', event => {
    if(event.target.closest('button')) return;
    const particle = document.createElement('span');
    particle.className = 'habitat-tap-spark'; particle.textContent = '✦';
    const rect = world.getBoundingClientRect();
    particle.style.left = `${event.clientX-rect.left}px`;
    particle.style.top = `${event.clientY-rect.top}px`;
    world.appendChild(particle); setTimeout(() => particle.remove(), 900);
    say('¡Tu monstruo descubrió algo bonito en el bosque!',2,2);
  });

  // Destellos breves al tocar al compañero y al invocar, sin alterar sus recompensas.
  const addParticle = (host, x, y, symbol='✦') => {
    if(!host) return;
    const p=document.createElement('span'); p.className='mw-float-particle'; p.textContent=symbol;
    p.style.left=`${x}px`; p.style.top=`${y}px`; host.appendChild(p);
    setTimeout(()=>p.remove(),1350);
  };
  $('#petScene')?.addEventListener('click', event => {
    const host=event.currentTarget, rect=host.getBoundingClientRect();
    addParticle(host,event.clientX-rect.left,event.clientY-rect.top,'✧');
  });
  $('#gachaDraw')?.addEventListener('click', () => {
    const host=$('#gachaResult'); if(!host) return;
    for(let i=0;i<7;i++) addParticle(host, 12+Math.random()*(host.clientWidth-24), 12+Math.random()*50, i%2?'✦':'✧');
  });

  // Mantiene visible la pestaña seleccionada en la barra desplazable del móvil.
  document.querySelectorAll('.nav-item').forEach(button => button.addEventListener('click', () => {
    if(button.classList.contains('selected')) button.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'});
    requestAnimationFrame(() => {
      const selected=document.querySelector('.nav-item.selected');
      if(selected && selected!==button) selected.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'});
    });
  }));
})();
