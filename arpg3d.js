import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const $=id=>document.getElementById(id),scene=new THREE.Scene();
scene.background=new THREE.Color(0x303b3a);scene.fog=new THREE.FogExp2(0x303b3a,.014);
const renderer=new THREE.WebGLRenderer({canvas:$('world3d'),antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.42;renderer.setClearColor(0x303b3a,1);
const camera=new THREE.OrthographicCamera(-18,18,12,-12,.1,180);camera.position.set(24,31,24);camera.lookAt(0,0,0);
const hemi=new THREE.HemisphereLight(0xc7d9e8,0x514536,1.65);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffdfb4,2.8);sun.position.set(-18,32,14);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-35;sun.shadow.camera.right=35;sun.shadow.camera.top=35;sun.shadow.camera.bottom=-35;sun.shadow.bias=-.0002;scene.add(sun);
const fill=new THREE.DirectionalLight(0x91b5d8,.85);fill.position.set(20,14,-18);scene.add(fill);
const loader=new GLTFLoader(),clock=new THREE.Clock(),raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
loader.manager.onProgress=(url,loaded,total)=>{const pct=Math.min(94,Math.round(loaded/Math.max(total,1)*88)+6);const bar=$('bootProgress'),label=$('bootText');if(bar)bar.style.width=pct+'%';if(label)label.textContent='正在載入 3D 資產… '+loaded+'/'+total};
loader.manager.onError=url=>{const label=$('bootText');if(label)label.textContent='部分素材載入失敗，正在啟用備援模型…'};
const urls={
 knight:'https://raw.githubusercontent.com/kikoncuo/jevfire/main/web/public/assets/knight.glb',
 rogue:'https://raw.githubusercontent.com/kikoncuo/jevfire/main/web/public/assets/rogue.glb',
 barbarian:'https://raw.githubusercontent.com/kikoncuo/jevfire/main/web/public/assets/barbarian.glb',
 orc:'https://raw.githubusercontent.com/kikoncuo/jevfire/main/web/public/assets/orc.glb',
 hall:'https://raw.githubusercontent.com/kikoncuo/jevfire/main/web/public/assets/hall.glb',
 house:'https://raw.githubusercontent.com/kikoncuo/jevfire/main/web/public/assets/house.glb',
 tower:'https://raw.githubusercontent.com/kikoncuo/jevfire/main/web/public/assets/tower.glb',
 wall:'https://raw.githubusercontent.com/kikoncuo/jevfire/main/web/public/assets/wall.glb',
 tree:'https://raw.githubusercontent.com/kikoncuo/jevfire/main/web/public/assets/tree.glb',
 rock:'https://raw.githubusercontent.com/kikoncuo/jevfire/main/web/public/assets/rock.glb',
 skeleton:'https://raw.githubusercontent.com/euuuuuuan/hollowmere-public/main/public/models/char/Skeleton_Warrior.glb',
 rpgWarrior:'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/quaternius_rpg/Warrior.gltf',
 rpgWizard:'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/quaternius_rpg/Wizard.gltf',
 rpgRanger:'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/quaternius_rpg/Ranger.gltf',
 rpgRogue:'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/quaternius_rpg/Rogue.gltf',
 rpgCleric:'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/quaternius_rpg/Cleric.gltf',
 rpgMonk:'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/quaternius_rpg/Monk.gltf',
 bat:'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/quaternius_monsters/Bat.glb',
 slime:'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/quaternius_monsters/Slime.glb',
 dragon:'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/quaternius_monsters/Dragon.glb'
};
const cache={};async function asset(key){if(cache[key])return cache[key];cache[key]=loader.loadAsync(urls[key]);return cache[key]}
function material(color,rough=.9,metal=0){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal})}
function makeGroundTexture(){const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');x.fillStyle='#756a52';x.fillRect(0,0,1024,1024);for(let i=0;i<18000;i++){const px=Math.random()*1024,py=Math.random()*1024,r=Math.random()*2.8;x.fillStyle=Math.random()>.5?'rgba(13,18,14,.16)':'rgba(190,166,119,.12)';x.beginPath();x.arc(px,py,r,0,Math.PI*2);x.fill()}for(let i=0;i<60;i++){const px=Math.random()*1024,py=Math.random()*1024;x.strokeStyle='rgba(22,24,20,.23)';x.lineWidth=Math.random()*2+0.5;x.beginPath();x.moveTo(px,py);x.lineTo(px+(Math.random()-.5)*48,py+Math.random()*34);x.stroke()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(9,9);t.anisotropy=8;return t}
const groundTexture=makeGroundTexture();
function enhanceModelMaterials(root,kind='creature'){
 root.traverse(o=>{
  if(!o.isMesh)return;
  o.castShadow=true;o.receiveShadow=true;
  const tune=m=>{
   if(!m||!m.isMaterial)return m;
   const mat=m.clone();
   if('roughness' in mat)mat.roughness=kind==='armor'?Math.min(.58,Math.max(.24,mat.roughness)):Math.max(.48,mat.roughness||.7);
   if('metalness' in mat)mat.metalness=kind==='armor'?Math.max(.35,mat.metalness||0):Math.min(.18,mat.metalness||0);
   if('envMapIntensity' in mat)mat.envMapIntensity=1.15;
   mat.needsUpdate=true;return mat;
  };
  o.material=Array.isArray(o.material)?o.material.map(tune):tune(o.material);
 });
}
function groundMesh(){const geo=new THREE.PlaneGeometry(100,100,100,100);geo.rotateX(-Math.PI/2);const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,Math.sin(x*.21)*.13+Math.cos(z*.18)*.12+Math.sin((x+z)*.42)*.045)}geo.computeVertexNormals();const colors=[];for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),n=(Math.sin(x*.45)*Math.cos(z*.31)+1)/2;const c=new THREE.Color().setRGB(.82+n*.12,.78+n*.13,.68+n*.14);colors.push(c.r,c.g,c.b)}geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:groundTexture,bumpMap:groundTexture,bumpScale:.13,vertexColors:true,roughness:.96}));mesh.receiveShadow=true;scene.add(mesh)}
function addWorldArtPass(){
 const stone=material(0x625c50,.94),darkStone=material(0x35352f,.98),deadWood=material(0x30251c,.96),grassMat=material(0x394333,1),moss=material(0x48503a,1);
 // broken roadside masonry and weathered ruins
 for(let i=0;i<22;i++){const side=i%2?1:-1,z=-21+i*2.05,x=-8+side*(4.9+Math.sin(i*1.7)*.8);const b=box(x,.35,z,.72+Math.random()*.4,.55+Math.random()*.9,.55, i%3?stone:darkStone);b.rotation.set((Math.random()-.5)*.18,Math.random()*2,(Math.random()-.5)*.12)}
 for(const [x,z,h] of [[-24,-8,3.8],[-21,-8,2.6],[-24,-3,2.9],[8,25,2.2],[12,24,3.1]]){const col=new THREE.Mesh(new THREE.CylinderGeometry(.42,.52,h,8),stone);col.position.set(x,h/2,z);col.castShadow=true;col.receiveShadow=true;scene.add(col);const cap=new THREE.Mesh(new THREE.CylinderGeometry(.62,.58,.28,8),darkStone);cap.position.set(x,h,z);cap.castShadow=true;scene.add(cap)}
 // jagged boulders, roots and scrub; instanced for stable frame rate
 const rockGeo=new THREE.DodecahedronGeometry(.42,1),rockInst=new THREE.InstancedMesh(rockGeo,stone,190),dummy=new THREE.Object3D();
 for(let i=0;i<190;i++){let x=THREE.MathUtils.randFloat(-39,39),z=THREE.MathUtils.randFloat(-36,36);if(x>-12&&x<0&&z>-22&&z<22){x+=x< -6?-8:8}dummy.position.set(x,.12,z);dummy.rotation.set(Math.random(),Math.random()*6,Math.random());const sc=THREE.MathUtils.randFloat(.35,1.7);dummy.scale.set(sc,sc*THREE.MathUtils.randFloat(.45,.85),sc);dummy.updateMatrix();rockInst.setMatrixAt(i,dummy.matrix)}rockInst.castShadow=true;rockInst.receiveShadow=true;scene.add(rockInst);
 const grassGeo=new THREE.ConeGeometry(.12,.55,5),grassInst=new THREE.InstancedMesh(grassGeo,grassMat,260);
 for(let i=0;i<260;i++){let x=THREE.MathUtils.randFloat(-34,34),z=THREE.MathUtils.randFloat(-32,32);if(x>-13&&x<0&&z>-22&&z<22)continue;dummy.position.set(x,.25,z);dummy.rotation.set(0,Math.random()*6,0);const sc=THREE.MathUtils.randFloat(.45,1.35);dummy.scale.set(sc,sc,sc);dummy.updateMatrix();grassInst.setMatrixAt(i,dummy.matrix)}grassInst.castShadow=true;scene.add(grassInst);
 // dead trees with twisted branches
 for(const [x,z] of [[-30,5],[29,-9],[25,27],[-34,-22],[33,15],[5,30]]){const g=new THREE.Group();const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.3,3.7,7),deadWood);trunk.position.y=1.8;trunk.rotation.z=(Math.random()-.5)*.18;g.add(trunk);for(let j=0;j<4;j++){const branch=new THREE.Mesh(new THREE.CylinderGeometry(.035,.12,1.65,6),deadWood);branch.position.set((j%2?1:-1)*.48,2.15+j*.28,0);branch.rotation.z=(j%2?-.8:.8);g.add(branch)}g.position.set(x,0,z);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(g)}
 // grave markers and scattered bones
 for(let i=0;i<16;i++){const x=THREE.MathUtils.randFloat(10,27),z=THREE.MathUtils.randFloat(5,28);const g=new THREE.Group();const slab=new THREE.Mesh(new THREE.BoxGeometry(.48,1,.18),i%3?stone:darkStone);slab.position.y=.5;slab.rotation.z=(Math.random()-.5)*.22;g.add(slab);const cross=new THREE.Mesh(new THREE.BoxGeometry(.62,.12,.2),stone);cross.position.y=.78;g.add(cross);g.position.set(x,0,z);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(g)}
 // cracked paving slabs along the settlement road
 const slabMat=material(0x5a5142,1);for(let i=0;i<44;i++){const z=-22+i*1.05;const x=-8+Math.sin(i*.6)*.7;const slab=new THREE.Mesh(new THREE.BoxGeometry(THREE.MathUtils.randFloat(1.2,2.3),.09,THREE.MathUtils.randFloat(.55,.9)),slabMat);slab.position.set(x,.07,z);slab.rotation.y=(Math.random()-.5)*.15;slab.receiveShadow=true;scene.add(slab)}
 // warm windows and a smoky, ember-lit entrance
 for(const [x,z] of [[-13,-10],[-4,-12],[-19,-3]]){const glow=new THREE.PointLight(0xff9b4b,1.2,7,2);glow.position.set(x,2.1,z+2);scene.add(glow);const w=new THREE.Mesh(new THREE.PlaneGeometry(.5,.75),new THREE.MeshBasicMaterial({color:0xffb65d}));w.position.set(x,1.8,z+2.45);scene.add(w)}
}
groundMesh();
const ashGeometry=new THREE.BufferGeometry(),ashPositions=new Float32Array(260*3),ashDrift=new Float32Array(260*3);
for(let i=0;i<260;i++){ashPositions[i*3]=THREE.MathUtils.randFloat(-42,42);ashPositions[i*3+1]=THREE.MathUtils.randFloat(.5,13);ashPositions[i*3+2]=THREE.MathUtils.randFloat(-42,42);ashDrift[i*3]=THREE.MathUtils.randFloat(-.16,.16);ashDrift[i*3+1]=THREE.MathUtils.randFloat(.12,.42);ashDrift[i*3+2]=THREE.MathUtils.randFloat(-.12,.12)}
ashGeometry.setAttribute('position',new THREE.BufferAttribute(ashPositions,3));
const ashField=new THREE.Points(ashGeometry,new THREE.PointsMaterial({color:0xc4b49a,size:.075,transparent:true,opacity:.42,depthWrite:false,sizeAttenuation:true}));scene.add(ashField);
function updateAsh(dt){const a=ashGeometry.attributes.position;for(let i=0;i<a.count;i++){let x=a.getX(i)+ashDrift[i*3]*dt,y=a.getY(i)+ashDrift[i*3+1]*dt,z=a.getZ(i)+ashDrift[i*3+2]*dt;if(y>14){y=.3;x=THREE.MathUtils.randFloat(-42,42);z=THREE.MathUtils.randFloat(-42,42)}if(x>45)x=-45;if(x< -45)x=45;if(z>45)z=-45;if(z< -45)z=45;a.setXYZ(i,x,y,z)}a.needsUpdate=true}
function box(x,y,z,sx,sy,sz,mat,cast=true){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m}
function pathStrip(x,z,w,l,angle=0){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,l),new THREE.MeshStandardMaterial({color:0x70634c,roughness:.98}));m.rotation.x=-Math.PI/2;m.rotation.z=angle;m.position.set(x,.025,z);m.receiveShadow=true;scene.add(m)}
pathStrip(-8,0,9,46,-.08);pathStrip(-8,-10,25,6,.03);pathStrip(4,0,4,38,.08);
function addPointLight(x,y,z,color,intensity,range){const l=new THREE.PointLight(color,intensity,range,2);l.position.set(x,y,z);scene.add(l);const flame=new THREE.Mesh(new THREE.SphereGeometry(.09,8,8),new THREE.MeshBasicMaterial({color:0xffbd69}));flame.position.set(x,y,z);scene.add(flame)}
function torch(x,z){const g=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,2,8),material(0x38271a));pole.position.y=1;g.add(pole);const bowl=new THREE.Mesh(new THREE.ConeGeometry(.23,.38,8),material(0x76502b));bowl.position.y=2;g.add(bowl);g.position.set(x,0,z);scene.add(g);addPointLight(x,2.35,z,0xff8a37,2.2,8)}
function fallbackTree(x,z){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16,.27,2.4,7),material(0x473021));trunk.position.set(x,1.2,z);trunk.castShadow=true;scene.add(trunk);for(let i=0;i<3;i++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.25-i*.16,1),material(i%2?0x27392a:0x344431));crown.position.set(x+(i-1)*.18,2.6+i*.42,z);crown.castShadow=true;scene.add(crown)}}
function fallbackBuilding(x,z,w=6,h=4){box(x,h/2,z,w,h,w*.8,material(0x554536));const roof=new THREE.Mesh(new THREE.ConeGeometry(w*.75,2.5,4),material(0x29221d));roof.position.set(x,h+1,z);roof.rotation.y=Math.PI/4;roof.castShadow=true;scene.add(roof)}
const decor=[],actors=[],enemies=[],drops=[],vfx=[];let portal=null,currentZone='field',player=null,playerMixer=null,playerActions={},activeAction=null,moveTarget=null,selected=null,queuedSkill=0,attackTimer=0,skillTimer=0,autosave=0;
const classDefs={mage:{name:'魔法師',model:'rpgWizard',hp:90,mp:110,atk:22,def:3,str:7,dex:12,vit:9,int:22,weapon:'灰燼長杖'},archer:{name:'弓箭手',model:'rpgRanger',hp:115,mp:60,atk:19,def:5,str:12,dex:22,vit:12,int:9,weapon:'荒原獵弓'},rogue:{name:'盜賊',model:'rpgRogue',hp:105,mp:55,atk:23,def:4,str:16,dex:23,vit:11,int:8,weapon:'雙刃短劍'},cleric:{name:'神職者',model:'rpgCleric',hp:110,mp:100,atk:16,def:7,str:9,dex:10,vit:13,int:21,weapon:'聖光法杖'},guardian:{name:'守衛者',model:'rpgMonk',hp:175,mp:45,atk:17,def:15,str:17,dex:9,vit:23,int:8,weapon:'守衛者巨盾'},knight:{name:'騎士',model:'rpgWarrior',hp:160,mp:55,atk:20,def:12,str:20,dex:12,vit:18,int:8,weapon:'破舊鐵劍'}};
const state={name:'流亡者',class:'knight',level:1,xp:0,gold:0,hp:160,maxHp:160,mp:55,maxMp:55,atk:18,def:12,str:18,dex:12,vit:18,int:8,points:0,kills:0,souls:0,hpPot:5,mpPot:3,inventory:[],equipment:{helmet:null,chest:null,gloves:null,boots:null,weapon:null,offhand:null,ring:null,amulet:null},stats:{crit:5}};
const itemBases=[
{name:'破舊鐵劍',slot:'weapon',icon:'⚔',atk:5,def:0,rarity:'common'},
{name:'荒原獵弓',slot:'weapon',icon:'🏹',atk:7,def:0,rarity:'magic'},
{name:'灰燼長杖',slot:'weapon',icon:'杖',atk:4,def:0,rarity:'rare'},
{name:'亡者頭盔',slot:'helmet',icon:'⛑',atk:0,def:4,rarity:'magic'},
{name:'黑鐵胸甲',slot:'chest',icon:'🛡',atk:0,def:8,rarity:'rare'},
{name:'鎖子手套',slot:'gloves',icon:'♜',atk:2,def:3,rarity:'common'},
{name:'旅者長靴',slot:'boots',icon:'🥾',atk:0,def:3,rarity:'common'},
{name:'骨戒',slot:'ring',icon:'◉',atk:3,def:1,rarity:'epic'},
{name:'守誓者護符',slot:'amulet',icon:'✧',atk:2,def:2,rarity:'rare'},
{name:'騎士圓盾',slot:'offhand',icon:'⛨',atk:0,def:7,rarity:'magic'}
];
const rarityNames={common:'普通',magic:'魔法',rare:'稀有',epic:'史詩',legendary:'傳奇'},rarityRoll=()=>{const n=Math.random();return n<.48?'common':n<.78?'magic':n<.94?'rare':n<.99?'epic':'legendary'};
function makeItem(base){const rarity=rarityRoll(),mult={common:1,magic:1.4,rare:1.9,epic:2.7,legendary:3.8}[rarity],plus=Math.max(1,Math.floor((Math.random()*4+state.level*.2)*mult));return{...base,id:crypto.randomUUID(),rarity,plus,atk:Math.floor((base.atk||0)*mult+plus),def:Math.floor((base.def||0)*mult+plus*.6),name:(rarity==='legendary'?'★ ':rarity==='epic'?'✦ ':'')+base.name+' +'+plus}}
function addLog(t){const p=document.createElement('p');p.textContent=t;$('feed').append(p);$('feed').scrollTop=$('feed').scrollHeight}
function toast(t){$('lootToast').textContent=t;$('lootToast').classList.add('show');setTimeout(()=>$('lootToast').classList.remove('show'),2200)}
function floating(text,pos,color='#ffe49a'){const v=pos.clone().project(camera),el=document.createElement('span');el.className='floatText';el.style.left=((v.x*.5+.5)*innerWidth)+'px';el.style.top=(((1-v.y)*.5)*innerHeight)+'px';el.style.color=color;el.textContent=text;$('floatLayer').append(el);setTimeout(()=>el.remove(),1000)}
function updateUI(){const pct=(a,b)=>Math.max(0,Math.min(100,a/b*100))+'%';$('heroName').textContent=state.name;$('heroClass').textContent=(classDefs[state.class]?.name||'騎士')+' · Lv.'+state.level;$('hpText').textContent=Math.ceil(state.hp)+' / '+state.maxHp;$('mpText').textContent=Math.ceil(state.mp)+' / '+state.maxMp;$('xpText').textContent=state.xp+' / '+xpNeed();$('hpBar').style.width=pct(state.hp,state.maxHp);$('mpBar').style.width=pct(state.mp,state.maxMp);$('xpBar').style.width=pct(state.xp,xpNeed());$('orbHp').textContent=Math.ceil(state.hp);$('orbMp').textContent=Math.ceil(state.mp);$('hpPotCount').textContent=state.hpPot;$('mpPotCount').textContent=state.mpPot;$('gold').textContent=state.gold;$('kills').textContent=state.kills;$('questBar').style.width=Math.min(100,state.souls/8*100)+'%';$('questText').textContent='靈魂石 '+Math.min(8,state.souls)+' / 8';$('invGold').textContent=state.gold;$('invCount').textContent=state.inventory.length+' / 40';$('sheetName').textContent=state.name;$('sheetClass').textContent=(classDefs[state.class]?.name||'騎士')+' · Lv.'+state.level;$('strength').textContent=state.str;$('dexterity').textContent=state.dex;$('vitality').textContent=state.vit;$('intellect').textContent=state.int;$('attackStat').textContent=(state.atk+equipAtk())+'–'+(state.atk+equipAtk()+8);$('defenseStat').textContent=state.def+equipDef();$('critStat').textContent=state.stats.crit+'%';$('statPoints').textContent=state.points;renderInventory();renderEquipmentSlots();save()}
function xpNeed(){return Math.floor(100*Math.pow(1.18,state.level-1))}
function equipAtk(){return Object.values(state.equipment).reduce((s,i)=>s+(i?.atk||0),0)}function equipDef(){return Object.values(state.equipment).reduce((s,i)=>s+(i?.def||0),0)}
function save(){if(!player)return;try{localStorage.setItem('adenArpgSave',JSON.stringify(state))}catch(e){}}
function loadSave(){try{const v=JSON.parse(localStorage.getItem('adenArpgSave')||'null');if(v&&v.level){Object.assign(state,v);}}catch(e){}normalizeItemState()}
function addXP(n){state.xp+=n;while(state.xp>=xpNeed()){state.xp-=xpNeed();state.level++;state.points+=5;state.maxHp+=18;state.maxMp+=6;state.hp=state.maxHp;state.mp=state.maxMp;state.atk+=2;state.def+=1;toast('等級提升！現在 Lv.'+state.level);addLog('【成長】你升到了 '+state.level+' 級。')}updateUI()}
function rollDrop(pos){const base=itemBases[Math.floor(Math.random()*itemBases.length)],item=makeItem(base);const group=new THREE.Group();const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.22,1),new THREE.MeshStandardMaterial({color:item.rarity==='legendary'?0xff8b29:item.rarity==='epic'?0xb35aff:item.rarity==='rare'?0xe5ca42:item.rarity==='magic'?0x4d9aff:0xd0d0d0,emissive:0x26170a,metalness:.55,roughness:.3}));gem.position.y=.3;group.add(gem);const ring=new THREE.Mesh(new THREE.TorusGeometry(.32,.035,6,24),new THREE.MeshBasicMaterial({color:gem.material.color}));ring.rotation.x=Math.PI/2;group.add(ring);group.position.copy(pos);group.position.y=.15;scene.add(group);drops.push({group,item,life:90});floating(item.name,group.position.clone().add(new THREE.Vector3(0,1,0)));addLog('【掉落】'+item.name+'（'+rarityNames[item.rarity]+'）');}
function normalizeItemState(){
 const seen=new Set(),clean=[];
 for(const item of (Array.isArray(state.inventory)?state.inventory:[])){
  if(!item||!item.slot)continue;
  if(!item.id)item.id=crypto.randomUUID();
  if(seen.has(item.id))continue;
  seen.add(item.id);clean.push(item);
 }
 state.inventory=clean.slice(0,40);
 for(const [slot,item] of Object.entries(state.equipment||{})){
  if(!item)continue;
  if(!item.id)item.id=crypto.randomUUID();
  state.equipment[slot]=item;
  state.inventory=state.inventory.filter(x=>x.id!==item.id);
 }
}
function equip(item){
 if(!item||!item.slot||!Object.prototype.hasOwnProperty.call(state.equipment,item.slot))return;
 const idx=state.inventory.findIndex(x=>x===item||x?.id===item.id);
 if(idx<0){toast('這件物品已不在背包，請重新整理背包');renderInventory();return}
 const incoming=state.inventory.splice(idx,1)[0],old=state.equipment[incoming.slot];
 state.equipment[incoming.slot]=incoming;
 if(old&&old.id!==incoming.id&&state.inventory.length<40)state.inventory.push(old);
 normalizeItemState();applyGearLook();updateUI();
 addLog('【裝備替換】已穿上 '+incoming.name+(old?'，原裝備 '+old.name+' 已放回背包':''));
 toast('已裝備：'+incoming.name);
}
function unequip(slot){
 const item=state.equipment[slot];if(!item)return;
 if(state.inventory.length>=40){toast('背包已滿，無法卸下');return}
 state.inventory.push(item);state.equipment[slot]=null;
 normalizeItemState();applyGearLook();updateUI();
 addLog('【卸下裝備】'+item.name+' 已放回背包');
}

