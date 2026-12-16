(() => {
  const REALTIME_URL = "wss://legend-online-realtime.onrender.com/ws";
  const wrap = document.getElementById("worldWrap");
  const baseCanvas = document.getElementById("world");
  if (!wrap || !baseCanvas) return;

  const overlay = document.createElement("canvas");
  overlay.id = "remotePlayers";
  overlay.width = 960;
  overlay.height = 600;
  wrap.insertBefore(overlay, baseCanvas.nextSibling);
  const ctx = overlay.getContext("2d");
  const status = document.querySelector(".server");
  const header = document.querySelector(".gamehead");
  const bar = document.createElement("section");
  bar.className = "onlinebar";
  bar.innerHTML = '<div class="onlinehead"><b>即時連線</b><span id="onlineStatus">正在連接伺服器…</span><strong id="onlineCount">0 人在線</strong></div><div class="onlinebody"><div class="chatlog" id="chatlog" aria-live="polite"><div class="chatline system">歡迎來到亞丁世界多人測試區。</div></div><div class="chatinput"><input id="chatText" maxlength="120" placeholder="輸入訊息，按 Enter 送出…" autocomplete="off"><button id="chatSend">傳送</button></div><div class="onlinelist" id="onlinelist">等待其他冒險者加入…</div></div>';
  const actions = document.querySelector(".actions");
  actions.insertAdjacentElement("afterend", bar);

  const statusNode = document.getElementById("onlineStatus");
  const countNode = document.getElementById("onlineCount");
  const listNode = document.getElementById("onlinelist");
  const chatNode = document.getElementById("chatlog");
  const input = document.getElementById("chatText");
  let socket = null;
  let myId = null;
  let others = [];
  let reconnectDelay = 1500;

  function say(text, kind = "system") {
    const node = document.createElement("div");
    node.className = "chatline " + kind;
    node.textContent = text;
    chatNode.appendChild(node);
    while (chatNode.children.length > 35) chatNode.removeChild(chatNode.firstChild);
    chatNode.scrollTop = chatNode.scrollHeight;
  }

  function renderPlayers() {
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    const visible = others.filter(p => p.id !== myId);
    visible.forEach(p => {
      const x = 480 + (p.x - p.y) * 32;
      const y = 105 + (p.x + p.y) * 16;
      ctx.textAlign = "center";
      ctx.font = "29px sans-serif";
      ctx.fillText("🧙", x, y);
      const label = String(p.name || "冒險者").slice(0, 14);
      ctx.font = "bold 12px sans-serif";
      const width = Math.max(44, ctx.measureText(label).width + 14);
      ctx.fillStyle = "rgba(8,12,15,.82)";
      ctx.fillRect(x - width / 2, y - 45, width, 19);
      ctx.strokeStyle = "#b99b60";
      ctx.strokeRect(x - width / 2, y - 45, width, 19);
      ctx.fillStyle = "#f3dfad";
      ctx.fillText(label, x, y - 31);
    });
    countNode.textContent = (others.length || 0) + " 人在線";
    listNode.textContent = visible.length
      ? "附近玩家：" + visible.map(p => p.name).join("、")
      : "目前沒有其他玩家；邀請朋友一起進入吧。";
  }

  function send(data) {
    if (socket && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(data));
  }

  function connect() {
    statusNode.textContent = "連線中…";
    socket = new WebSocket(REALTIME_URL);
    socket.addEventListener("open", () => {
      reconnectDelay = 1500;
      const name = "冒險者" + String(Math.floor(1000 + Math.random() * 9000));
      send({ type: "join", name });
      statusNode.textContent = "已連線";
      if (status) status.innerHTML = '<i></i> 伺服器：亞丁 01　|　<strong>多人連線中</strong>';
      say("已連上亞丁多人伺服器。");
    });
    socket.addEventListener("message", event => {
      let data;
      try { data = JSON.parse(event.data); } catch { return; }
      if (data.type === "welcome") myId = data.id;
      if (data.type === "state") {
        others = Array.isArray(data.players) ? data.players : [];
        renderPlayers();
      }
      if (data.type === "joined") say(data.name + "，歡迎加入！");
      if (data.type === "notice") say(data.text);
      if (data.type === "chat") say(data.name + "： " + data.text, "player");
    });
    socket.addEventListener("close", () => {
      statusNode.textContent = "連線中斷，重新連線…";
      if (status) status.innerHTML = '<i></i> 伺服器：亞丁 01　|　<strong>重新連線中</strong>';
      others = [];
      renderPlayers();
      const wait = reconnectDelay;
      reconnectDelay = Math.min(15000, reconnectDelay * 1.6);
      setTimeout(connect, wait);
    });
    socket.addEventListener("error", () => {
      statusNode.textContent = "連線異常";
    });
  }

  const directions = {
    w: [0, -1], arrowup: [0, -1],
    s: [0, 1], arrowdown: [0, 1],
    a: [-1, 0], arrowleft: [-1, 0],
    d: [1, 0], arrowright: [1, 0]
  };
  window.addEventListener("keydown", event => {
    if (event.repeat || document.activeElement === input) return;
    const delta = directions[event.key.toLowerCase()];
    if (delta) send({ type: "move", dx: delta[0], dy: delta[1] });
  });

  function sendChat() {
    const text = input.value.trim();
    if (!text) return;
    send({ type: "chat", text });
    input.value = "";
    input.focus();
  }
  document.getElementById("chatSend").addEventListener("click", sendChat);
  input.addEventListener("keydown", event => {
    if (event.key === "Enter") sendChat();
    event.stopPropagation();
  });

  window.addEventListener('aden-character-created',event=>{if(event.detail&&event.detail.name)send({type:'join',name:event.detail.name});});
  connect();
})();