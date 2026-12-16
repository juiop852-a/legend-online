const http=require("node:http"),crypto=require("node:crypto");
const {WebSocketServer,WebSocket}=require("ws");
const PORT=Number(process.env.PORT||10000),MAX_PLAYERS=100,players=new Map();
const monsterTypes=[
 {name:"綠色史萊姆",kind:"slime",hp:38,atk:5,xp:18,gold:5,speed:1.05,aggro:5.5,range:1.05},
 {name:"森林哥布林",kind:"goblin",hp:55,atk:8,xp:30,gold:9,speed:1.45,aggro:7,range:1.15},
 {name:"灰牙野狼",kind:"wolf",hp:46,atk:7,xp:25,gold:7,speed:2.15,aggro:8,range:1.2},
 {name:"古墓骷髏兵",kind:"skeleton",hp:72,atk:11,xp:42,gold:13,speed:1.25,aggro:7.5,range:1.2},
 {name:"荒野獸人",kind:"orc",hp:95,atk:14,xp:58,gold:17,speed:1.1,aggro:8,range:1.3}
];
const rand=(a,b)=>a+Math.random()*(b-a),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mobs=Array.from({length:30},(_,i)=>{const t=monsterTypes[i%monsterTypes.length],x=rand(-19,19),y=rand(-17,17);return{...t,id:"mob-"+i,x,y,homeX:x,homeY:y,maxHp:t.hp,alive:true,state:"wander",dir:rand(0,Math.PI*2),think:rand(.5,3),attackWait:rand(.3,1.2),respawnAt:0,targetId:null};});
const httpServer=http.createServer((req,res)=>{if(req.url==="/healthz"){res.writeHead(200,{"content-type":"application/json"});return res.end(JSON.stringify({ok:true,online:players.size,mobs:mobs.length,service:"legend-online-realtime"}));}res.writeHead(200,{"content-type":"text/plain; charset=utf-8"});res.end("Aden Legend Online authoritative world server");});
const wss=new WebSocketServer({server:httpServer,path:"/ws",maxPayload:4096});
function safeName(v){const n=String(v||"冒險者").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,14);return n||"冒險者";}
function snap(){return{type:"state",online:players.size,players:[...players.values()].map(p=>({id:p.id,name:p.name,x:p.x,y:p.y,classId:p.classId,hp:p.hp,maxHp:p.maxHp,mp:p.mp,maxMp:p.maxMp,gold:p.gold,xp:p.xp,level:p.level,potions:p.potions,atk:p.atk,def:p.def,animState:p.animState,facing:p.facing})),mobs:mobs.map(m=>({id:m.id,name:m.name,kind:m.kind,x:m.x,y:m.y,hp:m.hp,maxHp:m.maxHp,alive:m.alive,state:m.state,facing:m.facing||0,flash:m.lastHit&&Date.now()-m.lastHit<260?0.26-(Date.now()-m.lastHit)/1000:0}))};}
function broadcast(data){const s=JSON.stringify(data);for(const p of players.values())if(p.ws.readyState===WebSocket.OPEN)p.ws.send(s);}
function findPlayer(id){return players.get(id);}
function moveToward(m,tx,ty,dt,speed){const dx=tx-m.x,dy=ty-m.y,l=Math.hypot(dx,dy);if(l<.03)return;const a=Math.min(l,speed*dt);m.x+=dx/l*a;m.y+=dy/l*a;m.facing=(Math.round((Math.atan2(dx,-dy)+Math.PI*2)%(Math.PI*2)/(Math.PI/4)))%8;}
function updateAI(dt,now){
 for(const p of players.values()){if(p.resting){p.hp=Math.min(p.maxHp,p.hp+dt*2);p.mp=Math.min(p.maxMp,p.mp+dt*2);}else if(now-(p.lastManaTick||now)>5000){p.mp=Math.min(p.maxMp,p.mp+1);p.lastManaTick=now;}if(p.defUntil&&now>=p.defUntil){p.def=p.baseDef||p.def;p.defUntil=0;}if(p.hp<=0&&p.deadUntil&&now>=p.deadUntil){p.hp=p.maxHp;p.x=0;p.y=0;p.animState="idle";p.deadUntil=0;}else if(p.animState==="hurt"&&p.hurtUntil&&now>p.hurtUntil)p.animState="idle";}
 for(const m of mobs){
  if(!m.alive){if(now>=m.respawnAt){m.alive=true;m.hp=m.maxHp;m.x=m.homeX;m.y=m.homeY;m.state="wander";m.targetId=null;m.think=1;}continue;}
  m.think-=dt;m.attackWait-=dt;
  let target=m.targetId?findPlayer(m.targetId):null;
  if(!target||target.hp<=0||dist(m,target)>m.aggro*1.7)target=null;
  if(!target){const candidates=[...players.values()].filter(p=>p.hp>0&&dist(m,p)<m.aggro).sort((a,b)=>dist(m,a)-dist(m,b));target=candidates[0]||null;m.targetId=target?target.id:null;}
  if(target){
   const d=dist(m,target);m.state=d<=m.range?"attack":"chase";
   if(d>m.range)moveToward(m,target.x,target.y,dt,m.speed);
   else if(m.attackWait<=0){target.hp=Math.max(0,target.hp-Math.max(1,m.atk-(target.def||0)));target.animState="hurt";target.hurtUntil=now+320;m.attackWait=1.35;if(target.hp<=0){target.animState="dead";target.deadUntil=now+1400;target.gold=Math.floor(target.gold*.9);m.targetId=null;}}
  }else{
   m.targetId=null;
   if(m.state==="chase"||m.state==="attack")m.state="return";
   if(m.state==="return"){if(Math.hypot(m.x-m.homeX,m.y-m.homeY)<.3){m.state="wander";m.think=rand(1,3);}else moveToward(m,m.homeX,m.homeY,dt,m.speed*1.2);}
   else{if(m.think<=0){m.dir=rand(0,Math.PI*2);m.think=rand(1.5,4);}const nx=m.x+Math.cos(m.dir)*m.speed*.35*dt,ny=m.y+Math.sin(m.dir)*m.speed*.35*dt;if(Math.abs(nx-m.homeX)<5&&Math.abs(ny-m.homeY)<5){m.x=nx;m.y=ny;m.facing=(Math.round((Math.atan2(Math.cos(m.dir),-Math.sin(m.dir))+Math.PI*2)%(Math.PI*2)/(Math.PI/4)))%8;}else m.state="return";}
  }
 }
}
function grantXP(p,n){p.xp+=n;while(p.xp>=p.level*100){p.xp-=p.level*100;p.level++;p.maxHp+=18;p.maxMp+=5;p.hp=p.maxHp;p.mp=p.maxMp;p.atk+=3;p.def++;p.baseDef=p.def;}}
function attack(p,m,skill=false){
 const now=Date.now(),range={mage:2.2,archer:2.2,rogue:2,cleric:2.2,guardian:2,knight:2.2}[p.classId]||2.2;
 const skillRange={mage:7,archer:8,rogue:2.5,cleric:6,guardian:2.5,knight:2.5}[p.classId]||6;
 if(!m||!m.alive||p.hp<=0||now<(p.nextAttackAt||0)||dist(p,m)>(skill?skillRange:range))return false;
 const cost=skill?(p.classId==="mage"?12:p.classId==="cleric"?10:8):0;if(cost&&p.mp<cost)return false;if(cost)p.mp-=cost;
 const multiplier={mage:2.0,archer:1.8,rogue:2.15,cleric:1.55,guardian:1.45,knight:1.7}[p.classId]||1.5;
 const dmg=Math.max(1,Math.floor((p.atk||14)*(skill?multiplier:1)+Math.random()*3));m.hp-=dmg;m.targetId=p.id;m.state="chase";m.lastHit=now;
 if(skill&&p.classId==="cleric")p.hp=Math.min(p.maxHp,p.hp+18);
 if(skill&&p.classId==="guardian"){p.def=Math.min(30,p.baseDef+3);p.defUntil=now+5000;}
 if(m.hp<=0){m.hp=0;m.alive=false;m.state="dead";m.respawnAt=now+9000;p.gold=(p.gold||0)+m.gold+Math.floor(Math.random()*5);grantXP(p,m.xp);p.potions=Math.min(99,(p.potions||0)+(Math.random()<.12?1:0));}
 p.nextAttackAt=now+(skill?1100:780);return true;
}
wss.on("connection",ws=>{
 if(players.size>=MAX_PLAYERS){ws.close(1013,"伺服器人數已滿");return;}
 const id=crypto.randomUUID(),p={id,name:"冒險者",x:0,y:0,classId:"mage",hp:88,maxHp:88,atk:21,def:2,mp:100,maxMp:100,level:1,gold:0,xp:0,animState:"idle",facing:2,ws,lastPosition:Date.now(),lastChat:0,lastPing:Date.now(),lastManaTick:Date.now()};
 players.set(id,p);ws.send(JSON.stringify({type:"welcome",id,player:{id,name:p.name,x:p.x,y:p.y}}));ws.send(JSON.stringify(snap()));
 ws.on("message",raw=>{let m;try{m=JSON.parse(raw.toString());}catch{return;}if(!m||typeof m.type!=="string")return;const now=Date.now();
  if(m.type==="join"){p.name=safeName(m.name);const allowed=["mage","archer","rogue","cleric","guardian","knight"];p.classId=allowed.includes(m.classId)?m.classId:"mage";p.maxHp=Math.max(60,Math.min(250,Number(m.maxHp)||140));p.maxMp=Math.max(10,Math.min(160,Number(m.maxMp)||100));p.level=Math.max(1,Math.min(99,Math.floor(Number(m.level)||1)));p.xp=Math.max(0,Math.min(p.level*100-1,Math.floor(Number(m.xp)||0)));p.gold=Math.max(0,Math.min(99999999,Math.floor(Number(m.gold)||0)));p.potions=Math.max(0,Math.min(99,Math.floor(Number(m.potions)||3)));p.hp=Math.max(1,Math.min(p.maxHp,Number(m.hp)||p.maxHp));p.mp=Math.max(0,Math.min(p.maxMp,Number(m.mp)||p.maxMp));p.atk=Math.max(5,Math.min(60,Number(m.atk)||20));p.def=Math.max(0,Math.min(30,Number(m.def)||8));p.baseDef=p.def;p.lastManaTick=now;p.x=Math.max(-35,Math.min(35,Number(m.x)||0));p.y=Math.max(-35,Math.min(35,Number(m.y)||0));broadcast({type:"notice",text:p.name+" 進入了亞丁世界。"});broadcast(snap());return;}
  if(m.type==="position"){const x=Number(m.x),y=Number(m.y);if(!Number.isFinite(x)||!Number.isFinite(y))return;const dt=Math.max(.05,(now-p.lastPosition)/1000),maxStep=5*dt+.7,dx=x-p.x,dy=y-p.y,l=Math.hypot(dx,dy),scale=l>maxStep?maxStep/l:1;p.x=Math.max(-35,Math.min(35,p.x+dx*scale));p.y=Math.max(-35,Math.min(35,p.y+dy*scale));p.lastPosition=now;p.facing=Math.max(0,Math.min(7,Number.isFinite(Number(m.facing))?Number(m.facing):2));p.animState=p.hp<=0?"dead":(["idle","walk","attack","hurt","dead"].includes(m.animState)?m.animState:"walk");return;}
  if(m.type==="attack"){const real=mobs.find(v=>v.id===String(m.targetId));if(!real)return;const ok=attack(p,real,!!m.skill);if(ok)broadcast(snap());return;}
  if(m.type==="potion"){if((p.potions||0)>0&&p.hp<p.maxHp){p.potions--;p.hp=Math.min(p.maxHp,p.hp+50);broadcast(snap());}return;}
  if(m.type==="rest"){p.resting=!!m.resting;broadcast(snap());return;}
  if(m.type==="chat"){if(now-p.lastChat<650)return;p.lastChat=now;const text=String(m.text||"").replace(/[\u0000-\u001f]/g,"").trim().slice(0,120);if(text)broadcast({type:"chat",id,name:p.name,text,at:now});}
 });
 ws.on("close",()=>{players.delete(id);broadcast({type:"notice",text:p.name+" 離開了亞丁世界。"});broadcast(snap());});ws.on("error",()=>{});
});
setInterval(()=>{updateAI(.1,Date.now());broadcast(snap());},100);
setInterval(()=>{for(const p of players.values())if(p.ws.readyState===WebSocket.OPEN&&Date.now()-p.lastPing>25000){p.lastPing=Date.now();p.ws.ping();}},15000);
httpServer.listen(PORT,"0.0.0.0",()=>console.log("Aden authoritative world server on "+PORT));