function renderEquipmentSlots(){document.querySelectorAll('.equipSlot[data-slot]').forEach(el=>{const slot=el.dataset.slot,item=state.equipment[slot];el.classList.toggle('occupied',!!item);el.textContent=item?item.icon+' '+item.name:({helmet:'頭盔',chest:'盔甲',gloves:'手套',boots:'靴子',weapon:'武器',offhand:'副手',ring:'戒指',amulet:'項鍊'}[slot]||slot);el.title=item?item.name+'（雙擊卸下）':'尚未裝備';el.ondblclick=()=>{if(item)unequip(slot)}})}
function renderInventory(){
 normalizeItemState();const g=$('inventoryGrid');g.innerHTML='';
 for(let i=0;i<40;i++){
  const item=state.inventory[i],cell=document.createElement('button');
  cell.className='invCell'+(item?' rarity-'+item.rarity:'');cell.dataset.itemId=item?.id||'';
  cell.innerHTML=item?item.icon+'<small>+'+item.plus+'</small>':'';
  cell.title=item?item.name+'｜單擊查看，雙擊裝備':'空格';
  cell.onclick=()=>{const current=state.inventory.find(x=>x.id===cell.dataset.itemId);if(current)showTip(current)};
  cell.ondblclick=e=>{e.preventDefault();const current=state.inventory.find(x=>x.id===cell.dataset.itemId);if(current&&current.slot)equip(current)};
  g.append(cell);
 }
}
function showTip(item){const old=state.equipment[item.slot];$('itemTip').innerHTML='<b class="rarity-'+item.rarity+'">'+item.name+'</b> · '+rarityNames[item.rarity]+'<br>部位：'+item.slot+'　攻擊 +'+item.atk+'　防禦 +'+item.def+'<br>'+(old?'目前裝備：'+old.name+'（雙擊後會替換並放回背包）':'此部位目前沒有裝備')+'<br><small>滑鼠雙擊背包格即可裝備。</small>'}
function attachWeapon(){
 if(!player)return;const old=player.getObjectByName('equippedWeapon');if(old)old.parent.remove(old);
 const grp=new THREE.Group();grp.name='equippedWeapon';const cls=state.class;
 const weapon=state.equipment.weapon,rarityTint={common:0xb8c1c6,magic:0x5c9de0,rare:0xe2bd54,epic:0xb16be8,legendary:0xff8b39}[weapon?.rarity||'common'];
 const steel=new THREE.MeshStandardMaterial({color:rarityTint,emissive:rarityTint,emissiveIntensity:weapon?.rarity==='legendary'?.42:weapon?.rarity==='epic'?.2:.035,metalness:.88,roughness:.2});
 const gold=new THREE.MeshStandardMaterial({color:0xa77b3e,metalness:.82,roughness:.25});
 const wood=new THREE.MeshStandardMaterial({color:0x49301d,roughness:.85});
 const crystal=new THREE.MeshStandardMaterial({color:rarityTint,emissive:rarityTint,emissiveIntensity:weapon?.rarity==='legendary'?2.8:weapon?.rarity==='epic'?2:1.1,metalness:.25,roughness:.2});
 const mesh=(geo,mat,pos,rot)=>{const m=new THREE.Mesh(geo,mat);m.position.set(...pos);if(rot)m.rotation.set(...rot);m.castShadow=true;m.receiveShadow=true;grp.add(m);return m};
 if(cls==='mage'||cls==='cleric'){
  mesh(new THREE.CylinderGeometry(.045,.065,1.45,10),wood,[0,.65,0]);
  mesh(new THREE.TorusGeometry(.14,.035,8,20),gold,[0,1.36,0],[Math.PI/2,0,0]);
  mesh(new THREE.OctahedronGeometry(.17,1),crystal,[0,1.52,0]);
  mesh(new THREE.ConeGeometry(.09,.2,8),gold,[0,1.22,0]);
 }else if(cls==='archer'){
  mesh(new THREE.TorusGeometry(.42,.045,8,28,Math.PI),wood,[0,.58,0],[0,0,Math.PI/2]);
  const stringGeo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,.16,0),new THREE.Vector3(0,1,0)]);
  grp.add(new THREE.Line(stringGeo,new THREE.LineBasicMaterial({color:0xd8c9a8})));
  mesh(new THREE.BoxGeometry(.045,.75,.05),gold,[0,.58,.025]);
 }else if(cls==='rogue'){
  for(const side of [-1,1]){mesh(new THREE.BoxGeometry(.075,.58,.045),steel,[side*.1,.48,0],[0,0,side*-.12]);mesh(new THREE.BoxGeometry(.22,.055,.08),gold,[side*.1,.18,0]);mesh(new THREE.CylinderGeometry(.035,.035,.2,8),wood,[side*.1,.06,0]);}
 }else if(cls==='guardian'){
  mesh(new THREE.CylinderGeometry(.34,.3,.12,8),steel,[0,.55,0],[Math.PI/2,0,0]);
  mesh(new THREE.CylinderGeometry(.22,.22,.04,6),gold,[0,.55,.08],[Math.PI/2,0,0]);
  mesh(new THREE.OctahedronGeometry(.12),crystal,[0,.55,.12]);
 }else{
  mesh(new THREE.BoxGeometry(.12,.95,.055),steel,[0,.62,0]);
  mesh(new THREE.ConeGeometry(.11,.32,4),steel,[0,1.24,0]);
  mesh(new THREE.BoxGeometry(.48,.08,.12),gold,[0,.17,0]);
  mesh(new THREE.CylinderGeometry(.065,.065,.3,8),wood,[0,.02,0]);
 }
 let hand=null;player.traverse(o=>{if(o.isBone&&/hand.?r|r.?hand|right.?hand/i.test(o.name))hand=o});
 if(hand){hand.add(grp);grp.position.set(0,0,0)}else{grp.position.set(.48,.9,.08);player.add(grp)}
}
function addClassArmorArt(){
 if(!player)return;
 const previous=player.getObjectByName('classArmorArt');if(previous)player.remove(previous);
 const art=new THREE.Group();art.name='classArmorArt';player.add(art);
 const cls=state.class,base={mage:0x342c62,archer:0x48583b,rogue:0x252832,cleric:0xb6a47a,guardian:0x465a6d,knight:0x56616c}[cls]||0x56616c;
 const metal=new THREE.MeshStandardMaterial({color:base,metalness:.72,roughness:.3});
 const edge=new THREE.MeshStandardMaterial({color:0xb18a4e,metalness:.86,roughness:.24});
 const leather=new THREE.MeshStandardMaterial({color:0x302018,roughness:.9});
 const cloth=new THREE.MeshStandardMaterial({color:cls==='mage'?0x21163d:cls==='cleric'?0xd2c39a:cls==='archer'?0x35472d:0x4c2022,roughness:.95,side:THREE.DoubleSide});
 const add=(geo,mat,pos,rot)=>{const m=new THREE.Mesh(geo,mat);m.position.set(...pos);if(rot)m.rotation.set(...rot);m.castShadow=true;m.receiveShadow=true;art.add(m);return m};
 // layered pauldrons, gorget, belt, hanging tabard, vambraces and greaves
 for(const side of [-1,1]){
  add(new THREE.SphereGeometry(.29,16,12),metal,[side*.43,1.48,0],[0,0,side*-.22]);
  add(new THREE.TorusGeometry(.22,.035,8,18),edge,[side*.43,1.47,0],[Math.PI/2,0,0]);
  add(new THREE.CylinderGeometry(.105,.13,.43,10),metal,[side*.34,.77,.015],[0,0,side*.08]);
  add(new THREE.BoxGeometry(.22,.13,.28),leather,[side*.2,.34,.035]);
 }
 add(new THREE.TorusGeometry(.31,.055,8,24),edge,[0,1.12,.015],[Math.PI/2,0,0]);
 add(new THREE.BoxGeometry(.22,.19,.1),edge,[0,1.12,.34]);
 add(new THREE.BoxGeometry(.56,.63,.075),cloth,[0,.82,-.235],[.08,0,0]);
 add(new THREE.BoxGeometry(.63,.12,.1),leather,[0,1.05,.04]);
 if(cls==='mage'||cls==='cleric'){
  add(new THREE.ConeGeometry(.2,.52,8),cloth,[0,1.92,-.04]);
  add(new THREE.OctahedronGeometry(.105),new THREE.MeshStandardMaterial({color:cls==='mage'?0x58aaff:0xffdf8a,emissive:cls==='mage'?0x123b88:0x77501a,emissiveIntensity:1.2}),[0,1.28,.39]);
  // layered robe panels and illuminated shoulder seals
  for(const side of [-1,1]){add(new THREE.BoxGeometry(.18,.62,.055),cloth,[side*.22,.78,-.27],[0,0,side*.08]);add(new THREE.OctahedronGeometry(.075),edge,[side*.43,1.5,.12]);}
 }else{
  add(new THREE.BoxGeometry(.12,.5,.09),edge,[0,1.38,.28]);
  // sculpted crest, rivets and segmented waist plates
  add(new THREE.ConeGeometry(.13,.38,6),edge,[0,1.96,-.02]);
  for(const side of [-1,1]){add(new THREE.SphereGeometry(.055,10,8),edge,[side*.43,1.48,.22]);add(new THREE.BoxGeometry(.2,.24,.08),metal,[side*.18,.52,.18],[0,0,side*.08]);}
 }
 // a split, weighted back mantle gives each silhouette a readable outline
 const mantleMat=new THREE.MeshStandardMaterial({color:cls==='mage'?0x211638:cls==='archer'?0x263c27:cls==='cleric'?0x9c8759:0x3a2022,roughness:.98,side:THREE.DoubleSide});
 for(const side of [-1,1]){const panel=add(new THREE.BoxGeometry(.29,.86,.07),mantleMat,[side*.17,.86,-.31],[side*.09,0,side*.04]);panel.scale.y=cls==='guardian'||cls==='knight'?1.08:1;}
}
function attachArmor(){
 if(!player)return;
 player.traverse(o=>{if(o.name.startsWith('gear_'))o.parent?.remove(o)});
 const findBone=patterns=>{let hit=null;player.traverse(o=>{if(o.isBone&&patterns.some(p=>p.test(o.name)))hit=o});return hit};
 const rarityColor={common:0x8996a6,magic:0x4d83bd,rare:0xc4a34e,epic:0x9863bf,legendary:0xd87932};const armorRarity=Object.values(state.equipment).filter(Boolean).sort((a,b)=>({common:0,magic:1,rare:2,epic:3,legendary:4}[b.rarity]||0)-({common:0,magic:1,rare:2,epic:3,legendary:4}[a.rarity]||0))[0]?.rarity||'common';const metal=new THREE.MeshStandardMaterial({color:rarityColor[armorRarity],metalness:.82,roughness:.28,emissive:rarityColor[armorRarity],emissiveIntensity:armorRarity==='legendary'?.22:armorRarity==='epic'?.1:.015}),gold=new THREE.MeshStandardMaterial({color:0xb88b45,metalness:.8,roughness:.24}),leather=new THREE.MeshStandardMaterial({color:0x34231b,roughness:.86});
 const add=(name,geo,mat,pos,rot,fallback)=>{const bone=findBone(name);const parent=bone||player;const mesh=new THREE.Mesh(geo,mat);mesh.name='gear_'+(name[0]?.source||'part');mesh.position.set(...(bone?pos:(fallback||pos)));if(rot)mesh.rotation.set(...rot);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh};
 if(state.equipment.helmet){add([/head/i],new THREE.SphereGeometry(.28,18,14,0,Math.PI*2,0,Math.PI*.58),metal,[0,.12,0],null,[0,1.8,0]);add([/head/i],new THREE.BoxGeometry(.12,.08,.35),gold,[0,-.02,.22],null,[0,1.72,.22])}
 if(state.equipment.chest){add([/spine|chest|torso/i],new THREE.BoxGeometry(.72,.68,.42),metal,[0,0,0],null,[0,1.12,0]);add([/spine|chest|torso/i],new THREE.BoxGeometry(.5,.08,.44),gold,[0,.16,.02],null,[0,1.15,.02])}
 if(state.equipment.gloves){for(const side of [-1,1])add([side<0?/hand.?l|l.?hand/i:/hand.?r|r.?hand/i],new THREE.SphereGeometry(.15,12,10),metal,[0,0,0],null,[side*.48,1.0,0])}
 if(state.equipment.boots){for(const side of [-1,1])add([side<0?/foot.?l|l.?foot/i:/foot.?r|r.?foot/i],new THREE.BoxGeometry(.22,.16,.36),leather,[0,0,.04],null,[side*.2,.12,.04])}
 if(state.equipment.offhand){add([/hand.?l|l.?hand|left.?hand/i],new THREE.CylinderGeometry(.34,.3,.12,8),gold,[0,0,0],[Math.PI/2,0,0],[-.55,1.05,.12])}
 if(state.equipment.ring){add([/hand.?r|r.?hand/i],new THREE.TorusGeometry(.1,.035,8,16),gold,[0,0,0],null,[.42,1.1,.18])}
 if(state.equipment.amulet){add([/neck|spine/i],new THREE.OctahedronGeometry(.12),new THREE.MeshStandardMaterial({color:0x66baff,emissive:0x124477}),[0,.18,.2],null,[0,1.45,.22])}
}
function setupPaperPreview(){const host=$('paperPreview');if(!host||!player)return;host.innerHTML='';paperScene=new THREE.Scene();paperScene.background=null;paperScene.add(new THREE.HemisphereLight(0xe5d8c1,0x30251a,2));const key=new THREE.DirectionalLight(0xffd9a4,2.8);key.position.set(3,5,4);paperScene.add(key);paperCamera=new THREE.PerspectiveCamera(32,host.clientWidth/host.clientHeight,.1,30);paperCamera.position.set(2.8,2.2,4.2);paperCamera.lookAt(0,1,0);paperRenderer=new THREE.WebGLRenderer({alpha:true,antialias:true});paperRenderer.setPixelRatio(Math.min(devicePixelRatio,1.5));paperRenderer.setSize(host.clientWidth,host.clientHeight);paperRenderer.outputColorSpace=THREE.SRGBColorSpace;paperRenderer.toneMapping=THREE.ACESFilmicToneMapping;host.append(paperRenderer.domElement);refreshPaperPreview()}
function refreshPaperPreview(){if(!paperScene||!player)return;if(paperModel)paperScene.remove(paperModel);paperModel=SkeletonUtils.clone(player);paperModel.position.set(0,0,0);paperModel.scale.setScalar(.85);paperScene.add(paperModel);paperMixer=new THREE.AnimationMixer(paperModel);const clip=playerActions[Object.keys(playerActions).find(k=>/Idle/i.test(k))];if(clip){const c=clip.getClip();paperMixer.clipAction(c).play()}}
function applyGearLook(){if(!player)return;player.traverse(o=>{if(o.isMesh&&o.material&&o.material.color){if(!o.userData.baseMat)o.userData.baseMat=o.material.clone();o.material=o.userData.baseMat.clone()}});attachArmor();addClassArmorArt();attachWeapon();refreshPaperPreview()}
function showWindow(id){$('shade').classList.add('open');$(id).classList.add('open')}function closeWindows(){$('shade').classList.remove('open');document.querySelectorAll('.window').forEach(x=>x.classList.remove('open'))}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=closeWindows);$('shade').onclick=closeWindows;
function makeFallbackHero(){const g=new THREE.Group(),def=classDefs[state.class]||classDefs.knight,armor=material(state.class==='mage'?0x433b75:state.class==='archer'?0x536447:state.class==='rogue'?0x282b34:state.class==='cleric'?0xd2c39a:state.class==='guardian'?0x536579:0x596474,.38,.62),body=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.8,8,12),armor);body.position.y=1;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.27,18,14),material(0xb98c6b));head.position.y=1.75;g.add(head);const cape=new THREE.Mesh(new THREE.BoxGeometry(.72,.95,.1),material(state.class==='cleric'?0xd2bd83:state.class==='mage'?0x34245c:0x6d2024));cape.position.set(0,1.1,-.3);g.add(cape);const hood=new THREE.Mesh(new THREE.ConeGeometry(.34,.55,8),material(state.class==='mage'?0x20183e:0x42362b));hood.position.y=2.08;g.add(hood);const weapon=new THREE.Mesh(new THREE.BoxGeometry(.1,1.15,.12),material(state.class==='mage'?0x6a9cdd:0xc4b27c,.28,.8));weapon.position.set(.52,1,.05);g.add(weapon);return g}
async function loadHero(){try{
 const gltf=await asset(classDefs[state.class]?.model||'knight');
 if(player)scene.remove(player);player=SkeletonUtils.clone(gltf.scene);player.scale.setScalar(.72);player.position.set(-8,0,0);
 enhanceModelMaterials(player,'armor');
 scene.add(player);playerMixer=new THREE.AnimationMixer(player);playerActions={};activeAction=null;
 for(const clip of gltf.animations)playerActions[clip.name]=playerMixer.clipAction(clip);
 buildHeroMotionRig();playHero('Idle');attachWeapon();applyGearLook();
 }catch(e){console.warn('hero model fallback',e);player=makeFallbackHero();player.position.set(-8,0,0);scene.add(player);buildHeroMotionRig()}}
