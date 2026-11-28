(()=>{const $=id=>document.getElementById(id);
const SLOT_LABEL={head:"Cabeça",neck:"Pescoço",chest:"Peito",shoulder:"Ombros",arm:"Braço",bracer:"Antebraço",waist:"Cintura",legs:"Pernas",greave:"Canelas",feet:"Pés",back:"Costas",acc:"Acessório"};
const SLOT_ORDER=Object.keys(SLOT_LABEL);
const FILTERS=[["all","TODOS"],["civ","CIVIS"],["arm","ARMADURAS"],["gue","GUERREIROS"],["des","DESERTO"],["inv","INVERNO"],["deu","DEUSES"]];
const BONE={hd:"Bone_Head",sp:"Bone_Spine",hi:"Bone_Hips",shL:"Bone_Shoulder_L",shR:"Bone_Shoulder_R",elL:"Bone_Elbow_L",elR:"Bone_Elbow_R",hpL:"Bone_UpperLeg_L",hpR:"Bone_UpperLeg_R",knL:"Bone_LowerLeg_L",knR:"Bone_LowerLeg_R",anL:"Bone_Ankle_L",anR:"Bone_Ankle_R"};
const SAVE_KEY="deserto_inv_v1";

/* ---- Desbloqueio: só a organização. Todos os trajes continuam no código. ---- */
const START_KITS=["o_w_nomad","o_hero"];
const KIT_LABEL={o_w_nomad:"Roupa de Inverno",o_hero:"Roupa de Herói"};
const unlockedKits=new Set(START_KITS);
const kitUnlocked=id=>unlockedKits.has(id);

const LN=()=>window.__Ln, TH=()=>window.__T;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const kitName=k=>KIT_LABEL[k.id]||k.n;
const kitGroup=k=>{const t=k.tag||[];return t.indexOf("god")>=0?"deu":t.indexOf("desert")>=0?"des":t.indexOf("winter")>=0?"inv":t.indexOf("war")>=0?"gue":t.indexOf("armor")>=0?"arm":"civ"};
const pieceUnlocked=(L,id)=>L.KITS.some(k=>unlockedKits.has(k.id)&&k.ids.indexOf(id)>=0);
const kitWorn=(L,id)=>{const k=L.KITS.find(x=>x.id===id);return!!k&&k.ids.every(p=>L.S.ids.indexOf(p)>=0)};
const kitsWithPiece=(L,id)=>L.KITS.filter(k=>k.ids.indexOf(id)>=0);

const iconImg=id=>{const u=window.__gameIcons&&window.__gameIcons.dataURL(id,256);return u?'<img src="'+u+'" alt="" style="height:100%;width:100%;object-fit:contain;display:block;border-radius:4px">':''};
/* ---- Itens: registro preparado para o futuro sistema de coleta ---- */
const BAG=new Map();
window.__invItems={
  add(it){if(!it||!it.id)return;const c=BAG.get(it.id);if(c)c.qty+=it.qty||1;else BAG.set(it.id,{id:it.id,n:it.n||it.id,desc:it.desc||"",qty:it.qty||1});if(open&&view==="itens")renderAll()},
  remove(id,qty){const c=BAG.get(id);if(!c)return;c.qty-=qty||1;if(c.qty<=0)BAG.delete(id);if(open&&view==="itens")renderAll()},
  list(){return[...BAG.values()]}
};
/* ---- Desbloqueio futuro: hoje só expõe a API, sem progressão ---- */
window.__invUnlock={
  kit(id){unlockedKits.add(id);if(open)renderAll()},
  isKitUnlocked:kitUnlocked,
  isPieceUnlocked(id){const L=LN();return!!L&&pieceUnlocked(L,id)},
  unlocked:()=>[...unlockedKits]
};

/* ---- Estado da interface ---- */
let open=false, view="home", filter="all", kitOpen=null, sel=null, gen=0, rot=0, dragX=null, prev=null;

/* ---- DOM ---- */
const root=document.createElement("div");
root.id="invRoot";
root.innerHTML='<div class="bg"></div><div class="win"><div class="top"><h2>INVENTÁRIO</h2><nav id="invNav"></nav><button class="btn sec" id="invX">FECHAR · TAB</button></div><div id="invSub"></div><div class="body"><aside class="left"><canvas id="invCv"></canvas><div class="cap">Personagem · arraste para girar</div><div class="worn" id="invWorn"></div></aside><section id="invGrid"></section><aside class="right"><div class="nm2" id="invName">Escolha uma categoria</div><div class="info" id="invInfo"></div><button class="btn" id="invEq" disabled>EQUIPAR · E</button><button class="btn sec" id="invRm" disabled>REMOVER · R</button></aside></div><div class="foot">Mouse: selecionar · E: equipar/usar · R: remover · Esc: voltar · TAB: fechar</div></div>';
document.body.appendChild(root);
const pCv=$("invCv");
const st=document.createElement("style");
st.textContent=`
#invGrid.home{display:flex;flex-direction:column;justify-content:center;gap:14px;max-width:460px;margin:auto;padding:24px}
#invGrid .homecard{cursor:pointer;background:linear-gradient(#4a301a,#2c1b0b);border:2px solid #6e5028;border-radius:8px;padding:18px 20px;color:#f4e6c4}
#invGrid .homecard:hover{border-color:#b8893f}
#invGrid .homecard h3{margin:0 0 6px;font-size:18px;color:#f0c35a;letter-spacing:.06em}
#invGrid .homecard p{margin:0;font-size:12px;color:#cdb98e;line-height:1.4}
#invGrid .sechead{grid-column:1/-1;font-size:12px;letter-spacing:.08em;color:#f0c35a;border-bottom:1px solid #6e5028;padding:6px 2px 3px;margin-top:4px;display:flex;align-items:center;flex-wrap:wrap;gap:6px}
#invGrid .sechead.sub{font-size:11px;color:#cdb98e;border-bottom-style:dotted;margin-top:2px}
#invGrid .card.locked img{filter:grayscale(.9) brightness(.45)}
#invGrid .card.locked .lk{position:absolute;left:0;right:0;top:36px;text-align:center;font-size:10px;letter-spacing:.08em;color:#f0c35a;text-shadow:0 1px 2px #000}
#invGrid .ibox{height:84px;display:flex;align-items:center;justify-content:center;font-size:22px;color:#f0c35a;border-radius:4px;background:radial-gradient(#7a5a32,#3b2612)}
#invGrid .emptyMsg{grid-column:1/-1;text-align:center;color:#cdb98e;font-size:13px;padding:24px 8px}
#invGrid .emptyMsg span{font-size:11px;opacity:.8}
#invInfo .partlist{margin-top:8px;font-size:12px;line-height:1.5;max-height:40vh;overflow:auto}`;
document.head.appendChild(st);

/* ---- Renderização ---- */
function renderNav(){
  const nav=$("invNav");
  if(view==="home"){nav.innerHTML="";return}
  nav.innerHTML='<button class="tab" data-nav="home">← INVENTÁRIO</button><span class="tab on">'+(view==="itens"?"ITENS":"ROUPAS")+'</span>';
}
function renderSub(){
  const sub=$("invSub");
  sub.style.display="none";
  sub.innerHTML="";
}
function sechead(t){return '<div class="sechead">'+t+"</div>"}
function cardKit(k){
  const locked=!kitUnlocked(k.id);
  return '<div class="card'+(locked?" locked":"")+'" data-kit="'+k.id+'"><img alt="" data-tk="k" data-id="'+k.id+'"><span class="eqm"></span><div class="cn">'+esc(kitName(k))+"</div>"+(locked?'<div class="lk">BLOQUEADO</div>':"")+"</div>";
}
function cardPiece(L,p){
  const locked=!pieceUnlocked(L,p.id);
  return '<div class="card'+(locked?" locked":"")+'" data-piece="'+p.id+'"><img alt="" data-tk="p" data-id="'+p.id+'"><span class="eqm"></span><div class="cn">'+esc(p.n)+"</div>"+(locked?'<div class="lk">BLOQUEADA</div>':"")+"</div>";
}
function grid(){
  const L=LN(), g=$("invGrid"), myGen=++gen;
  g.classList.toggle("home",view==="home");
  if(view==="home"){
    g.innerHTML='<div class="homecard" data-go="itens"><h3>ITENS</h3><p>Objetos coletados ou adquiridos no jogo · '+BAG.size+' tipo(s)</p></div><div class="homecard" data-go="roupas"><h3>ROUPAS</h3><p>Trajes do personagem · '+unlockedKits.size+" disponível(is)</p></div>";
    g.scrollTop=0;return;
  }
  if(!L){g.innerHTML='<p class="emptyMsg">Equipamentos indisponíveis.</p>';return}
  if(view==="itens"){
    const list=[...BAG.values()];
    g.innerHTML=list.length?list.map(it=>'<div class="card" data-item="'+esc(it.id)+'"><div class="ibox" style="position:relative">'+iconImg(it.id)+'<span style="position:absolute;right:4px;bottom:2px;font-size:12px;color:#f0c35a;text-shadow:0 1px 2px #000">×'+it.qty+'</span></div><div class="cn">'+esc(it.n)+"</div></div>").join(""):'<p class="emptyMsg">Nenhum item coletado ainda.<br><span>Os objetos encontrados no jogo aparecerão aqui.</span></p>';
    g.scrollTop=0;markCards();return;
  }
  /* view === "roupas" */
  if(kitOpen){
    const k=L.KITS.find(x=>x.id===kitOpen);
    if(!k){kitOpen=null;return grid()}
    const parts=k.ids.map(id=>L.byId[id]).filter(Boolean);
    const slots=[...new Set(parts.map(p=>p.slot))].sort((a,b)=>SLOT_ORDER.indexOf(a)-SLOT_ORDER.indexOf(b));
    let h=sechead(esc(kitName(k))+" · "+parts.length+' peça(s) <button class="tab" data-back="1" style="margin-left:auto">← TRAJES</button>');
    for(const sl of slots){
      h+=sechead(esc(SLOT_LABEL[sl]||sl)).replace('class="sechead"','class="sechead sub"');
      h+=parts.filter(p=>p.slot===sl).map(p=>cardPiece(L,p)).join("");
    }
    g.innerHTML=h;
  }else{
    const kits=L.KITS.filter(k=>kitUnlocked(k.id));
    g.innerHTML=kits.length?kits.map(cardKit).join(""):'<p class="emptyMsg">Nenhum traje disponível.</p>';
  }
  g.scrollTop=0;
  markCards();
  loadThumbs(myGen);
}
function loadThumbs(myGen){
  const imgs=[...$("invGrid").querySelectorAll("img[data-tk]")];
  let i=0;
  const step=()=>{
    if(myGen!==gen||!open||i>=imgs.length)return;
    const im=imgs[i++], L=LN();
    try{
      if(L&&!im.src){const src=im.dataset.tk==="k"?L.kitThumb(im.dataset.id):L.thumb(im.dataset.id);if(src)im.src=src}
    }catch(e){}
    setTimeout(step,0);
  };
  step();
}
function markCards(){
  const L=LN();if(!L)return;
  document.querySelectorAll("#invGrid .card").forEach(c=>{
    const type=c.dataset.kit?"kit":c.dataset.piece?"piece":c.dataset.item?"item":null;
    if(!type)return;
    const id=c.dataset.kit||c.dataset.piece||c.dataset.item;
    c.classList.toggle("sel",!!sel&&sel.type===type&&sel.id===id);
    const worn=type==="kit"?kitWorn(L,id):type==="piece"?L.S.ids.indexOf(id)>=0:false;
    const m=c.querySelector(".eqm");if(m)m.textContent=worn?"✓":"";
  });
}
function info(){
  const L=LN();if(!L)return;
  const name=$("invName"), box=$("invInfo"), eq=$("invEq"), rm=$("invRm");
  const btns=(eqTxt,eqOn,rmTxt,rmOn)=>{eq.textContent=eqTxt;eq.disabled=!eqOn;rm.textContent=rmTxt;rm.disabled=!rmOn};
  if(view==="home"){name.textContent="Escolha uma categoria";box.innerHTML="";btns("EQUIPAR · E",false,"REMOVER · R",false);return}
  if(view==="itens"){
    const it=sel&&sel.type==="item"?BAG.get(sel.id):null;
    if(!it){name.textContent="Selecione um item";box.innerHTML="Itens coletados ficam aqui.";btns("EQUIPAR · E",false,"REMOVER · R",false);return}
    name.textContent=it.n;box.innerHTML="Quantidade: "+it.qty+(it.desc?"<br>"+esc(it.desc):"");btns("EQUIPAR · E",false,"REMOVER · R",false);return;
  }
  if(sel&&sel.type==="kit"){
    const k=L.KITS.find(x=>x.id===sel.id);
    if(k){
      const unl=kitUnlocked(k.id), worn=kitWorn(L,k.id);
      const parts=k.ids.map(id=>L.byId[id]).filter(Boolean).sort((a,b)=>SLOT_ORDER.indexOf(a.slot)-SLOT_ORDER.indexOf(b.slot));
      name.textContent=kitName(k);
      box.innerHTML="Roupa completa · "+k.ids.length+" peças<br>"+(unl?'<span class="gold">Desbloqueada</span>':"Bloqueada")+" · "+(worn?'<b class="gold">Vestida agora</b>':"Não vestida")+'<div class="partlist">'+parts.map(p=>esc(SLOT_LABEL[p.slot]||p.slot)+': <span class="gold">'+esc(p.n)+"</span>").join("<br>")+"</div>";
      btns(unl?"USAR TRAJE · E":"BLOQUEADO",unl&&!worn,"TIRAR TRAJE · R",L.S.ids.length>0);return;
    }
  }
  if(sel&&sel.type==="piece"){
    const p=L.byId[sel.id];
    if(p){
      const unl=pieceUnlocked(L,p.id), worn=L.S.ids.indexOf(p.id)>=0;
      const ks=kitsWithPiece(L,p.id).map(k=>kitName(k));
      name.textContent=p.n;
      box.innerHTML="Local: "+esc(SLOT_LABEL[p.slot]||p.slot)+"<br>"+(unl?"Desbloqueada":"Bloqueada")+" · "+(worn?'<b class="gold">Equipada</b>':"Não equipada")+(ks.length?"<br>Traje: "+esc(ks.slice(0,3).join(", "))+(ks.length>3?"…":""):"");
      btns(unl?"EQUIPAR · E":"BLOQUEADA",unl&&!worn,"REMOVER · R",worn);return;
    }
  }
  name.textContent="Selecione uma roupa";
  box.innerHTML=kitOpen?"Selecione uma peça ou o traje completo.":"Escolha um traje para ver suas peças.";
  btns("EQUIPAR · E",false,"REMOVER · R",false);
}
function worn(){
  const L=LN(), ids=L?L.S.ids:[];
  $("invWorn").innerHTML=ids.length?ids.map(id=>{const p=L.byId[id];return p?"<div>"+esc(SLOT_LABEL[p.slot]||p.slot)+': <span class="gold">'+esc(p.n)+"</span></div>":""}).join(""):"<div>Traje original</div>";
}
function ensurePrev(){
  const T=TH();if(!T)return null;
  if(!prev){
    const r=new T.WebGLRenderer({canvas:pCv,antialias:true,alpha:true});
    r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));r.setClearColor(0,0);
    const s=new T.Scene();s.add(new T.AmbientLight(16777215,.65));
    const d=new T.DirectionalLight(16773590,1.4);d.position.set(3,5,6);s.add(d);
    const d2=new T.DirectionalLight(10470632,.45);d2.position.set(-4,2,-3);s.add(d2);
    prev={r,s,cam:new T.PerspectiveCamera(30,1,.1,100),root:null};
  }
  return prev;
}
function buildPreview(){
  const L=LN(), T=TH(), rig=window.__game&&window.__game.getRig&&window.__game.getRig(), pv=ensurePrev();
  if(!L||!pv||!rig)return;
  if(pv.root)pv.s.remove(pv.root);
  const clone=rig.clone(true);
  clone.traverse(o=>{for(const c of[...o.children])(c.userData&&c.userData.eg||c.children.some(x=>x.userData&&x.userData.eg))&&o.remove(c)});
  clone.position.set(0,0,0);clone.rotation.set(0,rot,0);
  const bone=n=>clone.getObjectByName(n);
  bone("Bone_Hips")&&rig.baseHipY!=null&&(bone("Bone_Hips").position.y=rig.baseHipY);
  ["Bone_Hips","Bone_Spine","Bone_Neck","Bone_Head","Bone_UpperLeg_L","Bone_UpperLeg_R","Bone_LowerLeg_L","Bone_LowerLeg_R","Bone_Ankle_L","Bone_Ankle_R"].forEach(n=>{const b=bone(n);b&&b.rotation.set(0,0,0)});
  const pose={Bone_Shoulder_L:[0,0,.1],Bone_Shoulder_R:[0,0,-.1],Bone_Elbow_L:[-.1,0,0],Bone_Elbow_R:[-.1,0,0]};
  for(const n in pose){const b=bone(n);b&&b.rotation.set(pose[n][0],pose[n][1],pose[n][2])}
  const kit=view==="roupas"&&sel&&sel.type==="kit"?L.KITS.find(k=>k.id===sel.id):null;
  let ids;
  if(kit)ids=kit.ids.slice();
  else{
    ids=L.S.ids.slice();
    const pc=view==="roupas"&&sel&&sel.type==="piece"?L.byId[sel.id]:null;
    if(pc){if(pc.slot!=="acc")ids=ids.filter(t=>L.byId[t].slot!==pc.slot);if(ids.indexOf(pc.id)<0)ids.push(pc.id)}
  }
  for(const id of ids)for(const part of L.parts(id)){const b=bone(BONE[part[0]]);b&&b.add(part[1].clone())}
  pv.root=clone;pv.s.add(clone);
  const box=(new T.Box3).setFromObject(clone),c=box.getCenter(new T.Vector3),size=box.getSize(new T.Vector3);
  const dist=Math.max(size.y,.5)/(2*Math.tan(pv.cam.fov*Math.PI/360))*1.2;
  pv.cam.position.set(0,c.y,dist);pv.cam.lookAt(0,c.y,0);
}
function renderNow(){
  if(!open||!prev||!prev.root)return;
  const w=pCv.clientWidth,h=pCv.clientHeight;
  if(w&&h){prev.r.setSize(w,h,false);prev.cam.aspect=w/h;prev.cam.updateProjectionMatrix();prev.r.render(prev.s,prev.cam)}
}
function renderAll(){renderNav();renderSub();grid();info();worn();buildPreview();renderNow()}

