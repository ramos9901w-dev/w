
import * as THREE from 'three';
const CANNON = window.CANNON;
const TERRAIN_SIZE=2000, NPC_RADIUS=0.62, NPC_WALK_SPEED=1.4, NPC_CAMEL_RADIUS=1.6, NPC_CAMEL_FLEE_SPEED=0,
      NPC_LEAD_DIST=0, NPC_LEAD_TELEPORT=1e9, CAMEL_GROUND_OFFSET=0;
const npcs=[];
const player={pos:{x:0,y:0,z:0},dead:false,_respawning:false,_deathRagProxy:null};
let mountState='none', camelState={pos:{x:0,z:0},rotation:0}, camelGroup=null, characterRig=null,
    horseFree={mode:null,timer:0,brake:1}, horseGaitLevel=0, mountProgress=0,
    revolverSystem={state:'HOLSTERED',mesh:null,bullets:[]}, WANTED_MISSION={active:false},
    BEY_SHOP=null, INVENTORY={open:false}, mission1Completed=true;
const isWorldMapOpen=()=>false, isInsideCityZone=()=>false, isMountedOrTransitioning=()=>false;
const getElevation=(x,z)=>{if(window.__surfaceStairs)return window.__surfaceStairs(x,z);const w=window.__world; return (w&&w.surfaceAt)?w.surfaceAt(x,z):0;};
function pushOutOfArenas(){} function resolveBodyAgainstBoxes(x,z){return {x:x,z:z};}
function spawnBloodAtHit(){} function triggerNPCFlee(){} function updatePlayerHealthHUD(){}
function resetPose(){} function resetRigPose(){} function applyPose(){} function resetPlayerPose(){}
function applyRidingPoseBlend(){} function applyGenericPose(){} function computeGenericPose(){return {};}
function attachRevolverToHolster(){} function detachRiderFromHorse(){} function setPlayerGait(){}
function placeCamelBehind(){} function createNPC(){return null;} function createNPCWeaponState(){return {};}
function ensureNPCWeaponMesh(){} function buildWesternRevolverMesh(){return new THREE.Group();}
function getPlayerAimVelocity(){return {x:0,z:0};} function updateCamelGroundPhysics(){}
function updateGenericCamelPose(){}

