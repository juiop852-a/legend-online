(()=>{
const canvas=document.getElementById('world'),ctx=canvas.getContext('2d'),$=id=>document.getElementById(id);
const W=canvas.width,H=canvas.height;
const classes={
 mage:{name:'魔法師',tag:'奧術支配者',hp:88,mp:100,atk:21,def:2,icon:'✦',main:'#65449a',trim:'#e4c36c',secondary:'#30204f',desc:'掌握元素與奧術，擅長遠距離魔法。'},
 archer:{name:'弓箭手',tag:'森林遊俠',hp:108,mp:60,atk:18,def:4,icon:'➶',main:'#597b45',trim:'#d2ad63',secondary:'#263e2d',desc:'敏捷的遠程獵手，能在移動中精準射擊。'},
 rogue:{name:'盜賊',tag:'暗影行者',hp:102,mp:45,atk:23,def:3,icon:'☾',main:'#3c3d4a',trim:'#b18b61',secondary:'#1e2430',desc:'擅長潛行與迅捷雙刃攻擊。'},
 cleric:{name:'神職者',tag:'聖光使者',hp:118,mp:85,atk:15,def:5,icon:'☼',main:'#a83c4b',trim:'#f0d38b',secondary:'#f1e9d6',desc:'運用聖光治癒同伴，也能制裁邪惡。'},
 guardian:{name:'守衛者',tag:'鋼鐵壁壘',hp:155,mp:35,atk:16,def:10,icon:'⬟',main:'#667080',trim:'#d4ae68',secondary:'#293342',desc:'重裝防禦專家，能承受大量傷害。'},
 knight:{name:'騎士',tag:'王國戰刃',hp:140,mp:40,atk:20,def:8,icon:'♜',main:'#42618d',trim:'#d8b66c',secondary:'#263753',desc:'精通近戰武技，攻守兼備的戰士。'}
};
let currentClass='mage';
let player={name:'冒險者',classId:'mage',x:0,y:0,hp:88,maxHp:88,mp:100,maxMp:100,level:1,xp:0,gold:0,potions:3,atk:21,def:2};
let mobs=[],keys={},selected=null,resting=false,lastRegen=0,lastFrame=0,attackCooldown=0,moveTarget=null,worldOnline=false,facing=2,animState='idle',animClock=0,autoHunt=false,kills=0,lastAliveMap=new Map(),pendingSkill=null;
const WORLD={minX:-35,maxX:35,minY:-35,maxY:35};
const trees=[];
for(let y=-30;y<=30;y+=5)for(let x=-30;x<=30;x+=5)if(Math.sin(x*12.3+y*7.1)>.15 && !(Math.abs(x)<7&&Math.abs(y)<7))trees.push({x:x+Math.sin(y)*1.4,y:y+Math.cos(x)*1.4,r:.48});
const types=[
{name:'綠色史萊姆',kind:'slime',hp:38,atk:5,xp:18,gold:5,speed:1.05,aggro:5.5,range:1.05,color:'#8bb94b'},
{name:'森林哥布林',kind:'goblin',hp:55,atk:8,xp:30,gold:9,speed:1.45,aggro:7,range:1.15,color:'#9c9857'},
{name:'灰牙野狼',kind:'wolf',hp:46,atk:7,xp:25,gold:7,speed:2.15,aggro:8,range:1.2,color:'#a4a8a8'},
{name:'古墓骷髏兵',kind:'skeleton',hp:72,atk:11,xp:42,gold:13,speed:1.25,aggro:7.5,range:1.2,color:'#c8c0a8'},
{name:'荒野獸人',kind:'orc',hp:95,atk:14,xp:58,gold:17,speed:1.1,aggro:8,range:1.3,color:'#79924c'}
];
const rand=(a,b)=>a+Math.random()*(b-a),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function spawn(){mobs=[];for(let i=0;i<24;i++){const t=types[i%types.length],x=rand(-19,19),y=rand(-17,17);mobs.push({...t,id:i,x,y,homeX:x,homeY:y,hp:t.hp,maxHp:t.hp,alive:true,state:'wander',dir:rand(0,6.28),think:rand(.5,3),attackWait:rand(.3,1.2),respawn:0,flash:0});}}
spawn();
function screen(x,y){return {x:W/2+(x-player.x-y+player.y)*32,y:H/2+(x-player.x+y-player.y)*16};}
function poly(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
function drawGround(){
 ctx.fillStyle='#17251b';ctx.fillRect(0,0,W,H);
 const cx=Math.floor(player.x),cy=Math.floor(player.y);
 for(let y=cy-21;y<=cy+21;y++)for(let x=cx-25;x<=cx+25;x++){
  const p=screen(x,y),seed=Math.abs((x*37+y*71+900)%29),colors=['#496c40','#527746','#45663b','#5b7d4b','#4b7042','#41623b'];
  poly([{x:p.x,y:p.y},{x:p.x+32,y:p.y+16},{x:p.x,y:p.y+32},{x:p.x-32,y:p.y+16}],colors[seed%colors.length],'#2c4930');
  if(seed%5===0){ctx.fillStyle='#a0ad64';ctx.fillRect(p.x+5,p.y+10,2,2);ctx.fillRect(p.x-10,p.y+14,2,2);}
  if(seed%13===0){ctx.fillStyle='#d9c07b';ctx.fillRect(p.x+1,p.y+7,3,3);ctx.fillStyle='#d98d88';ctx.fillRect(p.x-12,p.y+12,2,2);}
 }
 // winding old cobblestone road
 for(let i=-20;i<=20;i++){const x=i*.78,y=5+Math.sin(i*.19)*2.1,p=screen(x,y);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-.28);ctx.fillStyle='#786f58';ctx.fillRect(-15,-5,29,10);ctx.fillStyle='#9b8c6b';ctx.fillRect(-11,-4,7,3);ctx.fillRect(1,0,10,3);ctx.restore();}
 // moonlit pond with reeds
 const pond=screen(10,-8);ctx.fillStyle='#172d34';ctx.beginPath();ctx.ellipse(pond.x,pond.y,100,38,-.25,0,Math.PI*2);ctx.fill();ctx.fillStyle='#477f80';ctx.beginPath();ctx.ellipse(pond.x-4,pond.y-2,88,29,-.25,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#8bb4a0';ctx.lineWidth=2;ctx.stroke();
 for(let i=0;i<9;i++){const p=screen(7+i*.8,-10+Math.sin(i)*1.2);ctx.strokeStyle='#718b4d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-4,p.y-13);ctx.stroke();}
}
function drawHouse(x,y,label,roof){
 const p=screen(x,y);if(p.x<-150||p.x>W+150||p.y<-130||p.y>H+130)return;
 ctx.fillStyle='#11150f66';ctx.beginPath();ctx.ellipse(p.x,p.y+8,59,18,0,0,Math.PI*2);ctx.fill();
 poly([{x:p.x-42,y:p.y-30},{x:p.x,y:p.y-8},{x:p.x+42,y:p.y-30},{x:p.x,y:p.y-52}], '#8c7958','#332a20');
 poly([{x:p.x-42,y:p.y-30},{x:p.x,y:p.y-8},{x:p.x,y:p.y+26},{x:p.x-42,y:p.y+3}], '#66503b','#30251d');
 poly([{x:p.x,y:p.y-8},{x:p.x+42,y:p.y-30},{x:p.x+42,y:p.y+3},{x:p.x,y:p.y+26}], '#4b3a2d','#30251d');
 poly([{x:p.x-49,y:p.y-31},{x:p.x,y:p.y-62},{x:p.x+49,y:p.y-31},{x:p.x,y:p.y-4}],roof,'#d0ae6b');
 ctx.strokeStyle='#d7b76d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x-48,p.y-31);ctx.lineTo(p.x,p.y-4);ctx.lineTo(p.x+48,p.y-31);ctx.stroke();
 ctx.fillStyle='#d6a45c';ctx.fillRect(p.x-8,p.y-3,16,28);ctx.fillStyle='#f4d58a';ctx.fillRect(p.x-4,p.y+2,3,6);
 ctx.fillStyle='#f6d88b';ctx.fillRect(p.x-31,p.y-19,9,10);ctx.fillRect(p.x+20,p.y-19,9,10);
 ctx.textAlign='center';ctx.font='bold 11px sans-serif';ctx.fillStyle='#f2dfae';ctx.strokeStyle='#17120d';ctx.lineWidth=3;ctx.strokeText(label,p.x,p.y-70);ctx.fillText(label,p.x,p.y-70);
}
function drawFountain(x,y){
 const p=screen(x,y);ctx.fillStyle='#101b1b77';ctx.beginPath();ctx.ellipse(p.x,p.y+7,43,16,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#687b78';ctx.beginPath();ctx.ellipse(p.x,p.y,42,15,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#c4ad77';ctx.lineWidth=3;ctx.stroke();
 ctx.fillStyle='#477d83';ctx.beginPath();ctx.ellipse(p.x,p.y-2,34,10,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#8d8a70';ctx.fillRect(p.x-7,p.y-31,14,30);ctx.fillStyle='#c9b77d';ctx.fillRect(p.x-13,p.y-34,26,6);
 ctx.fillStyle='#7eb8c4';ctx.beginPath();ctx.arc(p.x,p.y-39,6,0,Math.PI*2);ctx.fill();
}
function drawTree(t){const p=screen(t.x,t.y);if(p.x<-70||p.x>W+70||p.y<-90||p.y>H+90)return;
 ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(p.x,p.y+5,22,8,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#493322';ctx.fillRect(p.x-5,p.y-28,10,34);
 const layers=[['#203e2a',0,-51,23],['#2d5633',-12,-58,17],['#3b6a3b',11,-62,16],['#557d43',0,-72,12]];
 layers.forEach(([c,dx,dy,r])=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(p.x+dx,p.y+dy,r,0,Math.PI*2);ctx.fill();});
}

// Runtime sprite-sheet builder: 6 classes × 8 directions × 4 actions × 4 frames.
const heroSpriteCache=new Map(),monsterSpriteCache=new Map();
const heroPortraitAtlas=new Image();heroPortraitAtlas.src='/assets/class_portraits_atlas.webp';
function drawHeroArtwork(targetCtx,classId,action,dir,x,y,scale=1,clock=0){
 const index={mage:0,archer:1,rogue:2,cleric:3,guardian:4,knight:5}[classId]??0;
 if(!heroPortraitAtlas.complete||!heroPortraitAtlas.naturalWidth){return false;}
 const frame=Math.floor(clock*10)%4,walk=action==='walk',attack=action==='attack',hurt=action==='hurt',dead=action==='death'||action==='dead';
 const bounce=walk?[0,-2,0,1][frame]:0,lunge=attack?[0,2,5,1][frame]:0,tilt=dead?[0,.12,.48,1.18][frame]:hurt?-.08:walk?[0,.025,0,-.025][frame]:0;
 targetCtx.save();targetCtx.translate(x+lunge,y+bounce);targetCtx.rotate(tilt);
 if(dir===1||dir===2||dir===3)targetCtx.scale(-1,1);
 if(dead)targetCtx.globalAlpha=[1,.9,.76,.58][frame];
 targetCtx.shadowColor='rgba(0,0,0,.65)';targetCtx.shadowBlur=8;
 targetCtx.drawImage(heroPortraitAtlas,(index%3)*96,Math.floor(index/3)*128,96,128,-34*scale,-84*scale,68*scale,88*scale);
 targetCtx.shadowBlur=0;
 if(hurt){targetCtx.globalAlpha=.35;targetCtx.fillStyle='#ff3447';targetCtx.fillRect(-34*scale,-84*scale,68*scale,88*scale);}
 if(attack){targetCtx.globalAlpha=.8;targetCtx.strokeStyle=classId==='mage'||classId==='cleric'?'#a9dfff':'#f2d18b';targetCtx.lineWidth=2;targetCtx.beginPath();targetCtx.arc(0,-40*scale,(18+frame*4)*scale,-1.1,.9);targetCtx.stroke();}
 if(dead){targetCtx.globalAlpha=.25;targetCtx.fillStyle='#08090c';targetCtx.fillRect(-30*scale,-5*scale,60*scale,8*scale);}
 targetCtx.restore();return true;
}

function getHeroFrame(classId,action,dir,frame){
 const key=classId+'_'+action+'_'+dir+'_'+frame;if(heroSpriteCache.has(key))return heroSpriteCache.get(key);
 const c=document.createElement('canvas');c.width=48;c.height=64;const g=c.getContext('2d'),p=classes[classId]||classes.mage;
 g.translate(24,48);g.rotate(dir*Math.PI/4);
 const walk=action==='walk',atk=action==='attack',hurt=action==='hurt',dead=action==='death';
 const step=walk?[0,3,0,-3][frame]:0,lean=atk?[0,-2,-5,-2][frame]:hurt?[-2,2,1,0][frame]:0;
 if(dead){g.rotate([0,.22,.7,1.35][frame]);g.globalAlpha=[1,.9,.72,.55][frame];}
 g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(0,2,13,5,0,0,Math.PI*2);g.fill();
 g.fillStyle=p.secondary;g.fillRect(-9,-27,18,25);g.fillRect(-12,-22,5,14);g.fillRect(7,-22,5,14);
 g.fillStyle=p.main;g.fillRect(-8,-26,16,18);g.fillStyle=p.trim;g.fillRect(-2,-25,4,17);
 g.fillStyle='#302b28';g.fillRect(-7+step, -3,6,10);g.fillRect(2-step,-3,6,10);
 g.fillStyle=p.trim;g.fillRect(-9+step,5,8,3);g.fillRect(1-step,5,8,3);
 g.fillStyle='#c99470';g.fillRect(-6,-39,12,12);
 if(classId==='mage'){g.fillStyle=p.main;g.beginPath();g.moveTo(-12,-36);g.lineTo(0,-51);g.lineTo(12,-36);g.closePath();g.fill();g.fillStyle=p.trim;g.fillRect(-9,-37,18,3);}
 else if(classId==='archer'){g.fillStyle=p.secondary;g.fillRect(-8,-42,16,5);g.fillStyle=p.trim;g.fillRect(-11,-38,22,3);}
 else if(classId==='rogue'){g.fillStyle=p.secondary;g.fillRect(-9,-41,18,9);g.fillRect(-7,-44,14,4);}
 else if(classId==='cleric'){g.fillStyle=p.trim;g.fillRect(-9,-42,18,5);g.fillRect(-3,-46,6,4);}
 else{g.fillStyle=p.trim;g.fillRect(-9,-42,18,7);g.fillStyle=p.secondary;g.fillRect(-5,-39,10,4);}
 g.save();g.translate(lean,0);
 if(classId==='mage'){g.strokeStyle='#9b7448';g.lineWidth=3;g.beginPath();g.moveTo(13,-5);g.lineTo(15,-40);g.stroke();g.fillStyle='#8cecff';g.fillRect(11,-46,8,8);}
 else if(classId==='archer'){g.strokeStyle=p.trim;g.lineWidth=2;g.beginPath();g.arc(15,-22,13,-1.3,1.3);g.stroke();g.strokeStyle='#eee0ad';g.beginPath();g.moveTo(15,-35);g.lineTo(15,-9);g.stroke();if(atk&&frame>1){g.strokeStyle='#dce9ef';g.beginPath();g.moveTo(11,-22);g.lineTo(34,-22);g.stroke();}}
 else if(classId==='rogue'){g.fillStyle='#d7e4d0';g.fillRect(12,-31,4,25);g.fillRect(-17,-29,4,24);g.fillStyle=p.trim;g.fillRect(11,-34,6,4);g.fillRect(-18,-32,6,4);}
 else if(classId==='cleric'){g.strokeStyle='#8a603c';g.lineWidth=3;g.beginPath();g.moveTo(15,-5);g.lineTo(15,-41);g.stroke();g.fillStyle='#ffe99c';g.beginPath();g.arc(15,-44,6,0,Math.PI*2);g.fill();}
 else if(classId==='guardian'){g.fillStyle=p.main;g.fillRect(11,-32,13,27);g.strokeStyle=p.trim;g.strokeRect(11,-32,13,27);g.fillStyle='#79dcf3';g.fillRect(16,-23,4,7);g.fillStyle='#8a7252';g.fillRect(-17,-29,4,28);}
 else{g.strokeStyle='#cbd5e4';g.lineWidth=4;g.beginPath();g.moveTo(14,-38);g.lineTo(14,-4);g.stroke();g.fillStyle=p.trim;g.fillRect(10,-40,8,5);}
 g.restore();
 if(atk){g.strokeStyle=classId==='mage'||classId==='cleric'?'#9beaff':'#f7e4a0';g.lineWidth=2;g.beginPath();g.arc(12,-24,10+frame*2,-1.2,.8);g.stroke();}
 if(hurt){g.globalAlpha=.65;g.fillStyle='#ff3f48';g.fillRect(-14,-45,28,48);}
 if(dead){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-18,-4,36,7);}
 g.restore();heroSpriteCache.set(key,c);return c;
}
window.adenDrawHeroSprite=(targetCtx,classId,state,dir,x,y,scale=1)=>{const action=state==='dead'?'death':state||'idle';if(!drawHeroArtwork(targetCtx,classId,action,Math.max(0,Math.min(7,dir||0)),x,y,scale,animClock)) {const f=Math.floor(performance.now()/90)%4,s=getHeroFrame(classId||'mage',action,Math.max(0,Math.min(7,dir||0)),f);targetCtx.drawImage(s,x-24*scale,y-61*scale,48*scale,64*scale);}};
function getMonsterFrame(kind,state,dir,frame){
 const key=kind+'_'+state+'_'+dir+'_'+frame;if(monsterSpriteCache.has(key))return monsterSpriteCache.get(key);
 const c=document.createElement('canvas');c.width=48;c.height=48;const g=c.getContext('2d');
 g.translate(24,35);g.rotate(dir*Math.PI/4);const walk=state==='walk'||state==='wander',attack=state==='attack',hurt=state==='hurt',dead=state==='death';
 if(dead){g.rotate([0,.2,.65,1.2][frame]);g.globalAlpha=[1,.85,.65,.45][frame];}
 g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(0,4,15,5,0,0,Math.PI*2);g.fill();
 if(kind==='slime'){g.fillStyle='#426c39';g.fillRect(-14,-7,28,13);g.fillStyle='#8bc653';g.beginPath();g.ellipse(0,-9,13,12+(walk?[0,3,0,-2][frame]:0),0,0,Math.PI*2);g.fill();g.fillStyle='#e6f2c7';g.fillRect(-7,-12,4,4);g.fillRect(4,-12,4,4);}
 else if(kind==='goblin'){g.fillStyle='#5b482f';g.fillRect(-9,-22,18,25);g.fillStyle='#8fa456';g.fillRect(-10,-31,20,14);g.fillStyle='#e5d5a0';g.fillRect(-7,-27,4,4);g.fillRect(4,-27,4,4);g.fillStyle='#bda36d';g.fillRect(-11,-35,22,5);}
 else if(kind==='wolf'){g.fillStyle='#60686d';g.fillRect(-14,-15,28,16);g.fillRect(3,-23,15,10);g.fillStyle='#d7bd79';g.fillRect(12,-20,4,3);g.fillStyle='#353b3d';g.fillRect(-10,0,5,7);g.fillRect(6,0,5,7);}
 else if(kind==='skeleton'){g.fillStyle='#c9c2ad';g.fillRect(-9,-23,18,25);g.fillStyle='#e8dfc8';g.fillRect(-9,-34,18,14);g.fillStyle='#28231e';g.fillRect(-5,-29,3,4);g.fillRect(3,-29,3,4);g.fillStyle='#8c7654';g.fillRect(11,-20,3,23);}
 else{g.fillStyle='#607d42';g.fillRect(-12,-24,24,27);g.fillStyle='#91a45b';g.fillRect(-11,-36,22,16);g.fillStyle='#f5d36d';g.fillRect(-7,-31,4,4);g.fillRect(4,-31,4,4);g.fillStyle='#806044';g.fillRect(11,-20,5,25);}
 if(attack){g.strokeStyle='#f3d98c';g.lineWidth=3;g.beginPath();g.moveTo(12,-20);g.lineTo(24+frame*2,-31);g.stroke();}
 if(hurt){g.fillStyle='rgba(255,55,55,.65)';g.fillRect(-15,-39,30,40);}
 g.restore();monsterSpriteCache.set(key,c);return c;
}

function pixelMob(m){
 const p=screen(m.x,m.y),state=m.state==='dead'?'death':m.flash>0?'hurt':(['wander','chase','return'].includes(m.state)?'walk':m.state);
 const frame=Math.floor(animClock*(state==='walk'?7:state==='attack'?10:5))%4;
 const sprite=getMonsterFrame(m.kind,state,m.facing||0,frame);
 ctx.drawImage(sprite,Math.round(p.x-24),Math.round(p.y-42),48,48);
 if(m.state==='chase'||m.state==='attack'){ctx.fillStyle='#e9b45e';ctx.fillRect(p.x-2,p.y-43,4,4);}
 if(m.alive&&m.hp<m.maxHp){ctx.fillStyle='#17130f';ctx.fillRect(p.x-18,p.y-34,36,5);ctx.fillStyle='#c34c42';ctx.fillRect(p.x-17,p.y-33,34*m.hp/m.maxHp,3);}
 if(selected===m){ctx.strokeStyle='#ffe18a';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y+3,20,8,0,0,Math.PI*2);ctx.stroke();}
 ctx.fillStyle='#f2e5c5';ctx.font='10px sans-serif';ctx.textAlign='center';ctx.fillText(m.name,p.x,p.y-38);
}
function pixelPlayer(){
 const p=screen(player.x,player.y),moving=!!(keys.w||keys.a||keys.s||keys.d||keys.arrowup||keys.arrowdown||keys.arrowleft||keys.arrowright||moveTarget);
 if(animState==='idle'||animState==='walk')animState=moving?'walk':'idle';
 const state=animState==='dead'?'death':animState,frame=Math.floor(animClock*(state==='walk'?9:state==='attack'?12:6))%4;
 if(!drawHeroArtwork(ctx,currentClass,state,facing,Math.round(p.x),Math.round(p.y+2),1.08,animClock)){const sprite=getHeroFrame(currentClass,state,facing,frame);ctx.drawImage(sprite,Math.round(p.x-24),Math.round(p.y-61),48,64);}
 ctx.textAlign='center';ctx.font='bold 11px sans-serif';ctx.fillStyle='#f7e3ad';ctx.strokeStyle='#21190f';ctx.lineWidth=3;ctx.strokeText(player.name,p.x,p.y-66);ctx.fillText(player.name,p.x,p.y-66);
}
function drawMinimap(){const mini=$('miniMap');if(!mini)return;const mctx=mini.getContext('2d');mctx.clearRect(0,0,150,112);mctx.fillStyle='#1a2b20';mctx.fillRect(0,0,150,112);mctx.strokeStyle='#6d8050';mctx.strokeRect(1,1,148,110);mctx.fillStyle='#426f70';mctx.beginPath();mctx.ellipse(112,30,19,8,-.25,0,Math.PI*2);mctx.fill();mctx.fillStyle='#8a7954';mctx.fillRect(14,65,122,5);mctx.fillStyle='#517d45';trees.forEach(t=>{const x=75+(t.x-player.x)*1.8,y=56+(t.y-player.y)*1.25;if(x>3&&x<147&&y>3&&y<109){mctx.fillStyle='#345a35';mctx.fillRect(x,y,2,2);}});mobs.filter(m=>m.alive).forEach(m=>{const x=75+(m.x-player.x)*1.8,y=56+(m.y-player.y)*1.25;if(x>3&&x<147&&y>3&&y<109){mctx.fillStyle=m.kind==='wolf'?'#d8d3bd':'#d6a45d';mctx.fillRect(x-1,y-1,3,3);}});mctx.fillStyle='#f4df9b';mctx.beginPath();mctx.arc(75,56,3.5,0,Math.PI*2);mctx.fill();mctx.strokeStyle='#1b1710';mctx.stroke();}
function render(){
 drawGround();
 drawHouse(-9,-7,'旅人旅店','#81503b');drawHouse(9,-6,'雜貨商店','#6b4935');drawFountain(0,-10);
 [...trees].sort((a,b)=>(a.x+a.y)-(b.x+b.y)).forEach(drawTree);
 [...mobs].filter(m=>m.alive||m.state==='dead').sort((a,b)=>(a.x+a.y)-(b.x+b.y)).forEach(pixelMob);
 pixelPlayer();drawMinimap();
 $('coords').textContent='座標：'+player.x.toFixed(1)+', '+player.y.toFixed(1);
}
function log(msg){let d=document.createElement('div');d.textContent=msg;$('log').prepend(d);while($('log').children.length>35)$('log').lastChild.remove();}
let noticeTimer;function notify(msg){$('notice').textContent=msg;$('notice').classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').classList.remove('show'),2200);}
function saveGame(){try{localStorage.setItem('adenLegendSaveV1',JSON.stringify({name:player.name,classId:currentClass,level:player.level,xp:player.xp,gold:player.gold,potions:player.potions,hp:player.hp,maxHp:player.maxHp,mp:player.mp,maxMp:player.maxMp,atk:player.atk,def:player.def,x:player.x,y:player.y,kills}));}catch(e){}}
function loadGame(){try{const s=JSON.parse(localStorage.getItem('adenLegendSaveV1')||'null');if(!s||!classes[s.classId])return;currentClass=s.classId;player={...player,...s};kills=Math.max(0,Math.floor(Number(s.kills)||0));player.potions=Math.max(0,Math.min(99,Number(s.potions)||3));}catch(e){}}
function updateUI(){
 $('level').textContent=player.level;$('hpbar').style.width=100*player.hp/player.maxHp+'%';$('hptext').textContent=player.hp+' / '+player.maxHp;$('mpbar').style.width=100*player.mp/player.maxMp+'%';$('mptext').textContent=player.mp+' / '+player.maxMp;$('xpbar').style.width=100*player.xp/(player.level*100)+'%';$('xptext').textContent=player.xp+' / '+player.level*100;$('atk').textContent=player.atk;$('def').textContent=player.def;$('gold').textContent=player.gold;if($('topGold'))$('topGold').textContent=player.gold;if($('topLevel'))$('topLevel').textContent=player.level;$('potions').textContent=player.potions;$('invpot').textContent=player.potions;$('invgold').textContent=player.gold;
 if($('questProgress'))$('questProgress').style.width=Math.min(100,kills/5*100)+'%';if($('questText'))$('questText').textContent=Math.min(kills,5)+' / 5';
 $('moblist').innerHTML=mobs.filter(m=>m.alive).sort((a,b)=>dist(a,player)-dist(b,player)).slice(0,7).map(m=>'<div class="mob"><span>'+m.name+' · '+m.state+'</span><b>'+m.hp+'/'+m.maxHp+'</b></div>').join('')||'<div class="mob">附近暫無怪物</div>';
}
function gainXP(n){player.xp+=n;while(player.xp>=player.level*100){player.xp-=player.level*100;player.level++;player.maxHp+=18;player.maxMp+=5;player.hp=player.maxHp;player.mp=player.maxMp;player.atk+=3;player.def++;notify('升級！你現在是 '+player.level+' 級！');log('恭喜升到 '+player.level+' 級，能力提升！');}}
function nearest(){return mobs.filter(m=>m.alive).sort((a,b)=>dist(a,player)-dist(b,player))[0];}
function hitPlayer(m){animState='hurt';setTimeout(()=>{if(animState==='hurt')animState='idle';},260);const damage=Math.max(1,m.atk-player.def);player.hp=Math.max(0,player.hp-damage);log(m.name+'攻擊你，造成 '+damage+' 點傷害。');if(player.hp===0){animState='dead';player.hp=player.maxHp;player.x=0;player.y=0;player.gold=Math.floor(player.gold*.9);notify('你被擊倒，已返回村莊。');log('角色在村莊復活。');}}
function attack(skill=false){
 let m=selected&&selected.alive?selected:nearest();if(!m){notify('附近沒有可攻擊的怪物');return;}
 const skillRange={mage:7,archer:8,rogue:2.5,cleric:6,guardian:2.5,knight:2.5}[currentClass]||6;if(dist(m,player)> (skill?skillRange:2.1)){selected=m;pendingSkill=skill;moveTarget={x:m.x,y:m.y};notify('正在接近 '+m.name);return;}pendingSkill=null;
 if(worldOnline){const cost=skill?(currentClass==='mage'?12:currentClass==='cleric'?10:8):0;if(cost&&player.mp<cost){notify('魔力不足');return;}animState='attack';setTimeout(()=>{if(animState==='attack')animState='idle';},360);window.dispatchEvent(new CustomEvent('aden-attack-request',{detail:{targetId:m.id,skill}}));return;}
 const cost=skill?(currentClass==='mage'?12:currentClass==='cleric'?10:8):0;if(cost&&player.mp<cost){notify('魔力不足');return;}if(cost)player.mp-=cost;
 const mult={mage:2,archer:1.8,rogue:2.15,cleric:1.55,guardian:1.45,knight:1.7}[currentClass]||1.5;const damage=Math.floor(player.atk*(skill?mult:1)+Math.random()*3);m.hp-=damage;m.flash=.15;
 log((skill?'強力攻擊':'攻擊')+m.name+'，造成 '+damage+' 點傷害。');
 if(m.hp<=0){kills++;m.alive=false;m.state='dead';player.gold+=m.gold+Math.floor(Math.random()*5);gainXP(m.xp);log('擊敗 '+m.name+'！獲得 '+m.xp+' 經驗與金幣。');selected=null;m.respawn=Date.now()+9000;notify('擊敗 '+m.name+'！');}
 else {m.state='chase';}
 updateUI();render();
}
function blocked(x,y){
 if(x<WORLD.minX||x>WORLD.maxX||y<WORLD.minY||y>WORLD.maxY)return true;
 return trees.some(t=>Math.hypot(x-t.x,y-t.y)<t.r+.22);
}
function stepToward(entity,tx,ty,speed,dt){
 const dx=tx-entity.x,dy=ty-entity.y,len=Math.hypot(dx,dy);if(len<.04)return true;
 const amount=Math.min(len,speed*dt),nx=entity.x+dx/len*amount,ny=entity.y+dy/len*amount;
 if(!blocked(nx,entity.y))entity.x=nx;
 if(!blocked(entity.x,ny))entity.y=ny;
 return len<.12;
}
function updateAI(dt,now){
 for(const m of mobs){
  if(!m.alive){if(now>=m.respawn){m.alive=true;m.hp=m.maxHp;m.x=m.homeX;m.y=m.homeY;m.state='wander';m.think=1;log(m.name+'重新出現在草原。');}continue;}
  m.flash=Math.max(0,m.flash-dt);m.attackWait-=dt;m.think-=dt;
  const d=dist(m,player),homeD=Math.hypot(m.x-m.homeX,m.y-m.homeY);
  if(d<m.aggro&&homeD<11)m.state=d<=m.range?'attack':'chase';
  else if((m.state==='chase'||m.state==='attack')&&(d>m.aggro*1.65||homeD>11))m.state='return';
  if(m.state==='chase'){stepToward(m,player.x,player.y,m.speed,dt);}
  else if(m.state==='attack'){
   if(d>m.range)stepToward(m,player.x,player.y,m.speed,dt);
   else if(m.attackWait<=0){hitPlayer(m);m.attackWait=1.35;updateUI();}
  }else if(m.state==='return'){
   if(homeD<.35){m.state='wander';m.think=rand(1,3);}
   else stepToward(m,m.homeX,m.homeY,m.speed*1.25,dt);
  }else{
   if(m.think<=0){m.dir=rand(0,Math.PI*2);m.think=rand(1.4,4.2);}
   const nx=m.x+Math.cos(m.dir)*m.speed*.35*dt,ny=m.y+Math.sin(m.dir)*m.speed*.35*dt;
   if(blocked(nx,ny)){m.dir+=Math.PI*rand(.55,1.45);}else{m.x=nx;m.y=ny;}
   if(homeD>5){m.state='return';}
  }
 }
}
function update(dt,now){
 const speed=4.1;let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
 if(moveTarget){const vx=moveTarget.x-player.x,vy=moveTarget.y-player.y,l=Math.hypot(vx,vy),skillRange={mage:7,archer:8,rogue:2.5,cleric:6,guardian:2.5,knight:2.5}[currentClass]||6;if(pendingSkill&&selected&&selected.alive&&dist(selected,player)<=skillRange){moveTarget=null;dx=0;dy=0;}else if(l<.18)moveTarget=null;else{dx=vx/l;dy=vy/l;}}
 if((dx||dy)&&player.hp>0){const l=Math.hypot(dx,dy);dx/=l;dy/=l;const nx=player.x+dx*speed*dt,ny=player.y+dy*speed*dt;if(!blocked(nx,player.y))player.x=nx;if(!blocked(player.x,ny))player.y=ny;resting=false;}
 if(!worldOnline)updateAI(dt,now);
 attackCooldown-=dt;
 if(autoHunt&&(!selected||!selected.alive)){selected=nearest();}if(autoHunt&&selected&&selected.alive){if(dist(selected,player)>1.8){moveTarget={x:selected.x,y:selected.y};}else if(attackCooldown<=0){attackCooldown=1.05;attack(false);}}else if(selected&&selected.alive&&dist(selected,player)<(pendingSkill?({mage:7,archer:8,rogue:2.5,cleric:6,guardian:2.5,knight:2.5}[currentClass]||6):1.55)&&attackCooldown<=0){attackCooldown=1.05;const useSkill=pendingSkill===true;pendingSkill=null;attack(useSkill);}
 if(player.hp<=0){moveTarget=null;keys={};}if(resting&&!worldOnline){player.hp=Math.min(player.maxHp,player.hp+dt*2);player.mp=Math.min(player.maxMp,player.mp+dt*2);}
 else if(!worldOnline&&now-lastRegen>5000){lastRegen=now;player.mp=Math.min(player.maxMp,player.mp+1);}
 if(dx||dy){facing=Math.round((Math.atan2(dx,-dy)+Math.PI*2)%(Math.PI*2)/(Math.PI/4))%8;}animClock+=dt;if(now-(window.adenLastSave||0)>1500){window.adenLastSave=now;saveGame();}window.dispatchEvent(new CustomEvent('aden-player-position',{detail:{x:player.x,y:player.y,name:player.name,classId:currentClass,facing,animState}}));
}
function loop(now){const dt=Math.min(.05,(now-lastFrame)/1000||0);lastFrame=now;update(dt,now);render();requestAnimationFrame(loop);}
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(document.activeElement&&['INPUT','TEXTAREA'].includes(document.activeElement.tagName))return;keys[k]=true;if(k===' '||k==='1'){attack();}if(k==='2'||k==='f')attack(true);if(k==='q')$('potion').click();if(k==='r')$('rest').click();});
window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
window.addEventListener('blur',()=>{keys={};});
canvas.addEventListener('click',e=>{const r=canvas.getBoundingClientRect(),sx=(e.clientX-r.left)*W/r.width,sy=(e.clientY-r.top)*H/r.height;let best=null,bestD=28;mobs.filter(m=>m.alive).forEach(m=>{const p=screen(m.x,m.y),d=Math.hypot(sx-p.x,sy-p.y);if(d<bestD){bestD=d;best=m;}});if(best){selected=best;moveTarget={x:best.x,y:best.y};notify('目標：'+best.name+'，正在接近');}else{const u=(sx-W/2)/32,v=(sy-H/2)/16,wx=player.x+(u+v)/2,wy=player.y+(v-u)/2;moveTarget={x:Math.max(-34,Math.min(34,wx)),y:Math.max(-34,Math.min(34,wy))};}});
$('attack').onclick=()=>attack();$('skill').onclick=()=>attack(true);
$('potion').onclick=()=>{if(!player.potions){notify('沒有治癒藥水了');return;}if(player.hp===player.maxHp){notify('生命值已滿');return;}if(worldOnline){window.dispatchEvent(new CustomEvent('aden-potion-request'));return;}player.potions--;let heal=Math.min(50,player.maxHp-player.hp);player.hp+=heal;notify('恢復 '+heal+' 點生命');updateUI();};
$('rest').onclick=()=>{resting=!resting;if(worldOnline)window.dispatchEvent(new CustomEvent('aden-rest-request',{detail:{resting}}));notify(resting?'休息中：恢復生命與魔力':'停止休息');};$('autoHunt').onclick=()=>{autoHunt=!autoHunt;$('autoHunt').textContent='◎ 自動狩獵：'+(autoHunt?'開':'關');if(autoHunt){selected=nearest();notify('自動狩獵已啟動');}else{moveTarget=null;notify('自動狩獵已停止');}};
$('reset').onclick=()=>{const c=classes[currentClass];player={name:player.name,classId:currentClass,x:0,y:0,hp:c.hp,maxHp:c.hp,mp:c.mp,maxMp:c.mp,level:1,xp:0,gold:0,potions:3,atk:c.atk,def:c.def};spawn();selected=null;moveTarget=null;$('log').innerHTML='';log('新的冒險開始了。');updateUI();if(worldOnline)window.dispatchEvent(new CustomEvent('aden-character-created',{detail:{name:player.name,classId:currentClass,hp:player.hp,maxHp:player.maxHp,mp:player.mp,maxMp:player.maxMp,atk:player.atk,def:player.def,level:player.level,xp:player.xp,gold:player.gold,potions:player.potions,x:player.x,y:player.y}}));};
function openCharacterCreator(){const modal=$('characterCreator');if(!modal)return;modal.classList.add('open');modal.setAttribute('aria-hidden','false');renderClassChoices();updatePreview();}
function renderClassChoices(){const wrap=$('classChoices');if(!wrap)return;wrap.innerHTML=Object.entries(classes).map(([id,c],i)=>'<button type="button" class="class-choice '+(id===currentClass?'active':'')+'" data-class="'+id+'"><span class="class-portrait" style="background-image:url(/assets/class_portraits_atlas.webp);background-position:'+([0,50,100][i%3])+'% '+(i<3?0:100)+'%"></span><b>'+c.name+'</b><small>'+c.tag+'</small></button>').join('');wrap.querySelectorAll('[data-class]').forEach(btn=>btn.addEventListener('click',()=>{currentClass=btn.dataset.class;renderClassChoices();updatePreview();}));}
function updatePreview(){const c=classes[currentClass],idx=Object.keys(classes).indexOf(currentClass);$('previewName').textContent=c.name;$('previewTag').textContent=c.tag;$('previewDesc').textContent=c.desc;$('previewAvatar').className='preview-avatar '+currentClass;$('previewAvatar').style.backgroundImage='url(/assets/class_portraits_atlas.webp)';$('previewAvatar').style.backgroundSize='300% 200%';$('previewAvatar').style.backgroundPosition=([0,50,100][idx%3])+'% '+(idx<3?0:100)+'%';$('previewAvatar').textContent='';const stage=$('heroPortraitStage');if(stage){stage.style.backgroundImage='url(/assets/class_portraits_atlas.webp)';stage.style.backgroundSize='300% 200%';stage.style.backgroundPosition=([0,50,100][idx%3])+'% '+(idx<3?0:100)+'%';stage.setAttribute('aria-label',c.name+'角色立繪');}$('previewStats').innerHTML='<div><span>生命</span><i><b style="width:'+Math.round(c.hp/140*100)+'%"></b></i><strong>'+c.hp+'</strong></div><div><span>魔力</span><i><b style="width:'+Math.round(c.mp/90*100)+'%"></b></i><strong>'+c.mp+'</strong></div><div><span>攻擊</span><i><b style="width:'+Math.round(c.atk/22*100)+'%"></b></i><strong>'+c.atk+'</strong></div><div><span>防禦</span><i><b style="width:'+Math.round(c.def/8*100)+'%"></b></i><strong>'+c.def+'</strong></div>';}
$('createCharacter').onclick=()=>{const c=classes[currentClass],name=($('characterName').value||'').trim().slice(0,12)||'冒險者';const continuing=player.name===name&&player.classId===currentClass;player.name=name;player.classId=currentClass;if(!continuing){player.hp=c.hp;player.maxHp=c.hp;player.mp=c.mp;player.maxMp=c.mp;player.level=1;player.xp=0;player.gold=0;player.potions=3;player.atk=c.atk;player.def=c.def;player.x=0;player.y=0;}$('charName').textContent=name;const skillNames={mage:'奧術飛彈',archer:'穿透箭',rogue:'背刺',cleric:'聖光術',guardian:'盾擊',knight:'烈焰斬'},weaponNames={mage:'奧術法杖',archer:'精靈長弓',rogue:'雙刃匕首',cleric:'聖光權杖',guardian:'守護巨盾',knight:'騎士長劍'};const skillCost=currentClass==='mage'?12:currentClass==='cleric'?10:8;$('skill').textContent='✦ '+skillNames[currentClass]+'（MP '+skillCost+'）';if($('weaponName'))$('weaponName').textContent=weaponNames[currentClass];$('avatarClass').textContent='';const avatarIndex=Object.keys(classes).indexOf(currentClass);$('avatarClass').style.backgroundImage='url(/assets/class_portraits_atlas.webp)';$('avatarClass').style.backgroundSize='300% 200%';$('avatarClass').style.backgroundPosition=([0,50,100][avatarIndex%3])+'% '+(avatarIndex<3?0:100)+'%';$('avatarClass').style.backgroundRepeat='no-repeat';window.dispatchEvent(new CustomEvent('aden-character-created',{detail:{name,classId:currentClass,hp:player.hp,maxHp:player.maxHp,mp:player.mp,maxMp:player.maxMp,atk:player.atk,def:player.def,level:player.level,xp:player.xp,gold:player.gold,potions:player.potions,x:player.x,y:player.y}}));$('characterCreator').classList.remove('open');$('characterCreator').setAttribute('aria-hidden','true');updateUI();notify('歡迎 '+name+'，'+c.name+'！');log('你以'+c.name+'身分踏入亞丁世界。');updateUI();};
window.addEventListener('aden-world-state',e=>{worldOnline=true;const d=e.detail||{};if(Array.isArray(d.mobs)){for(const m of d.mobs){const was=lastAliveMap.get(m.id);if(was===true&&m.alive===false){kills++;if(kills===5)notify('任務完成：初出茅廬！');}lastAliveMap.set(m.id,!!m.alive);}mobs=d.mobs;if(selected)selected=mobs.find(m=>m.id===selected.id)||null;}const me=(d.players||[]).find(p=>p.id===window.adenMyId);if(me&&Number.isFinite(me.hp)){const oldLevel=player.level;player.hp=me.hp;if(Number.isFinite(me.maxHp))player.maxHp=me.maxHp;if(Number.isFinite(me.maxMp))player.maxMp=me.maxMp;if(Number.isFinite(me.level))player.level=me.level;if(me.level>oldLevel){notify('升級！你現在是 '+me.level+' 級！');log('恭喜升級，能力已提升。');}if(Number.isFinite(me.atk))player.atk=me.atk;if(Number.isFinite(me.def))player.def=me.def;if(me.animState==='dead')animState='dead';else if(me.animState==='hurt')animState='hurt';else if(animState==='hurt'||animState==='dead'){animState='idle';player.x=me.x;player.y=me.y;moveTarget=null;}if(Number.isFinite(me.mp))player.mp=me.mp;if(Number.isFinite(me.gold))player.gold=me.gold;if(Number.isFinite(me.xp))player.xp=me.xp;if(Number.isFinite(me.potions))player.potions=me.potions;if(Number.isFinite(me.level))player.level=me.level;if(player.hp>0&&animState==='dead'){player.x=me.x;player.y=me.y;moveTarget=null;animState='idle';}updateUI();}});loadGame();if($('characterName'))$('characterName').value=player.name||'冒險者';openCharacterCreator();log('歡迎來到亞丁世界。WASD自由移動，點擊地面前往。');updateUI();requestAnimationFrame(loop);
})();