/* ---- Ações ---- */
function save(){const L=LN();if(L)try{localStorage.setItem(SAVE_KEY,JSON.stringify(L.S.ids))}catch(e){}}
function after(){save();markCards();info();worn();buildPreview();renderNow()}
function equipSel(){
  const L=LN();if(!L||!sel)return;
  if(sel.type==="kit"){if(!kitUnlocked(sel.id))return;L.kit(sel.id)}
  else if(sel.type==="piece"){if(!pieceUnlocked(L,sel.id))return;L.equip(sel.id)}
  else return;
  after();
}
function removeSel(){
  const L=LN();if(!L||!sel)return;
  if(sel.type==="kit")L.clear();
  else if(sel.type==="piece")L.unequip(sel.id);
  else return;
  after();
}
function goHome(){view="home";kitOpen=null;sel=null;renderAll()}
function back(){
  if(kitOpen){kitOpen=null;sel=null;renderAll();return true}
  if(view!=="home"){goHome();return true}
  return false;
}
function setOpen(v){
  if(v===open)return;
  const dc=window.__deathCine;
  if(v&&dc&&dc.busy&&dc.busy())return;
  open=v;window.__invOpen=v;
  if(v){
    const keys=window.__game&&window.__game.keys&&window.__game.keys();
    if(keys)for(const k in keys)keys[k]=false;
    document.pointerLockElement&&document.exitPointerLock();
    root.classList.add("on");
    view="home";kitOpen=null;sel=null;filter="all";
    renderAll();
  }else{root.classList.remove("on");save()}
}