/* ===== bloco copiado do jogo mexicano ===== */
const NPC_IMPACT={MIN_SPEED:12.0,HIT_RADIUS:2.4,COOLDOWN:1.2,SETTLE_SPEED:0.35,SETTLE_TIME:0.55,GETUP_BLEND:0.35};let _npcRagWorld=null,_npcRagBodyMat=null,_npcRagGroundMat=null;const _NPC_GND_GRP=1,_NPC_RAG_GRP=2;function setupNpcRagdollPhysics(){if(_npcRagWorld||typeof CANNON==='undefined')return;_npcRagWorld=new CANNON.World();_npcRagWorld.gravity.set(0,-9.82,0);_npcRagWorld.solver.iterations=20;_npcRagWorld.solver.tolerance=0.001;_npcRagWorld.broadphase=new CANNON.NaiveBroadphase();_npcRagBodyMat=new CANNON.Material('npcRagMat');_npcRagGroundMat=new CANNON.Material('npcRagGnd');_npcRagWorld.addContactMaterial(new CANNON.ContactMaterial(_npcRagBodyMat,_npcRagGroundMat,{friction:0.95,restitution:0.01,contactEquationStiffness:1e8,contactEquationRelaxation:3}));_npcRagWorld.addContactMaterial(new CANNON.ContactMaterial(_npcRagBodyMat,_npcRagBodyMat,{friction:0.45,restitution:0.005,contactEquationStiffness:1e8,contactEquationRelaxation:3}));const g=new CANNON.Body({mass:0,material:_npcRagGroundMat});g.addShape(new CANNON.Plane());g.quaternion.setFromEuler(-Math.PI/2,0,0);g.collisionFilterGroup=_NPC_GND_GRP;g.collisionFilterMask=_NPC_RAG_GRP;_npcRagWorld.addBody(g);}
const _NPC_RAG_DAMP={hips:{linear:0.35,angular:0.72},spine:{linear:0.32,angular:0.70},neck:{linear:0.28,angular:0.65},head:{linear:0.30,angular:0.68},armUpper:{linear:0.28,angular:0.55},armLower:{linear:0.30,angular:0.58},hand:{linear:0.35,angular:0.50},legUpper:{linear:0.30,angular:0.62},legLower:{linear:0.32,angular:0.60},foot:{linear:0.38,angular:0.55}};function _npcDamp(key){const b=key.replace(/[LR]$/,'');return _NPC_RAG_DAMP[b]||{linear:0.12,angular:0.25};}
function _npcRagBoneDefs(rig){const defs=[{key:'hips',group:rig.hips,mass:14,parent:null,shape:'box'},{key:'spine',group:rig.spine,mass:18,parent:'hips',shape:'box'},{key:'neck',group:rig.neck,mass:1.2,parent:'spine',shape:'capsule'},{key:'head',group:rig.head,mass:5.0,parent:'neck',shape:'sphere'}];['armL','armR'].forEach(side=>{const limb=rig[side];if(!limb)return;const t=side==='armL'?'L':'R';defs.push({key:'armUpper'+t,group:limb.shoulder,mass:2.4,parent:'spine',shape:'capsule'});defs.push({key:'armLower'+t,group:limb.elbow,mass:1.5,parent:'armUpper'+t,shape:'capsule'});if(limb.hand)defs.push({key:'hand'+t,group:limb.hand,mass:0.55,parent:'armLower'+t,shape:'box'});});['legL','legR'].forEach(side=>{const limb=rig[side];if(!limb)return;const t=side==='legL'?'L':'R';defs.push({key:'legUpper'+t,group:limb.hip,mass:8.5,parent:'hips',shape:'capsule'});defs.push({key:'legLower'+t,group:limb.knee,mass:4.5,parent:'legUpper'+t,shape:'capsule'});if(limb.ankle)defs.push({key:'foot'+t,group:limb.ankle,mass:1.4,parent:'legLower'+t,shape:'box'});});return defs.filter(d=>d.group);}
const _nrBox=new THREE.Box3(),_nrBox2=new THREE.Box3();const _nrWP=new THREE.Vector3(),_nrWQ=new THREE.Quaternion(),_nrInv=new THREE.Quaternion();const _nrC=new THREE.Vector3(),_nrS=new THREE.Vector3();function _npcWorldBBox(root,boundarySet){_nrBox.makeEmpty();(function walk(node,isRoot){if(!isRoot&&boundarySet.has(node))return;if(node.isMesh&&node.geometry){if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();_nrBox2.copy(node.geometry.boundingBox).applyMatrix4(node.matrixWorld);_nrBox.union(_nrBox2);}
for(let i=0;i<node.children.length;i++)walk(node.children[i],false);})(root,true);return _nrBox;}
function _npcAddCapsule(body,radius,halfLength){const cyl=new CANNON.Cylinder(radius,radius,halfLength*2,8);const rq=new CANNON.Quaternion();rq.setFromEuler(0,0,Math.PI/2);body.addShape(cyl,new CANNON.Vec3(0,0,0),rq);body.addShape(new CANNON.Sphere(radius),new CANNON.Vec3(0,halfLength,0));body.addShape(new CANNON.Sphere(radius),new CANNON.Vec3(0,-halfLength,0));}
function buildNpcRagdoll(npc){setupNpcRagdollPhysics();if(!_npcRagWorld)return null;const rig=npc.rig;rig.updateMatrixWorld(true);const defs=_npcRagBoneDefs(rig);const boundary=new Set(defs.map(d=>d.group));const byKey={},bodies=[],constraints=[];defs.forEach(def=>{const box=_npcWorldBBox(def.group,boundary);def.group.getWorldPosition(_nrWP);def.group.getWorldQuaternion(_nrWQ);let size,center;if(box.isEmpty()){size=new THREE.Vector3(0.1,0.1,0.1);center=_nrWP.clone();}
else{size=box.getSize(_nrS.clone());center=box.getCenter(_nrC.clone());}
const hx=Math.max(0.04,size.x*0.38),hy=Math.max(0.04,size.y*0.46),hz=Math.max(0.04,size.z*0.38);_nrInv.copy(_nrWQ).invert();const localOff=center.clone().sub(_nrWP).applyQuaternion(_nrInv);const damp=_npcDamp(def.key);const body=new CANNON.Body({mass:def.mass,material:_npcRagBodyMat,linearDamping:damp.linear,angularDamping:damp.angular});if(def.shape==='sphere')body.addShape(new CANNON.Sphere(Math.max(hx,hy,hz)*0.8));else if(def.shape==='capsule'){const r=Math.max(0.04,Math.min(hx,hz)*0.8);_npcAddCapsule(body,r,Math.max(0.03,hy-r));}else body.addShape(new CANNON.Box(new CANNON.Vec3(hx,hy,hz)));body.position.copy(center);body.quaternion.set(_nrWQ.x,_nrWQ.y,_nrWQ.z,_nrWQ.w);body.collisionFilterGroup=_NPC_RAG_GRP;body.collisionFilterMask=_NPC_GND_GRP|_NPC_RAG_GRP;body.allowSleep=true;body.sleepSpeedLimit=0.15;body.sleepTimeLimit=0.9;_npcRagWorld.addBody(body);const entry={key:def.key,group:def.group,body,localOffsetToCoM:localOff,parentKey:def.parent};byKey[def.key]=entry;bodies.push(entry);});const hingeLimits=[];const _jw=new THREE.Vector3();function pivotIn(be,jw){const q=be.body.quaternion;const inv=new THREE.Quaternion(q.x,q.y,q.z,q.w).invert();const bp=be.body.position;return jw.clone().sub(new THREE.Vector3(bp.x,bp.y,bp.z)).applyQuaternion(inv);}
function addCone(child,parent,angle,twist){if(!child||!parent)return;child.group.getWorldPosition(_jw);const pc=pivotIn(child,_jw),pp=pivotIn(parent,_jw);const c=new CANNON.ConeTwistConstraint(child.body,parent.body,{pivotA:new CANNON.Vec3(pc.x,pc.y,pc.z),pivotB:new CANNON.Vec3(pp.x,pp.y,pp.z),axisA:CANNON.Vec3.UNIT_Y,axisB:CANNON.Vec3.UNIT_Y,angle:angle,twistAngle:twist,collideConnected:false});_npcRagWorld.addConstraint(c);constraints.push(c);}
function addHinge(child,parent,axisW,minA,maxA){if(!child||!parent)return;child.group.getWorldPosition(_jw);const pc=pivotIn(child,_jw),pp=pivotIn(parent,_jw);const cq=child.body.quaternion,pq=parent.body.quaternion;const cQ=new THREE.Quaternion(cq.x,cq.y,cq.z,cq.w);const pQ=new THREE.Quaternion(pq.x,pq.y,pq.z,pq.w);const aC=axisW.clone().applyQuaternion(cQ.clone().invert()).normalize();const aP=axisW.clone().applyQuaternion(pQ.clone().invert()).normalize();const c=new CANNON.HingeConstraint(child.body,parent.body,{pivotA:new CANNON.Vec3(pc.x,pc.y,pc.z),pivotB:new CANNON.Vec3(pp.x,pp.y,pp.z),axisA:new CANNON.Vec3(aC.x,aC.y,aC.z),axisB:new CANNON.Vec3(aP.x,aP.y,aP.z),collideConnected:false});_npcRagWorld.addConstraint(c);constraints.push(c);const relQuat0=pQ.clone().invert().multiply(cQ);hingeLimits.push({child:child,parent:parent,axisLocalChild:aC.clone(),relQuat0:relQuat0,minA:minA,maxA:maxA});}
addCone(byKey.spine,byKey.hips,0.14,0.08);addCone(byKey.neck,byKey.spine,0.22,0.14);addCone(byKey.head,byKey.neck,0.28,0.12);addCone(byKey.armUpperL,byKey.spine,Math.PI/2.4,Math.PI/12);addCone(byKey.armUpperR,byKey.spine,Math.PI/2.4,Math.PI/12);addCone(byKey.legUpperL,byKey.hips,0.85,0.28);addCone(byKey.legUpperR,byKey.hips,0.85,0.28);if(byKey.handL)addCone(byKey.handL,byKey.armLowerL,0.35,0.22);if(byKey.handR)addCone(byKey.handR,byKey.armLowerR,0.35,0.22);const hipsQ=byKey.hips.body.quaternion;const charRight=new THREE.Vector3(1,0,0).applyQuaternion(new THREE.Quaternion(hipsQ.x,hipsQ.y,hipsQ.z,hipsQ.w));if(byKey.armLowerL)addHinge(byKey.armLowerL,byKey.armUpperL,charRight,-Math.PI*0.72,0.02);if(byKey.armLowerR)addHinge(byKey.armLowerR,byKey.armUpperR,charRight,-Math.PI*0.72,0.02);if(byKey.legLowerL)addHinge(byKey.legLowerL,byKey.legUpperL,charRight,-0.02,Math.PI*0.70);if(byKey.legLowerR)addHinge(byKey.legLowerR,byKey.legUpperR,charRight,-0.02,Math.PI*0.70);if(byKey.footL)addHinge(byKey.footL,byKey.legLowerL,charRight,-0.35,0.35);if(byKey.footR)addHinge(byKey.footR,byKey.legLowerR,charRight,-0.35,0.35);return{bodies,byKey,constraints,hingeLimits};}
const _hl_parentQ=new THREE.Quaternion();const _hl_childQ=new THREE.Quaternion();const _hl_relQ=new THREE.Quaternion();const _hl_deltaQ=new THREE.Quaternion();const _hl_axisW=new THREE.Vector3();const _hl_corr=new THREE.Quaternion();function enforceNpcHingeLimits(npc){const rd=npc.ragdoll;if(!rd||!rd.hingeLimits)return;for(let i=0;i<rd.hingeLimits.length;i++){const{child,parent,axisLocalChild,relQuat0,minA,maxA}=rd.hingeLimits[i];const pq=parent.body.quaternion,cq=child.body.quaternion;_hl_parentQ.set(pq.x,pq.y,pq.z,pq.w);_hl_childQ.set(cq.x,cq.y,cq.z,cq.w);_hl_relQ.copy(_hl_parentQ).invert().multiply(_hl_childQ);_hl_deltaQ.copy(relQuat0).invert().multiply(_hl_relQ);const dot=_hl_deltaQ.x*axisLocalChild.x+_hl_deltaQ.y*axisLocalChild.y+_hl_deltaQ.z*axisLocalChild.z;let angle=2*Math.atan2(dot,_hl_deltaQ.w);if(angle>Math.PI)angle-=Math.PI*2;else if(angle<-Math.PI)angle+=Math.PI*2;let clamped=angle;if(angle<minA)clamped=minA;else if(angle>maxA)clamped=maxA;if(clamped===angle)continue;_hl_axisW.copy(axisLocalChild).applyQuaternion(_hl_childQ).normalize();_hl_corr.setFromAxisAngle(_hl_axisW,clamped-angle);_hl_childQ.premultiply(_hl_corr);child.body.quaternion.set(_hl_childQ.x,_hl_childQ.y,_hl_childQ.z,_hl_childQ.w);const av=child.body.angularVelocity;const avDot=av.x*_hl_axisW.x+av.y*_hl_axisW.y+av.z*_hl_axisW.z;if((angle<=minA&&avDot<0)||(angle>=maxA&&avDot>0)){av.x-=avDot*_hl_axisW.x;av.y-=avDot*_hl_axisW.y;av.z-=avDot*_hl_axisW.z;}}}
function removeNpcRagdoll(npc){if(!npc.ragdoll||!_npcRagWorld)return;npc.ragdoll.constraints.forEach(c=>{try{_npcRagWorld.removeConstraint(c);}catch(e){}});npc.ragdoll.bodies.forEach(e=>{try{_npcRagWorld.removeBody(e.body);}catch(e){}});npc.ragdoll=null;}
function syncNpcRagdollToRig(npc){const rd=npc.ragdoll;if(!rd)return;const parentWorldQ=new THREE.Quaternion();const parentWorldP=new THREE.Vector3();const localQ=new THREE.Quaternion();const invParentQ=new THREE.Quaternion();const worldQ=new THREE.Quaternion();const worldP=new THREE.Vector3();const keyOrder=['hips','spine','neck','head','armUpperL','armLowerL','handL','armUpperR','armLowerR','handR','legUpperL','legLowerL','footL','legUpperR','legLowerR','footR'];const byKey=rd.byKey;const s=(npc.rig.scale&&npc.rig.scale.x)?npc.rig.scale.x:1;for(let ki=0;ki<keyOrder.length;ki++){const entry=byKey[keyOrder[ki]];if(!entry)continue;const body=entry.body;worldP.set(body.position.x,body.position.y,body.position.z);worldQ.set(body.quaternion.x,body.quaternion.y,body.quaternion.z,body.quaternion.w);if(entry.localOffsetToCoM){const offWorld=entry.localOffsetToCoM.clone().applyQuaternion(worldQ);worldP.sub(offWorld);}
if(!entry.parentKey){const gy=getElevation(worldP.x,worldP.z);npc.rig.position.set(worldP.x,gy,worldP.z);const eul=new THREE.Euler().setFromQuaternion(worldQ,'YXZ');npc.rig.rotation.set(0,eul.y,0);const hipsLocalY=(worldP.y-gy)/s;entry.group.position.set(0,Math.max(0.05,hipsLocalY),0);const rigQ=npc.rig.quaternion.clone();invParentQ.copy(rigQ).invert();localQ.copy(invParentQ).multiply(worldQ);entry.group.quaternion.copy(localQ);}else{const parent=byKey[entry.parentKey];if(!parent)continue;parent.group.updateMatrixWorld(true);parent.group.getWorldPosition(parentWorldP);parent.group.getWorldQuaternion(parentWorldQ);invParentQ.copy(parentWorldQ).invert();localQ.copy(invParentQ).multiply(worldQ);entry.group.quaternion.copy(localQ);}}}
const NPC_GETUP_ANIMS=[{id:'normal',name:'Levantar Normal',duration:3.5,keyframes:[{t:0,hipsY:0.15,hipsRot:[-1.57,0,0],spine:[0.1,0,0],neck:[0.3,0,0],sL:[0.3,0.2,0.8],eL:[-1.2,0,0],sR:[0.3,-0.2,-0.8],eR:[-1.2,0,0],hL:[0.1,0,0.1],kL:[0.2,0,0],hR:[0.1,0,-0.1],kR:[0.2,0,0]},{t:1.0,hipsY:0.22,hipsRot:[-1.2,0,0],spine:[0.5,0,0],neck:[0.4,0,0],sL:[-0.8,0,0.4],eL:[-1.5,0,0],sR:[-0.8,0,-0.4],eR:[-1.5,0,0],hL:[0.6,0,0.2],kL:[1.2,0,0],hR:[0.6,0,-0.2],kR:[1.2,0,0]},{t:2.0,hipsY:0.55,hipsRot:[-0.4,0,0],spine:[0.6,0,0],neck:[0.1,0,0],sL:[-0.4,0,0.2],eL:[-0.8,0,0],sR:[-0.4,0,-0.2],eR:[-0.8,0,0],hL:[-0.8,0,0.2],kL:[1.6,0,0],hR:[-0.2,0,-0.2],kR:[0.8,0,0]},{t:2.8,hipsY:0.92,hipsRot:[-0.1,0,0],spine:[0.15,0,0],neck:[-0.05,0,0],sL:[0.1,0,0.15],eL:[-0.2,0,0],sR:[0.1,0,-0.15],eR:[-0.2,0,0],hL:[-0.2,0,0.05],kL:[0.3,0,0],hR:[-0.1,0,-0.05],kR:[0.2,0,0]},{t:3.5,hipsY:1.0,hipsRot:[0,0,0],spine:[0,0,0],neck:[0,0,0],sL:[0,0,0.1],eL:[0,0,0],sR:[0,0,-0.1],eR:[0,0,0],hL:[0,0,0],kL:[0,0,0],hR:[0,0,0],kR:[0,0,0]}]},{id:'struggle',name:'Levantar c/ Dificuldade',duration:4.8,keyframes:[{t:0,hipsY:0.12,hipsRot:[-1.5,0,0.3],spine:[-0.1,0,-0.2],neck:[0.2,0,0.2],sL:[0.5,0,0.5],eL:[-0.8,0,0],sR:[-0.2,0,-0.5],eR:[-1.4,0,0],hL:[0.4,0,0.3],kL:[0.8,0,0],hR:[0.2,0,-0.1],kR:[0.4,0,0]},{t:1.2,hipsY:0.25,hipsRot:[-1.0,0,0.2],spine:[0.4,0.2,0],neck:[0.5,-0.2,0],sL:[-0.6,0,0.6],eL:[-1.6,0,0],sR:[-0.5,0,-0.3],eR:[-1.2,0,0],hL:[-0.4,0,0.4],kL:[1.8,0,0],hR:[0.4,0,-0.2],kR:[1.0,0,0]},{t:2.2,hipsY:0.22,hipsRot:[-1.1,0,0.1],spine:[0.3,0.1,0],neck:[0.3,0,0],sL:[-0.7,0,0.5],eL:[-1.7,0,0],sR:[-0.6,0,-0.4],eR:[-1.3,0,0],hL:[-0.3,0,0.4],kL:[1.7,0,0],hR:[0.3,0,-0.2],kR:[0.9,0,0]},{t:3.5,hipsY:0.62,hipsRot:[-0.4,0,-0.1],spine:[0.7,-0.2,0],neck:[-0.1,0.2,0],sL:[0.8,0,0.2],eL:[-1.4,0,0],sR:[-0.3,0,-0.3],eR:[-0.5,0,0],hL:[-1.0,0,0.2],kL:[1.8,0,0],hR:[-0.3,0,-0.1],kR:[1.0,0,0]},{t:4.8,hipsY:1.0,hipsRot:[0,0,0],spine:[0,0,0],neck:[0,0,0],sL:[0,0,0.1],eL:[0,0,0],sR:[0,0,-0.1],eR:[0,0,0],hL:[0,0,0],kL:[0,0,0],hR:[0,0,0],kR:[0,0,0]}]},{id:'quick',name:'Levantar Rapidamente',duration:2.0,keyframes:[{t:0,hipsY:0.12,hipsRot:[-1.4,0.4,0],spine:[0,-0.3,0],neck:[0.4,0,0],sL:[-0.2,0,0.8],eL:[-1.2,0,0],sR:[0.4,0,-0.6],eR:[-1.0,0,0],hL:[0.6,0,0.2],kL:[1.2,0,0],hR:[0.2,0,-0.3],kR:[0.5,0,0]},{t:0.6,hipsY:0.45,hipsRot:[-0.6,-0.2,0],spine:[0.6,0.2,0],neck:[0.2,-0.1,0],sL:[-0.9,0,0.3],eL:[-0.6,0,0],sR:[-0.9,0,-0.3],eR:[-0.6,0,0],hL:[-1.2,0,0.3],kL:[2.0,0,0],hR:[-0.6,0,-0.2],kR:[1.4,0,0]},{t:1.2,hipsY:1.05,hipsRot:[0.1,0,0],spine:[-0.1,0,0],neck:[-0.1,0,0],sL:[0.2,0,0.4],eL:[-0.5,0,0],sR:[0.2,0,-0.4],eR:[-0.5,0,0],hL:[-0.3,0,0.1],kL:[0.4,0,0],hR:[-0.2,0,-0.1],kR:[0.3,0,0]},{t:2.0,hipsY:1.0,hipsRot:[0,0,0],spine:[0,0,0],neck:[0,0,0],sL:[0,0,0.1],eL:[0,0,0],sR:[0,0,-0.1],eR:[0,0,0],hL:[0,0,0],kL:[0,0,0],hR:[0,0,0],kR:[0,0,0]}]},{id:'injured',name:'Muito Ferido / Cansado',duration:5.2,keyframes:[{t:0,hipsY:0.12,hipsRot:[-1.4,0,0.4],spine:[-0.2,0,-0.3],neck:[0.5,0,0.2],sL:[0.2,0,0.3],eL:[-0.5,0,0],sR:[0.8,0,-0.2],eR:[-1.6,0,0],hL:[0.2,0,0.4],kL:[0.6,0,0],hR:[0.1,0,-0.1],kR:[0.2,0,0]},{t:2.0,hipsY:0.45,hipsRot:[-0.6,0,0.2],spine:[0.8,0,-0.2],neck:[0.2,0,0.2],sL:[-0.4,0,0.3],eL:[-1.2,0,0],sR:[0.9,0,-0.3],eR:[-1.7,0,0],hL:[-1.1,0,0.3],kL:[1.9,0,0],hR:[-0.2,0,-0.2],kR:[0.8,0,0]},{t:3.8,hipsY:0.88,hipsRot:[-0.2,0,0.1],spine:[0.6,0,-0.1],neck:[0.1,0,0.1],sL:[0.7,0,0.2],eL:[-1.3,0,0],sR:[0.7,0,-0.2],eR:[-1.5,0,0],hL:[-0.4,0,0.1],kL:[0.7,0,0],hR:[-0.2,0,-0.1],kR:[0.4,0,0]},{t:5.2,hipsY:0.95,hipsRot:[-0.1,0,0],spine:[0.35,0,0],neck:[0.15,0,0],sL:[0.1,0,0.2],eL:[-0.4,0,0],sR:[0.4,0,-0.1],eR:[-1.2,0,0],hL:[-0.15,0,0.05],kL:[0.25,0,0],hR:[-0.1,0,-0.05],kR:[0.2,0,0]}]}];function chooseGetupAnim(npc){const force=npc.impactForce||0;let pitch=0,roll=0,yaw=0;try{const rig=npc.rig;if(rig&&rig.spine){const q=new THREE.Quaternion();rig.spine.getWorldQuaternion(q);const e=new THREE.Euler().setFromQuaternion(q,'YXZ');pitch=e.x;yaw=e.y;roll=e.z;}}catch(err){}
if(npc.fallPitch!=null)pitch=npc.fallPitch;if(npc.fallRoll!=null)roll=npc.fallRoll;const absPitch=Math.abs(pitch);const absRoll=Math.abs(roll);const faceDown=pitch<-0.7||(absPitch>1.0&&absPitch<2.2);const faceUp=pitch>0.5;if(force>20)return NPC_GETUP_ANIMS[1];if(faceDown&&force>12)return NPC_GETUP_ANIMS[3];if(force<14&&absPitch<0.9&&absRoll<0.45)return NPC_GETUP_ANIMS[2];if(faceUp&&force>15)return NPC_GETUP_ANIMS[1];if(absRoll>0.55&&force>16)return NPC_GETUP_ANIMS[1];return NPC_GETUP_ANIMS[0];}
function _lerpArr(a,b,t){const o=[];for(let i=0;i<a.length;i++)o[i]=a[i]+(b[i]-a[i])*t;return o;}
function _easeIO(t){return t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}
function captureRigPoseSnapshot(rig){if(!rig)return null;function rot(o){if(!o)return[0,0,0];return[o.rotation.x,o.rotation.y,o.rotation.z];}
return{hipsY:rig.hips?(rig.hips.position.y/(rig.baseHipY||4.0)):0.2,hipsRot:rot(rig.hips),spine:rot(rig.spine),neck:rot(rig.neck),sL:rot(rig.armL&&rig.armL.shoulder),eL:rot(rig.armL&&rig.armL.elbow),sR:rot(rig.armR&&rig.armR.shoulder),eR:rot(rig.armR&&rig.armR.elbow),hL:rot(rig.legL&&rig.legL.hip),kL:rot(rig.legL&&rig.legL.knee),hR:rot(rig.legR&&rig.legR.hip),kR:rot(rig.legR&&rig.legR.knee)};}
function applyGetupPose(npc,pose,groundY,blendIn,fromPose){const rig=npc.rig;blendIn=(blendIn==null)?1:blendIn;let p=pose;if(fromPose&&blendIn<0.999){const u=blendIn;p={hipsY:fromPose.hipsY+(pose.hipsY-fromPose.hipsY)*u,hipsRot:_lerpArr(fromPose.hipsRot,pose.hipsRot,u),spine:_lerpArr(fromPose.spine,pose.spine,u),neck:_lerpArr(fromPose.neck,pose.neck,u),sL:_lerpArr(fromPose.sL,pose.sL,u),eL:_lerpArr(fromPose.eL,pose.eL,u),sR:_lerpArr(fromPose.sR,pose.sR,u),eR:_lerpArr(fromPose.eR,pose.eR,u),hL:_lerpArr(fromPose.hL,pose.hL,u),kL:_lerpArr(fromPose.kL,pose.kL,u),hR:_lerpArr(fromPose.hR,pose.hR,u),kR:_lerpArr(fromPose.kR,pose.kR,u)};}
rig.position.x=npc.pos.x;rig.position.z=npc.pos.z;rig.position.y=groundY;if(rig.hips){rig.hips.position.y=Math.max(0.08,p.hipsY)*(rig.baseHipY||4.0);rig.hips.rotation.set(p.hipsRot[0],p.hipsRot[1],p.hipsRot[2]);}
if(rig.spine)rig.spine.rotation.set(p.spine[0],p.spine[1],p.spine[2]);if(rig.neck)rig.neck.rotation.set(p.neck[0],p.neck[1],p.neck[2]);if(rig.head)rig.head.rotation.set(0,0,0);if(rig.armL){if(rig.armL.shoulder)rig.armL.shoulder.rotation.set(p.sL[0],p.sL[1],p.sL[2]);if(rig.armL.elbow)rig.armL.elbow.rotation.set(p.eL[0],p.eL[1],p.eL[2]);}
if(rig.armR){if(rig.armR.shoulder)rig.armR.shoulder.rotation.set(p.sR[0],p.sR[1],p.sR[2]);if(rig.armR.elbow)rig.armR.elbow.rotation.set(p.eR[0],p.eR[1],p.eR[2]);}
if(rig.legL){if(rig.legL.hip)rig.legL.hip.rotation.set(p.hL[0],p.hL[1],p.hL[2]);if(rig.legL.knee)rig.legL.knee.rotation.set(p.kL[0],p.kL[1],p.kL[2]);if(rig.legL.ankle)rig.legL.ankle.rotation.set(0,0,0);}
if(rig.legR){if(rig.legR.hip)rig.legR.hip.rotation.set(p.hR[0],p.hR[1],p.hR[2]);if(rig.legR.knee)rig.legR.knee.rotation.set(p.kR[0],p.kR[1],p.kR[2]);if(rig.legR.ankle)rig.legR.ankle.rotation.set(0,0,0);}
rig.updateMatrixWorld(true);const footL=new THREE.Vector3(),footR=new THREE.Vector3();if(rig.legL&&rig.legL.ankle)rig.legL.ankle.getWorldPosition(footL);else footL.set(npc.pos.x,groundY,npc.pos.z);if(rig.legR&&rig.legR.ankle)rig.legR.ankle.getWorldPosition(footR);else footR.set(npc.pos.x,groundY,npc.pos.z);const gL=getElevation(footL.x,footL.z);const gR=getElevation(footR.x,footR.z);const gC=getElevation(npc.pos.x,npc.pos.z);const sinkL=gL-footL.y;const sinkR=gR-footR.y;const sink=Math.max(0,sinkL,sinkR,gC-(rig.position.y+0.01));if(sink>0.001)rig.position.y+=sink;const clearance=Math.min(footL.y-gL,footR.y-gR);if(clearance>0.2){const pull=Math.min(clearance-0.08,p.hipsY<0.5?0.35:0.18);rig.position.y-=pull;}
if(rig.position.y<gC)rig.position.y=gC;}
function sampleGetupPose(anim,time){const kfs=anim.keyframes;let a=kfs[0],b=kfs[kfs.length-1];for(let i=0;i<kfs.length-1;i++){if(time>=kfs[i].t&&time<=kfs[i+1].t){a=kfs[i];b=kfs[i+1];break;}}
const dur=b.t-a.t;let u=dur>0?(time-a.t)/dur:1;u=_easeIO(Math.max(0,Math.min(1,u)));return{hipsY:a.hipsY+(b.hipsY-a.hipsY)*u,hipsRot:_lerpArr(a.hipsRot,b.hipsRot,u),spine:_lerpArr(a.spine,b.spine,u),neck:_lerpArr(a.neck,b.neck,u),sL:_lerpArr(a.sL,b.sL,u),eL:_lerpArr(a.eL,b.eL,u),sR:_lerpArr(a.sR,b.sR,u),eR:_lerpArr(a.eR,b.eR,u),hL:_lerpArr(a.hL,b.hL,u),kL:_lerpArr(a.kL,b.kL,u),hR:_lerpArr(a.hR,b.hR,u),kR:_lerpArr(a.kR,b.kR,u)};}
function resetNpcRigPose(npc){const rig=npc.rig;if(!rig)return;if(typeof resetRigPose==='function'){try{resetRigPose(rig);return;}catch(e){}}
if(rig.hips){rig.hips.rotation.set(0,0,0);rig.hips.position.y=rig.baseHipY||4;}
if(rig.spine)rig.spine.rotation.set(0,0,0);if(rig.neck)rig.neck.rotation.set(0,0,0);if(rig.head)rig.head.rotation.set(0,0,0);['armL','armR'].forEach(side=>{const a=rig[side];if(!a)return;if(a.shoulder)a.shoulder.rotation.set(0,0,side==='armL'?0.1:-0.1);if(a.elbow)a.elbow.rotation.set(0,0,0);});['legL','legR'].forEach(side=>{const l=rig[side];if(!l)return;if(l.hip)l.hip.rotation.set(0,0,0);if(l.knee)l.knee.rotation.set(0,0,0);if(l.ankle)l.ankle.rotation.set(0,0,0);});}
/* ---- Atropelamento pelo cavalo perto de construções ---- */
const __HORSE_SKIP_D=1.0, __HORSE_NOIMP_D=3.5, __HORSE_LAUNCH_D=8, __HORSE_LAUNCH_STEP=0.5;
/* distância com sinal ao polígono da construção (negativa = dentro). Usa as mesmas arestas do __pushRect. */
function __bldDist(x,z){const bs=window.__buildingBoxes;if(!bs||!bs.length)return Infinity;let best=Infinity;for(const bl of bs){if(!bl||!bl.pts)continue;const G=__rectEdges(bl);let m=-Infinity;for(const e of G.E){const d=(x-e.ax)*e.nx+(z-e.az)*e.nz;if(d>m)m=d;}if(m<best)best=m;}return best;}
window.__bldDist=__bldDist;
/* 'skip' = o cavalo passa sem efeito; 'noImpulse' = ragdoll no lugar, sem impulso; 'impulse' = impulso normal */
function __horseHitTier(x,z,dirX,dirZ){const d=__bldDist(x,z);if(d<__HORSE_SKIP_D)return 'skip';if(d<__HORSE_NOIMP_D)return 'noImpulse';const L=Math.hypot(dirX,dirZ);if(L<1e-6)return 'impulse';const ux=dirX/L,uz=dirZ/L;for(let k=__HORSE_LAUNCH_STEP;k<=__HORSE_LAUNCH_D;k+=__HORSE_LAUNCH_STEP){if(__bldDist(x+ux*k,z+uz*k)<0.6)return 'noImpulse';}return 'impulse';}
function triggerNpcCamelImpact(npc,dirX,dirZ,speed,horseTier){if(!npc||npc.impactState)return;npc._combatOnGetup=!!(npc.canDefend&&!npc.dead);if(npc.mode==='camel'&&npc.isRiding){npc.isRiding=false;}
npc.impactState='ragdoll';npc.ragdollAge=0;npc.impactForce=speed;npc.impactDir={x:dirX,z:dirZ};npc.settleTimer=0;npc.getupTime=0;npc.getupAnim=null;npc.getupFromPose=null;npc.animTarget.idle=1;npc.animTarget.walk=0;npc.animTarget.run=0;npc.curSpeed=0;npc.fleeUntil=-1;if(npc.isRiding)npc.isRiding=false;if(npc.rope)npc.rope.visible=false;npc.far=false;npc.rig.visible=true;if(npc.camel&&npc.camel.group)npc.camel.group.visible=true;npc.rig.updateMatrixWorld(true);const rd=buildNpcRagdoll(npc);if(!rd){npc.impactState='getup';npc.getupAnim=chooseGetupAnim(npc);npc.getupTime=0;return;}
npc.ragdoll=rd;const LAUNCH=(horseTier===undefined)||horseTier==='impulse';npc._hitTier=horseTier||null;const impulse=LAUNCH?Math.min(26,7+speed*0.85):0;const upKick=LAUNCH?1.2+Math.min(3.2,speed*0.10):0;rd.bodies.forEach(entry=>{const k=entry.key||'';let w=0.55;if(k==='hips'||k==='spine')w=1.0;else if(k.indexOf('leg')===0)w=0.75;else if(k.indexOf('arm')===0)w=0.50;else if(k==='head'||k==='neck')w=0.40;entry.body.velocity.x+=dirX*impulse*w;entry.body.velocity.z+=dirZ*impulse*w;entry.body.velocity.y+=upKick*w;const tumble=0.55+Math.random()*0.35;entry.body.angularVelocity.x+=tumble*(k==='hips'||k==='spine'?1.1:0.45);entry.body.angularVelocity.y+=(Math.random()-0.5)*0.35;entry.body.angularVelocity.z+=(Math.random()-0.5)*0.4;});if(rd.byKey.spine){rd.byKey.spine.body.velocity.x+=dirX*impulse*0.25;rd.byKey.spine.body.velocity.z+=dirZ*impulse*0.25;}}
const flyingHats=[];function knockOffHat(npc,dirX,dirZ){const rig=npc.rig;if(!rig||!rig.hatGroup||!rig.hatGroup.parent)return;const hatGroup=rig.hatGroup;hatGroup.updateWorldMatrix(true,false);const wp=new THREE.Vector3(),wq=new THREE.Quaternion(),ws=new THREE.Vector3();hatGroup.matrixWorld.decompose(wp,wq,ws);hatGroup.parent.remove(hatGroup);scene.add(hatGroup);hatGroup.position.copy(wp);hatGroup.quaternion.copy(wq);hatGroup.scale.copy(ws);const spd=3+Math.random()*3;const vel=new THREE.Vector3(dirX,0,dirZ);if(vel.lengthSq()<1e-6)vel.set(0,0,1);else vel.normalize();vel.multiplyScalar(spd);vel.y=4.5+Math.random()*2.5;vel.x+=(Math.random()-0.5)*1.5;vel.z+=(Math.random()-0.5)*1.5;flyingHats.push({group:hatGroup,vel,angVel:new THREE.Vector3((Math.random()-0.5)*8,(Math.random()-0.5)*8,(Math.random()-0.5)*8),landed:false,settleT:0});rig.hatGroup=null;if(flyingHats.length>40){const old=flyingHats.shift();if(old&&old.group&&old.group.parent)old.group.parent.remove(old.group);}}
const flyingGuns=[];function spawnDroppedGun(worldPos,worldQuat,dirX,dirZ){const mesh=buildWesternRevolverMesh();scene.add(mesh);mesh.position.copy(worldPos);if(worldQuat)mesh.quaternion.copy(worldQuat);const spd=2.5+Math.random()*2.5;const vel=new THREE.Vector3(dirX||0,0,dirZ||0);if(vel.lengthSq()<1e-6)vel.set(0,0,1);else vel.normalize();vel.multiplyScalar(spd);vel.y=3.5+Math.random()*2;vel.x+=(Math.random()-0.5)*1.2;vel.z+=(Math.random()-0.5)*1.2;flyingGuns.push({group:mesh,vel,angVel:new THREE.Vector3((Math.random()-0.5)*10,(Math.random()-0.5)*10,(Math.random()-0.5)*10),landed:false,settleT:0});if(flyingGuns.length>40){const old=flyingGuns.shift();if(old&&old.group&&old.group.parent)old.group.parent.remove(old.group);}}
function dropGunFromHand(npc,dirX,dirZ){const w=npc.weapon;if(!w||!w.mesh||npc._gunDropped)return;npc._gunDropped=true;w.mesh.updateWorldMatrix(true,false);const wp=new THREE.Vector3(),wq=new THREE.Quaternion(),ws=new THREE.Vector3();w.mesh.matrixWorld.decompose(wp,wq,ws);if(w.mesh.parent)w.mesh.parent.remove(w.mesh);spawnDroppedGun(wp,wq,dirX,dirZ);npc.canDefend=false;npc._defendAimHoldT=0;if(npc.rig&&npc.rig.holsterGunParts){for(let i=0;i<npc.rig.holsterGunParts.length;i++)npc.rig.holsterGunParts[i].visible=false;}
w.mesh=null;w.hostile=false;w.aiming=false;w.armBlend=0;w.aimBlend=0;w.state='HOLSTERED';w.stateTimer=0;if(typeof triggerNPCFlee==='function'&&typeof player!=='undefined')triggerNPCFlee(npc,player.pos);}
function dropGunOnDeath(npc){if(!npc.canDefend||npc._gunDropped)return;npc._gunDropped=true;const w=npc.weapon;const wp=new THREE.Vector3(),wq=new THREE.Quaternion(),ws=new THREE.Vector3();if(w&&w.mesh&&w.mesh.visible&&w.mesh.parent){w.mesh.updateWorldMatrix(true,false);w.mesh.matrixWorld.decompose(wp,wq,ws);w.mesh.parent.remove(w.mesh);}else if(npc.rig&&npc.rig.holsterGunParts&&npc.rig.holsterGunParts[0]){const part=npc.rig.holsterGunParts[0];part.updateWorldMatrix(true,false);part.matrixWorld.decompose(wp,wq,ws);}else if(npc.rig&&npc.rig.hips){npc.rig.hips.getWorldPosition(wp);wq.identity();}else{wp.set(npc.pos.x,npc.pos.y+1,npc.pos.z);wq.identity();}
if(npc.rig&&npc.rig.holsterGunParts){for(let i=0;i<npc.rig.holsterGunParts.length;i++)npc.rig.holsterGunParts[i].visible=false;}
if(w){w.mesh=null;w.hostile=false;w.aiming=false;}
const fx=npc.pos.x-(typeof player!=='undefined'?player.pos.x:npc.pos.x);const fz=npc.pos.z-(typeof player!=='undefined'?player.pos.z:npc.pos.z);spawnDroppedGun(wp,wq,fx,fz);}
const _gunLandBox=new THREE.Box3();function updateFlyingGuns(delta){for(let i=flyingGuns.length-1;i>=0;i--){const g=flyingGuns[i];if(!g.landed){g.vel.y-=15*delta;g.group.position.addScaledVector(g.vel,delta);g.group.rotation.x+=g.angVel.x*delta;g.group.rotation.y+=g.angVel.y*delta;g.group.rotation.z+=g.angVel.z*delta;const gy=getElevation(g.group.position.x,g.group.position.z);if(g.group.position.y<=gy+0.3){g.landed=true;g.vel.set(0,0,0);g.group.rotation.x=Math.random()*Math.PI*2;g.group.rotation.z=1.45+(Math.random()*0.2-0.1);g.group.updateMatrixWorld(true);_gunLandBox.setFromObject(g.group);const dY=gy-_gunLandBox.min.y;g.group.position.y+=dY+0.02;}}else{g.settleT+=delta;if(g.settleT>60){if(g.group.parent)g.group.parent.remove(g.group);flyingGuns.splice(i,1);}}}}
const _hatLandBox=new THREE.Box3();function updateFlyingHats(delta){for(let i=flyingHats.length-1;i>=0;i--){const h=flyingHats[i];if(!h.landed){h.vel.y-=15*delta;h.group.position.addScaledVector(h.vel,delta);h.group.rotation.x+=h.angVel.x*delta;h.group.rotation.y+=h.angVel.y*delta;h.group.rotation.z+=h.angVel.z*delta;const gy=getElevation(h.group.position.x,h.group.position.z);if(h.group.position.y<=gy+0.9){h.landed=true;h.vel.set(0,0,0);h.group.rotation.x=Math.random()*0.3-0.15;h.group.rotation.z=Math.random()*0.3-0.15;h.group.updateMatrixWorld(true);_hatLandBox.setFromObject(h.group);const delta2=gy-_hatLandBox.min.y;h.group.position.y+=delta2+0.015;}}else{h.settleT+=delta;if(h.settleT>25){if(h.group.parent)h.group.parent.remove(h.group);flyingHats.splice(i,1);}}}}
const HAT_PICKUP_RADIUS=3.4;let nearbyPickableHat=null;function showHatPickupPrompt(){const el=document.getElementById('hat-pickup-prompt');if(el)el.style.display='block';}
function hideHatPickupPrompt(){const el=document.getElementById('hat-pickup-prompt');if(el)el.style.display='none';}
function findNearestPickableHat(){let best=null,bestD=HAT_PICKUP_RADIUS;for(let i=0;i<flyingHats.length;i++){const h=flyingHats[i];if(!h.landed)continue;const dx=h.group.position.x-player.pos.x;const dz=h.group.position.z-player.pos.z;const d=Math.hypot(dx,dz);if(d<bestD){bestD=d;best=h;}}
return best;}
function updateHatPickup(delta){if(typeof isMountedOrTransitioning==='function'&&isMountedOrTransitioning()){nearbyPickableHat=null;hideHatPickupPrompt();return;}
const found=findNearestPickableHat();nearbyPickableHat=found;if(found)showHatPickupPrompt();else hideHatPickupPrompt();}
function equipHatFromGround(flying){if(!flying||!characterRig||!characterRig.head)return;const hatGroup=flying.group;if(hatGroup.parent)hatGroup.parent.remove(hatGroup);hatGroup.position.set(0,0,0);hatGroup.rotation.set(0,0,0);hatGroup.scale.set(1,1,1);if(characterRig.hatGroup&&characterRig.hatGroup.parent){const oldHat=characterRig.hatGroup;oldHat.parent.remove(oldHat);oldHat.traverse(function(o){if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(function(m){m.dispose();});else o.material.dispose();}});}
characterRig.head.add(hatGroup);characterRig.hatGroup=hatGroup;const idx=flyingHats.indexOf(flying);if(idx!==-1)flyingHats.splice(idx,1);}
function tryPickupGroundHat(){if(!nearbyPickableHat)return;equipHatFromGround(nearbyPickableHat);nearbyPickableHat=null;hideHatPickupPrompt();}
document.addEventListener('keydown',function(e){if(e.key==='f'||e.key==='F'||e.code==='KeyF'){if(document.pointerLockElement!==document.body)return;if(INVENTORY.open||BEY_SHOP.open||(typeof isWorldMapOpen==='function'&&isWorldMapOpen()))return;tryPickupGroundHat();}});const _hbHead=new THREE.Vector3(),_hbHat=new THREE.Vector3(),_hbSpine=new THREE.Vector3(),_hbNeck=new THREE.Vector3();const _hbGun=new THREE.Vector3();const _hbHips=new THREE.Vector3();const _hbAL=new THREE.Vector3(),_hbAR=new THREE.Vector3(),_hbLL=new THREE.Vector3(),_hbLR=new THREE.Vector3();const _hbElbowL=new THREE.Vector3(),_hbHandL=new THREE.Vector3(),_hbElbowR=new THREE.Vector3(),_hbHandR=new THREE.Vector3();const _hbKneeL=new THREE.Vector3(),_hbAnkleL=new THREE.Vector3(),_hbKneeR=new THREE.Vector3(),_hbAnkleR=new THREE.Vector3();const _hbMid=new THREE.Vector3();const _hbUp=new THREE.Vector3(0,1,0);function segmentHitSphere(key,a,b,minRadius){_hbMid.copy(a).add(b).multiplyScalar(0.5);const half=a.distanceTo(b)*0.5;return{key:key,pos:_hbMid.clone(),radius:Math.max(half*1.2,minRadius)};}
function getNpcHitParts(npc){const rig=npc.rig;if(!rig||!rig.head||!rig.spine)return null;const s=(rig.scale&&rig.scale.x)?rig.scale.x:1;const parts=[];rig.head.getWorldPosition(_hbHead);if(rig.hatGroup&&rig.hatGroup.parent){_hbHat.copy(_hbHead).addScaledVector(_hbUp,0.95*s);parts.push({key:'hat',pos:_hbHat.clone(),radius:0.85*s});}
parts.push({key:'head',pos:_hbHead.clone().addScaledVector(_hbUp,0.4*s),radius:0.42*s});_hbNeck.copy(_hbHead).addScaledVector(_hbUp,-0.06*s);parts.push({key:'neck',pos:_hbNeck.clone(),radius:0.26*s});rig.spine.getWorldPosition(_hbSpine);parts.push({key:'torso',pos:_hbSpine.clone().addScaledVector(_hbUp,1.0*s),radius:0.6*s});if(npc.canDefend&&npc.weapon&&npc.weapon.mesh&&npc.weapon.mesh.visible&&npc.weapon.state==='DRAWN'){const gunPos=_hbGun;npc.weapon.mesh.getWorldPosition(gunPos);parts.push({key:'gun',pos:gunPos.clone(),radius:0.22*s});}
if(rig.hips){rig.hips.getWorldPosition(_hbHips);parts.push({key:'hips',pos:_hbHips.clone(),radius:0.5*s});}
if(rig.armL){rig.armL.shoulder.getWorldPosition(_hbAL);if(rig.armL.elbow){rig.armL.elbow.getWorldPosition(_hbElbowL);parts.push(segmentHitSphere('armUpperL',_hbAL,_hbElbowL,0.24*s));if(rig.armL.hand){rig.armL.hand.getWorldPosition(_hbHandL);parts.push(segmentHitSphere('armLowerL',_hbElbowL,_hbHandL,0.2*s));}}else{parts.push({key:'armUpperL',pos:_hbAL.clone(),radius:0.28*s});}}
if(rig.armR){rig.armR.shoulder.getWorldPosition(_hbAR);if(rig.armR.elbow){rig.armR.elbow.getWorldPosition(_hbElbowR);parts.push(segmentHitSphere('armUpperR',_hbAR,_hbElbowR,0.24*s));if(rig.armR.hand){rig.armR.hand.getWorldPosition(_hbHandR);parts.push(segmentHitSphere('armLowerR',_hbElbowR,_hbHandR,0.2*s));}}else{parts.push({key:'armUpperR',pos:_hbAR.clone(),radius:0.28*s});}}
if(rig.legL){rig.legL.hip.getWorldPosition(_hbLL);if(rig.legL.knee){rig.legL.knee.getWorldPosition(_hbKneeL);parts.push(segmentHitSphere('legUpperL',_hbLL,_hbKneeL,0.28*s));if(rig.legL.ankle){rig.legL.ankle.getWorldPosition(_hbAnkleL);parts.push(segmentHitSphere('legLowerL',_hbKneeL,_hbAnkleL,0.24*s));}}else{parts.push({key:'legUpperL',pos:_hbLL.clone(),radius:0.3*s});}}
if(rig.legR){rig.legR.hip.getWorldPosition(_hbLR);if(rig.legR.knee){rig.legR.knee.getWorldPosition(_hbKneeR);parts.push(segmentHitSphere('legUpperR',_hbLR,_hbKneeR,0.28*s));if(rig.legR.ankle){rig.legR.ankle.getWorldPosition(_hbAnkleR);parts.push(segmentHitSphere('legLowerR',_hbKneeR,_hbAnkleR,0.24*s));}}else{parts.push({key:'legUpperR',pos:_hbLR.clone(),radius:0.3*s});}}
return parts;}
function segmentSphereHitT(p0,p1,center,radius){const dx=p1.x-p0.x,dy=p1.y-p0.y,dz=p1.z-p0.z;const fx=p0.x-center.x,fy=p0.y-center.y,fz=p0.z-center.z;const a=dx*dx+dy*dy+dz*dz;if(a<1e-8)return null;const b=2*(fx*dx+fy*dy+fz*dz);const c=(fx*fx+fy*fy+fz*fz)-radius*radius;const disc=b*b-4*a*c;if(disc<0)return null;const sq=Math.sqrt(disc);const t1=(-b-sq)/(2*a),t2=(-b+sq)/(2*a);if(t1>=0&&t1<=1)return t1;if(t2>=0&&t2<=1)return t2;if(t1<0&&t2>1)return 0;return null;}
const _hitscanEnd=new THREE.Vector3();function raycastNpcHit(origin,dir,maxDist){_hitscanEnd.copy(origin).addScaledVector(dir,maxDist);let best=null,bestT=Infinity;for(let i=0;i<npcs.length;i++){const npc=npcs[i];if(npc.dead||npc.far||!npc.rig||!npc.rig.visible)continue;const dx=npc.pos.x-origin.x,dz=npc.pos.z-origin.z;if(dx*dx+dz*dz>(maxDist+4)*(maxDist+4))continue;npc.rig.updateMatrixWorld(true);const parts=getNpcHitParts(npc);if(!parts)continue;let headHit=null,hatHit=null,otherHit=null,otherT=Infinity;for(let j=0;j<parts.length;j++){const part=parts[j];const t=segmentSphereHitT(origin,_hitscanEnd,part.pos,part.radius);if(t===null)continue;if(part.key==='head'||part.key==='neck'){if(!headHit||t<headHit.t)headHit={key:part.key,pos:part.pos,t};}else if(part.key==='hat'){if(!hatHit||t<hatHit.t)hatHit={key:part.key,pos:part.pos,t};}else if(t<otherT){otherT=t;otherHit={key:part.key,pos:part.pos,t};}}
let chosen=null;if(headHit)chosen=headHit;else if(hatHit)chosen=hatHit;if(otherHit&&(!chosen||otherHit.t<chosen.t))chosen=otherHit;if(!chosen)continue;if(chosen.t<bestT){bestT=chosen.t;best={npc,key:chosen.key,pos:chosen.pos.clone(),dist:chosen.t*maxDist};}}
return best;}
function findBulletNpcHit(prevPos,newPos){let best=null,bestT=Infinity;for(let i=0;i<npcs.length;i++){const npc=npcs[i];if(npc.dead||npc.far||!npc.rig||!npc.rig.visible)continue;const dx=npc.pos.x-newPos.x,dz=npc.pos.z-newPos.z;if(dx*dx+dz*dz>36)continue;npc.rig.updateMatrixWorld(true);const parts=getNpcHitParts(npc);if(!parts)continue;for(let j=0;j<parts.length;j++){const part=parts[j];const t=segmentSphereHitT(prevPos,newPos,part.pos,part.radius);if(t!==null&&t<bestT){bestT=t;best={npc,key:part.key,pos:part.pos};}}}
return best;}
function applyDeathBoneImpulse(npc,boneKey,dirX,dirZ){const rd=npc.ragdoll;if(!rd||!rd.byKey)return;const key=boneKey==='torso'?'spine':boneKey==='neck'?'head':boneKey;const entry=rd.byKey[key];if(!entry)return;const extra=(boneKey==='head'||boneKey==='neck')?3.2:boneKey==='torso'?2.2:1.4;}
function triggerNpcDeathRagdoll(npc,boneKey,dirX,dirZ){if(npc.mode==='camel'&&npc.isRiding)npc.isRiding=false;npc.impactState='ragdoll';npc.ragdollAge=0;npc.impactForce=0;npc.impactDir={x:dirX,z:dirZ};npc.settleTimer=0;npc.getupTime=0;npc.getupAnim=null;npc.getupFromPose=null;npc.animTarget.idle=1;npc.animTarget.walk=0;npc.animTarget.run=0;npc.curSpeed=0;npc.fleeUntil=-1;if(npc.rope)npc.rope.visible=false;npc.far=false;npc.rig.visible=true;if(npc.camel&&npc.camel.group)npc.camel.group.visible=true;npc.rig.updateMatrixWorld(true);const rd=buildNpcRagdoll(npc);if(!rd){npc.impactState='dead';return;}
npc.ragdoll=rd;applyDeathBoneImpulse(npc,boneKey,dirX,dirZ);}
function npcDie(npc,boneKey,dirX,dirZ){if(npc.dead)return;npc.dead=true;const wasMounted=npc.mode==='camel'&&npc.isRiding&&!!npc.camel;if(wasMounted){npc.campedOnMount=true;let fx=dirX,fz=dirZ;const fl=Math.hypot(fx,fz)||1;npc.camelFleeDir={x:fx/fl,z:fz/fl};npc.camelFleeStopped=false;npc.camelFleeTimer=0;npc.camelFleeSpeedCur=Math.max(3,npc.curSpeed||0);npc.mountCollideTimer=0;npc.mountCollideDone=false;}else{npc.campedOnMount=false;}
if(npc.rig&&npc.rig.hatGroup)knockOffHat(npc,dirX,dirZ);dropGunOnDeath(npc);if(npc.impactState){removeNpcRagdoll(npc);npc.impactState=null;}
triggerNpcDeathRagdoll(npc,boneKey,dirX,dirZ);npc.dead=true;}
function applyBulletDamageToNpc(npc,boneKey,dirX,dirZ,hitPos){if(!npc||npc.dead)return;let isFightingBack=!!(npc.canDefend&&npc.weapon&&npc.weapon.hostile);if(boneKey==='hat'){knockOffHat(npc,dirX,dirZ);if(!isFightingBack&&typeof triggerNPCFlee==='function'&&typeof player!=='undefined')triggerNPCFlee(npc,player.pos);return;}
if(boneKey==='gun'){dropGunFromHand(npc,dirX,dirZ);return;}
if(typeof spawnBloodAtHit==='function'&&hitPos){spawnBloodAtHit(npc,hitPos,boneKey,dirX,dirZ);}
if(boneKey==='head'||boneKey==='neck'){npcDie(npc,boneKey,dirX,dirZ);return;}
let dmg=0;if(boneKey==='torso')dmg=45;else dmg=15;npc.health=(npc.health==null?100:npc.health)-dmg;if(npc.health<=0){npcDie(npc,boneKey,dirX,dirZ);return;}
if(npc.canDefend&&!npc.missionEnemy){if(!npc.weapon)npc.weapon=createNPCWeaponState();ensureNPCWeaponMesh(npc);npc.weapon.hostile=true;npc.fleeUntil=-1;if(npc.weapon.state==='HOLSTERED'){npc.weapon.state='DRAWING';npc.weapon.stateTimer=0;npc.weapon.swapped=false;}
isFightingBack=true;}
if(!isFightingBack&&typeof triggerNPCFlee==='function'&&typeof player!=='undefined')triggerNPCFlee(npc,player.pos);}
const _phHead=new THREE.Vector3(),_phSpine=new THREE.Vector3(),_phHips=new THREE.Vector3();const _phAL=new THREE.Vector3(),_phAR=new THREE.Vector3(),_phLL=new THREE.Vector3(),_phLR=new THREE.Vector3();const _phEnd=new THREE.Vector3();function getPlayerHitParts(){const rig=characterRig;if(!rig||!rig.head||!rig.spine)return null;const s=(rig.scale&&rig.scale.x)?rig.scale.x:1;const parts=[];rig.head.getWorldPosition(_phHead);const up=new THREE.Vector3(0,1,0);parts.push({key:'head',pos:_phHead.clone().addScaledVector(up,0.3*s),radius:0.48*s,dmg:45});rig.spine.getWorldPosition(_phSpine);parts.push({key:'torso',pos:_phSpine.clone().addScaledVector(up,0.75*s),radius:0.78*s,dmg:28});parts.push({key:'torso',pos:_phSpine.clone().addScaledVector(up,1.15*s),radius:0.70*s,dmg:26});if(rig.hips){rig.hips.getWorldPosition(_phHips);parts.push({key:'hips',pos:_phHips.clone(),radius:0.55*s,dmg:16});}
if(rig.armL&&rig.armL.shoulder){rig.armL.shoulder.getWorldPosition(_phAL);parts.push({key:'armL',pos:_phAL.clone(),radius:0.36*s,dmg:12});}
if(rig.armR&&rig.armR.shoulder){rig.armR.shoulder.getWorldPosition(_phAR);parts.push({key:'armR',pos:_phAR.clone(),radius:0.36*s,dmg:12});}
if(rig.legL&&rig.legL.hip){rig.legL.hip.getWorldPosition(_phLL);parts.push({key:'legL',pos:_phLL.clone(),radius:0.38*s,dmg:12});}
if(rig.legR&&rig.legR.hip){rig.legR.hip.getWorldPosition(_phLR);parts.push({key:'legR',pos:_phLR.clone(),radius:0.38*s,dmg:12});}
return parts;}
function raycastPlayerHit(origin,dir,maxDist){if(!characterRig||player.dead)return null;characterRig.updateMatrixWorld(true);const parts=getPlayerHitParts();if(!parts)return null;_phEnd.copy(origin).addScaledVector(dir,maxDist);let best=null,bestT=Infinity;for(let j=0;j<parts.length;j++){const part=parts[j];const t=segmentSphereHitT(origin,_phEnd,part.pos,part.radius);if(t===null)continue;if(t<bestT){bestT=t;best={key:part.key,pos:part.pos.clone(),dist:t*maxDist,dmg:part.dmg};}}
return best;}
function killPlayer(dirX,dirZ){if(player.dead||player._respawning)return;
try{
  const horse=window.__horse;
  if(horse&&typeof horse.detachRiderForDeath==="function")horse.detachRiderForDeath();
  if(characterRig&&typeof characterRig.getWorldPosition==="function"&&typeof THREE!=="undefined"){
    const deathWorld=characterRig.getWorldPosition(new THREE.Vector3());
    if(player.pos&&typeof player.pos.set==="function")player.pos.set(deathWorld.x,deathWorld.y,deathWorld.z);
  }
}catch(err){console.error("[morte] falha ao sincronizar cavaleiro antes do ragdoll:",err);}
player.dead=true;player.health=0;updatePlayerHealthHUD();player.deathTimer=0;player._respawning=false;const dx=dirX||0,dz=dirZ||1;const dl=Math.hypot(dx,dz)||1;player._deathDir={x:dx/dl,z:dz/dl};player._deathPos=player.pos.clone();try{if(typeof mountState!=='undefined'&&mountState!=='none'){if(characterRig&&characterRig.userData&&characterRig.userData.mountedOnHorse){detachRiderFromHorse();}
mountState='none';mountProgress=0;if(typeof applyRidingPoseBlend==='function')applyRidingPoseBlend(0);if(typeof horseFree!=='undefined'){horseFree.mode=null;horseFree.brake=1;}}}catch(e){}
try{if(typeof revolverSystem!=='undefined'){if(typeof attachRevolverToHolster==='function')attachRevolverToHolster();revolverSystem.state='HOLSTERED';revolverSystem.armBlend=0;revolverSystem.aiming=false;revolverSystem.aimHeld=false;revolverSystem.aimBlend=0;}}catch(e){}
const moveVel=getPlayerAimVelocity?getPlayerAimVelocity():{x:player._lastVelX||0,z:player._lastVelZ||0};let mvx=moveVel.x,mvz=moveVel.z;const impactBoost=3.2;let wasNearHorse=false;try{const horse=window.__horse,hs=horse&&typeof horse.state==="function"?horse.state():null,hp=hs&&hs.pos;if(hp)wasNearHorse=Math.hypot(player.pos.x-hp.x,player.pos.z-hp.z)<4.5;}catch(err){console.warn("[morte] não foi possível consultar a posição do cavalo:",err);}player._deathNearHorse=wasNearHorse;player._deathPhase='ragdoll';player._deathSettled=false;player.deathTimer=0;player.vel.set(0,0,0);if(characterRig&&characterRig.parent!==scene){try{scene.attach(characterRig);}catch(e){scene.add(characterRig);}}
if(characterRig){characterRig.visible=true;characterRig.position.copy(player.pos);characterRig.rotation.set(0,player.rotation,0);characterRig.updateMatrixWorld(true);}
const proxy={rig:characterRig,impactState:'ragdoll',ragdoll:null,impactForce:Math.min(22,6+Math.hypot(mvx,mvz)*0.35),impactDir:{x:player._deathDir.x,z:player._deathDir.z},settleTimer:0,ragdollAge:0,campedOnMount:false};const rd=(typeof buildNpcRagdoll==='function')?buildNpcRagdoll(proxy):null;if(rd){proxy.ragdoll=rd;player._deathRagProxy=proxy;const speed=Math.hypot(mvx,mvz);rd.bodies.forEach(function(entry){const k=entry.key||'';let w=0.55;if(k==='hips'||k==='spine')w=1.0;else if(k.indexOf('leg')===0)w=0.78;else if(k.indexOf('arm')===0)w=0.55;else if(k==='head'||k==='neck')w=0.42;entry.body.velocity.x=0;entry.body.velocity.z=0;entry.body.velocity.y=0;});}else{player._deathRagProxy=null;}
try{const ds=document.getElementById('death-screen');if(ds){ds.classList.remove('show','text-on');ds.style.opacity='0';}}catch(e){}}
function _updatePlayerRagdoll(delta){const proxy=player._deathRagProxy;if(!proxy||!proxy.ragdoll||!_npcRagWorld)return;if(typeof enforceNpcHingeLimits==='function')enforceNpcHingeLimits(proxy);let maxSpd=0;proxy.ragdoll.bodies.forEach(function(e){const bx=e.body.position.x,bz=e.body.position.z;const gy=getElevation(bx,bz);let pad=0.12;const k=e.key||'';if(k.indexOf('foot')===0)pad=0.06;else if(k.indexOf('leg')===0)pad=0.10;else if(k==='hips'||k==='spine')pad=0.18;else if(k==='head'||k==='neck')pad=0.14;const minY=gy+pad;if(e.body.position.y<minY){e.body.position.y=minY;if(e.body.velocity.y<0)e.body.velocity.y=0;e.body.velocity.x*=0.82;e.body.velocity.z*=0.82;e.body.angularVelocity.x*=0.85;e.body.angularVelocity.y*=0.85;e.body.angularVelocity.z*=0.85;}
const sp=Math.hypot(e.body.velocity.x,e.body.velocity.y,e.body.velocity.z);if(sp>maxSpd)maxSpd=sp;});if(player._deathNearHorse){const horse=window.__horse,hs=horse&&typeof horse.state==="function"?horse.state():null,hp=hs&&hs.pos;if(hp){const cx=hp.x,cz=hp.z,cy=hp.y;const R=1.15;const topY=cy+1.85,bottomY=cy-0.15;proxy.ragdoll.bodies.forEach(function(e){const bp=e.body.position;if(bp.y<bottomY||bp.y>topY)return;const dx=bp.x-cx,dz=bp.z-cz;const d=Math.hypot(dx,dz);if(d>=R||d<1e-5)return;const nx=dx/d,nz=dz/d;const push=R-d;bp.x+=nx*push;bp.z+=nz*push;const into=e.body.velocity.x*(-nx)+e.body.velocity.z*(-nz);if(into>0){e.body.velocity.x+=into*nx*1.05;e.body.velocity.z+=into*nz*1.05;}
e.body.velocity.y+=Math.min(2.2,push*3.0);e.body.velocity.x*=0.92;e.body.velocity.z*=0.92;});}}
if(typeof syncNpcRagdollToRig==='function')syncNpcRagdollToRig(proxy);if(proxy.ragdoll.byKey&&proxy.ragdoll.byKey.hips){const hp=proxy.ragdoll.byKey.hips.body.position;const gy=getElevation(hp.x,hp.z);player.pos.set(hp.x,Math.max(gy,hp.y-0.35),hp.z);}
if(!player._deathSettled&&maxSpd<0.55&&player.deathTimer>1.1){player._deathSettled=true;}}
function findSafeRespawnNear(fromPos){const baseX=fromPos.x,baseZ=fromPos.z;const candidates=[[0,0],[4,0],[-4,0],[0,4],[0,-4],[6,6],[-6,6],[6,-6],[-6,-6],[10,0],[-10,0],[0,10],[0,-10],[8,4],[-8,4],[12,-5],[-12,5]];for(let i=0;i<candidates.length;i++){const x=baseX+candidates[i][0];const z=baseZ+candidates[i][1];if(typeof isInsideCityZone==='function'&&isInsideCityZone(x,z,5))continue;const lim=(typeof TERRAIN_SIZE!=='undefined'?TERRAIN_SIZE*0.42:2400);if(Math.abs(x)>lim||Math.abs(z)>lim)continue;const y=getElevation(x,z);if(y>55)continue;let blocked=false;for(let n=0;n<npcs.length;n++){const npc=npcs[n];if(npc.dead||!npc.rig||!npc.rig.visible)continue;const dx=npc.pos.x-x,dz=npc.pos.z-z;if(dx*dx+dz*dz<9){blocked=true;break;}}
if(blocked)continue;return new THREE.Vector3(x,y,z);}
const y0=getElevation(baseX,baseZ);return new THREE.Vector3(baseX,y0,baseZ);}
function __horseCallPointNearPoly(x,z,pts,pad){
  if(!pts||pts.length<3)return false;
  let inside=false,minD2=Infinity;
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const ax=pts[j].x,az=pts[j].z,bx=pts[i].x,bz=pts[i].z;
    if(((az>z)!==(bz>z))&&(x<(bx-ax)*(z-az)/(bz-az+1e-12)+ax))inside=!inside;
    const vx=bx-ax,vz=bz-az,den=vx*vx+vz*vz||1;
    const t=Math.max(0,Math.min(1,((x-ax)*vx+(z-az)*vz)/den));
    const dx=x-(ax+t*vx),dz=z-(az+t*vz),d2=dx*dx+dz*dz;
    if(d2<minD2)minD2=d2;
  }
  return inside||minD2<(pad*pad);
}
function __horseCallPointBlocked(x,z,pad,groundY){
  const boxes=window.__buildingBoxes||[];
  for(let i=0;i<boxes.length;i++){
    const b=boxes[i];if(!b||!b.pts)continue;
    if((Number.isFinite(b.x0)&&x<b.x0-pad)||(Number.isFinite(b.x1)&&x>b.x1+pad)||(Number.isFinite(b.z0)&&z<b.z0-pad)||(Number.isFinite(b.z1)&&z>b.z1+pad))continue;
    if(__horseCallPointNearPoly(x,z,b.pts,pad))return true;
  }
  const disks=window.__noSpawnDisks||[];
  for(let i=0;i<disks.length;i++){
    const d=disks[i];if(!d)continue;
    const rr=(d.r||0)+pad,dx=x-d.x,dz=z-d.z;
    if(dx*dx+dz*dz<rr*rr)return true;
  }
  const sg=window.__solidGrid;
  if(sg&&sg.map){
    const cell=sg.cell||16,cx=Math.floor(x/cell),cz=Math.floor(z/cell),reach=Math.max(1,Math.ceil((pad+4)/cell));
    for(let ix=-reach;ix<=reach;ix++)for(let iz=-reach;iz<=reach;iz++){
      const arr=sg.map.get((cx+ix)+','+(cz+iz));if(!arr)continue;
      for(let k=0;k<arr.length;k++){
        const solid=arr[k];if(!solid||solid.k==='escada')continue;
        if(Number.isFinite(solid.top)&&solid.top<groundY+.28)continue;
        const dx=x-solid.x,dz=z-solid.z;
        let sr=solid.r||1.5;
        if(solid.p&&typeof window.__profR==='function'){
          try{const prof=window.__profR(solid.p,dx,dz);if(Number.isFinite(prof))sr=prof;}catch(e){}
        }
        const rr=sr+pad+.12;
        if(dx*dx+dz*dz<rr*rr)return true;
      }
    }
  }
  return false;
}
function __horseCallWaterAt(x,z,groundY){
  // O terreno e a superfície da água são APIs diferentes neste jogo.
  // __world.surfaceAt é o relevo; a superfície animada da água vem de __game.waveAt.
  const world=window.__world,game=window.__game;
  const waveFn=world&&typeof world.waveAt==='function'?world.waveAt:
    (game&&typeof game.waveAt==='function'?game.waveAt:null);
  if(waveFn){
    try{const water=waveFn.call(world&&world.waveAt===waveFn?world:game,x,z);if(Number.isFinite(water)&&water>groundY+.05)return true;}catch(e){}
  }
  return false;
}
function isPlayerSwimmingOrDiving(){
  // Fonte principal: estado real do controlador de natação atualizado a cada frame.
  try{
    const game=window.__game;
    const state=game&&game.state;
    if(state&&state.swimming===true)return true;
  }catch(e){}
  // Espelho público usado por combate, animações de natação e efeitos subaquáticos.
  const swim=window.__sw||{};
  if(swim.swim===true)return true;
  if(Number.isFinite(swim.ud)&&swim.ud>.05)return true;
  if(Number.isFinite(swim.wy)&&Number.isFinite(swim.sy)&&swim.wy<swim.sy-.35)return true;
  // Reserva adicional: compara a altura mundial do jogador com a superfície dinâmica.
  try{
    const game=window.__game,rig=game&&typeof game.getRig==='function'?game.getRig():null;
    if(rig&&game&&typeof game.surfY==='function'){
      rig.updateWorldMatrix(true,false);
      const pos=rig.getWorldPosition(new THREE.Vector3()),surface=game.surfY();
      if(Number.isFinite(surface)&&pos.y<surface-.18)return true;
    }
  }catch(e){}
  return false;
}
function __horseCallSpotSafe(x,z,footprintRadius){
  const gy=getElevation(x,z);
  if(!Number.isFinite(gy)||gy>55||__horseCallWaterAt(x,z,gy))return false;
  const radius=Math.max(1.35,footprintRadius);
  if(__horseCallPointBlocked(x,z,radius+.25,gy))return false;
  const ring=radius*.72;
  for(let i=0;i<12;i++){
    const a=Math.PI*2*i/12,px=x+Math.cos(a)*ring,pz=z+Math.sin(a)*ring,py=getElevation(px,pz);
    if(!Number.isFinite(py)||Math.abs(py-gy)>.48||__horseCallWaterAt(px,pz,py))return false;
    if(__horseCallPointBlocked(px,pz,.28,py))return false;
  }
  const minNpcDist=radius+(typeof NPC_RADIUS==='number'?NPC_RADIUS:.62)+.35;
  for(let i=0;i<(npcs||[]).length;i++){
    const n=npcs[i];if(!n||n.dead||!n.rig||!n.rig.visible||!n.pos)continue;
    const dx=(n.pos.x||0)-x,dz=(n.pos.z||0)-z;
    if(dx*dx+dz*dz<minNpcDist*minNpcDist)return false;
  }
  return true;
}
function __horseCallFootprintRadius(horseGroup){
  try{
    if(horseGroup&&typeof THREE!=='undefined'){
      horseGroup.updateWorldMatrix(true,true);
      const box=new THREE.Box3().setFromObject(horseGroup);
      if(!box.isEmpty()){
        const size=new THREE.Vector3();box.getSize(size);
        const r=Math.hypot(size.x,size.z)*.5;
        if(Number.isFinite(r)&&r>.4)return Math.max(1.45,Math.min(2.65,r));
      }
    }
  }catch(e){}
  return 1.85;
}
// Assobio sintético curto, criado no próprio navegador para não depender de arquivos externos.
let _horseWhistleLastAt=0;
function playHorseWhistleSound(){
  try{
    const AudioCtor=window.AudioContext||window.webkitAudioContext;
    if(!AudioCtor)return false;
    let ctx=window.__horseWhistleAudioContext;
    if(!ctx){ctx=new AudioCtor();window.__horseWhistleAudioContext=ctx;}
    if(ctx.state==='suspended'){const resume=ctx.resume();if(resume&&resume.catch)resume.catch(()=>{});}
    const now=ctx.currentTime;
    const master=ctx.createGain();
    master.gain.setValueAtTime(0.0001,now);
    master.gain.exponentialRampToValueAtTime(0.22,now+0.035);
    master.gain.setValueAtTime(0.18,now+0.23);
    master.gain.exponentialRampToValueAtTime(0.0001,now+0.62);
    master.connect(ctx.destination);
    const tone=ctx.createOscillator();
    tone.type='sine';
    tone.frequency.setValueAtTime(1420,now);
    tone.frequency.exponentialRampToValueAtTime(1980,now+0.16);
    tone.frequency.exponentialRampToValueAtTime(1640,now+0.34);
    tone.frequency.exponentialRampToValueAtTime(1900,now+0.46);
    tone.frequency.exponentialRampToValueAtTime(1510,now+0.60);
    tone.connect(master);tone.start(now);tone.stop(now+0.63);
    const overtone=ctx.createOscillator(),overtoneGain=ctx.createGain();
    overtone.type='sine';
    overtone.frequency.setValueAtTime(2840,now);
    overtone.frequency.exponentialRampToValueAtTime(3960,now+0.16);
    overtone.frequency.exponentialRampToValueAtTime(3280,now+0.34);
    overtone.frequency.exponentialRampToValueAtTime(3020,now+0.60);
    overtoneGain.gain.setValueAtTime(0.0001,now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.025,now+0.04);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001,now+0.60);
    overtone.connect(overtoneGain);overtoneGain.connect(ctx.destination);
    overtone.start(now);overtone.stop(now+0.63);
    return true;
  }catch(err){console.warn('[cavalo] não foi possível tocar o assobio:',err);return false;}
}
function getHorseCallPlayerPosition(){
  try{
    const game=window.__game;
    const rig=game&&typeof game.getRig==='function'?game.getRig():null;
    if(!rig||!rig.position)return null;
    rig.updateWorldMatrix(true,false);
    const worldPos=new THREE.Vector3();
    if(typeof rig.getWorldPosition==='function')rig.getWorldPosition(worldPos);
    else worldPos.copy(rig.position);
    const orbit=game&&typeof game.getOrbit==='function'?game.getOrbit():null;
    let fx,fz;
    if(orbit&&Number.isFinite(orbit.yaw)){
      fx=-Math.sin(orbit.yaw);fz=-Math.cos(orbit.yaw);
    }else{
      const yaw=rig.rotation?rig.rotation.y:0;fx=Math.sin(yaw);fz=Math.cos(yaw);
    }
    return{x:worldPos.x,z:worldPos.z,fx,fz};
  }catch(err){console.warn('[cavalo] não foi possível ler a posição mundial do jogador:',err);return null;}
}
// Mensagens curtas mostradas ao jogador quando o assobio não consegue chamar o cavalo.
const HORSE_CALL_MSG={
  swimming:"Não dá para chamar o cavalo dentro d'água",
  water:"Saia da água para chamar o cavalo",
  noRoom:"Sem espaço livre perto de você para o cavalo chegar",
  busy:"O cavalo não pode ser chamado agora",
  unavailable:"O cavalo ainda não está disponível"
};
// Se o cavalo já está a esta distância ou menos, ele apenas vira para o jogador (sem teleporte).
const HORSE_CALL_CLOSE_DIST=6;
// Anéis de busca de posição: começam perto (atrás do jogador) e ampliam se o lugar for apertado.
const HORSE_CALL_RINGS=[3.5,4.1,4.8,5.5,6.3,7.2,8.4,10,12];

