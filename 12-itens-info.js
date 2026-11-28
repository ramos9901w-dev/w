(function(){
  const ITEM_INFO = {
    'snake-meat': {n:'Carne de Cobra', desc:'Carne de cobra do deserto.'},
    'snake-skin': {n:'Pele de Cobra', desc:'Pele de cobra do deserto, flexível e de padrão losango.'},
    'scorpion': {n:'Escorpião do Deserto', desc:'Escorpião do deserto com carapaça e ferrão.'},
    'crocodile-meat': {n:'Carne de Jacaré', desc:'Carne de jacaré do deserto.'},
    'crocodile-skin': {n:'Pele de Jacaré', desc:'Pele grossa de jacaré, com placas duras.'},
    'bird-meat': {n:'Carne de Águia', desc:'Carne de águia do deserto.'},
    'bird-feathers': {n:'Penas de Águia', desc:'Penas douradas e escuras de águia do deserto.'}
  };
  const LOOT = {
    snake:['snake-meat','snake-skin'],
    scorpion:['scorpion'],
    croc:['crocodile-meat','crocodile-skin'],
    eagle:['bird-meat','bird-feathers']
  };
  const RANGE = 3.4;
  const layer = document.createElement('div');
  layer.id = 'loot-layer';
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:6';
  document.body.appendChild(layer);
  const entries = [];
  const seen = new Set();

  function addEntry(kind, alive, pos){
    const el = document.createElement('div');
    el.textContent = 'F · Recolher';
    el.style.cssText = 'position:absolute;left:0;top:0;display:none;transform:translate(-50%,-100%);padding:4px 10px;border-radius:6px;background:rgba(30,18,8,.88);border:1px solid #f0c35a;color:#f0c35a;font:600 12px Georgia,serif;letter-spacing:.06em;white-space:nowrap;text-shadow:0 1px 2px #000;box-shadow:0 2px 8px rgba(0,0,0,.5)';
    layer.appendChild(el);
    entries.push({kind, alive, pos, el, near:false, dist:1e9, done:false});
  }
  // cobras e escorpiões mortos (qualquer causa)
  function registerCorpse(sys, kind, corpse){
    if(!corpse || seen.has(corpse)) return;
    seen.add(corpse);
    addEntry(kind,
      () => { try { return sys.corpses().indexOf(corpse) >= 0; } catch(e) { return false; } },
      (out) => { const root = corpse.rig && corpse.rig.root; if(!root) return null; return root.getWorldPosition(out); });
  }
  function scan(){
    const pairs = [[window.__snakes,'snake'],[window.__scorpions,'scorpion']];
    for(const [sys, kind] of pairs){
      if(!sys || typeof sys.corpses !== 'function') continue;
      let list = null;
      try { list = sys.corpses(); } catch(e) { continue; }
      if(!list) continue;
      for(const c of list) registerCorpse(sys, kind, c);
    }
  }
  window.__lootRegister = function(){ scan(); };
  // jacarés e águias derrubados viram ragdoll com coleta
  window.__lootAddEntry = function(e){ addEntry(e.kind, e.alive, e.pos); };

  function tick(){
    requestAnimationFrame(tick);
    scan();
    const cam = window.__cam;
    const rig = window.__game && window.__game.getRig && window.__game.getRig();
    if(!cam) return;
    const W = innerWidth, H = innerHeight;
    const pl = cam.position.clone();
    if(rig) rig.getWorldPosition(pl);
    for(let i = entries.length - 1; i >= 0; i--){
      const en = entries[i];
      let alive = false;
      try { alive = en.alive(); } catch(e) {}
      if(!alive || en.done){ en.el.remove(); entries.splice(i, 1); continue; }
      const pos = cam.position.clone();
      const got = en.pos(pos);
      if(!got){ en.el.style.display = 'none'; continue; }
      en.dist = Math.hypot(pos.x - pl.x, pos.z - pl.z);
      en.near = en.dist < RANGE;
      const v = pos.clone(); v.y += 1.0; v.project(cam);
      const onScreen = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      const show = en.near && onScreen;
      en.el.style.display = show ? 'block' : 'none';
      if(show){
        en.el.style.left = ((v.x + 1) / 2 * W) + 'px';
        en.el.style.top = ((1 - v.y) / 2 * H) + 'px';
      }
    }
  }
  requestAnimationFrame(tick);

  window.addEventListener('keydown', function(e){
    if(e.code !== 'KeyF' || e.repeat) return;
    const inv = document.getElementById('invRoot');
    if(inv && inv.classList.contains('on')) return;
    let target = null;
    for(const en of entries){
      if(!en.done && en.near && (!target || en.dist < target.dist)) target = en;
    }
    if(!target) return;
    e.stopImmediatePropagation();
    target.done = true;
    target.el.style.display = 'none';
    for(const id of LOOT[target.kind]){
      const info = ITEM_INFO[id];
      if(window.__invItems) window.__invItems.add({id, n:info.n, desc:info.desc, qty:1});
    }
  }, true);
})();