(()=>{
const canvas=document.getElementById('world'),ctx=canvas.getContext('2d');
const W=canvas.width,H=canvas.height, tileW=64,tileH=32, originX=480,originY=105;
const $=id=>document.getElementById(id);
const classes = {
 knight:{name:'騎士',tag:'前線守護者',hp:140,mp:25,atk:15,def:8,main:'#b8c5d0',dark:'#45566a',trim:'#d9b96e',weapon:'sword',icon:'♜',desc:'高防禦與穩定近戰，適合正面迎戰。'},
 mage:{name:'法師',tag:'元素術士',hp:85,mp:90,atk:19,def:2,main:'#6256a5',dark:'#24264c',trim:'#83c8f0',weapon:'staff',icon:'✦',desc:'魔力充沛，擅長遠距離元素攻擊。'},
 elf:{name:'妖精',tag:'森林遊俠',hp:105,mp:65,atk:16,def:4,main:'#4c9668',dark:'#234b3c',trim:'#d4d98b',weapon:'bow',icon:'❧',desc:'敏捷靈巧，擅長弓術與快速移動。'},
 darkelf:{name:'黑暗妖精',tag:'暗影刺客',hp:100,mp:45,atk:22,def:3,main:'#58456f',dark:'#211d32',trim:'#bd82d9',weapon:'dagger',icon:'☾',desc:'爆發力極高，專精迅捷致命的攻擊。'},
 royal:{name:'王族',tag:'王權領袖',hp:115,mp:55,atk:14,def:5,main:'#a87835',dark:'#49301f',trim:'#f0d17a',weapon:'sword',icon:'♛',desc:'攻守均衡，適合帶領隊伍冒險。'}
};
let currentClass='knight';
let player={name:'見習騎士',classId:'knight',x:0,y:0,hp:140,maxHp:140,mp:25,maxMp:25,level:1,xp:0,gold:0,potions:3,atk:15,def:8};
let mobs=[],keys={},selected=null,resting=false,lastRegen=0;
const types=[{name:'綠色史萊姆',icon:'🟢',hp:32,atk:4,xp:18,gold:5,color:'#7da94d'},{name:'森林 goblin',icon:'👺',hp:48,atk:7,xp:28,gold:9,color:'#9c8b56'},{name:'野狼',icon:'🐺',hp:40,atk:6,xp:24,gold:7,color:'#9b9b9b'}];
function spawn(){mobs=[];for(let i=0;i<10;i++){let t=types[i%types.length];mobs.push({...t,id:i,x:Math.floor(Math.random()*13)-6,y:Math.floor(Math.random()*11)-5,hp:t.hp,maxHp:t.hp,alive:true,respawn:0});}}
spawn();
function iso(x,y){return {x:originX+(x-y)*tileW/2,y:originY+(x+y)*tileH/2};}
function poly(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
function tile(x,y){let p=iso(x,y);let seed=(x*17+y*31+400)%13;let c=['#496d40','#527846','#45683d','#5a7e4b'][Math.abs(seed)%4];poly([{x:p.x,y:p.y},{x:p.x+32,y:p.y+16},{x:p.x,y:p.y+32},{x:p.x-32,y:p.y+16}],c,'#263f2b');if(seed%5===0){ctx.fillStyle='#85934c';ctx.fillRect(p.x+5,p.y+10,2,2);ctx.fillRect(p.x-10,p.y+14,2,2);}}
function tree(x,y){let p=iso(x,y);ctx.fillStyle='#493322';ctx.fillRect(p.x-4,p.y-29,8,35);ctx.fillStyle='#25452e';ctx.beginPath();ctx.arc(p.x,p.y-40,18,0,Math.PI*2);ctx.fill();ctx.fillStyle='#37663a';ctx.beginPath();ctx.arc(p.x-9,p.y-48,12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#587b43';ctx.beginPath();ctx.arc(p.x+9,p.y-47,10,0,Math.PI*2);ctx.fill();}
function drawMob(m){let p=iso(m.x,m.y);ctx.font='25px sans-serif';ctx.textAlign='center';ctx.fillText(m.icon,p.x,p.y-2);ctx.fillStyle='#17130f';ctx.fillRect(p.x-19,p.y-31,38,5);ctx.fillStyle='#bd4e43';ctx.fillRect(p.x-18,p.y-30,36*m.hp/m.maxHp,3);ctx.fillStyle='#eee';ctx.font='10px sans-serif';ctx.fillText(m.name,p.x,p.y-36);if(selected===m) {ctx.strokeStyle='#ffe18a';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y+1,22,9,0,0,Math.PI*2);ctx.stroke();}}
function drawPlayer(){
 const p=iso(player.x,player.y), c=classes[currentClass];
 ctx.save();ctx.translate(p.x,p.y);
 ctx.fillStyle='rgba(8,12,10,.55)';ctx.beginPath();ctx.ellipse(0,8,18,7,0,0,Math.PI*2);ctx.fill();
 // flowing class cape / robe
 ctx.fillStyle=c.dark;ctx.strokeStyle='#17191b';ctx.lineWidth=1.4;
 ctx.beginPath();ctx.moveTo(-8,-29);ctx.lineTo(9,-29);ctx.lineTo(15,-5);ctx.lineTo(8,1);ctx.lineTo(-12,-2);ctx.lineTo(-15,-7);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle=c.main;ctx.beginPath();ctx.moveTo(-8,-29);ctx.lineTo(8,-29);ctx.lineTo(11,-12);ctx.lineTo(0,-7);ctx.lineTo(-11,-13);ctx.closePath();ctx.fill();ctx.stroke();
 // legs and boots
 ctx.fillStyle='#302b28';ctx.fillRect(-8,-9,6,12);ctx.fillRect(3,-9,6,12);
 ctx.fillStyle=c.trim;ctx.fillRect(-9,1,8,3);ctx.fillRect(2,1,8,3);
 // arms, shoulder plates
 ctx.fillStyle=c.dark;ctx.fillRect(-14,-28,6,17);ctx.fillRect(8,-28,6,17);
 ctx.fillStyle=c.trim;ctx.beginPath();ctx.arc(-10,-27,4,0,Math.PI*2);ctx.arc(10,-27,4,0,Math.PI*2);ctx.fill();
 // torso armor with metallic highlight
 const metal=ctx.createLinearGradient(-10,-30,10,-10);metal.addColorStop(0,c.main);metal.addColorStop(.45,'#f0e5c9');metal.addColorStop(1,c.dark);
 ctx.fillStyle=metal;ctx.strokeStyle='#292a2b';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-8,-30);ctx.lineTo(8,-30);ctx.lineTo(10,-15);ctx.lineTo(0,-10);ctx.lineTo(-10,-15);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.strokeStyle=c.trim;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-28);ctx.lineTo(0,-13);ctx.stroke();
 // head and hair / helm
 ctx.fillStyle='#d9a77e';ctx.beginPath();ctx.arc(0,-36,7,0,Math.PI*2);ctx.fill();
 ctx.fillStyle=currentClass==='knight'?'#c4cbd2':currentClass==='mage'?'#d7c4a2':currentClass==='elf'?'#8d684a':currentClass==='darkelf'?'#322a40':'#b98942';
 ctx.beginPath();ctx.arc(0,-39,7.5,Math.PI,Math.PI*2);ctx.lineTo(7,-35);ctx.lineTo(-7,-35);ctx.closePath();ctx.fill();
 if(currentClass==='knight'){ctx.fillStyle=c.trim;ctx.beginPath();ctx.moveTo(-8,-39);ctx.lineTo(0,-47);ctx.lineTo(8,-39);ctx.lineTo(6,-34);ctx.lineTo(-6,-34);ctx.closePath();ctx.fill();ctx.strokeStyle='#38424d';ctx.stroke();}
 if(currentClass==='elf'||currentClass==='darkelf'){ctx.fillStyle=c.trim;ctx.beginPath();ctx.moveTo(-5,-38);ctx.lineTo(-14,-43);ctx.lineTo(-8,-32);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(5,-38);ctx.lineTo(14,-43);ctx.lineTo(8,-32);ctx.closePath();ctx.fill();}
 // weapon silhouette
 ctx.strokeStyle='#252326';ctx.lineWidth=3;ctx.lineCap='round';
 if(c.weapon==='sword'||c.weapon==='dagger'){ctx.beginPath();ctx.moveTo(12,-13);ctx.lineTo(19,-38);ctx.stroke();ctx.strokeStyle='#e8e2d1';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(19,-38);ctx.lineTo(22,-48);ctx.stroke();ctx.strokeStyle=c.trim;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(10,-15);ctx.lineTo(16,-13);ctx.stroke();}
 if(c.weapon==='staff'){ctx.strokeStyle='#72502f';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(15,-7);ctx.lineTo(17,-49);ctx.stroke();ctx.fillStyle='#7ed7ff';ctx.shadowColor='#66bfff';ctx.shadowBlur=9;ctx.beginPath();ctx.arc(17,-51,4,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}
 if(c.weapon==='bow'){ctx.strokeStyle=c.trim;ctx.lineWidth=2;ctx.beginPath();ctx.arc(16,-27,11,-Math.PI/2,Math.PI/2);ctx.stroke();ctx.strokeStyle='#eee2bd';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(16,-38);ctx.lineTo(16,-16);ctx.stroke();}
 ctx.restore();
 ctx.textAlign='center';ctx.font='bold 11px sans-serif';ctx.fillStyle='#f7e3ad';ctx.strokeStyle='#21190f';ctx.lineWidth=3;ctx.strokeText(player.name||'冒險者',p.x,p.y-57);ctx.fillText(player.name||'冒險者',p.x,p.y-57);
}
function render(){ctx.clearRect(0,0,W,H);ctx.fillStyle='#17251b';ctx.fillRect(0,0,W,H);
for(let y=-10;y<=10;y++)for(let x=-11;x<=11;x++)tile(x,y);
for(let i=0;i<9;i++){tree(-9+i*2,-7+(i%3));}
ctx.fillStyle='#697d81';let pond=iso(6,-7);ctx.beginPath();ctx.ellipse(pond.x,pond.y,75,27,-.2,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#91a9a0';ctx.stroke();
[...mobs].sort((a,b)=>(a.x+a.y)-(b.x+b.y)).forEach(m=>{if(m.alive)drawMob(m)});
drawPlayer();
$('coords').textContent='座標：'+(player.x+12)+', '+(player.y+8);
}
function log(msg){let d=document.createElement('div');d.textContent=msg;$('log').prepend(d);while($('log').children.length>35)$('log').lastChild.remove();}
let noticeTimer;function notify(msg){$('notice').textContent=msg;$('notice').classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').classList.remove('show'),2200);}
function updateUI(){ $('level').textContent=player.level;$('hpbar').style.width=100*player.hp/player.maxHp+'%';$('hptext').textContent=player.hp+' / '+player.maxHp;$('mpbar').style.width=100*player.mp/player.maxMp+'%';$('mptext').textContent=player.mp+' / '+player.maxMp;$('xpbar').style.width=100*player.xp/(player.level*100)+'%';$('xptext').textContent=player.xp+' / '+player.level*100;$('atk').textContent=player.atk;$('def').textContent=player.def;$('gold').textContent=player.gold;$('potions').textContent=player.potions;$('invpot').textContent=player.potions;$('invgold').textContent=player.gold;
$('moblist').innerHTML=mobs.filter(m=>m.alive).slice(0,7).map(m=>'<div class="mob"><span>'+m.icon+' '+m.name+'</span><b>'+m.hp+'/'+m.maxHp+'</b></div>').join('')||'<div class="mob">附近暫無怪物</div>';
}
function gainXP(n){player.xp+=n;while(player.xp>=player.level*100){player.xp-=player.level*100;player.level++;player.maxHp+=18;player.maxMp+=5;player.hp=player.maxHp;player.mp=player.maxMp;player.atk+=3;player.def++;notify('升級！你現在是 '+player.level+' 級！');log('恭喜升到 '+player.level+' 級，能力提升！');}}
function nearest(){return mobs.filter(m=>m.alive).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0]}
function attack(skill=false){let m=selected&&selected.alive?selected:nearest();if(!m){notify('附近沒有可攻擊的怪物');return}if(Math.hypot(m.x-player.x,m.y-player.y)>4){notify('距離太遠，請靠近怪物');return}
if(skill){if(player.mp<8){notify('魔力不足');return}player.mp-=8;}
let dmg=player.atk+(skill?Math.floor(player.atk*.9):Math.floor(Math.random()*5));m.hp-=dmg;log((skill?'強力斬擊':'攻擊')+m.name+'，造成 '+dmg+' 點傷害。');
if(m.hp<=0){m.alive=false;let bonus=Math.floor(Math.random()*5)+m.gold;player.gold+=bonus;gainXP(m.xp);log('擊敗 '+m.name+'！獲得 '+m.xp+' 經驗、'+bonus+' 金幣。');selected=null;m.respawn=Date.now()+7000;setTimeout(()=>{m.hp=m.maxHp;m.alive=true;updateUI();render();log(m.name+' 又出現了。')},7000);notify('擊敗 '+m.name+'！獲得 '+bonus+' 金幣');}
else {let ret=Math.max(1,m.atk-player.def);player.hp=Math.max(0,player.hp-ret);log(m.name+' 反擊，造成 '+ret+' 點傷害。');if(player.hp===0){player.hp=player.maxHp;player.x=0;player.y=0;player.gold=Math.floor(player.gold*.9);notify('你被擊倒了，已返回村莊並損失少量金幣。');log('角色在村莊復活。');}}
updateUI();render();}
function move(dx,dy){let nx=Math.max(-10,Math.min(10,player.x+dx)),ny=Math.max(-9,Math.min(9,player.y+dy));player.x=nx;player.y=ny;resting=false;let m=nearest();if(m&&Math.hypot(m.x-player.x,m.y-player.y)<=1.5){selected=m;}render();}
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(keys[k])return;keys[k]=true;if(k==='w'||k==='arrowup')move(0,-1);if(k==='s'||k==='arrowdown')move(0,1);if(k==='a'||k==='arrowleft')move(-1,0);if(k==='d'||k==='arrowright')move(1,0);if(k===' ' )attack();});window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
canvas.addEventListener('click',e=>{let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;let best=null,dist=35;mobs.filter(m=>m.alive).forEach(m=>{let p=iso(m.x,m.y),d=Math.hypot(x-p.x,y-(p.y-10));if(d<dist){dist=d;best=m}});if(best){selected=best;render();attack();}});
$('attack').onclick=()=>attack();$('skill').onclick=()=>attack(true);$('potion').onclick=()=>{if(!player.potions){notify('沒有治癒藥水了');return}if(player.hp===player.maxHp){notify('生命值已滿');return}player.potions--;let heal=Math.min(50,player.maxHp-player.hp);player.hp+=heal;notify('恢復 '+heal+' 點生命');log('使用治癒藥水，恢復 '+heal+' 點生命。');updateUI();};
$('rest').onclick=()=>{resting=true;player.hp=Math.min(player.maxHp,player.hp+15);player.mp=Math.min(player.maxMp,player.mp+10);notify('休息中：恢復生命與魔力');updateUI();};
$('reset').onclick=()=>{const c=classes[currentClass];player={name:player.name,classId:currentClass,x:0,y:0,hp:c.hp,maxHp:c.hp,mp:c.mp,maxMp:c.mp,level:1,xp:0,gold:0,potions:3,atk:c.atk,def:c.def};spawn();selected=null;$('log').innerHTML='';log('新的冒險開始了。');updateUI();render();};
setInterval(()=>{if(resting){player.hp=Math.min(player.maxHp,player.hp+2);player.mp=Math.min(player.maxMp,player.mp+2);updateUI();}else if(Date.now()-lastRegen>5000){lastRegen=Date.now();player.mp=Math.min(player.maxMp,player.mp+1);updateUI();}},1800);
function openCharacterCreator(){
 const modal=$('characterCreator');if(!modal)return;
 modal.classList.add('open');modal.setAttribute('aria-hidden','false');
 renderClassChoices();updatePreview();
}
function renderClassChoices(){
 const wrap=$('classChoices');if(!wrap)return;
 wrap.innerHTML=Object.entries(classes).map(([id,c])=>'<button type="button" class="class-choice '+(id===currentClass?'active':'')+'" data-class="'+id+'"><span class="class-emblem">'+c.icon+'</span><b>'+c.name+'</b><small>'+c.tag+'</small></button>').join('');
 wrap.querySelectorAll('[data-class]').forEach(btn=>btn.addEventListener('click',()=>{currentClass=btn.dataset.class;renderClassChoices();updatePreview();}));
}
function updatePreview(){
 const c=classes[currentClass];$('previewName').textContent=c.name;$('previewTag').textContent=c.tag;$('previewDesc').textContent=c.desc;
 $('previewAvatar').className='preview-avatar '+currentClass;$('previewAvatar').textContent=c.icon;
 $('previewStats').innerHTML='<div><span>生命</span><i><b style="width:'+Math.round(c.hp/140*100)+'%"></b></i><strong>'+c.hp+'</strong></div><div><span>魔力</span><i><b style="width:'+Math.round(c.mp/90*100)+'%"></b></i><strong>'+c.mp+'</strong></div><div><span>攻擊</span><i><b style="width:'+Math.round(c.atk/22*100)+'%"></b></i><strong>'+c.atk+'</strong></div><div><span>防禦</span><i><b style="width:'+Math.round(c.def/8*100)+'%"></b></i><strong>'+c.def+'</strong></div>';
}
$('createCharacter').onclick=()=>{
 const c=classes[currentClass],name=($('characterName').value||'').trim().slice(0,12)||'冒險者';
 player.name=name;player.classId=currentClass;player.hp=c.hp;player.maxHp=c.hp;player.mp=c.mp;player.maxMp=c.mp;player.atk=c.atk;player.def=c.def;player.x=0;player.y=0;
 $('charName').textContent=name;$('avatarClass').textContent=c.icon;window.dispatchEvent(new CustomEvent('aden-character-created',{detail:{name,classId:currentClass}}));
 $('characterCreator').classList.remove('open');$('characterCreator').setAttribute('aria-hidden','true');
 notify('歡迎 '+name+'，'+c.name+'！');log('你以'+c.name+'身分踏入亞丁世界。');updateUI();render();
};
openCharacterCreator();
log('歡迎來到亞丁世界，請建立你的角色。');updateUI();render();
})();