let _horseCallToastEl=null,_horseCallToastTimer=0;
function showHorseCallToast(msg){
  try{
    if(!msg)return;
    if(!_horseCallToastEl){
      const el=document.createElement('div');
      el.setAttribute('role','status');
      el.style.cssText='position:fixed;left:50%;top:56px;transform:translateX(-50%);z-index:7;padding:7px 12px;border-radius:9px;background:rgba(15,15,20,.72);color:#f4e7cf;font:600 12px sans-serif;letter-spacing:.03em;pointer-events:none;white-space:nowrap;backdrop-filter:blur(6px);opacity:0;transition:opacity .25s ease';
      document.body.appendChild(el);
      _horseCallToastEl=el;
    }
    _horseCallToastEl.textContent=msg;
    _horseCallToastEl.style.opacity='1';
    clearTimeout(_horseCallToastTimer);
    _horseCallToastTimer=setTimeout(function(){if(_horseCallToastEl)_horseCallToastEl.style.opacity='0';},2200);
  }catch(err){}
}
function horseCallFail(reason){
  showHorseCallToast(HORSE_CALL_MSG[reason]);
  return{ok:false,reason:reason};
}

function callHorseWithWhistle(){
  // Defesa em profundidade: nenhuma chamada pode reposicionar o cavalo durante natação/mergulho.
  if(isPlayerSwimmingOrDiving()){
    console.info('[cavalo] chamado cancelado: o jogador está nadando ou mergulhando.');
    return horseCallFail('swimming');
  }
  const horse=window.__horse;
  const horseGroup=horse&&typeof horse.group==='function'?horse.group():null;
  const state=horse&&typeof horse.state==='function'?horse.state():null;
  const p=getHorseCallPlayerPosition();
  if(!horse||!horseGroup||!p||typeof horse.summonAt!=='function'){
    console.warn('[cavalo] chamado não executado: jogador ou módulo do cavalo indisponível.');
    return horseCallFail('unavailable');
  }
  // Se já está montado, o cavalo já está com o jogador. Não se teleporta nem desmonta.
  if(state&&state.mountState&&state.mountState!=='none'){
    console.info('[cavalo] o cavalo já está com o jogador; assobio reproduzido sem reposicionar.');
    return{ok:true,mounted:true};
  }
  const playerGround=getElevation(p.x,p.z);
  if(!Number.isFinite(playerGround)||__horseCallWaterAt(p.x,p.z,playerGround)){
    console.info('[cavalo] chamado cancelado: jogador está dentro d\'água ou em superfície inválida.');
    return horseCallFail('water');
  }
  // Cavalo já perto: apenas vira para o jogador no lugar, sem um salto de vários metros.
  const hp=state&&state.pos;
  if(hp&&Number.isFinite(hp.x)&&Number.isFinite(hp.z)){
    const near=Math.hypot(hp.x-p.x,hp.z-p.z);
    const hGround=getElevation(hp.x,hp.z);
    if(near<=HORSE_CALL_CLOSE_DIST&&Number.isFinite(hGround)&&!__horseCallWaterAt(hp.x,hp.z,hGround)){
      const facing=Math.atan2(p.x-hp.x,p.z-hp.z);
      if(horse.summonAt(hp.x,hGround,hp.z,facing)){
        horseGroup.visible=true;
        horseGroup.updateMatrixWorld(true);
        console.info('[cavalo] já estava perto ('+near.toFixed(1)+' m); virou para o jogador.');
        return{ok:true,near:true};
      }
    }
  }
  const footprint=__horseCallFootprintRadius(horseGroup);
  // O cavalo aparece perto, preferencialmente atrás do jogador, sem saltar para longe.
  const behindAngle=(Number.isFinite(p.fx)&&Number.isFinite(p.fz))?Math.atan2(-p.fz,-p.fx):Math.random()*Math.PI*2;
  const angleOffsets=[0,Math.PI/6,-Math.PI/6,Math.PI/3,-Math.PI/3,Math.PI/2,-Math.PI/2,Math.PI*2/3,-Math.PI*2/3,Math.PI,5*Math.PI/6,-5*Math.PI/6];
  let chosen=null;
  for(let ri=0;ri<HORSE_CALL_RINGS.length&&!chosen;ri++){
    const dist=Math.max(HORSE_CALL_RINGS[ri],footprint+0.9);
    for(let ai=0;ai<angleOffsets.length;ai++){
      const a=behindAngle+angleOffsets[ai];
      const hx=p.x+Math.cos(a)*dist,hz=p.z+Math.sin(a)*dist;
      if(!__horseCallSpotSafe(hx,hz,footprint))continue;
      chosen={x:hx,z:hz,y:getElevation(hx,hz),rotation:Math.atan2(p.x-hx,p.z-hz),dist:dist};
      break;
    }
  }
  if(!chosen){
    console.warn('[cavalo] nenhum ponto livre próximo; cavalo não será colocado dentro d\'água, rochas ou colisões.');
    return horseCallFail('noRoom');
  }
  const moved=horse.summonAt(chosen.x,chosen.y,chosen.z,chosen.rotation);
  if(!moved){
    console.warn('[cavalo] o módulo do cavalo recusou o chamado; nenhum desmontar forçado foi executado.');
    return horseCallFail('busy');
  }
  horseGroup.visible=true;
  horseGroup.updateMatrixWorld(true);
  console.info('[cavalo] respondeu ao assobio a '+chosen.dist.toFixed(1)+' m do jogador.');
  return{ok:true,dist:chosen.dist};
}
window.__horseCallDiagnostics=function(){
  const h=window.__horse,g=h&&typeof h.group==='function'?h.group():null,st=h&&typeof h.state==='function'?h.state():null,p=getHorseCallPlayerPosition();
  return{api:!!h,group:!!g,summonAt:!!(h&&typeof h.summonAt==='function'),mountState:st&&st.mountState,horsePosition:st&&st.pos,visible:g?g.visible:false,playerPosition:p?{x:p.x,z:p.z}:null};
};
window.addEventListener('keydown',function(e){
  if(e.code!=='KeyG'||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
  const target=e.target;
  if(target&&target.tagName&&/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))return;
  if(window.__invOpen||window.__dmapOpen||window.__guardMountedPromptActive)return;
  // G fica totalmente bloqueado enquanto o estado real do jogador indicar natação ou mergulho.
  if(isPlayerSwimmingOrDiving()){
    e.preventDefault();
    console.info("[cavalo] tecla G ignorada: não é possível chamar o cavalo dentro d'água.");
    showHorseCallToast(HORSE_CALL_MSG.swimming);
    return;
  }
  e.preventDefault();
  const now=performance.now();
  if(now-_horseWhistleLastAt<700)return;
  _horseWhistleLastAt=now;
  playHorseWhistleSound();
  callHorseWithWhistle();
},true);

