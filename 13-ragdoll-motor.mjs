
import * as THREE from 'three';
// Motor de ragdoll por partículas: o mesmo usado pela cobra e pelo escorpião
const e=THREE.Vector3, r=1/60;
class RagEngine{constructor(t){this.floor=t,this.p=[],this.q=[],this.r=[],this.im=[],this.rest=[],this.tw=[],this.fl=[],this.links=[],this.mins=[],this.pairs=[],this.anchors=[],this.linked=new Set,this.pk=new Set,this.sim=!1,this.asleep=!1,this.still=0,this.fric=.4,this.tonus=0,this.iter=12,this.g=-14,this.damp=.996,this.acc=0,this.onIter=null}add(t,o,n,a,s,i){const r=this.p.length;return this.p.push(new e(t,o,n)),this.q.push(new e(t,o,n)),this.r.push(a),this.im.push(1/s),this.rest.push(new e(t,o,n)),this.tw.push(i||0),this.fl.push(0),r}dist(t,e){return this.rest[t].distanceTo(this.rest[e])}link(t,e){this.links.push([t,e,this.dist(t,e)]),this.linked.add(t+"_"+e),this.linked.add(e+"_"+t)}minRel(t,e,o){this.mins.push([t,e,this.dist(t,e)*o])}anchor(t,e){this.im[t]=0,this.anchors.push([t,e])}addPair(t,e){t===e||this.linked.has(t+"_"+e)||this.pk.has(t+"_"+e)||(this.pk.add(t+"_"+e),this.pk.add(e+"_"+t),this.pairs.push([t,e,.9*(this.r[t]+this.r[e])]))}pairsBetween(t,e){for(const o of t)for(const t of e)this.addPair(o,t)}pairsSelf(t,e){for(let o=0;o<t.length;o++)for(let n=o+e;n<t.length;n++)this.addPair(t[o],t[n])}kick(t,e){this.im[t]&&(this.q[t].addScaledVector(e,-r),this.asleep=!1,this.still=0)}kill(){this.sim=!0,this.asleep=!1,this.still=0,this.tonus=1,this.acc=0}advance(t){if(!this.sim)return;if(this.tonus>0&&(this.tonus=Math.max(0,this.tonus-t/.9)),this.asleep)return;this.acc+=Math.min(t,.05);let e=0;for(;this.acc>=r&&e<8;)this.step(),this.acc-=r,e++;8===e&&(this.acc=0)}step(){const t=this.p,e=this.q,o=this.im,n=this.r,a=this.fl,s=t.length,i=this.g*r*r;for(let e=0;e<s;e++)a[e]=this.floor(t[e].x,t[e].z)+n[e];for(let n=0;n<s;n++){if(!o[n])continue;const a=t[n],s=e[n],r=(a.x-s.x)*this.damp,l=(a.y-s.y)*this.damp,c=(a.z-s.z)*this.damp;s.copy(a),a.x+=r,a.y+=l+i,a.z+=c}if(this.tonus>0){const e=.018*this.tonus*this.tonus;for(let n=0;n<s;n++)o[n]&&this.tw[n]>0&&t[n].lerp(this.rest[n],e*this.tw[n])}for(let e=0;e<this.iter;e++){this.onIter&&this.onIter();for(const[e,o]of this.anchors)o(t[e]);for(const[e,n,a]of this.links){const s=t[e],i=t[n],r=i.x-s.x,l=i.y-s.y,c=i.z-s.z,h=Math.sqrt(r*r+l*l+c*c);if(h<1e-9)continue;const d=o[e],u=o[n],p=d+u;if(!p)continue;const f=(h-a)/(h*p);s.x+=r*f*d,s.y+=l*f*d,s.z+=c*f*d,i.x-=r*f*u,i.y-=l*f*u,i.z-=c*f*u}for(const[e,n,a]of this.mins){const s=t[e],i=t[n],r=i.x-s.x,l=i.y-s.y,c=i.z-s.z,h=Math.sqrt(r*r+l*l+c*c);if(h>=a||h<1e-9)continue;const d=o[e],u=o[n],p=d+u;if(!p)continue;const f=(h-a)/(h*p);s.x+=r*f*d,s.y+=l*f*d,s.z+=c*f*d,i.x-=r*f*u,i.y-=l*f*u,i.z-=c*f*u}for(const[e,n,a]of this.pairs){const s=t[e],i=t[n],r=i.x-s.x,l=i.y-s.y,c=i.z-s.z,h=Math.sqrt(r*r+l*l+c*c);if(h>=a)continue;const d=o[e],u=o[n],p=d+u;if(!p)continue;if(h<1e-9){s.y+=.001;continue}const f=(h-a)/(h*p);s.x+=r*f*d,s.y+=l*f*d,s.z+=c*f*d,i.x-=r*f*u,i.y-=l*f*u,i.z-=c*f*u}for(let e=0;e<s;e++)o[e]&&t[e].y<a[e]&&(t[e].y=a[e])}let l=0;for(let n=0;n<s;n++){if(!o[n])continue;const s=t[n],i=e[n];s.y<=a[n]+.001&&(i.x+=(s.x-i.x)*this.fric,i.z+=(s.z-i.z)*this.fric,i.y>s.y&&(i.y=s.y));const r=Math.abs(s.x-i.x)+Math.abs(s.y-i.y)+Math.abs(s.z-i.z);r>l&&(l=r)}l<3e-4&&0===this.tonus?this.still++:this.still=0,this.still>90&&(this.asleep=!0)}}
/* Morte de jacaré e águia: o próprio modelo 3D cai (gravidade, quique, tombamento)
   e as partes articuladas (pernas, asas, mandíbula, cabeça e cauda) ficam moles. */
