const http=require("node:http");
const crypto=require("node:crypto");
const {WebSocketServer,WebSocket}=require("ws");
const PORT=Number(process.env.PORT||10000),MAX_PLAYERS=100,players=new Map();
const server=http.createServer((req,res)=>{if(req.url==="/healthz"){res.writeHead(200,{"content-type":"application/json"});return res.end(JSON.stringify({ok:true,online:players.size,service:"legend-online-realtime"}));}res.writeHead(200,{"content-type":"text/plain; charset=utf-8"});res.end("Aden Legend Online realtime server");});
const wss=new WebSocketServer({server,path:"/ws",maxPayload:4096});
function safeName(v){const n=String(v||"冒險者").replace(/[<>\u0000-\u001f]/g,"").trim().slice(0,14);return n||"冒險者";}
function snapshot(){return{type:"state",online:players.size,players:[...players.values()].map(({id,name,x,y,joinedAt})=>({id,name,x,y,joinedAt}))};}
function broadcast(p,except=null){const s=JSON.stringify(p);for(const[id,v]of players)if(id!==except&&v.ws.readyState===WebSocket.OPEN)v.ws.send(s);}
wss.on("connection",ws=>{if(players.size>=MAX_PLAYERS){ws.close(1013,"伺服器人數已滿");return;}const id=crypto.randomUUID(),player={id,name:"冒險者",x:0,y:0,joinedAt:Date.now(),ws,lastAction:0,lastChat:0,lastPing:Date.now()};players.set(id,player);
ws.send(JSON.stringify({type:"welcome",id,player:{id,name:player.name,x:0,y:0}}));
ws.on("message",raw=>{let m;try{m=JSON.parse(raw.toString());}catch{return;}if(!m||typeof m.type!=="string")return;const now=Date.now();
if(m.type==="join"){player.name=safeName(m.name);broadcast({type:"notice",text:player.name+" 進入了亞丁世界。"});broadcast(snapshot());ws.send(JSON.stringify({type:"joined",id,name:player.name}));return;}
if(m.type==="position"){if(now-player.lastAction<65)return;player.lastAction=now;const x=Number(m.x),y=Number(m.y);if(!Number.isFinite(x)||!Number.isFinite(y))return;player.x=Math.max(-35,Math.min(35,x));player.y=Math.max(-35,Math.min(35,y));broadcast(snapshot());return;}
if(m.type==="move"){const dx=Number(m.dx),dy=Number(m.dy);if(!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return;player.x=Math.max(-35,Math.min(35,player.x+dx));player.y=Math.max(-35,Math.min(35,player.y+dy));broadcast(snapshot());return;}
if(m.type==="chat"){if(now-player.lastChat<650)return;player.lastChat=now;const t=String(m.text||"").replace(/[\u0000-\u001f]/g,"").trim().slice(0,120);if(t)broadcast({type:"chat",id,name:player.name,text:t,at:now});}
});
ws.on("close",()=>{players.delete(id);broadcast({type:"notice",text:player.name+" 離開了亞丁世界。"});broadcast(snapshot());});ws.on("error",()=>{});ws.send(JSON.stringify(snapshot()));});
setInterval(()=>{for(const p of players.values())if(p.ws.readyState===WebSocket.OPEN&&Date.now()-p.lastPing>25000){p.lastPing=Date.now();p.ws.ping();}},15000);
server.listen(PORT,"0.0.0.0",()=>console.log("Legend Online realtime server listening on "+PORT));