/* ---- Eventos ---- */
$("invNav").onclick=e=>{const t=e.target.closest(".tab");if(t&&t.dataset.nav==="home")goHome()};
$("invSub").onclick=e=>{const t=e.target.closest(".tab");if(t){filter=t.dataset.f;renderSub();grid();info();renderNow()}};
$("invGrid").onclick=e=>{
  const go=e.target.closest("[data-go]");
  if(go){view=go.dataset.go;filter="all";kitOpen=null;sel=null;renderAll();return}
  if(e.target.closest("[data-back]")){kitOpen=null;sel=null;renderAll();return}
  const c=e.target.closest(".card");if(!c)return;
  if(c.dataset.kit){kitOpen=c.dataset.kit;sel={type:"kit",id:c.dataset.kit};renderAll();return}
  if(c.dataset.piece){sel={type:"piece",id:c.dataset.piece}}
  else if(c.dataset.item){sel={type:"item",id:c.dataset.item}}
  else return;
  markCards();info();buildPreview();renderNow();
};
$("invX").onclick=()=>setOpen(false);
$("invEq").onclick=()=>equipSel();
$("invRm").onclick=()=>removeSel();
pCv.addEventListener("pointerdown",e=>{dragX=e.clientX;window.__safeCapture(pCv,e.pointerId)});
pCv.addEventListener("pointermove",e=>{if(dragX===null)return;rot+=.012*(e.clientX-dragX);dragX=e.clientX;if(prev&&prev.root)prev.root.rotation.y=rot;renderNow()});
const endDrag=()=>{dragX=null};
pCv.addEventListener("pointerup",endDrag);pCv.addEventListener("pointercancel",endDrag);
addEventListener("keydown",e=>{
  if(e.code==="Tab"){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)setOpen(!open);return}
  if(!open)return;
  e.stopImmediatePropagation();
  if(e.repeat)return;
  if(e.code==="KeyE")equipSel();
  else if(e.code==="KeyR")removeSel();
  else if(e.code==="Escape"){if(!back())setOpen(false)}
},true);

/* ---- Restauração do equipamento salvo (respeita os desbloqueios) ---- */
try{
  const saved=localStorage.getItem(SAVE_KEY)||"HERO";
  if(saved){
    let tries=0;
    const t=setInterval(()=>{
      const L=LN();
      if(L&&window.__game&&window.__game.getRig&&window.__game.getRig()){
        clearInterval(t);
        try{
          if(saved==="HERO")L.kit("o_hero");
          else L.setIds(JSON.parse(saved).filter(id=>pieceUnlocked(L,id)));
          save();
        }catch(e){}
      }else if(++tries>240)clearInterval(t);
    },250);
  }
}catch(e){}
})();