function clearMissionLooseObjects(){try{if(typeof flyingHats!=='undefined'&&flyingHats){for(let i=flyingHats.length-1;i>=0;i--){const h=flyingHats[i];if(h&&h.group&&h.group.parent)h.group.parent.remove(h.group);}
flyingHats.length=0;}}catch(e){}
try{if(typeof flyingGuns!=='undefined'&&flyingGuns){for(let i=flyingGuns.length-1;i>=0;i--){const g=flyingGuns[i];if(g&&g.group&&g.group.parent)g.group.parent.remove(g.group);}
flyingGuns.length=0;}}catch(e){}}
function destroyMissionNpc(npc){if(!npc)return;try{if(npc.ragdoll&&typeof removeNpcRagdoll==='function'){removeNpcRagdoll(npc);}
npc.ragdoll=null;npc.impactState=null;npc.dead=true;if(npc.weapon){if(npc.weapon.mesh){if(npc.weapon.mesh.parent)npc.weapon.mesh.parent.remove(npc.weapon.mesh);npc.weapon.mesh=null;}
npc.weapon.hostile=false;npc.weapon.aiming=false;npc.weapon.state='HOLSTERED';}
if(npc.wounds&&npc.wounds.length){for(let wi=0;wi<npc.wounds.length;wi++){const w=npc.wounds[wi];if(w&&w.parent)w.parent.remove(w);}
npc.wounds.length=0;}
if(npc.rope){if(npc.rope.parent)npc.rope.parent.remove(npc.rope);npc.rope=null;}
if(npc.camel){if(npc.camel.group){if(npc.camel.group.parent)npc.camel.group.parent.remove(npc.camel.group);}
npc.camel=null;}
if(npc.cart&&npc.cart.group&&npc.cart.group.parent){npc.cart.group.parent.remove(npc.cart.group);}
if(npc.rig){if(npc.rig.parent)npc.rig.parent.remove(npc.rig);npc.rig.visible=false;}}catch(e){console.error('[missão1] destroyMissionNpc:',e);}}
function abortMission1ForRespawn(){const M=WANTED_MISSION;if(!M)return;try{const toRemove=[];for(let i=0;i<npcs.length;i++){const n=npcs[i];if(n&&(n.missionEnemy||(n.id>=90000&&n.id<90100))){toRemove.push(n);}}
if(M.enemies&&M.enemies.length){for(let i=0;i<M.enemies.length;i++){const n=M.enemies[i];if(n&&toRemove.indexOf(n)===-1)toRemove.push(n);}}
for(let i=0;i<toRemove.length;i++){destroyMissionNpc(toRemove[i]);const idx=npcs.indexOf(toRemove[i]);if(idx!==-1)npcs.splice(idx,1);}}catch(e){console.error('[missão1] limpar inimigos:',e);}
clearMissionLooseObjects();M.enemies=[];M.path=[];M.pathIdx=0;M.controlsHorse=false;M.hideWorldNpcs=false;M.active=false;M.phase='idle';M.toCityTraveled=0;M.fadeT=0;M.gaitTimer=0;try{const fade=document.getElementById('mission1-fade');if(fade)fade.style.opacity='0';}catch(e){}
for(let i=0;i<npcs.length;i++){const n=npcs[i];if(!n||n.missionEnemy)continue;if(n.rig)n.rig.visible=!n.far&&!n.dead;if(n.camel&&n.camel.group)n.camel.group.visible=!n.far;if(n.cart&&n.cart.group)n.cart.group.visible=!n.far;}}
function restartMission1AfterDeath(){abortMission1ForRespawn();try{for(let i=npcs.length-1;i>=0;i--){const n=npcs[i];if(n&&(n.missionEnemy||(n.id>=90000&&n.id<90100))){destroyMissionNpc(n);npcs.splice(i,1);}}
clearMissionLooseObjects();}catch(e){}
player.pos.set(0,getElevation(0,0),0);player.rotation=0;if(characterRig){characterRig.position.copy(player.pos);characterRig.rotation.set(0,0,0);}
try{const horse=window.__horse;if(horse&&typeof horse.forceDismount==="function"&&horse.riding&&horse.riding())horse.forceDismount();}catch(e){console.warn('[respawn] não foi possível normalizar a montagem no reinício da missão:',e);}
WANTED_MISSION.active=false;WANTED_MISSION.phase='idle';WANTED_MISSION.enemies=[];try{WANTED_MISSION.start();}catch(e){console.error('[respawn] restart missão 1:',e);}}
function cleanupOpenWorldDeadNPCs(){const toRecreate=[];try{for(let i=npcs.length-1;i>=0;i--){const n=npcs[i];if(!n){npcs.splice(i,1);continue;}
if(n.missionEnemy)continue;if(!n.dead&&!n.impactState)continue;toRecreate.push({id:n.id,mode:n.mode||'foot',spawnKind:n.spawnKind||'city'});if(typeof destroyMissionNpc==='function'){destroyMissionNpc(n);}else{try{if(n.ragdoll&&typeof removeNpcRagdoll==='function')removeNpcRagdoll(n);if(n.weapon&&n.weapon.mesh&&n.weapon.mesh.parent)n.weapon.mesh.parent.remove(n.weapon.mesh);if(n.rope&&n.rope.parent)n.rope.parent.remove(n.rope);if(n.camel&&n.camel.group&&n.camel.group.parent)n.camel.group.parent.remove(n.camel.group);if(n.cart&&n.cart.group&&n.cart.group.parent)n.cart.group.parent.remove(n.cart.group);if(n.rig&&n.rig.parent)n.rig.parent.remove(n.rig);}catch(e){}}
npcs.splice(i,1);}}catch(e){console.error('[openworld] limpar mortos:',e);}
if(typeof clearMissionLooseObjects==='function'){clearMissionLooseObjects();}else{try{if(typeof flyingHats!=='undefined'){for(let i=flyingHats.length-1;i>=0;i--){const h=flyingHats[i];if(h&&h.group&&h.group.parent)h.group.parent.remove(h.group);}
flyingHats.length=0;}
if(typeof flyingGuns!=='undefined'){for(let i=flyingGuns.length-1;i>=0;i--){const g=flyingGuns[i];if(g&&g.group&&g.group.parent)g.group.parent.remove(g.group);}
flyingGuns.length=0;}}catch(e){}}
for(let i=0;i<toRecreate.length;i++){const spec=toRecreate[i];try{const fresh=createNPC(spec.id,spec.mode,spec.spawnKind);if(fresh){fresh.missionEnemy=false;npcs.push(fresh);}}catch(e){console.error('[openworld] recriar NPC:',e);}}}
function respawnPlayer(){if(!player.dead)return;if(player._deathRagProxy){try{if(typeof removeNpcRagdoll==='function')removeNpcRagdoll(player._deathRagProxy);}catch(e){}
player._deathRagProxy=null;}
if(characterRig){try{if(characterRig.parent&&characterRig.parent!==scene)scene.attach(characterRig);else if(!characterRig.parent)scene.add(characterRig);}catch(e){}
characterRig.visible=true;}
try{if(typeof resetPlayerPose==='function')resetPlayerPose();}catch(e){}
try{if(typeof resetPose==='function')resetPose();}catch(e){}
try{if(typeof applyPose==='function')applyPose();}catch(e){}
try{if(typeof applyRidingPoseBlend==='function')applyRidingPoseBlend(0);}catch(e){}
mountState='none';mountProgress=0;try{if(typeof revolverSystem!=='undefined'){if(typeof attachRevolverToHolster==='function')attachRevolverToHolster();revolverSystem.state='HOLSTERED';revolverSystem.armBlend=0;revolverSystem.aiming=false;revolverSystem.aimHeld=false;revolverSystem.aimBlend=0;}}catch(e){}
const stillInMission1=(typeof WANTED_MISSION!=='undefined'&&WANTED_MISSION.active&&WANTED_MISSION.phase!=='done'&&!mission1Completed);if(stillInMission1){restartMission1AfterDeath();}else{if(typeof cleanupOpenWorldDeadNPCs==='function')cleanupOpenWorldDeadNPCs();const safe=findSafeRespawnNear(player._deathPos||player.pos);player.pos.copy(safe);player.rotation=player.rotation||0;if(characterRig){characterRig.position.copy(safe);characterRig.rotation.set(0,player.rotation,0);}}
player.health=player.maxHealth||100;player.dead=false;player._respawning=false;player.deathTimer=0;player._deathPhase='none';player._deathSettled=false;player.vel.set(0,0,0);updatePlayerHealthHUD();try{const ds=document.getElementById('death-screen');if(ds){ds.classList.remove('show','text-on');ds.style.opacity='0';}}catch(e){}}