const bodies=[];
window.__deathBodies=bodies; // gancho de teste
const PROF={
  croc:{up:.32,side:.14,roll:Math.PI/2},
  eagle:{up:.24,side:.10,roll:Math.PI/2}
};
function joint(list,o,ax,target,k,c){
  if(o&&o.rotation&&o.rotation[ax]!==undefined) list.push({o,ax,target,v:0,k,c});
}
function stepJoints(list,dt){
  for(const j of list){
    const x=j.o.rotation[j.ax];
    const a=(j.target-x)*j.k-j.v*j.c;
    j.v+=a*dt;
    j.o.rotation[j.ax]=x+j.v*dt;
  }
}
// listas e grupos: o modelo do jogo não usa o mesmo formato para todos os membros
function listOf(v){return Array.isArray(v)?v:(v?[v]:[]);}
function startBody(kind,obj,root,gy){
  const rig=obj.rig;
  if(!rig||!rig.legs)throw new Error('rig do '+kind+' sem pernas');
  const joints=[];
  if(kind==='croc'){
    listOf(rig.legs).forEach(l=>{
      const s=l.side||1;
      joint(joints,l.hip,'x',0,6,2.5);
      joint(joints,l.hip,'z',.35*s,6,2.5);
      joint(joints,l.knee,'x',0,6,2.5);
    });
    joint(joints,rig.jaw,'x',.7,4,2.5);
    joint(joints,rig.head,'x',.25,4,2.5);
    listOf(rig.tail).forEach(t=>joint(joints,t,'y',0,4,2));
  }else{
    listOf(rig.legs).forEach(l=>{joint(joints,l,'x',0,6,2.5);});
    listOf(rig.wings).forEach(w=>{
      joint(joints,w.S,'z',0,4,2.5);
      joint(joints,w.W,'x',0,4,2.5);
      joint(joints,w.O,'z',0,4,2.5);
    });
    joint(joints,rig.head,'x',.4,4,2.5);
    joint(joints,rig.tail,'x',0,4,2.5);
  }
  root.rotation.order='YXZ';
  const p=PROF[kind];
  if(!p)throw new Error('tipo sem perfil: '+kind);
  return {
    kind,root,joints,alive:true,gy,
    x:root.position.x,y:root.position.y,z:root.position.z,
    vy:0,yaw:root.rotation.y,pitch:root.rotation.x,roll:root.rotation.z,
    rollV:0,pitchV:0,up:p.up,side:p.side,targetRoll:p.roll
  };
}