let heroMotionRig=[],heroMotionState='Idle',heroAttackPulse=0,heroMotionClock=0,heroMotionProcedural=true;
function buildHeroMotionRig(){
 heroMotionRig=[];if(!player)return;
 player.traverse(o=>{
  if(!o.isBone)return;
  const n=o.name.toLowerCase();let role='';
  if(/upperarm|arm|shoulder|forearm|hand/.test(n))role='arm';
  else if(/thigh|upleg|leg|calf|shin|foot/.test(n))role='leg';
  else if(/spine|chest|torso/.test(n))role='torso';
  if(role)heroMotionRig.push({bone:o,role,base:o.quaternion.clone(),side:(n.includes('left')||n.endsWith('_l'))?-1:1});
 });
}
function playHero(name){
 const q=name.toLowerCase();
 heroMotionState=(q.includes('walk')||q.includes('run'))?'Walk':(q.includes('attack')||q.includes('spell'))?'Attack':'Idle';
 if(heroMotionState==='Attack')heroAttackPulse=1;
 const keys=Object.keys(playerActions);
 const patterns=heroMotionState==='Walk'?[/walk/i,/run/i,/locomotion/i,/move/i]:
  heroMotionState==='Attack'?[/attack/i,/slash/i,/swing/i,/shoot/i,/cast/i,/spell/i]:[/idle/i,/stand/i,/breath/i];
 let clip=null;
 for(const p of patterns){clip=keys.find(k=>p.test(k));if(clip)break}
 heroMotionProcedural=!clip;
 if(!clip)return;
 const next=playerActions[clip];
 if(activeAction===next&&heroMotionState!=='Attack')return;
 next.reset();next.setLoop(heroMotionState==='Attack'?THREE.LoopOnce:THREE.LoopRepeat,heroMotionState==='Attack'?1:Infinity);
 next.clampWhenFinished=heroMotionState==='Attack';next.fadeIn(.12).play();
 if(activeAction&&activeAction!==next)activeAction.fadeOut(.1);
 activeAction=next;
}
function updateHeroMotion(dt){
 heroMotionClock+=dt;heroAttackPulse=Math.max(0,heroAttackPulse-dt*2.8);
 if(!heroMotionProcedural||!heroMotionRig.length)return;
 const moving=heroMotionState==='Walk',attacking=heroMotionState==='Attack'&&heroAttackPulse>0;
 for(const part of heroMotionRig){
  const bone=part.bone,role=part.role,side=part.side;
  const wave=Math.sin(heroMotionClock*(moving?9:2.2)+(side<0?Math.PI:0));
  const swing=attacking?Math.sin((1-heroAttackPulse)*Math.PI*2)*heroAttackPulse:0;
  const pose=new THREE.Quaternion();
  if(role==='arm')pose.setFromEuler(new THREE.Euler((moving?wave*.42:0)+swing*.9*side,0,(attacking?swing*.75*side:0)+(moving?wave*.12*side:0)));
  else if(role==='leg')pose.setFromEuler(new THREE.Euler(moving?wave*.58:0,0,0));
  else pose.setFromEuler(new THREE.Euler(attacking?-swing*.12:Math.sin(heroMotionClock*2)*.012,0,0));
  bone.quaternion.copy(part.base).multiply(pose);
 }
}
function addEnvModel(key,x,z,scale=1,rot=0){asset(key).then(g=>{const o=g.scene.clone(true);o.position.set(x,0,z);o.scale.setScalar(scale);o.rotation.y=rot;o.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true}});scene.add(o);decor.push(o)}).catch(()=>{if(key==='tree')fallbackTree(x,z);else fallbackBuilding(x,z)})}
function addEnemySilhouette(model,key){
 const previous=model.getObjectByName('enemySilhouette');if(previous)model.remove(previous);
 model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
 const h=Math.max(1.2,size.y),cx=center.x-model.position.x,cz=center.z-model.position.z;
 const g=new THREE.Group();g.name='enemySilhouette';model.add(g);
 const steel=new THREE.MeshStandardMaterial({color:key==='orc'?0x493d2b:0x686b68,metalness:.78,roughness:.34});
 const trim=new THREE.MeshStandardMaterial({color:key==='orc'?0x9a6336:0x8c784f,metalness:.65,roughness:.4});
 const glow=new THREE.MeshStandardMaterial({color:key==='orc'?0xe9a34d:0x9de8d9,emissive:key==='orc'?0x8b3108:0x1d8274,emissiveIntensity:1.8});
 const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(cx+x,y,cz+z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m};
 if(key==='orc'){
  add(new THREE.BoxGeometry(size.x*.72,h*.22,.2),steel,0,h*.58,.06);
  for(const side of [-1,1]){
   add(new THREE.SphereGeometry(size.x*.18,12,10),steel,side*size.x*.34,h*.76,0,0,0,side*.2);
   add(new THREE.ConeGeometry(.075,h*.17,7),trim,side*size.x*.15,h*.89,.13,0,0,side*-.25);
   add(new THREE.ConeGeometry(.055,h*.13,7),trim,side*size.x*.12,h*.37,.16,0,0,Math.PI);
   add(new THREE.SphereGeometry(.045,8,8),glow,side*size.x*.09,h*.79,size.z*.3);
  }
  add(new THREE.BoxGeometry(size.x*.55,.09,.12),trim,0,h*.46,.13);
 }else{
  // corroded cuirass, shoulder rings and spectral eye sockets
  add(new THREE.BoxGeometry(size.x*.52,h*.25,.12),steel,0,h*.55,.08);
  for(const side of [-1,1]){
   add(new THREE.TorusGeometry(size.x*.13,.035,6,14),trim,side*size.x*.31,h*.73,0,Math.PI/2,0,side*.18);
   add(new THREE.SphereGeometry(.045,8,8),glow,side*size.x*.085,h*.83,size.z*.3);
  }
  add(new THREE.BoxGeometry(size.x*.28,h*.28,.08),trim,size.x*.43,h*.38,.12,0,0,-.18);
 }
}
function addEnemyModel(key,x,z,level=1){asset(key).then(g=>{const model=SkeletonUtils.clone(g.scene);model.scale.setScalar(({orc:.8,skeleton:.75,bat:.62,slime:.72,dragon:1.35})[key]||.75);model.position.set(x,0,z);if(key==='orc'||key==='skeleton')addEnemySilhouette(model,key);enhanceModelMaterials(model,'creature');scene.add(model);const mix=new THREE.AnimationMixer(model),acts={};g.animations.forEach(c=>acts[c.name]=mix.clipAction(c));const idle=Object.keys(acts).find(n=>/idle|stand/i.test(n));if(idle)acts[idle].play();const stats={orc:{hp:85,speed:2.1,attack:1.2,scale:.8},skeleton:{hp:55,speed:2.5,attack:1.2,scale:.75},bat:{hp:32,speed:3.25,attack:.8,scale:.62},slime:{hp:48,speed:1.25,attack:1.35,scale:.72},dragon:{hp:260,speed:1.65,attack:2.1,scale:1.35}}[key]||{hp:55,speed:2.5,attack:1.2,scale:.75};const e={model,mix,acts,activeAction:idle||null,kind:key,hp:stats.hp,maxHp:stats.hp,level,x,z,attack:stats.attack,speed:stats.speed,aggro:key==='dragon'?13:8,dead:false,respawn:0,attackWait:Math.random()*.7};enemies.push(e)}).catch(()=>spawnFallbackEnemy(x,z,key))}
function setEnemyAnimation(e,mode){
 if(!e?.acts)return;
 const patterns=mode==='walk'?[/walk/i,/run/i,/locomotion/i]:mode==='attack'?[/attack/i,/bite/i,/slash/i,/swing/i,/melee/i]:[/idle/i,/stand/i];
 const name=patterns.map(p=>Object.keys(e.acts).find(n=>p.test(n))).find(Boolean);
 if(!name||e.activeAction===name)return;
 const next=e.acts[name];if(e.activeAction)e.acts[e.activeAction]?.fadeOut(.1);
 next.reset();next.setLoop(mode==='attack'?THREE.LoopOnce:THREE.LoopRepeat,mode==='attack'?1:Infinity);
 next.clampWhenFinished=mode==='attack';next.fadeIn(.1).play();e.activeAction=name;
}
function spawnFallbackEnemy(x,z,key){const group=new THREE.Group(),orc=key==='orc',skin=material(orc?0x54733c:0xaaa38e,.9),iron=material(orc?0x443a2c:0x555b5c,.48,.72),glow=new THREE.MeshStandardMaterial({color:orc?0xffb04c:0x9fffe0,emissive:orc?0x8b2b08:0x168c78,emissiveIntensity:2});const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.8,5,8),skin);body.position.y=1;group.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.27,12,10),skin);head.position.y=1.75;group.add(head);for(const side of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.045,8,8),glow);eye.position.set(side*.105,1.79,.235);group.add(eye);const pauldron=new THREE.Mesh(new THREE.SphereGeometry(.25,10,8),iron);pauldron.position.set(side*.42,1.46,0);group.add(pauldron);if(orc){const tusk=new THREE.Mesh(new THREE.ConeGeometry(.07,.28,7),material(0xe4d5ad));tusk.position.set(side*.15,1.58,.23);tusk.rotation.z=side*-.22;group.add(tusk)}}if(!orc){const shield=new THREE.Mesh(new THREE.CylinderGeometry(.34,.29,.1,8),iron);shield.position.set(-.53,1.05,.18);shield.rotation.x=Math.PI/2;group.add(shield)}else{const chest=new THREE.Mesh(new THREE.BoxGeometry(.62,.38,.13),iron);chest.position.set(0,1.12,.22);group.add(chest)}group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});group.position.set(x,0,z);scene.add(group);enemies.push({model:group,mix:null,acts:{},kind:key,hp:50,maxHp:50,level:1,x,z,attack:1.2,speed:2,aggro:8,dead:false,respawn:0,attackWait:1})}
function addNPC(x,z,kind='rogue'){addEnvModel('house',x,z,.9,Math.random()*6);asset(kind).then(g=>{const m=SkeletonUtils.clone(g.scene);m.scale.setScalar(.65);m.position.set(x,0,z+1.5);m.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(m);actors.push(m)}).catch(()=>{})}
function buildWorld(){addEnvModel('hall',-13,-10,1.65,.2);addEnvModel('house',-4,-12,1.25,.7);addEnvModel('tower',-19,-3,1.3,.2);for(let i=0;i<9;i++)addEnvModel('wall',-22+i*2.6,-17,1.0,0);for(let i=0;i<34;i++){const x=THREE.MathUtils.randFloat(-29,29),z=THREE.MathUtils.randFloat(-28,27);if(x<-2&&z<-7)continue;addEnvModel(Math.random()<.78?'tree':'rock',x,z,THREE.MathUtils.randFloat(.65,1.45),Math.random()*6)}for(let i=0;i<8;i++){const grave=box(THREE.MathUtils.randFloat(8,25),.55,THREE.MathUtils.randFloat(5,24),.55,1.1,.22,material(0x55534b));grave.rotation.y=Math.random()*.5;}for(const [x,z] of [[-17,-5],[-7,-16],[1,-8],[4,1],[-22,2],[12,8],[20,16]])torch(x,z);
 portal=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(1.45,.16,16,64),new THREE.MeshStandardMaterial({color:0x4b9ee9,emissive:0x1764c9,emissiveIntensity:2,metalness:.5,roughness:.22}));ring.rotation.y=0;ring.position.y=1.8;portal.add(ring);const core=new THREE.Mesh(new THREE.CircleGeometry(1.32,48),new THREE.MeshBasicMaterial({color:0x164c80,transparent:true,opacity:.45,side:THREE.DoubleSide}));core.position.y=1.8;portal.add(core);portal.position.set(-1,0,-3);scene.add(portal);addPointLight(-1,2,-3,0x318cff,4,13);
 addNPC(-2,-10,'rogue');addNPC(-9,-14,'barbarian');addWorldArtPass();}