function updatePlayerDeath(delta){if(!player.dead)return;if(player._respawning)return;_updatePlayerRagdoll(delta);player.deathTimer+=delta;const ds=document.getElementById('death-screen');if(player._deathPhase==='ragdoll'){if(player._deathSettled||player.deathTimer>=3.2){player._deathPhase='fade';player._fadeT=0;if(ds){ds.classList.add('show');ds.classList.remove('text-on');ds.style.opacity='0';void ds.offsetWidth;ds.style.opacity='1';}}}else if(player._deathPhase==='fade'){player._fadeT=(player._fadeT||0)+delta;if(player._fadeT>=1.0){player._deathPhase='message';player._msgT=0;if(ds)ds.classList.add('text-on');}}else if(player._deathPhase==='message'){player._msgT=(player._msgT||0)+delta;if(player._msgT>=1.6){player._deathPhase='respawn';player._respawning=true;respawnPlayer();if(ds){ds.classList.remove('text-on');setTimeout(function(){ds.classList.remove('show');ds.style.opacity='0';},350);}}}}
function resolveRagdollAgainstMount(npc,delta){if(!npc.campedOnMount||npc.mountCollideDone||!npc.camel||!npc.ragdoll)return;npc.mountCollideTimer=(npc.mountCollideTimer||0)+delta;const cam=npc.camel;const cx=cam.group.position.x,cz=cam.group.position.z,cy=cam.group.position.y;const R=(typeof NPC_CAMEL_RADIUS!=='undefined'?NPC_CAMEL_RADIUS:1.6)*0.7;const topY=cy+1.9,bottomY=cy-0.3;npc.ragdoll.bodies.forEach(e=>{const bp=e.body.position;if(bp.y<=bottomY||bp.y>=topY)return;const dx=bp.x-cx,dz=bp.z-cz;const d=Math.hypot(dx,dz);if(d>=R)return;const nx=d>1e-5?dx/d:1,nz=d>1e-5?dz/d:0;const push=R-d;bp.x+=nx*push;bp.z+=nz*push;const into=e.body.velocity.x*(-nx)+e.body.velocity.z*(-nz);if(into>0){e.body.velocity.x+=into*nx;e.body.velocity.z+=into*nz;}
e.body.velocity.x*=0.9;e.body.velocity.z*=0.9;e.body.velocity.y*=0.98;});if(npc.mountCollideTimer>1.2||npc.camelFleeSpeedCur<0.5)npc.mountCollideDone=true;}
function updateDeathMountFlee(npc,delta){const cam=npc.camel;if(!cam||!cam.group)return;cam.group.visible=!npc.far;cam.animWeights=cam.animWeights||{idle:1,walk:0,run:0};if(!npc.camelFleeStopped){npc.camelFleeTimer=(npc.camelFleeTimer||0)+delta;const maxSpeed=(typeof NPC_CAMEL_FLEE_SPEED!=='undefined'?NPC_CAMEL_FLEE_SPEED:9.5)*1.25;npc.camelFleeSpeedCur=Math.min(maxSpeed,(npc.camelFleeSpeedCur||4)+delta*12);const dirX=npc.camelFleeDir?npc.camelFleeDir.x:0;const dirZ=npc.camelFleeDir?npc.camelFleeDir.z:1;const targetX=cam.group.position.x+dirX*npc.camelFleeSpeedCur*delta;const targetZ=cam.group.position.z+dirZ*npc.camelFleeSpeedCur*delta;if(typeof updateCamelGroundPhysics==='function')updateCamelGroundPhysics(cam.group.position,targetX,targetZ,delta,false);else cam.group.position.set(targetX,getElevation(targetX,targetZ),targetZ);cam.floating=false;cam.group.rotation.y=Math.atan2(dirX,dirZ);cam.animTarget={idle:0,walk:0,run:1};for(const k in cam.animWeights)cam.animWeights[k]=lerp(cam.animWeights[k],cam.animTarget[k]||0,5.0*delta);if(typeof updateGenericCamelPose==='function')updateGenericCamelPose(cam.bones,cam.animWeights,npc.animClock+npc.id*12.37,delta,cam.group);if(npc.camelFleeTimer>22+Math.random()*8)npc.camelFleeStopped=true;}else{if(typeof updateCamelGroundPhysics==='function')updateCamelGroundPhysics(cam.group.position,cam.group.position.x,cam.group.position.z,delta,false);cam.animTarget={idle:1,walk:0,run:0};for(const k in cam.animWeights)cam.animWeights[k]=lerp(cam.animWeights[k],cam.animTarget[k]||0,3.0*delta);if(typeof updateGenericCamelPose==='function')updateGenericCamelPose(cam.bones,cam.animWeights,npc.animClock+npc.id*12.37,delta,cam.group);}}
function updateNpcImpactSystem(delta){if(_npcRagWorld){let anyRag=false;for(let i=0;i<npcs.length;i++)if(npcs[i].impactState==='ragdoll'){anyRag=true;break;}
if(!anyRag&&player&&player.dead&&player._deathRagProxy&&player._deathRagProxy.ragdoll)anyRag=true;if(anyRag){_npcRagWorld.step(1/60,Math.min(delta,0.05),8);for(let i=0;i<npcs.length;i++){if(npcs[i].impactState==='ragdoll'&&npcs[i].ragdoll)enforceNpcHingeLimits(npcs[i]);}}}
for(let i=0;i<npcs.length;i++){const npc=npcs[i];if(!npc.impactState)continue;if(npc.campedOnMount)updateDeathMountFlee(npc,delta);if(npc.impactState==='ragdoll'&&npc.ragdoll){npc.ragdoll.bodies.forEach(e=>{const bx=e.body.position.x,bz=e.body.position.z;const gy=getElevation(bx,bz);let pad=0.12;const k=e.key||'';if(k.indexOf('foot')===0)pad=0.06;else if(k.indexOf('leg')===0)pad=0.10;else if(k==='hips'||k==='spine')pad=0.18;else if(k==='head'||k==='neck')pad=0.14;else if(k.indexOf('hand')===0)pad=0.05;else if(k.indexOf('arm')===0)pad=0.08;const minY=gy+pad;if(e.body.position.y<minY){e.body.position.y=minY;if(e.body.velocity.y<0)e.body.velocity.y=0;e.body.velocity.x*=0.82;e.body.velocity.z*=0.82;e.body.angularVelocity.x*=0.85;e.body.angularVelocity.y*=0.85;e.body.angularVelocity.z*=0.85;}else if(e.body.position.y<minY+0.35){e.body.velocity.y*=0.9;e.body.velocity.x*=0.94;e.body.velocity.z*=0.94;}});resolveRagdollAgainstMount(npc,delta);{if(typeof resolveBodyAgainstBoxes==='function'){const rBase=(typeof NPC_RADIUS!=='undefined'?NPC_RADIUS:0.62);const rHips=rBase*1.55;const rLimb=rBase*1.05;let totalDx=0,totalDz=0;function pushSample(x,z,radius){let cx=x,cz=z;for(let pass=0;pass<5;pass++){const out=resolveBodyAgainstBoxes(cx,cz,radius);const ddx=out.x-cx,ddz=out.z-cz;if(ddx*ddx+ddz*ddz<1e-10)break;cx=out.x;cz=out.z;}
return{dx:cx-x,dz:cz-z};}
const keys=['hips','spine','head','footL','footR','handL','handR','legUpperL','legUpperR'];for(let ki=0;ki<keys.length;ki++){const entry=npc.ragdoll.byKey[keys[ki]];if(!entry||!entry.body)continue;const rad=(keys[ki]==='hips'||keys[ki]==='spine'||keys[ki]==='head')?rHips:rLimb;const p=pushSample(entry.body.position.x,entry.body.position.z,rad);if(Math.abs(p.dx)>Math.abs(totalDx))totalDx=p.dx;if(Math.abs(p.dz)>Math.abs(totalDz))totalDz=p.dz;}
if(totalDx*totalDx+totalDz*totalDz>1e-10){const len=Math.hypot(totalDx,totalDz)||1;const nx=totalDx/len,nz=totalDz/len;npc.ragdoll.bodies.forEach(e=>{e.body.position.x+=totalDx;e.body.position.z+=totalDz;const into=e.body.velocity.x*(-nx)+e.body.velocity.z*(-nz);if(into>0){e.body.velocity.x+=into*nx;e.body.velocity.z+=into*nz;}
e.body.velocity.x*=0.55;e.body.velocity.z*=0.55;e.body.angularVelocity.x*=0.7;e.body.angularVelocity.y*=0.7;e.body.angularVelocity.z*=0.7;});const hipsBody=npc.ragdoll.byKey.hips&&npc.ragdoll.byKey.hips.body;if(hipsBody){const p2=pushSample(hipsBody.position.x,hipsBody.position.z,rHips);if(p2.dx*p2.dx+p2.dz*p2.dz>1e-10){npc.ragdoll.bodies.forEach(e=>{e.body.position.x+=p2.dx;e.body.position.z+=p2.dz;});}}}
const hipsBody=npc.ragdoll.byKey.hips&&npc.ragdoll.byKey.hips.body;if(hipsBody&&typeof pushOutOfArenas==='function'){const tmp={x:hipsBody.position.x,z:hipsBody.position.z};const px=tmp.x,pz=tmp.z;pushOutOfArenas(tmp,rHips);const adx=tmp.x-px,adz=tmp.z-pz;if(adx*adx+adz*adz>1e-10){npc.ragdoll.bodies.forEach(e=>{e.body.position.x+=adx;e.body.position.z+=adz;});}}
const lim=2950;npc.ragdoll.bodies.forEach(e=>{e.body.position.x=Math.max(-lim,Math.min(lim,e.body.position.x));e.body.position.z=Math.max(-lim,Math.min(lim,e.body.position.z));});}}
syncNpcRagdollToRig(npc);const hips=npc.ragdoll.byKey.hips;if(hips){npc.pos.x=hips.body.position.x;npc.pos.z=hips.body.position.z;const gy=getElevation(npc.pos.x,npc.pos.z);npc.rig.position.x=npc.pos.x;npc.rig.position.z=npc.pos.z;if(npc.rig.position.y<gy-0.5)npc.rig.position.y=gy;const q=hips.body.quaternion;const eul=new THREE.Euler().setFromQuaternion(new THREE.Quaternion(q.x,q.y,q.z,q.w),'YXZ');npc.rotation=eul.y;}
let maxSp=0;npc.ragdoll.bodies.forEach(e=>{const v=e.body.velocity;const sp=Math.sqrt(v.x*v.x+v.y*v.y+v.z*v.z);if(sp>maxSp)maxSp=sp;});if(maxSp<NPC_IMPACT.SETTLE_SPEED)npc.settleTimer+=delta;else npc.settleTimer=0;npc.ragdollAge=(npc.ragdollAge||0)+delta;if(!(npc._lassoHold||npc._lassoRest>0)&&(npc.settleTimer>=NPC_IMPACT.SETTLE_TIME||npc.ragdollAge>8.0)){try{const sq=new THREE.Quaternion();npc.rig.spine.getWorldQuaternion(sq);const se=new THREE.Euler().setFromQuaternion(sq,'YXZ');npc.fallPitch=se.x;npc.fallRoll=se.z;}catch(err){npc.fallPitch=0;npc.fallRoll=0;}
npc.getupFromPose=captureRigPoseSnapshot(npc.rig);removeNpcRagdoll(npc);npc.ragdollAge=0;const groundY=getElevation(npc.pos.x,npc.pos.z);if(npc.dead){npc.impactState='dead';npc.rig.position.set(npc.pos.x,groundY,npc.pos.z);npc.rig.rotation.y=npc.rotation;}else{npc.impactState='getup';npc.getupAnim=chooseGetupAnim(npc);npc.getupTime=0;npc.rig.position.set(npc.pos.x,groundY,npc.pos.z);npc.rig.rotation.y=npc.rotation;}}}else if(npc.impactState==='getup'){const anim=npc.getupAnim||NPC_GETUP_ANIMS[0];npc.getupTime+=delta;const t=Math.min(npc.getupTime,anim.duration);const pose=sampleGetupPose(anim,t);const groundY=getElevation(npc.pos.x,npc.pos.z);const blendIn=Math.min(1,npc.getupTime/0.45);applyGetupPose(npc,pose,groundY,blendIn,npc.getupFromPose);npc.rig.rotation.y=npc.rotation;if(npc.getupTime>=anim.duration){resetNpcRigPose(npc);const gy=getElevation(npc.pos.x,npc.pos.z);npc.rig.position.set(npc.pos.x,gy,npc.pos.z);npc.rig.rotation.y=npc.rotation;npc.getupAnim=null;npc.getupFromPose=null;npc.impactForce=0;const resumeCombat=!!(npc._combatOnGetup&&npc.canDefend&&!npc.dead);npc._combatOnGetup=false;if(resumeCombat){if(!npc.weapon)npc.weapon=createNPCWeaponState();ensureNPCWeaponMesh(npc);npc.weapon.hostile=true;npc.fleeUntil=-1;if(npc.weapon.state==='HOLSTERED'||!npc.weapon.state){npc.weapon.state='DRAWING';npc.weapon.stateTimer=0;npc.weapon.swapped=false;}}
if(npc.mode==='camel'&&npc.camel&&!npc.isRiding&&!resumeCombat){npc.impactState='recover_camel';npc.animTarget.idle=0;npc.animTarget.walk=1;npc.animTarget.run=0;}else{npc.impactState=null;if(npc.state!=='traveling'&&npc.state!=='in_city'&&npc.state!=='boarding'){npc.state='in_city';npc.cityWanderTimer=2+Math.random()*4;}
npc.animTarget.idle=1;npc.animTarget.walk=0;npc.animTarget.run=0;}}}else if(npc.impactState==='recover_camel'){const cp=npc.camelPos||(npc.camel&&npc.camel.group?{x:npc.camel.group.position.x,z:npc.camel.group.position.z}:null);if(!cp||!npc.camel){npc.impactState=null;}else{const dx=cp.x-npc.pos.x,dz=cp.z-npc.pos.z;const dist=Math.hypot(dx,dz);const reach=(typeof NPC_LEAD_DIST!=='undefined'?NPC_LEAD_DIST*0.85:3.2);if(dist<reach){npc.impactState=null;npc.isRiding=false;if(npc.state!=='traveling'&&npc.state!=='in_city'&&npc.state!=='boarding'){npc.state='in_city';npc.cityWanderTimer=2+Math.random()*4;}
npc.animTarget.idle=1;npc.animTarget.walk=0;npc.animTarget.run=0;if(dist>(typeof NPC_LEAD_TELEPORT!=='undefined'?NPC_LEAD_TELEPORT:12)){if(typeof placeCamelBehind==='function')placeCamelBehind(npc);}}else{const speed=(typeof NPC_WALK_SPEED!=='undefined'?NPC_WALK_SPEED:3.5)*0.95;const nx=dx/dist,nz=dz/dist;npc.pos.x+=nx*speed*delta;npc.pos.z+=nz*speed*delta;npc.rotation=Math.atan2(nx,nz);npc.curSpeed=speed;npc.animTarget.walk=1;npc.animTarget.idle=0;const gy=getElevation(npc.pos.x,npc.pos.z);npc.rig.position.set(npc.pos.x,gy,npc.pos.z);npc.rig.rotation.y=npc.rotation;if(typeof computeGenericPose==='function'&&typeof applyGenericPose==='function'){npc.animClock=(npc.animClock||0)+delta*1.1;for(const k in npc.animWeights)npc.animWeights[k]=lerp(npc.animWeights[k],npc.animTarget[k]||0,6.0*delta);const pose=computeGenericPose(npc.animClock,npc.animWeights);applyGenericPose(npc.rig,pose);npc.rig.position.set(npc.pos.x,gy,npc.pos.z);}
if(npc.camel&&npc.camel.group){const cgy=getElevation(cp.x,cp.z)+(typeof CAMEL_GROUND_OFFSET!=='undefined'?CAMEL_GROUND_OFFSET:0);npc.camel.group.position.set(cp.x,cgy,cp.z);npc.camel.group.rotation.y=npc.camelRot||0;npc.camel.group.visible=!npc.far;}}}}}}