/* ---------- ragdoll da águia (partículas, como cobra e escorpião) ---------- */
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
function startEagleRag(obj,root){
  const rig=obj.rig, F=rig.F;
  root.updateMatrixWorld(true);
  const S=window.__world&&window.__world.surfaceAt;
  const eng=new RagEngine((x,z)=>{const g=S?S(x,z):NaN;return Number.isFinite(g)?g:(obj.gU??obj.y);});
  eng.fric=.6; eng.damp=.994;
  const P={};
  const add=(name,v,rad,mass,tw)=>{P[name]=eng.add(v.x,v.y,v.z,rad,mass,tw);};
  const wp=o=>o.getWorldPosition(V3(0,0,0));
  const lp=(o,x,y,z)=>o.localToWorld(V3(x,y,z));
  // corpo: cabeça, peito, abdômen e cauda
  add('head',wp(rig.head),.12,.6,.2);
  add('bf',lp(F,0,.1,.6),.2,1.2,.6);
  add('bb',lp(F,0,0,-.4),.2,1.2,.6);
  add('tb',lp(F,0,0,-.62),.08,.4,.5);
  add('tt',lp(F,0,0,-1.5),.05,.3,.4);
  // asas: ombro, cotovelo e ponta
  const wings=listOf(rig.wings);
  wings.forEach((w,i)=>{
    add('sh'+i,wp(w.S),.08,.6,.5);
    add('el'+i,w.W.localToWorld(V3(1.15,0,-.05)),.05,.4,.5);
    add('tp'+i,w.O.localToWorld(V3(1.0,0,0)),.04,.3,.5);
  });
  // pernas: quadril, tornozelo e dedo
  const legs=listOf(rig.legs);
  legs.forEach((Lg,i)=>{
    add('hip'+i,wp(Lg),.08,.5,.6);
    add('an'+i,lp(Lg,0,-.34,-.02),.04,.3,.6);
    add('toe'+i,lp(Lg,0,-.34,.3),.03,.2,.6);
  });
  // ligações (distâncias de repouso tiradas da pose atual)
  const link=(a,b)=>eng.link(P[a],P[b]);
  link('head','bf'); link('bf','bb'); link('bb','tb'); link('tb','tt'); link('head','bb');
  wings.forEach((w,i)=>{ link('bf','sh'+i); link('sh'+i,'el'+i); link('el'+i,'tp'+i); link('sh'+i,'bb'); });
  legs.forEach((Lg,i)=>{ link('bb','hip'+i); link('hip'+i,'an'+i); link('an'+i,'toe'+i); link('hip'+i,'tb'); });
  eng.kill();                 // músculos relaxam uma única vez: o corpo cai a partir da pose atual
  // pontos de fixação: cada peça fica presa ao corpo nessa posição local; as partículas só dão a direção
  const anc={head:rig.head.position.clone(), tail:rig.tail.position.clone(),
             wings:wings.map(w=>w.S.position.clone()), legs:legs.map(Lg=>Lg.position.clone())};
  return {kind:'eagleRag',obj,root,rig,eng,P,wings:wings.length,legs:legs.length,alive:true,anc};
}
function ragPos(rec,name){const q=rec.eng.p[rec.P[name]];return V3(q.x,q.y,q.z);}
function eagleFrame(rec){
  const bf=ragPos(rec,'bf'), bb=ragPos(rec,'bb');
  const center=bf.clone().add(bb).multiplyScalar(.5);
  // quadro do corpo: z = da cauda para a cabeça; x = do lado esquerdo para o direito
  const fz=bf.clone().sub(bb); if(fz.lengthSq()<1e-10)return null; fz.normalize();
  const side=rec.wings>1?ragPos(rec,'sh1').sub(ragPos(rec,'sh0')):V3(1,0,0);
  side.addScaledVector(fz,-side.dot(fz)); if(side.lengthSq()<1e-10)return null; side.normalize();
  const fy=new THREE.Vector3().crossVectors(fz,side).normalize();
  const fx=new THREE.Vector3().crossVectors(fy,fz).normalize();
  return {center,fx,fy,fz};
}
function setEagleRoot(rec,fr){
  const R=rec.root;
  R.position.copy(fr.center);
  R.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(fr.fx,fr.fy,fr.fz));
  R.updateMatrixWorld(true);
}
// quanto o ponto mais baixo preso ao corpo está abaixo do terreno (com margem de 2 cm)
function attachDeficit(rec,S){
  if(!S)return 0;
  const F=rec.rig.F, A=rec.anc, m=.02;
  const pts=[A.head, ...A.legs, ...A.wings, A.tail];
  let worst=Infinity;
  for(const p of pts){
    const w=F.localToWorld(p.clone());
    const c=w.y-S(w.x,w.z);
    if(Number.isFinite(c)&&c<worst)worst=c;
  }
  return Number.isFinite(worst)&&worst<m?m-worst:0;
}
function stepEagleRag(rec,dt){
  if(!rec.alive)return;
  const eng=rec.eng;
  eng.advance(dt);            // o corpo já está solto (kill na criação): cai e colide com o terreno
  // correção final: o motor mede o terreno no início do passo; aqui garante que nenhuma partícula
  // termina abaixo do terreno real sob ela (em encostas, ela pode andar um pouco na horizontal)
  const S=window.__world&&window.__world.surfaceAt;
  let contacts=0;
  if(S)for(let i=0;i<eng.p.length;i++){
    const q=eng.p[i], pv=eng.q[i], g=S(q.x,q.z);
    if(!Number.isFinite(g))continue;
    const fl=g+eng.r[i];
    // em contato com o chão: a partícula para (velocidade vertical zerada) e a horizontal é amortecida, sem quique
    if(q.y<fl+1e-3){ q.y=Math.max(q.y,fl); pv.y=q.y; pv.x=q.x-(q.x-pv.x)*.6; pv.z=q.z-(q.z-pv.z)*.6; contacts++; }
  }
  // com o corpo apoiado (duas ou mais partes no chão), a velocidade vertical de tudo é zerada: não há quique no pouso
  if(contacts>=2) for(let i=0;i<eng.p.length;i++) eng.q[i].y=eng.p[i].y;
  let fr=eagleFrame(rec); if(!fr)return;
  setEagleRoot(rec,fr);
  // peças presas ao corpo (cabeça, quadris, ombros, base da cauda) também não podem ficar abaixo do terreno:
  // se alguma ficar, o corpo inteiro sobe o mínimo necessário (as partículas são empurradas juntas)
  const deficit=attachDeficit(rec,S);
  if(deficit>0){
    for(const q of eng.p)q.y+=deficit;
    for(const pv of eng.q)pv.y+=deficit; // mesma correção na posição anterior: não cria velocidade
    fr=eagleFrame(rec); if(!fr)return;
    setEagleRoot(rec,fr);
  }
  const F=rec.rig.F;
  const L=v=>F.worldToLocal(v.clone());
  // direção do ponto de fixação (local ao corpo) até a partícula; 'def' se a partícula coincidir com o ponto
  const dirFrom=(anchor,name,def)=>{const v=L(ragPos(rec,name)).sub(anchor); return v.lengthSq()<1e-10?def.clone():v.normalize();};
  const A=rec.anc;
  // cabeça: presa ao corpo (não se move sozinha)
  rec.rig.head.quaternion.identity();
  // cauda: presa na base, aponta para a ponta
  rec.rig.tail.position.copy(A.tail);
  rec.rig.tail.quaternion.setFromUnitVectors(V3(0,0,-1),dirFrom(A.tail,'tt',V3(0,0,-1)));
  // asas: presas no ombro, orientadas para o cotovelo
  listOf(rec.rig.wings).forEach((w,i)=>{
    w.S.position.copy(A.wings[i]);
    const d=dirFrom(A.wings[i],'el'+i,V3(1,0,0)).multiplyScalar(w.s);
    w.S.quaternion.setFromUnitVectors(V3(1,0,0),d.lengthSq()>1e-10?d.normalize():V3(1,0,0));
  });
  // pernas: presas no quadril do corpo, orientadas para o tornozelo
  listOf(rec.rig.legs).forEach((Lg,i)=>{
    Lg.position.copy(A.legs[i]);
    Lg.quaternion.setFromUnitVectors(V3(0,-1,0),dirFrom(A.legs[i],'an'+i,V3(0,-1,0)));
  });
}
function eagleRagCenter(rec,out){
  const bf=ragPos(rec,'bf'), bb=ragPos(rec,'bb');
  return out.set((bf.x+bb.x)/2,(bf.y+bb.y)/2,(bf.z+bb.z)/2);
}

