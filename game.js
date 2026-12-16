(()=>{
const canvas=document.getElementById('world'),ctx=canvas.getContext('2d');
const W=canvas.width,H=canvas.height, tileW=64,tileH=32, originX=480,originY=105;
const $=id=>document.getElementById(id);
let player={x:0,y:0,hp:100,maxHp:100,mp:30,maxMp:30,level:1,xp:0,gold:0,potions:3,atk:12,def:3};
let mobs=[],keys={},selected=null,resting=false,lastRegen=0;
const types=[{name:'綠色史萊姆',icon:'🟢',hp:32,atk:4,xp:18,gold:5,color:'#7da94d'},{name:'森林 goblin',icon:'👺',hp:48,atk:7,xp:28,gold:9,color:'#9c8b56'},{name:'野狼',icon:'🐺',hp:40,atk:6,xp:24,gold:7,color:'#9b9b9b'}];
function spawn(){mobs=[];for(let i=0;i<10;i++){let t=types[i%types.length];mobs.push({...t,id:i,x:Math.floor(Math.random()*13)-6,y:Math.floor(Math.random()*11)-5,hp:t.hp,maxHp:t.hp,alive:true,respawn:0});}}
spawn();
function iso(x,y){return {x:originX+(x-y)*tileW/2,y:originY+(x+y)*tileH/2};}
function poly(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
function tile(x,y){let p=iso(x,y);let seed=(x*17+y*31+400)%13;let c=['#496d40','#527846','#45683d','#5a7e4b'][Math.abs(seed)%4];poly([{x:p.x,y:p.y},{x:p.x+32,y:p.y+16},{x:p.x,y:p.y+32},{x:p.x-32,y:p.y+16}],c,'#263f2b');if(seed%5===0){ctx.fillStyle='#85934c';ctx.fillRect(p.x+5,p.y+10,2,2);ctx.fillRect(p.x-10,p.y+14,2,2);}}
function tree(x,y){let p=iso(x,y);ctx.fillStyle='#493322';ctx.fillRect(p.x-4,p.y-29,8,35);ctx.fillStyle='#25452e';ctx.beginPath();ctx.arc(p.x,p.y-40,18,0,Math.PI*2);ctx.fill();ctx.fillStyle='#37663a';ctx.beginPath();ctx.arc(p.x-9,p.y-48,12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#587b43';ctx.beginPath();ctx.arc(p.x+9,p.y-47,10,0,Math.PI*2);ctx.fill();}
function drawMob(m){let p=iso(m.x,m.y);ctx.font='25px sans-serif';ctx.textAlign='center';ctx.fillText(m.icon,p.x,p.y-2);ctx.fillStyle='#17130f';ctx.fillRect(p.x-19,p.y-31,38,5);ctx.fillStyle='#bd4e43';ctx.fillRect(p.x-18,p.y-30,36*m.hp/m.maxHp,3);ctx.fillStyle='#eee';ctx.font='10px sans-serif';ctx.fillText(m.name,p.x,p.y-36);if(selected===m) {ctx.strokeStyle='#ffe18a';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y+1,22,9,0,0,Math.PI*2);ctx.stroke();}}
function drawPlayer(){let p=iso(player.x,player.y);ctx.fillStyle='#14201788';ctx.beginPath();ctx.ellipse(p.x,p.y+9,17,7,0,0,Math.PI*2);ctx.fill();ctx.font='31px sans-serif';ctx.textAlign='center';ctx.fillText('🛡️',p.x,p.y);ctx.fillStyle='#fff0c4';ctx.font='bold 11px sans-serif';ctx.fillText('你',p.x,p.y-25);}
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
$('reset').onclick=()=>{player={x:0,y:0,hp:100,maxHp:100,mp:30,maxMp:30,level:1,xp:0,gold:0,potions:3,atk:12,def:3};spawn();selected=null;$('log').innerHTML='';log('新的冒險開始了。');updateUI();render();};
setInterval(()=>{if(resting){player.hp=Math.min(player.maxHp,player.hp+2);player.mp=Math.min(player.maxMp,player.mp+2);updateUI();}else if(Date.now()-lastRegen>5000){lastRegen=Date.now();player.mp=Math.min(player.maxMp,player.mp+1);updateUI();}},1800);
log('角色已建立，冒險開始！');updateUI();render();
})();