/* ---- Adaptador e driver (porte do sistema de atropelamento/ragdoll do jogo mexicano) ---- */
let __cid=0;
window.__civRagBusy=function(t){return !!(t.__rag && t.__rag.impactState);};
function __adopt(t){
  if(t.__rag) return t.__rag;
  const pos={get x(){return t.x;},set x(v){t.x=v;},get z(){return t.z;},set z(v){t.z=v;},get y(){return 0;},set y(v){}};
  const a={id:++__cid, pos:pos, dead:false, canDefend:false, far:false, mode:'foot', animClock:0, curSpeed:0, moveBlend:0, state:'walk', animTarget:{idle:1,walk:0,run:0,water_idle:0,swim:0}, animWeights:{idle:1,walk:0,run:0,water_idle:0,swim:0},
           impactState:null, _cdUntil:0, _civ:t,
           get rig(){return t.rig;},
           get rotation(){return t.heading;}, set rotation(v){t.heading=v;}};
  t.__rag=a; npcs.push(a); return a;
}
const __TRAMPLE={minSpeed:3.0, cooldown:2.5};
let __groundPlane=null, __lastNow=performance.now();
function __trampleCheck(){
  const h=window.__horse; const sys=window.__WK;
  if(!h||!h.trampleInfo||!h.trample||!sys) return;
  const info=h.trampleInfo();
  if(!info.mounted||info.speed<__TRAMPLE.minSpeed) return;
  const now=performance.now()/1000;
  const sp=Math.hypot(info.vx,info.vz)||1, dx=info.vx/sp, dz=info.vz/sp;
  const all=sys.list.concat(sys.travelers);
  for(const t of all){
    if(!t.shown||!t.rig||t.lying||window.__civRagBusy(t)) continue;
    const a=t.__rag; if(a && now<a._cdUntil) continue;
    if(Math.abs(t.x-info.x)>6||Math.abs(t.z-info.z)>6) continue;
    const gy=getElevation(t.x,t.z);
    if(!h.trample(t.x,gy+0.5,t.z)) continue;
    const tier=__horseHitTier(t.x,t.z,dx,dz);
    if(tier==='skip') continue;
    const ad=__adopt(t);
    ad._cdUntil=now+__TRAMPLE.cooldown;
    __setGroundAt(t.x,t.z);
    triggerNpcCamelImpact(ad,dx,dz,info.speed,tier);
  }
}
function __setGroundAt(x,z){
  if(!_npcRagWorld) return;
  if(!__groundPlane){
    for(const b of _npcRagWorld.bodies){ if(b.mass===0){__groundPlane=b;break;} }
  }
  if(__groundPlane) __groundPlane.position.y=getElevation(x,z);
}