const _box=new THREE.Box3();
// gancho de depuração: altura mínima da caixa do corpo
window.__bodyMinY=(root)=>{_box.setFromObject(root);return _box.isEmpty()?null:_box.min.y;};
// altura do terreno real sob a área ocupada pelo corpo (maior ponto, para nunca atravessar o chão)
function terrainUnder(b,fallback){
  const S=window.__world&&window.__world.surfaceAt;
  if(!S)return fallback;
  let m=-Infinity;
  const N=5;
  for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){
    const x=b.min.x+(b.max.x-b.min.x)*i/N, z=b.min.z+(b.max.z-b.min.z)*j/N;
    const h=S(x,z);
    if(Number.isFinite(h)&&h>m)m=h;
  }
  return m===-Infinity?fallback:m;
}
function applyPose(r){
  r.root.position.set(r.x,r.y,r.z);
  r.root.rotation.set(r.pitch,r.yaw,r.roll,'YXZ');
}
function liftAboveTerrain(r){
  _box.setFromObject(r.root);
  if(_box.isEmpty())return 0;
  const lift=terrainUnder(_box,r.gy)-_box.min.y;
  if(lift>0){r.y+=lift;applyPose(r);return lift;}
  return 0;
}
function stepBody(r,dt){
  if(!r.alive)return;
  // gravidade
  r.vy-=9.8*dt;
  r.y+=r.vy*dt;
  applyPose(r);
  // contato: a parte mais baixa do corpo (pernas, asas, cauda incluídas) não pode ficar abaixo do terreno
  const lift=liftAboveTerrain(r);
  if(lift>0)r.vy=r.vy<-.5?-r.vy*.2:0;
  const grounded=lift>0;
  // tombamento até ficar de lado
  const k=grounded?5:1.2;
  r.rollV+=((r.targetRoll-r.roll)*k-r.rollV*2.2)*dt;
  r.roll+=r.rollV*dt;
  r.pitchV+=(-r.pitch*k-r.pitchV*2.2)*dt;
  r.pitch+=r.pitchV*dt;
  applyPose(r);
  // se a rotação empurrou alguma parte para dentro do chão, o corpo sobe de novo
  if(liftAboveTerrain(r)>0)r.vy=0;
}
let last=performance.now();
function stepAll(dt){
  for(const r of bodies){
    if(!r.alive)continue;
    try{ if(r.kind==='eagleRag') stepEagleRag(r,dt); else { stepJoints(r.joints,dt); stepBody(r,dt); } }
    catch(err){ r.alive=false; console.error('[morte] erro no corpo, parado:',err); }
  }
}
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min((now-last)/1000,1/30);
  last=now;
  if(!window.__deathManual)stepAll(dt);
}
// ganchos de teste: avanço manual da física (não muda o jogo normal)
window.__deathStepAll=stepAll;
requestAnimationFrame(frame);