function spawnEnemies(){const pool=['skeleton','skeleton','orc','bat','slime'];for(let i=0;i<11;i++)addEnemyModel(pool[Math.floor(Math.random()*pool.length)],THREE.MathUtils.randFloat(1,19),THREE.MathUtils.randFloat(-6,20),1);addEnemyModel('dragon',19,22,4)}
const REALTIME_URL='wss://legend-online-realtime.onrender.com/ws';
let worldSocket=null,worldSocketId=null,worldReconnectDelay=1500,worldLastSend=0;
const remotePlayers=new Map();
function worldStatus(message){const el=$('onlineState');if(el)el.textContent=message}
function sendWorld(data){if(worldSocket&&worldSocket.readyState===WebSocket.OPEN)worldSocket.send(JSON.stringify(data))}
function connectWorldSocket(){
 if(worldSocket&&[WebSocket.OPEN,WebSocket.CONNECTING].includes(worldSocket.readyState))return;
 worldStatus('多人連線中…');
 try{worldSocket=new WebSocket(REALTIME_URL)}catch(e){worldStatus('連線失敗，稍後重試');scheduleWorldReconnect();return}
 worldSocket.addEventListener('open',()=>{
  worldReconnectDelay=1500;worldStatus('多人世界已連線');
  sendWorld({type:'join',name:state.name,classId:state.class,maxHp:state.maxHp,maxMp:state.maxMp,hp:state.hp,mp:state.mp,atk:state.atk+equipAtk(),def:state.def+equipDef(),level:state.level,x:player?.position.x||-8,y:player?.position.z||0,gold:state.gold,xp:state.xp,potions:state.hpPot});
 });
 worldSocket.addEventListener('message',ev=>{
  let data;try{data=JSON.parse(ev.data)}catch{return}
  if(data.type==='welcome')worldSocketId=data.id;
  if(data.type==='state'&&Array.isArray(data.players))syncRemotePlayers(data.players);
  if(data.type==='notice')worldStatus(data.text);
 });
 worldSocket.addEventListener('close',()=>{worldStatus('連線中斷，正在自動重連…');remotePlayers.forEach(v=>scene.remove(v.model));remotePlayers.clear();scheduleWorldReconnect()});
 worldSocket.addEventListener('error',()=>worldStatus('連線異常，準備重試…'));
}
function scheduleWorldReconnect(){
 const delay=worldReconnectDelay;worldReconnectDelay=Math.min(20000,Math.round(worldReconnectDelay*1.7));
 setTimeout(()=>{if(!worldSocket||worldSocket.readyState===WebSocket.CLOSED)connectWorldSocket()},delay);
}
function syncRemotePlayers(list){
 const active=new Set();
 for(const p of list){
  if(p.id===worldSocketId)continue;active.add(p.id);
  let entry=remotePlayers.get(p.id);
  if(!entry){entry={model:null,mix:null,actions:{},name:p.name,loading:true};remotePlayers.set(p.id,entry);
   const modelKey=classDefs[p.classId]?.model||'rpgWarrior';
   asset(modelKey).then(g=>{
    if(!remotePlayers.has(p.id))return;
    const model=SkeletonUtils.clone(g.scene);model.scale.setScalar(.72);enhanceModelMaterials(model,'armor');
    const mix=new THREE.AnimationMixer(model),actions={};for(const clip of g.animations)actions[clip.name]=mix.clipAction(clip);
    const labelCanvas=document.createElement('canvas');labelCanvas.width=256;labelCanvas.height=64;
    const cx=labelCanvas.getContext('2d');cx.font='bold 28px sans-serif';cx.textAlign='center';cx.fillStyle='#f4dfad';cx.strokeStyle='#17110b';cx.lineWidth=6;cx.strokeText(String(p.name||'冒險者').slice(0,12),128,42);cx.fillText(String(p.name||'冒險者').slice(0,12),128,42);
    const label=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(labelCanvas),transparent:true,depthWrite:false}));label.position.y=2.8;label.scale.set(2.2,.55,1);model.add(label);
    entry.model=model;entry.mix=mix;entry.actions=actions;entry.loading=false;scene.add(model);
   }).catch(()=>{entry.loading=false});
  }
  if(entry.model){entry.targetX=Number(p.x)||0;entry.targetZ=Number(p.y)||0;entry.targetFacing=(Number(p.facing)||0)*Math.PI/4;entry.name=p.name;
   const wanted=String(p.animState||'idle').toLowerCase(),pattern=wanted==='walk'?/walk|run|locomotion/i:wanted==='attack'?/attack|slash|swing|melee/i:/idle|stand/i;
   const key=Object.keys(entry.actions).find(n=>pattern.test(n));
   if(key&&entry.active!==key){if(entry.active)entry.actions[entry.active]?.fadeOut(.12);entry.actions[key].reset().fadeIn(.12).play();entry.active=key}
  }
 }
 for(const [id,entry] of remotePlayers)if(!active.has(id)){if(entry.model)scene.remove(entry.model);remotePlayers.delete(id)}
}
function updateRemotePlayers(dt){
 for(const entry of remotePlayers.values()){
  if(!entry.model)continue;
  if(entry.mix)entry.mix.update(dt);
  if(Number.isFinite(entry.targetX)&&Number.isFinite(entry.targetZ)){
   entry.model.position.x=THREE.MathUtils.damp(entry.model.position.x,entry.targetX,12,dt);
   entry.model.position.z=THREE.MathUtils.damp(entry.model.position.z,entry.targetZ,12,dt);
   entry.model.rotation.y=THREE.MathUtils.damp(entry.model.rotation.y,entry.targetFacing||0,12,dt);
  }
 }
}
function updateWorldConnection(){
 if(!player||!worldSocket||worldSocket.readyState!==WebSocket.OPEN)return;
 const now=performance.now();if(now-worldLastSend<100)return;worldLastSend=now;
 const facing=((Math.round((Math.atan2(Math.sin(player.rotation.y),Math.cos(player.rotation.y))+Math.PI*2)%(Math.PI*2)/(Math.PI/4)))%8);
 const anim=heroMotionState==='Walk'?'walk':heroMotionState==='Attack'?'attack':'idle';
 sendWorld({type:'position',x:player.position.x,y:player.position.z,facing,animState:anim});
}
function setup(){loadSave();connectWorldSocket();if(!classDefs[state.class])state.class='knight';if(!state.inventory.length&&!Object.values(state.equipment).some(Boolean)){state.equipment.weapon=makeItem(itemBases.find(x=>x.name===classDefs[state.class].weapon)||itemBases[0]);state.equipment.chest=makeItem(itemBases[4]);state.inventory.push(makeItem(itemBases[3]),makeItem(itemBases[6]),makeItem(itemBases[7]),makeItem(itemBases[9]));}buildWorld();spawnEnemies();const timeout=new Promise(resolve=>setTimeout(()=>resolve('timeout'),16000));Promise.race([loadHero(),timeout]).then(result=>{if(result==='timeout'&&!player){console.warn('Hero model timed out; using fallback');player=makeFallbackHero();player.position.set(-8,0,0);scene.add(player);}if(player){applyGearLook();updateUI();$('bootProgress').style.width='100%';$('bootText').textContent='世界已載入';setTimeout(()=>{$('boot').style.display='none';if(!sessionStorage.getItem('adenClassChosen'))$('classSelect').classList.add('open');},350);}}).catch(err=>{console.error('World boot failed',err);if(!player){player=makeFallbackHero();player.position.set(-8,0,0);scene.add(player);}updateUI();$('bootProgress').style.width='100%';$('bootText').textContent='已使用備援角色載入世界';setTimeout(()=>$('boot').style.display='none',350);});}
function screenToGround(ev){const r=renderer.domElement.getBoundingClientRect();pointer.x=(ev.clientX-r.left)/r.width*2-1;pointer.y=-(ev.clientY-r.top)/r.height*2+1;raycaster.setFromCamera(pointer,camera);const hit=raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),new THREE.Vector3());if(!hit)return null;hit.x=THREE.MathUtils.clamp(hit.x,-46,46);hit.z=THREE.MathUtils.clamp(hit.z,-46,46);return hit;}
const ground=scene.children.find(o=>o.isMesh&&o.geometry.type==='PlaneGeometry')||scene.children[0];
function pickPortal(ev){if(!portal)return false;const r=renderer.domElement.getBoundingClientRect();pointer.x=(ev.clientX-r.left)/r.width*2-1;pointer.y=-(ev.clientY-r.top)/r.height*2+1;raycaster.setFromCamera(pointer,camera);return raycaster.intersectObject(portal,true).length>0}
function changeZone(){if(!player)return;if(currentZone==='field'){currentZone='graveyard';player.position.set(14,0,13);portal.position.set(14,0,10);$('zoneName').textContent='亡者墓園 · 黑石陵地';toast('已進入亡者墓園');addLog('【區域】你踏入亡者墓園。');for(let i=0;i<12;i++)addEnemyModel(i%3===0?'orc':'skeleton',THREE.MathUtils.randFloat(10,27),THREE.MathUtils.randFloat(8,27),state.level)}else{currentZone='field';player.position.set(-8,0,0);portal.position.set(-1,0,-3);$('zoneName').textContent='亞丁城外 · 灰燼荒原';toast('已返回灰燼荒原');addLog('【區域】你返回灰燼荒原。')}}
function pickActor(ev){const r=renderer.domElement.getBoundingClientRect();pointer.x=(ev.clientX-r.left)/r.width*2-1;pointer.y=-(ev.clientY-r.top)/r.height*2+1;raycaster.setFromCamera(pointer,camera);const objs=[];for(const e of enemies)if(!e.dead)e.model.traverse(o=>{if(o.isMesh)objs.push(o)});const hit=raycaster.intersectObjects(objs,false)[0];if(!hit)return null;return enemies.find(e=>{let found=false;e.model.traverse(o=>{if(o===hit.object)found=true});return found})}
function pickDrop(ev){const r=renderer.domElement.getBoundingClientRect();pointer.x=(ev.clientX-r.left)/r.width*2-1;pointer.y=-(ev.clientY-r.top)/r.height*2+1;raycaster.setFromCamera(pointer,camera);const all=[];for(const d of drops)d.group.traverse(o=>{if(o.isMesh)all.push(o)});const h=raycaster.intersectObjects(all,false)[0];return h?drops.find(d=>{let ok=false;d.group.traverse(o=>{if(o===h.object)ok=true});return ok}):null}
function collectDrop(d){if(state.inventory.length>=40){toast('背包已滿');return}state.inventory.push(d.item);scene.remove(d.group);drops.splice(drops.indexOf(d),1);toast('拾取：'+d.item.name);addLog('【拾取】'+d.item.name);updateUI()}
function setMove(p){if(!player||!Number.isFinite(p.x)||!Number.isFinite(p.z))return;moveTarget=new THREE.Vector3(THREE.MathUtils.clamp(p.x,-45,45),0,THREE.MathUtils.clamp(p.z,-45,45));selected=null;playHero('Walking')}
renderer.domElement.addEventListener('pointerdown',ev=>{if(ev.button===2){castSkill(1);return}if(ev.button!==0)return;if(pickPortal(ev)){changeZone();return}const e=pickActor(ev);if(e){selected=e;moveTarget=null;attackEnemy(e);return}const d=pickDrop(ev);if(d){collectDrop(d);return}const p=screenToGround(ev);if(p)setMove(p)});renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
function floatDamage(e,n){floating('-'+n,e.model.position.clone().add(new THREE.Vector3(0,2.4,0)),'#ffcf9b')}
function attackEnemy(e,skill=0){if(!e||e.dead||!player)return;if(Math.hypot(player.position.x-e.model.position.x,player.position.z-e.model.position.z)>3.2){moveTarget=e.model.position.clone();selected=e;if(skill)queuedSkill=1;return}if(attackTimer>0)return;attackTimer=skill?1.1:.72;playHero(skill?'Spellcast':'Attack');const dmg=Math.max(1,Math.floor(state.atk+equipAtk()+(Math.random()*8)+(skill?18:0)));e.hp-=dmg;floatDamage(e,dmg);if(skill){spawnBurst(e.model.position.clone(),0x65aaff)}if(e.hp<=0)killEnemy(e);updateUI()}
function killEnemy(e){e.dead=true;e.model.visible=false;state.kills++;state.souls++;const boss=e.kind==='dragon';state.gold+=Math.floor((boss?90:8)+Math.random()*(boss?70:18));addXP(boss?220:e.kind==='orc'?48:e.kind==='bat'?24:e.kind==='slime'?28:32);if(Math.random()<(boss?1:.76))rollDrop(e.model.position.clone());if(Math.random()<(boss?.8:.24)){state.inventory.push(makeItem(itemBases[Math.floor(Math.random()*itemBases.length)]));toast('獲得裝備！已放入背包');addLog('【掉落】獲得一件裝備。')}const names={orc:'荒原獸人',skeleton:'墓園骷髏',bat:'墓穴蝙蝠',slime:'腐沼史萊姆',dragon:'古龍・灰燼吞噬者'};addLog('【戰鬥】擊敗 '+(names[e.kind]||'怪物')+'。');e.respawn=boss?65:18;updateUI()}
function spawnBurst(pos,color){const g=new THREE.Group();for(let i=0;i<16;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.08,6,6),new THREE.MeshBasicMaterial({color,transparent:true}));m.position.set((Math.random()-.5)*1.4,.4+Math.random()*1.4,(Math.random()-.5)*1.4);g.add(m)}g.position.copy(pos);scene.add(g);vfx.push({g,life:.55})}
function usePotion(type){if(type==='hp'&&state.hpPot>0&&state.hp<state.maxHp){state.hpPot--;state.hp=Math.min(state.maxHp,state.hp+75);toast('生命恢復 75');}if(type==='mp'&&state.mpPot>0&&state.mp<state.maxMp){state.mpPot--;state.mp=Math.min(state.maxMp,state.mp+45);toast('魔力恢復 45');}updateUI()}
$('hpPotion').onclick=()=>usePotion('hp');$('mpPotion').onclick=()=>usePotion('mp');
function castSkill(i){const cost=[0,12,18,14][i]||12;if(state.mp<cost){toast('魔力不足');return}if(skillTimer>0)return;skillTimer=[.65,1.3,2.2,4][i]||1.3;state.mp-=cost;playHero(i===0?'1H_Melee_Attack':'Spellcast');
 if(i===0&&selected&&!selected.dead)attackEnemy(selected,0);
 else if(i===1&&selected&&!selected.dead){attackEnemy(selected,1);spawnBurst(selected.model.position.clone(),0x65aaff)}
 else if(i===2){for(const e of enemies)if(!e.dead&&player.position.distanceTo(e.model.position)<5){const dmg=Math.floor(state.atk*1.6+Math.random()*12);e.hp-=dmg;floatDamage(e,dmg);spawnBurst(e.model.position.clone(),0xb88bff);if(e.hp<=0)killEnemy(e)}}
 else if(i===3){state.hp=Math.min(state.maxHp,state.hp+45);spawnBurst(player.position.clone(),0xffc66d);toast('戰吼：恢復 45 點生命')}
 else spawnBurst(player.position.clone().add(new THREE.Vector3(0,1,0)),0x9a6dff);updateUI()}