function __separate(){
  const sys=window.__WK; if(!sys) return;
  const st=window.__game&&window.__game.state; if(!st) return;
  let hx=null,hz=null; const HR=0.5;
  const h=window.__horse; if(h&&h.trampleInfo){const i=h.trampleInfo(); if(i.mounted){hx=i.x;hz=i.z;}}
  const list=sys.list.filter(t=>t.shown&&t.rig&&!t.lying&&!window.__civRagBusy(t));
  const PR=0.45;
  for(const t of list){
    const pdx=t.x-st.x, pdz=t.z-st.z, pd=Math.hypot(pdx,pdz), pr=0.7+PR;
    if(pd<pr&&pd>1e-4){const k=(pr-pd)/pd; t.x+=pdx*k; t.z+=pdz*k;}
    if(hx!==null){const hdx=t.x-hx, hdz=t.z-hz, hd=Math.hypot(hdx,hdz), hrr=HR+PR;
      if(hd<hrr&&hd>1e-4){const k=(hrr-hd)/hd; t.x+=hdx*k; t.z+=hdz*k;}}
  }
  for(let i=0;i<list.length;i++) for(let j=i+1;j<list.length;j++){
    const a=list[i], b=list[j]; const dx=b.x-a.x, dz=b.z-a.z; const d=Math.hypot(dx,dz); const mn=2*PR;
    if(d<mn&&d>1e-4){const k=(mn-d)/d*0.5; a.x-=dx*k; a.z-=dz*k; b.x+=dx*k; b.z+=dz*k;}
  }
}