// alvos de flecha: jacarés (3 flechas) e águias (1 flecha)
window.__bigTargets=function(list){
  const cr=window.__crocs&&window.__crocs.active?window.__crocs.active():[];
  for(const c of cr){ if(c&&c.rig&&c.rig.top) list.push({kind:'croc',obj:c,root:c.rig.top}); }
  for(const c of (window.__eagles||[])){ if(c&&c.root) list.push({kind:'eagle',obj:c,root:c.root}); }
};
window.__bigHit=function(o){
  const obj=o.obj;
  if(!obj||obj.__dead||!o.root)return;
  const need=o.kind==='croc'?3:1;
  if((obj.__hits||0)+1<need){obj.__hits=(obj.__hits||0)+1;return;}
  const gy=o.kind==='croc'?(obj.floor??obj.y):(obj.gU??obj.y);
  let rec;
  try{ rec= o.kind==='eagle' ? startEagleRag(obj,o.root) : startBody(o.kind,obj,o.root,gy); }
  catch(err){ console.error('[morte] não foi possível criar o corpo:',err); return; }
  // só agora o animal sai da IA (se o corpo falhasse, ele continuaria vivo e voando)
  obj.__dead=true;
  const arr=o.kind==='croc'?window.__crocs.active():window.__eagles;
  const idx=arr.indexOf(obj); if(idx>=0)arr.splice(idx,1);
  bodies.push(rec);
  if(window.__lootAddEntry)window.__lootAddEntry({kind:o.kind,alive:()=>rec.alive,pos:(out)=> rec.kind==='eagleRag' ? eagleRagCenter(rec,out) : out.set(rec.x,rec.y,rec.z)});
};

