(()=>{
const canvas=document.getElementById('world'),ctx=canvas.getContext('2d'),$=id=>document.getElementById(id);
const W=canvas.width,H=canvas.height;
const classes={
 mage:{name:'魔法師',tag:'奧術支配者',hp:88,mp:100,atk:21,def:2,icon:'✦',desc:'掌握元素與奧術，擅長遠距離魔法。'},
 archer:{name:'弓箭手',tag:'森林遊俠',hp:108,mp:60,atk:18,def:4,icon:'➶',desc:'敏捷的遠程獵手，能在移動中精準射擊。'},
 rogue:{name:'盜賊',tag:'暗影行者',hp:102,mp:45,atk:23,def:3,icon:'☾',desc:'擅長潛行與迅捷雙刃攻擊。'},
 cleric:{name:'神職者',tag:'聖光使者',hp:118,mp:85,atk:15,def:5,icon:'☼',desc:'運用聖光治癒同伴，也能制裁邪惡。'},
 guardian:{name:'守衛者',tag:'鋼鐵壁壘',hp:155,mp:35,atk:16,def:10,icon:'⬟',desc:'重裝防禦專家，能承受大量傷害。'},
 knight:{name:'騎士',tag:'王國戰刃',hp:140,mp:40,atk:20,def:8,icon:'♜',desc:'精通近戰武技，攻守兼備的戰士。'}
};
let currentClass='mage';
let player={name:'冒險者',classId:'mage',x:0,y:0,hp:88,maxHp:88,mp:100,maxMp:100,level:1,xp:0,gold:0,potions:3,atk:21,def:2};
let mobs=[],keys={},selected=null,resting=false,lastRegen=0,lastFrame=0,attackCooldown=0,moveTarget=null,worldOnline=false,facing=2,animState='idle',animClock=0;
const WORLD={minX:-35,maxX:35,minY:-35,maxY:35};
const trees=[];
for(let y=-30;y<=30;y+=5)for(let x=-30;x<=30;x+=5)if(Math.sin(x*12.3+y*7.1)>.15 && !(Math.abs(x)<7&&Math.abs(y)<7))trees.push({x:x+Math.sin(y)*1.4,y:y+Math.cos(x)*1.4,r:.48});
const types=[
{name:'綠色史萊姆',kind:'slime',hp:38,atk:5,xp:18,gold:5,speed:1.05,aggro:5.5,range:1.05,color:'#8bb94b'},
{name:'森林哥布林',kind:'goblin',hp:55,atk:8,xp:30,gold:9,speed:1.45,aggro:7,range:1.15,color:'#9c9857'},
{name:'灰牙野狼',kind:'wolf',hp:46,atk:7,xp:25,gold:7,speed:2.15,aggro:8,range:1.2,color:'#a4a8a8'}
];
const rand=(a,b)=>a+Math.random()*(b-a),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function spawn(){mobs=[];for(let i=0;i<24;i++){const t=types[i%types.length],x=rand(-19,19),y=rand(-17,17);mobs.push({...t,id:i,x,y,homeX:x,homeY:y,hp:t.hp,maxHp:t.hp,alive:true,state:'wander',dir:rand(0,6.28),think:rand(.5,3),attackWait:rand(.3,1.2),respawn:0,flash:0});}}
spawn();
function screen(x,y){return {x:W/2+(x-player.x-y+player.y)*32,y:H/2+(x-player.x+y-player.y)*16};}
function poly(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
function drawGround(){
 ctx.fillStyle='#17231a';ctx.fillRect(0,0,W,H);
 const cx=Math.floor(player.x),cy=Math.floor(player.y);
 for(let y=cy-19;y<=cy+19;y++)for(let x=cx-23;x<=cx+23;x++){
  const p=screen(x,y),seed=Math.abs((x*17+y*31+400)%17),colors=['#496d40','#527846','#45683d','#5a7e4b','#4b7043'];
  poly([{x:p.x,y:p.y},{x:p.x+32,y:p.y+16},{x:p.x,y:p.y+32},{x:p.x-32,y:p.y+16}],colors[seed%5],'#2d4a32');
  if(seed%6===0){ctx.fillStyle='#91a35a';ctx.fillRect(p.x+5,p.y+10,2,2);ctx.fillRect(p.x-10,p.y+14,2,2);}
 }
 // shallow stream and ancient path
 const pond=screen(10,-8);ctx.fillStyle='#426f70';ctx.beginPath();ctx.ellipse(pond.x,pond.y,94,35,-.25,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#789c91';ctx.lineWidth=2;ctx.stroke();
 for(let i=-12;i<13;i++){const p=screen(i*.8,5+Math.sin(i*.4)*.5);ctx.fillStyle='#887b5a';ctx.fillRect(p.x-3,p.y-2,6,4);}
}
function drawTree(t){const p=screen(t.x,t.y);if(p.x<-70||p.x>W+70||p.y<-90||p.y>H+90)return;
 ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(p.x,p.y+5,22,8,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#493322';ctx.fillRect(p.x-5,p.y-28,10,34);
 const layers=[['#203e2a',0,-51,23],['#2d5633',-12,-58,17],['#3b6a3b',11,-62,16],['#557d43',0,-72,12]];
 layers.forEach(([c,dx,dy,r])=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(p.x+dx,p.y+dy,r,0,Math.PI*2);ctx.fill();});
}
function pixelMob(m){
 const p=screen(m.x,m.y),s=m.kind==='wolf'?1.05:m.kind==='goblin'?1:.9;
 ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));ctx.scale(s,s);
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(-13,4,26,5);
 if(m.kind==='slime'){
  ctx.fillStyle='#355b35';ctx.fillRect(-13,-5,26,11);ctx.fillStyle='#72a944';ctx.fillRect(-12,-10,24,13);ctx.fillStyle='#9bce61';ctx.fillRect(-7,-14,14,5);ctx.fillStyle='#e7edc1';ctx.fillRect(-7,-7,4,4);ctx.fillRect(4,-7,4,4);ctx.fillStyle='#27351f';ctx.fillRect(-6,-6,2,3);ctx.fillRect(5,-6,2,3);
 }else if(m.kind==='goblin'){
  ctx.fillStyle='#55412b';ctx.fillRect(-8,-15,16,18);ctx.fillStyle='#8d9b50';ctx.fillRect(-9,-25,18,13);ctx.fillRect(-13,-21,5,8);ctx.fillRect(8,-21,5,8);ctx.fillStyle='#d1b86b';ctx.fillRect(-8,-29,16,5);ctx.fillStyle='#eee0a0';ctx.fillRect(-6,-20,3,3);ctx.fillRect(4,-20,3,3);ctx.fillStyle='#30281e';ctx.fillRect(-7,2,5,6);ctx.fillRect(3,2,5,6);ctx.fillStyle='#8c8a7c';ctx.fillRect(10,-9,4,14);ctx.fillStyle='#c7c3a7';ctx.fillRect(9,-13,6,5);
 }else{
  ctx.fillStyle='#565d60';ctx.fillRect(-13,-13,25,13);ctx.fillRect(-9,-19,15,8);ctx.fillRect(6,-18,10,7);ctx.fillRect(12,-16,7,5);ctx.fillStyle='#c0c3bd';ctx.fillRect(-10,-22,8,4);ctx.fillStyle='#d8b75d';ctx.fillRect(12,-16,3,3);ctx.fillStyle='#353b3d';ctx.fillRect(-10,0,5,8);ctx.fillRect(5,0,5,8);ctx.fillStyle='#d6d5c8';ctx.fillRect(15,-11,4,4);
 }
 if(m.flash>0){ctx.globalAlpha=.5;ctx.fillStyle='#fff';ctx.fillRect(-15,-30,34,38);}
 ctx.restore();
 if(m.state==='chase'||m.state==='attack'){ctx.fillStyle='#e9b45e';ctx.fillRect(p.x-2,p.y-43,4,4);}
 if(m.hp<m.maxHp){ctx.fillStyle='#17130f';ctx.fillRect(p.x-18,p.y-34,36,5);ctx.fillStyle='#c34c42';ctx.fillRect(p.x-17,p.y-33,34*m.hp/m.maxHp,3);}
 if(selected===m){ctx.strokeStyle='#ffe18a';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y+3,20,8,0,0,Math.PI*2);ctx.stroke();}
 ctx.fillStyle='#f2e5c5';ctx.font='10px sans-serif';ctx.textAlign='center';ctx.fillText(m.name,p.x,p.y-38);
}
function pixelPlayer(){
 const p=screen(player.x,player.y),c=classes[currentClass];ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));
 const moving=!!(keys.w||keys.a||keys.s||keys.d||keys.arrowup||keys.arrowdown||keys.arrowleft||keys.arrowright||moveTarget);
 if(animState==='idle'||animState==='walk')animState=moving?'walk':'idle';
 const frame=Math.floor(animClock*(animState==='walk'?9:animState==='attack'?12:6))%4,swing=Math.sin(frame*Math.PI/2),lean=animState==='attack'?2:animState==='hurt'?-2:0;
 const dirs=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]],dv=dirs[facing]||dirs[2];ctx.rotate(facing*Math.PI/4);ctx.translate(0,lean);
 ctx.fillStyle='rgba(0,0,0,.4)';ctx.fillRect(-12,4,24,5);
 ctx.fillStyle=currentClass==='mage'?'#292b59':currentClass==='elf'?'#234b32':currentClass==='darkelf'?'#211d32':currentClass==='royal'?'#49301f':'#45566a';
 ctx.fillRect(-10,-24,20,25);ctx.fillRect(-13,-20,5,14);ctx.fillRect(8,-20,5,14);
 ctx.fillStyle=c.main;ctx.fillRect(-8,-23,16,16);ctx.fillStyle=c.trim;ctx.fillRect(-2,-22,4,15);
 const legSwing=animState==='walk'?swing*3:0;ctx.fillStyle='#302b28';ctx.fillRect(-8+legSwing,0,6,9);ctx.fillRect(3-legSwing,0,6,9);
 ctx.fillStyle='#d9a77e';ctx.fillRect(-6,-36,12,12);
 ctx.fillStyle=currentClass==='knight'?'#c4cbd2':currentClass==='mage'?'#d7c4a2':currentClass==='elf'?'#8d684a':currentClass==='darkelf'?'#322a40':'#b98942';ctx.fillRect(-7,-39,14,6);
 if(currentClass==='knight'){ctx.fillStyle=c.trim;ctx.fillRect(-8,-42,16,4);ctx.fillRect(-2,-47,4,6);}
 if(currentClass==='elf'||currentClass==='darkelf'){ctx.fillStyle=c.trim;ctx.fillRect(-13,-38,6,3);ctx.fillRect(7,-38,6,3);}
 ctx.fillStyle='#c5c9c8';ctx.save();ctx.translate(animState==='attack'?frame*2:0,0);ctx.fillRect(11,-24,3,24);ctx.fillStyle=c.trim;ctx.fillRect(9,-28,7,5);ctx.restore();
 if(currentClass==='mage'){ctx.fillStyle='#7ed7ff';ctx.fillRect(10,-41,6,6);}
 if(animState==='hurt'){ctx.globalAlpha=.65;ctx.fillStyle='#ff5544';ctx.fillRect(-14,-45,28,50);}if(animState==='dead'){ctx.rotate(Math.PI/2);ctx.globalAlpha=.75;ctx.fillStyle='#222';ctx.fillRect(-12,-6,24,12);}ctx.restore();ctx.textAlign='center';ctx.font='bold 11px sans-serif';ctx.fillStyle='#f7e3ad';ctx.strokeStyle='#21190f';ctx.lineWidth=3;ctx.strokeText(player.name,p.x,p.y-53);ctx.fillText(player.name,p.x,p.y-53);
}
function render(){
 drawGround();
 [...trees].sort((a,b)=>(a.x+a.y)-(b.x+b.y)).forEach(drawTree);
 [...mobs].filter(m=>m.alive).sort((a,b)=>(a.x+a.y)-(b.x+b.y)).forEach(pixelMob);
 pixelPlayer();
 $('coords').textContent='座標：'+player.x.toFixed(1)+', '+player.y.toFixed(1);
}
function log(msg){let d=document.createElement('div');d.textContent=msg;$('log').prepend(d);while($('log').children.length>35)$('log').lastChild.remove();}
let noticeTimer;function notify(msg){$('notice').textContent=msg;$('notice').classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').classList.remove('show'),2200);}
function updateUI(){
 $('level').textContent=player.level;$('hpbar').style.width=100*player.hp/player.maxHp+'%';$('hptext').textContent=player.hp+' / '+player.maxHp;$('mpbar').style.width=100*player.mp/player.maxMp+'%';$('mptext').textContent=player.mp+' / '+player.maxMp;$('xpbar').style.width=100*player.xp/(player.level*100)+'%';$('xptext').textContent=player.xp+' / '+player.level*100;$('atk').textContent=player.atk;$('def').textContent=player.def;$('gold').textContent=player.gold;$('potions').textContent=player.potions;$('invpot').textContent=player.potions;$('invgold').textContent=player.gold;
 $('moblist').innerHTML=mobs.filter(m=>m.alive).sort((a,b)=>dist(a,player)-dist(b,player)).slice(0,7).map(m=>'<div class="mob"><span>'+m.name+' · '+m.state+'</span><b>'+m.hp+'/'+m.maxHp+'</b></div>').join('')||'<div class="mob">附近暫無怪物</div>';
}
function gainXP(n){player.xp+=n;while(player.xp>=player.level*100){player.xp-=player.level*100;player.level++;player.maxHp+=18;player.maxMp+=5;player.hp=player.maxHp;player.mp=player.maxMp;player.atk+=3;player.def++;notify('升級！你現在是 '+player.level+' 級！');log('恭喜升到 '+player.level+' 級，能力提升！');}}
function nearest(){return mobs.filter(m=>m.alive).sort((a,b)=>dist(a,player)-dist(b,player))[0];}
function hitPlayer(m){animState='hurt';setTimeout(()=>{if(animState==='hurt')animState='idle';},260);const damage=Math.max(1,m.atk-player.def);player.hp=Math.max(0,player.hp-damage);log(m.name+'攻擊你，造成 '+damage+' 點傷害。');if(player.hp===0){animState='dead';player.hp=player.maxHp;player.x=0;player.y=0;player.gold=Math.floor(player.gold*.9);notify('你被擊倒，已返回村莊。');log('角色在村莊復活。');}}
function attack(skill=false){
 let m=selected&&selected.alive?selected:nearest();if(!m){notify('附近沒有可攻擊的怪物');return;}
 if(dist(m,player)> (skill?5:1.65)){notify('距離太遠，請靠近怪物');return;}
 if(worldOnline){animState='attack';setTimeout(()=>{if(animState==='attack')animState='idle';},360);window.dispatchEvent(new CustomEvent('aden-attack-request',{detail:{targetId:m.id,skill}}));return;}
 if(skill){if(player.mp<8){notify('魔力不足');return;}player.mp-=8;}
 const damage=player.atk+(skill?Math.floor(player.atk*.9):Math.floor(Math.random()*5));m.hp-=damage;m.flash=.15;
 log((skill?'強力攻擊':'攻擊')+m.name+'，造成 '+damage+' 點傷害。');
 if(m.hp<=0){m.alive=false;m.state='dead';player.gold+=m.gold+Math.floor(Math.random()*5);gainXP(m.xp);log('擊敗 '+m.name+'！獲得 '+m.xp+' 經驗與金幣。');selected=null;m.respawn=Date.now()+9000;notify('擊敗 '+m.name+'！');}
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
 if(moveTarget){const vx=moveTarget.x-player.x,vy=moveTarget.y-player.y,l=Math.hypot(vx,vy);if(l<.18)moveTarget=null;else{dx=vx/l;dy=vy/l;}}
 if(dx||dy){const l=Math.hypot(dx,dy);dx/=l;dy/=l;const nx=player.x+dx*speed*dt,ny=player.y+dy*speed*dt;if(!blocked(nx,player.y))player.x=nx;if(!blocked(player.x,ny))player.y=ny;resting=false;}
 if(!worldOnline)updateAI(dt,now);
 attackCooldown-=dt;
 if(selected&&selected.alive&&dist(selected,player)<1.55&&attackCooldown<=0){attackCooldown=1.05;attack(false);}
 if(resting){player.hp=Math.min(player.maxHp,player.hp+dt*2);player.mp=Math.min(player.maxMp,player.mp+dt*2);}
 else if(now-lastRegen>5000){lastRegen=now;player.mp=Math.min(player.maxMp,player.mp+1);}
 if(dx||dy){facing=Math.round((Math.atan2(dx,-dy)+Math.PI*2)%(Math.PI*2)/(Math.PI/4))%8;}animClock+=dt;window.dispatchEvent(new CustomEvent('aden-player-position',{detail:{x:player.x,y:player.y,name:player.name,classId:currentClass,facing,animState}}));
}
function loop(now){const dt=Math.min(.05,(now-lastFrame)/1000||0);lastFrame=now;update(dt,now);render();requestAnimationFrame(loop);}
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(document.activeElement&&['INPUT','TEXTAREA'].includes(document.activeElement.tagName))return;keys[k]=true;if(k===' '){attack();}});
window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
window.addEventListener('blur',()=>{keys={};});
canvas.addEventListener('click',e=>{const r=canvas.getBoundingClientRect(),sx=(e.clientX-r.left)*W/r.width,sy=(e.clientY-r.top)*H/r.height;let best=null,bestD=28;mobs.filter(m=>m.alive).forEach(m=>{const p=screen(m.x,m.y),d=Math.hypot(sx-p.x,sy-p.y);if(d<bestD){bestD=d;best=m;}});if(best){selected=best;moveTarget={x:best.x,y:best.y};notify('目標：'+best.name+'，正在接近');}else{const u=(sx-W/2)/32,v=(sy-H/2)/16,wx=player.x+(u+v)/2,wy=player.y+(v-u)/2;moveTarget={x:Math.max(-34,Math.min(34,wx)),y:Math.max(-34,Math.min(34,wy))};}});
$('attack').onclick=()=>attack();$('skill').onclick=()=>attack(true);
$('potion').onclick=()=>{if(!player.potions){notify('沒有治癒藥水了');return;}if(player.hp===player.maxHp){notify('生命值已滿');return;}player.potions--;let heal=Math.min(50,player.maxHp-player.hp);player.hp+=heal;notify('恢復 '+heal+' 點生命');updateUI();};
$('rest').onclick=()=>{resting=true;notify('休息中：恢復生命與魔力');};
$('reset').onclick=()=>{const c=classes[currentClass];player={name:player.name,classId:currentClass,x:0,y:0,hp:c.hp,maxHp:c.hp,mp:c.mp,maxMp:c.mp,level:1,xp:0,gold:0,potions:3,atk:c.atk,def:c.def};spawn();selected=null;moveTarget=null;$('log').innerHTML='';log('新的冒險開始了。');updateUI();};
function openCharacterCreator(){const modal=$('characterCreator');if(!modal)return;modal.classList.add('open');modal.setAttribute('aria-hidden','false');renderClassChoices();updatePreview();}
function renderClassChoices(){const wrap=$('classChoices');if(!wrap)return;wrap.innerHTML=Object.entries(classes).map(([id,c])=>'<button type="button" class="class-choice '+(id===currentClass?'active':'')+'" data-class="'+id+'"><span class="class-emblem">'+c.icon+'</span><b>'+c.name+'</b><small>'+c.tag+'</small></button>').join('');wrap.querySelectorAll('[data-class]').forEach(btn=>btn.addEventListener('click',()=>{currentClass=btn.dataset.class;renderClassChoices();updatePreview();}));}
function updatePreview(){const c=classes[currentClass];$('previewName').textContent=c.name;$('previewTag').textContent=c.tag;$('previewDesc').textContent=c.desc;$('previewAvatar').className='preview-avatar '+currentClass;$('previewAvatar').textContent=c.icon;$('previewStats').innerHTML='<div><span>生命</span><i><b style="width:'+Math.round(c.hp/140*100)+'%"></b></i><strong>'+c.hp+'</strong></div><div><span>魔力</span><i><b style="width:'+Math.round(c.mp/90*100)+'%"></b></i><strong>'+c.mp+'</strong></div><div><span>攻擊</span><i><b style="width:'+Math.round(c.atk/22*100)+'%"></b></i><strong>'+c.atk+'</strong></div><div><span>防禦</span><i><b style="width:'+Math.round(c.def/8*100)+'%"></b></i><strong>'+c.def+'</strong></div>';}
$('createCharacter').onclick=()=>{const c=classes[currentClass],name=($('characterName').value||'').trim().slice(0,12)||'冒險者';player.name=name;player.classId=currentClass;player.hp=c.hp;player.maxHp=c.hp;player.mp=c.mp;player.maxMp=c.mp;player.atk=c.atk;player.def=c.def;player.x=0;player.y=0;$('charName').textContent=name;$('avatarClass').textContent=c.icon;window.dispatchEvent(new CustomEvent('aden-character-created',{detail:{name,classId:currentClass,hp:player.hp,maxHp:player.maxHp,atk:player.atk,def:player.def}}));$('characterCreator').classList.remove('open');$('characterCreator').setAttribute('aria-hidden','true');notify('歡迎 '+name+'，'+c.name+'！');log('你以'+c.name+'身分踏入亞丁世界。');updateUI();};
window.addEventListener('aden-world-state',e=>{worldOnline=true;const d=e.detail||{};if(Array.isArray(d.mobs)){mobs=d.mobs;if(selected)selected=mobs.find(m=>m.id===selected.id)||null;}const me=(d.players||[]).find(p=>p.id===window.adenMyId);if(me&&Number.isFinite(me.hp)){player.hp=me.hp;if(Number.isFinite(me.mp))player.mp=me.mp;if(Number.isFinite(me.gold))player.gold=me.gold;if(Number.isFinite(me.xp))player.xp=me.xp;updateUI();}});openCharacterCreator();log('歡迎來到亞丁世界。WASD自由移動，點擊地面前往。');updateUI();requestAnimationFrame(loop);
})();