document.querySelectorAll('[data-skill]').forEach(b=>b.onclick=()=>castSkill(Number(b.dataset.skill)));
$('sortInv').onclick=()=>{state.inventory.sort((a,b)=>['common','magic','rare','epic','legendary'].indexOf(a.rarity)-['common','magic','rare','epic','legendary'].indexOf(b.rarity));renderInventory()};
$('allocateBtn').onclick=()=>{if(!state.points){toast('目前沒有可分配屬性點');return}state.str+=1;state.atk+=1;state.points--;updateUI();toast('力量 +1')};
document.querySelectorAll('.equipSlot').forEach(b=>{b.onclick=()=>{const item=state.equipment[b.dataset.slot];if(item)toast('目前裝備：'+item.name+'；雙擊此欄位可卸下')};b.ondblclick=()=>unequip(b.dataset.slot)});
let chosenClass=state.class;document.querySelectorAll('[data-class]').forEach(btn=>{btn.classList.toggle('selected',btn.dataset.class===chosenClass);btn.onclick=()=>{chosenClass=btn.dataset.class;document.querySelectorAll('[data-class]').forEach(b=>b.classList.toggle('selected',b===btn));$('classSelect').dataset.selected=chosenClass;};});$('classSelect').classList.add('open');$('enterWorld').onclick=()=>{const d=classDefs[chosenClass];state.class=chosenClass;state.name=$('newHeroName').value.trim()||state.name||'流亡者';state.maxHp=d.hp;state.hp=d.hp;state.maxMp=d.mp;state.mp=d.mp;state.atk=d.atk;state.def=d.def;state.str=d.str;state.dex=d.dex;state.vit=d.vit;state.int=d.int;const weapon=itemBases.find(x=>x.name===d.weapon)||itemBases[0];if(state.equipment.weapon)state.inventory.push(state.equipment.weapon);state.equipment.weapon=makeItem(weapon);if(player){scene.remove(player);player=null;}playerMixer=null;playerActions={};activeAction=null;loadHero().then(()=>{applyGearLook();updateUI();}).catch(err=>console.warn('Class model fallback',err));sendWorld({type:'join',name:state.name,classId:state.class,maxHp:state.maxHp,maxMp:state.maxMp,hp:state.hp,mp:state.mp,atk:state.atk+equipAtk(),def:state.def+equipDef(),level:state.level,x:player?.position.x||-8,y:player?.position.z||0,gold:state.gold,xp:state.xp,potions:state.hpPot});sessionStorage.setItem('adenClassChosen','1');$('classSelect').classList.remove('open');$('heroClass').textContent=d.name+' · Lv.'+state.level;$('sheetClass').textContent=d.name+' · Lv.'+state.level;updateUI();};function toggle(id){$(id).classList.contains('open')?closeWindows():showWindow(id)}
$('mapBtn').onclick=()=>toggle('mapWindow');$('characterBtn').onclick=()=>toggle('characterWindow');$('inventoryBtn').onclick=()=>toggle('inventoryWindow');$('skillsBtn').onclick=()=>toggle('skillsWindow');$('settingsBtn').onclick=()=>toast('畫質：高 · 陰影：開啟 · 自動存檔：開啟');
$('chatForm').onsubmit=e=>{e.preventDefault();const t=$('chatInput').value.trim();if(t){addLog('【你】'+t);$('chatInput').value=''}};
$('chatInput').addEventListener('keydown',e=>{if(e.key==='Enter')e.stopPropagation()});
const heldKeys=new Set();window.addEventListener('keydown',e=>{const tag=e.target?.tagName?.toLowerCase();if(tag==='input'||tag==='textarea')return;if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase())){heldKeys.add(e.key.toLowerCase());e.preventDefault();}if(e.repeat)return;const k=e.key.toLowerCase();if(k==='i')toggle('inventoryWindow');if(k==='c')toggle('characterWindow');if(k==='k')toggle('skillsWindow');if(k==='m')toggle('mapWindow');if(k==='escape')closeWindows();if(k==='q')usePotion('hp');if(k==='e')usePotion('mp');if(['1','2','3','4'].includes(k))castSkill(Number(k)-1);if(k===' '&&selected)attackEnemy(selected)});
window.addEventListener('keyup',e=>heldKeys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>heldKeys.clear());function updateEnemies(dt){
 for(const e of enemies){
  if(e.mix)e.mix.update(dt);
  if(e.dead){e.respawn-=dt;if(e.respawn<=0){e.dead=false;e.hp=e.maxHp;e.model.visible=true;e.model.position.set(THREE.MathUtils.randFloat(2,20),0,THREE.MathUtils.randFloat(-4,22));setEnemyAnimation(e,'idle')}continue}
  if(!player)continue;
  const dx=player.position.x-e.model.position.x,dz=player.position.z-e.model.position.z,d=Math.hypot(dx,dz);
  if(d<e.aggro){
   if(d>1.8){
    e.model.position.x+=dx/Math.max(d,.001)*e.speed*dt;e.model.position.z+=dz/Math.max(d,.001)*e.speed*dt;e.model.rotation.y=Math.atan2(dx,dz);
    setEnemyAnimation(e,'walk');
   }else{
    e.attackWait-=dt;
    if(e.attackWait<=0){
     e.attackWait=1.5;setEnemyAnimation(e,'attack');
     const dmg=Math.max(1,Math.floor((7+e.level*2)*(e.attack||1.2)-(state.def+equipDef())*.35));
     state.hp=Math.max(0,state.hp-dmg);floating('-'+dmg,e.model.position.clone().add(new THREE.Vector3(0,2,0)),'#ff7777');
     if(state.hp<=0){state.hp=state.maxHp;player.position.set(-8,0,0);state.gold=Math.floor(state.gold*.9);toast('你被擊倒，返回亞丁城');addLog('【死亡】損失 10% 金幣。')}
     updateUI();
    }
   }
  }else setEnemyAnimation(e,'idle');
 }
}
function updateMinimap(){const c=$('minimap').getContext('2d');c.clearRect(0,0,190,140);c.fillStyle='#1b261f';c.fillRect(0,0,190,140);c.strokeStyle='#6d6046';c.lineWidth=7;c.beginPath();c.moveTo(42,0);c.lineTo(90,140);c.stroke();c.fillStyle='#9b8358';c.fillRect(12,15,35,24);c.fillRect(56,22,20,18);for(const e of enemies)if(!e.dead){c.fillStyle='#d65c4d';c.fillRect((e.model.position.x+30)/60*190,(e.model.position.z+30)/60*140,3,3)}if(player){c.fillStyle='#f6d58c';c.beginPath();c.arc((player.position.x+30)/60*190,(player.position.z+30)/60*140,4,0,Math.PI*2);c.fill()}}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);updateAsh(dt);updateRemotePlayers(dt);if(player){if(playerMixer)playerMixer.update(dt);updateHeroMotion(dt);updateWorldConnection();if(portal){portal.children[1].rotation.z+=dt*.45;portal.children[0].rotation.y+=dt*.3;}if(heldKeys.size){const v=new THREE.Vector3((heldKeys.has('d')||heldKeys.has('arrowright')?1:0)-(heldKeys.has('a')||heldKeys.has('arrowleft')?1:0),0,(heldKeys.has('s')||heldKeys.has('arrowdown')?1:0)-(heldKeys.has('w')||heldKeys.has('arrowup')?1:0));if(v.lengthSq()){v.normalize();player.position.addScaledVector(v,5.2*dt);player.rotation.y=Math.atan2(v.x,v.z);moveTarget=null;playHero('Walking');$('combatMsg').textContent='移動中…'}}if(moveTarget){const dx=moveTarget.x-player.position.x,dz=moveTarget.z-player.position.z,d=Math.hypot(dx,dz);if(d<.22){moveTarget=null;playHero('Idle');$('combatMsg').textContent='點擊地面移動，點擊敵人攻擊'}else{const speed=5.2;player.position.x+=dx/d*speed*dt;player.position.z+=dz/d*speed*dt;player.rotation.y=Math.atan2(dx,dz);playHero('Walking')}}if(selected&&!selected.dead&&Math.hypot(player.position.x-selected.model.position.x,player.position.z-selected.model.position.z)<3.1){const q=queuedSkill;queuedSkill=0;attackEnemy(selected,q)}attackTimer=Math.max(0,attackTimer-dt);if(attackTimer===0&&heroMotionState==='Attack')playHero('Idle');skillTimer=Math.max(0,skillTimer-dt);state.mp=Math.min(state.maxMp,state.mp+dt*.75);camera.position.x+=(player.position.x+24-camera.position.x)*Math.min(1,dt*3);camera.position.z+=(player.position.z+24-camera.position.z)*Math.min(1,dt*3);camera.lookAt(player.position.x,0,player.position.z);$('coords').textContent='座標 '+player.position.x.toFixed(0)+', '+player.position.z.toFixed(0);if(Date.now()-autosave>4000){autosave=Date.now();save()}}updateEnemies(dt);for(let i=vfx.length-1;i>=0;i--){vfx[i].life-=dt;vfx[i].g.scale.multiplyScalar(1+dt*1.4);if(vfx[i].life<=0){scene.remove(vfx[i].g);vfx.splice(i,1)}}for(const d of drops){d.group.position.y=.15+Math.sin(clock.elapsedTime*2+d.life)*.12;d.group.rotation.y+=dt*.6;d.life-=dt}updateMinimap();renderer.render(scene,camera)}
function resize(){const w=$('world3d').clientWidth,h=$('world3d').clientHeight;renderer.setSize(w,h,false);const aspect=w/h,frustum=18;camera.left=-frustum*aspect/1.5;camera.right=frustum*aspect/1.5;camera.top=frustum/1.5;camera.bottom=-frustum/1.5;camera.updateProjectionMatrix()}window.addEventListener('resize',()=>{resize();if(paperRenderer){const host=$('paperPreview');paperRenderer.setSize(host.clientWidth,host.clientHeight);paperCamera.aspect=host.clientWidth/host.clientHeight;paperCamera.updateProjectionMatrix()}});resize();setup();animate();