/* ---- Colisão do ragdoll com o mundo: piso (inclui escadas), sólidos e edifícios ---- */
const __BLD_TOP=12;
function __floorAt(x,z){return window.__surfaceStairs?window.__surfaceStairs(x,z):getElevation(x,z);}
function __killInward(v,nx,nz){const vn=v.x*nx+v.z*nz; if(vn<0){v.x-=vn*nx; v.z-=vn*nz;}}
function __bodyRadius(b){let r=0.25; for(const s of b.shapes){ if(s.radius) r=Math.max(r,s.radius); if(s.radiusTop) r=Math.max(r,s.radiusTop); if(s.halfExtents) r=Math.max(r,s.halfExtents.x,s.halfExtents.z);} return r;}
function __rectEdges(bl){
  if(bl.__e) return bl.__e;
  const P=bl.pts; let cx=0,cz=0; for(const q of P){cx+=q.x;cz+=q.z;} cx/=P.length; cz/=P.length;
  const E=[]; let minx=Infinity,maxx=-Infinity,minz=Infinity,maxz=-Infinity;
  for(let i=0;i<P.length;i++){const A=P[i], B2=P[(i+1)%P.length];
    let nx=-(B2.z-A.z), nz=(B2.x-A.x); const L=Math.hypot(nx,nz)||1; nx/=L; nz/=L;
    if(nx*(cx-A.x)+nz*(cz-A.z)>0){nx=-nx;nz=-nz;}
    E.push({ax:A.x,az:A.z,nx:nx,nz:nz});}
  for(const q of P){minx=Math.min(minx,q.x);maxx=Math.max(maxx,q.x);minz=Math.min(minz,q.z);maxz=Math.max(maxz,q.z);}
  bl.__e={E:E,minx:minx,maxx:maxx,minz:minz,maxz:maxz}; return bl.__e;
}
function __pushRect(p,v,bl,rb){
  const G=__rectEdges(bl);
  if(p.x<G.minx-rb||p.x>G.maxx+rb||p.z<G.minz-rb||p.z>G.maxz+rb) return;
  let best=-Infinity,k=-1;
  for(let i=0;i<G.E.length;i++){const e=G.E[i]; const d=(p.x-e.ax)*e.nx+(p.z-e.az)*e.nz; if(d>best){best=d;k=i;}}
  if(best<rb){const e=G.E[k], push=rb-best; p.x+=e.nx*push; p.z+=e.nz*push; __killInward(v,e.nx,e.nz);}
}
function __postStep(){
  const w=_npcRagWorld; if(!w) return;
  const sg=window.__solidGrid; const solids=sg&&sg.map; const CELL=sg?sg.cell:16;
  const blds=window.__buildingBoxes||[];
  for(const b of w.bodies){
    if(b.mass<=0) continue;
    const p=b.position, v=b.velocity, rb=__bodyRadius(b);
    const fy=__floorAt(p.x,p.z)+rb;
    if(p.y<fy){ p.y=fy; if(v.y<0) v.y=-v.y*0.15; v.x*=0.85; v.z*=0.85; }
    if(solids){
      const cx=Math.floor(p.x/CELL), cz=Math.floor(p.z/CELL);
      for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
        const arr=solids.get((cx+i)+','+(cz+j)); if(!arr) continue;
        for(const e of arr){
          if(e.p||e.k==="escada"||e.top<p.y-rb) continue;
          const dx=p.x-e.x, dz=p.z-e.z, d=Math.hypot(dx,dz), mn=e.r+rb;
          if(d<mn){const nx=d>1e-6?dx/d:1, nz=d>1e-6?dz/d:0; p.x=e.x+nx*mn; p.z=e.z+nz*mn; __killInward(v,nx,nz);}
        }
      }
    }
    if(p.y-rb<__BLD_TOP) for(const bl of blds) __pushRect(p,v,bl,rb);
  }
}
function __ensureWorldHooks(){
  if(!_npcRagWorld||_npcRagWorld.__hooked) return;
  for(const b of _npcRagWorld.bodies.slice()) if(b.shapes.some(s=>s instanceof CANNON.Plane)) _npcRagWorld.removeBody(b);
  _npcRagWorld.addEventListener('postStep', __postStep);
  _npcRagWorld.__hooked=true;
  window.__ragWorld=()=>_npcRagWorld;
}

/* ---- Morte de jogador e de NPC de batalha com o mesmo ragdoll ---- */
const __fighterAds=[];
function __fighterAlias(root,Bn){
  if(root.__alias) return;
  root.hips=Bn.Bone_Hips; root.spine=Bn.Bone_Spine; root.neck=Bn.Bone_Neck; root.head=Bn.Bone_Head;
  root.armL={shoulder:Bn.Bone_Shoulder_L, elbow:Bn.Bone_Elbow_L, hand:Bn.Bone_Hand_L};
  root.armR={shoulder:Bn.Bone_Shoulder_R, elbow:Bn.Bone_Elbow_R, hand:Bn.Bone_Hand_R};
  root.legL={hip:Bn.Bone_UpperLeg_L, knee:Bn.Bone_LowerLeg_L, ankle:Bn.Bone_Ankle_L};
  root.legR={hip:Bn.Bone_UpperLeg_R, knee:Bn.Bone_LowerLeg_R, ankle:Bn.Bone_Ankle_R};
  if(!root.baseHipY) root.baseHipY=4;
  root.__alias=true;
}
function __fighterAd(B){
  if(B.__cad) return B.__cad;
  const root=B.rig;
  const ad={id:'f'+(++__cid), _fighter:B, dead:true, canDefend:false, far:false, mode:'foot', animClock:0,
    curSpeed:0, moveBlend:0, state:'dead', impactState:null,
    animTarget:{idle:1,walk:0,run:0,water_idle:0,swim:0}, animWeights:{idle:1,walk:0,run:0,water_idle:0,swim:0},
    pos:{get x(){return root.position.x;},set x(v){root.position.x=v;},get y(){return 0;},set y(v){},get z(){return root.position.z;},set z(v){root.position.z=v;}},
    get rig(){return root;}, get rotation(){return root.rotation.y;}, set rotation(v){root.rotation.y=v;}};
  B.__cad=ad; return ad;
}
window.__cannonRagStart=function(B,g,Q,C){
  try{
    if(!B||!B.rig||!B.B) return false;
    const Bn=B.B;
    if(!Bn.Bone_Hips||!Bn.Bone_Spine||!Bn.Bone_Head||!Bn.Bone_Shoulder_L||!Bn.Bone_UpperLeg_L) return false;
    setupNpcRagdollPhysics(); if(!_npcRagWorld) return false;
    __ensureWorldHooks();
    __fighterAlias(B.rig,Bn);
    const ad=__fighterAd(B);
    ad.impactState=null; ad.ragdoll=null; ad.dead=true;
    if(!npcs.includes(ad)) npcs.push(ad);
    const dx=g?g.x:1, dz=g?g.z:0, sp=Math.hypot(dx,dz)||1;
    triggerNpcCamelImpact(ad,dx/sp,dz/sp,9,'noImpulse');
    if(ad.impactState!=='ragdoll') return false;
    C.cannon=true; if(!__fighterAds.includes(ad)) __fighterAds.push(ad);
    return true;
  }catch(e){ console.error('[ragdoll combate]',e); return false; }
};
function __frame(now){
  const dt=Math.min(0.05,(now-__lastNow)/1000); __lastNow=now;
  try{
    __ensureWorldHooks();
    for(let i=__fighterAds.length-1;i>=0;i--){const ad=__fighterAds[i],B=ad._fighter;
      if(!B||!B.dead||!B.rag||!B.rag.cannon){ if(ad.ragdoll){try{removeNpcRagdoll(ad);}catch(e){}} ad.ragdoll=null; ad.impactState=null; ad.dead=false; if(B) B.__cad=null; __fighterAds.splice(i,1); const k=npcs.indexOf(ad); if(k>=0) npcs.splice(k,1); }
    }
    __trampleCheck();
    __separate();
    npcTime+=dt;
    updateNpcImpactSystem(dt);
  }catch(e){ if(!window.__civRagErr){window.__civRagErr=String(e&&e.stack||e); console.error('[ragdoll civil]',e);} }
  requestAnimationFrame(__frame);
}
let npcTime=0;
requestAnimationFrame(__frame);
window.__civRag={adopt:__adopt, trampleCheck:__trampleCheck, npcs:npcs, trigger:function(t,dx,dz,s){const a=__adopt(t);__setGroundAt(t.x,t.z);triggerNpcCamelImpact(a,dx,dz,s);return a.impactState;}};
