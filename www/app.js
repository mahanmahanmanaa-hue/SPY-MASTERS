'use strict';
const $ = id => document.getElementById(id);
const pages = [...document.querySelectorAll('.page')];
const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
let names = [], secret = '', spies = [], idx = 0, tick = null, sec = 180;
let stats = JSON.parse(localStorage.getItem('spyStats') || '{"points":0,"wins":0}');
let localScores = JSON.parse(localStorage.getItem('spyLocalScores') || '{}');
const bank = {
  places:['فرودگاه','موزه','بیمارستان','ایستگاه قطار','کتابخانه','هتل','جزیره','مدرسه','قلعه','سینما','ایستگاه فضایی','کازینو'],
  food:['قرمه‌سبزی','پیتزا','آش رشته','کباب','بستنی','املت','زرشک‌پلو','فلافل','سوشی','لازانیا'],
  animals:['پلنگ','پنگوئن','زرافه','دلفین','روباه','عقاب','لاک‌پشت','گرگ','شاهین','کوسه'],
  jobs:['پزشک','خلبان','آتش‌نشان','وکیل','آشپز','معلم','بازیگر','فضانورد','کارآگاه','خبرنگار'],
  objects:['چتر','قطب‌نما','ساعت','دوربین','کلید','چمدان','چراغ‌قوه','هدفون','دستبند','عینک آفتابی']
};
function show(id){ pages.forEach(p => p.classList.toggle('active', p.id === id)); }
function refresh(){ $('points').textContent=fa(stats.points); $('wins').textContent=fa(stats.wins); $('rank').textContent=stats.points>300?'مأمور ویژه':stats.points>100?'مأمور حرفه‌ای':'کارآموز'; localStorage.setItem('spyStats',JSON.stringify(stats)); }
refresh();
$('offline').addEventListener('click',()=>show('setup'));
$('online').addEventListener('click',()=>show('onlinePage'));
$('homeButton').addEventListener('click',()=>show('home'));
document.querySelectorAll('.back').forEach(b=>b.addEventListener('click',()=>show(b.dataset.back || 'home')));
function renderPlayers(){
  $('players').innerHTML='';
  names.forEach((n,i)=>{const tag=document.createElement('span');tag.className='tag';tag.append(document.createTextNode(n+' '));const del=document.createElement('button');del.type='button';del.textContent='×';del.setAttribute('aria-label','حذف '+n);del.addEventListener('click',()=>{names.splice(i,1);renderPlayers()});tag.append(del);$('players').append(tag)});
}
function addPlayer(){const n=$('name').value.trim();if(!n)return;if(names.length>=12)return alert('حداکثر ۱۲ بازیکن می‌توانند شرکت کنند.');if(names.includes(n))return alert('این نام قبلاً اضافه شده است.');names.push(n);$('name').value='';renderPlayers();}
$('add').addEventListener('click',addPlayer);
$('name').addEventListener('keydown',e=>{if(e.key==='Enter')addPlayer()});
$('deal').addEventListener('click',()=>{
  gameMode='offline';
  if(names.length<3)return alert('برای شروع حداقل سه بازیکن اضافه کن.');
  const requested=Number($('spyCount').value);if(requested>=names.length)return alert('تعداد جاسوس‌ها باید کمتر از تعداد بازیکنان باشد.');
  const c=$('category').value;const pool=c==='all'?Object.values(bank).flat():bank[c];
  secret=pool[Math.floor(Math.random()*pool.length)];spies=[...names].sort(()=>Math.random()-.5).slice(0,requested);idx=0;show('dealPage');deal();
});
function deal(){ $('dealTitle').textContent=`کارت ${fa(idx+1)} از ${fa(names.length)}`;$('dealName').textContent=names[idx];$('dealHint').textContent='گوشی را فقط به این بازیکن بده.';$('secret').textContent='';$('reveal').hidden=false;$('next').hidden=true;$('progress').style.width=(idx/names.length*100)+'%'; }
$('reveal').addEventListener('click',()=>{$('secret').textContent=spies.includes(names[idx])?'شما جاسوس هستید':secret;$('dealHint').textContent=spies.includes(names[idx])?'هویتت را پنهان کن و کلمه را حدس بزن.':'کلمه محرمانه را به خاطر بسپار و گوشی را تحویل بده.';$('reveal').hidden=true;$('next').hidden=false;});
$('next').addEventListener('click',()=>{idx++;if(idx<names.length)deal();else startRound()});
function timer(){ $('timer').textContent=`${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`; }
function startRound(){show('round');sec=180;timer();clearInterval(tick);tick=setInterval(()=>{sec--;timer();if(sec<=0)vote()},1000)}
let gameMode='offline',offlineVotes=[],offlineVoter=0,runoff=false;
$('vote').addEventListener('click',()=>{if(gameMode==='online'&&socket?.connected)socket.emit('start-voting');else vote()});
function vote(candidates=names){
  clearInterval(tick);offlineVotes=[];offlineVoter=0;runoff=false;renderOfflineVote(candidates);
}
function renderOfflineVote(candidates){
  $('voteList').innerHTML='';
  const heading=document.createElement('p');heading.className='brief';
  heading.textContent=(runoff?'رأی‌گیری مجدد برای رفع تساوی':'گوشی را به '+names[offlineVoter]+' بدهید')+'؛ رأی خود را محرمانه ثبت کنید.';
  $('voteList').append(heading);
  candidates.forEach(n=>{
    if(n===names[offlineVoter])return;
    const b=document.createElement('button');b.type='button';b.className='vote-choice';
    b.textContent='◉  '+n;
    b.addEventListener('click',()=>{
      offlineVotes.push(n);offlineVoter++;
      if(offlineVoter<names.length){renderOfflineVote(candidates);return;}
      const counts={};offlineVotes.forEach(x=>counts[x]=(counts[x]||0)+1);
      const max=Math.max(...Object.values(counts));const leaders=Object.keys(counts).filter(x=>counts[x]===max);
      if(leaders.length>1){runoff=true;offlineVotes=[];offlineVoter=0;renderOfflineVote(leaders);return;}
      const eliminated=leaders[0];
      finish(spies.includes(eliminated),eliminated+' بیشترین رأی را گرفت.');
    });
    $('voteList').append(b);
  });
  show('votePage');
}
$('guess').addEventListener('click',()=>{$('guessWord').value='';show('guessPage')});
$('submitGuess').addEventListener('click',()=>{const guess=$('guessWord').value.trim();if(!guess)return alert('اول حدس خودت را وارد کن.');if(socket?.connected){socket.emit('spy-guess',{guess});$('guessPage').querySelector('#submitGuess').disabled=true;setStatus('حدس نهایی ارسال شد؛ منتظر نتیجه بمان.');}else finish(guess!==secret,'جاسوس حدس نهایی خود را ثبت کرد.');});
function finish(agentsWin,desc){clearInterval(tick);const rows=names.map(name=>{const spy=spies.includes(name),delta=agentsWin?(spy?-50:50):(spy?25:-25);return{name,role:spy?'جاسوس':'مأمور',delta}});rows.forEach(p=>{const score=localScores[p.name]||{points:0,wins:0,losses:0};score.points+=p.delta;if(p.delta>0)score.wins++;else score.losses++;localScores[p.name]=score;});localStorage.setItem('spyLocalScores',JSON.stringify(localScores));stats.points+=rows.reduce((sum,p)=>sum+p.delta,0);stats.wins+=rows.filter(p=>p.delta>0).length;refresh();$('resultTitle').textContent=agentsWin?'مأموریت موفق':'جاسوس پیروز شد';$('resultText').textContent=desc;$('answer').textContent=secret;$('spy').textContent=spies.join('، ');const result=$('result');const old=result.querySelector('.scoreboard');if(old)old.remove();const board=document.createElement('div');board.className='brief scoreboard';const h=document.createElement('h3');h.textContent='امتیاز بازیکنان این دور';board.append(h);rows.forEach(p=>{const line=document.createElement('p');line.textContent=p.name+' ('+p.role+') — '+(p.delta>0?'+':'')+p.delta+' این دور | مجموع: '+localScores[p.name].points;board.append(line)});result.append(board);show('result');}
$('again').addEventListener('click',()=>{clearInterval(tick);const board=$('result').querySelector('.scoreboard');if(board)board.remove();show('home')});

// Online lobby: the room controls work when a reachable Socket.IO server URL is supplied.
const getPlayerId=()=>{let id=localStorage.getItem('spyPlayerId');if(!id){id=(crypto.randomUUID?crypto.randomUUID():('p'+Date.now()+Math.random().toString(16).slice(2)));localStorage.setItem('spyPlayerId',id)}return id;};
let socket=null, stream=null, pcs={}, roomPlayers=[], rtcConfig=null, voiceEnabled=false, pendingCandidates={};
function setStatus(message){$('onlineStatus').textContent=message;}
function connectSocket(){
  const url=$('server').value.trim().replace(/\/$/,'');
  if(!url){setStatus('ابتدا آدرس سرور آنلاین را وارد کن.');return Promise.reject(new Error('missing-server'));}
  if(!window.io){setStatus('کتابخانه اتصال بارگذاری نشد؛ اینترنت را بررسی کن.');return Promise.reject(new Error('socket-library-missing'));}
  if(socket?.connected)return Promise.resolve(socket);
  if(socket){socket.disconnect();socket=null;}
  return new Promise((resolve,reject)=>{
    socket=io(url,{transports:['websocket','polling'],timeout:60000,reconnection:false});
    socket.on('private-card',card=>{const box=document.createElement('section');box.className='classified-card';box.innerHTML='<div class="eyebrow">TOP SECRET · PERSONAL DOSSIER</div><h2>پرونده محرمانه شما</h2><p></p><strong></strong><small>این کارت فقط مخصوص شماست؛ به دیگران نشان ندهید.</small><button type="button" class="secondary">بستن پرونده</button>';box.querySelector('p').textContent=card.name+'، نقش شما:';box.querySelector('strong').textContent=card.role==='spy'?'جاسوس هستید؛ کلمه را حدس بزنید.':'مأمور هستید؛ کلمه محرمانه: '+card.word;box.querySelector('button').addEventListener('click',()=>box.remove());document.body.append(box);});
    socket.on('game-started',data=>setStatus(data.message||'مأموریت آغاز شد.'));
    socket.on('round-started',data=>{sec=data.duration||180;timer();show('round');clearInterval(tick);tick=setInterval(()=>{sec--;timer();if(sec<=0){clearInterval(tick);setStatus('زمان گفت‌وگو تمام شد؛ رأی‌گیری در حال آغاز است.')}},1000);});
    socket.on('voting-started',data=>{clearInterval(tick);$('voteList').innerHTML='';const info=document.createElement('p');info.className='brief';info.textContent=data.message; $('voteList').append(info);(data.players||[]).filter(p=>p.id!==socket.id).forEach(p=>{const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent='◉  '+p.name;b.addEventListener('click',()=>{b.disabled=true;socket.emit('cast-vote',{targetId:p.id});setStatus('رأی محرمانه‌ات ثبت شد. منتظر بقیه بازیکنان بمان.');});$('voteList').append(b)});show('votePage');});
    socket.on('vote-accepted',d=>setStatus('رأی ثبت شد ('+d.count+'/'+d.total+').'));
    socket.on('vote-progress',d=>setStatus('رأی‌های ثبت‌شده: '+d.count+' از '+d.total));
    socket.on('game-result',d=>{clearInterval(tick);$('guessPage').querySelector('#submitGuess').disabled=false;$('resultTitle').textContent=d.agentsWin?'مأموران پیروز شدند':'جاسوس پیروز شد';$('resultText').textContent=d.reason+'؛ '+d.eliminated+' از سوی بازیکنان انتخاب شد.'; $('answer').textContent=d.word;$('spy').textContent=(d.spies||[]).join('، ');let board=document.createElement('div');board.className='brief';const h=document.createElement('h3');h.textContent='جدول امتیاز این دور';board.append(h);(d.results||[]).forEach(p=>{const line=document.createElement('p');line.textContent=p.name+' — '+(p.delta>0?'+':'')+p.delta+' | مجموع: '+p.points;board.append(line)});const result=$('result');const previous=result.querySelector('.scoreboard');if(previous)previous.remove();board.className='brief scoreboard';result.append(board);show('result');});
    socket.on('room-update',r=>{if(r.phase==='finished')setStatus('این مأموریت به پایان رسیده است.');});

    const timeout=setTimeout(()=>{socket?.disconnect();setStatus('اتصال به سرور انجام نشد. آدرس سرور و HTTPS را بررسی کن.');reject(new Error('connection-timeout'));},65000);
    socket.once('connect',()=>{clearTimeout(timeout);setStatus('به سرور وصل شدی.');fetch(url+'/api/score/'+encodeURIComponent(getPlayerId())).then(r=>r.ok?r.json():null).then(data=>{if(data){stats.points=Number(data.points)||0;stats.wins=Number(data.wins)||0;refresh();}}).catch(()=>{});resolve(socket)});
    socket.once('connect_error',err=>{clearTimeout(timeout);setStatus('اتصال ناموفق بود؛ سرور باید روشن و آدرس آن HTTPS باشد.');reject(err)});
    socket.on('room-error',msg=>setStatus(msg));
    socket.on('game-aborted',data=>{clearInterval(tick);setStatus(data.message||'مأموریت لغو شد.');});
    socket.on('room-update',r=>{roomPlayers=r.players||[];if(r.started)gameMode='online';const room=$('room');room.hidden=false;room.innerHTML='';const code=document.createElement('strong');code.textContent='کد اتاق: '+r.code;const list=document.createElement('p');list.textContent='مأموران حاضر ('+roomPlayers.length+'/12): '+roomPlayers.map(p=>p.name).join('، ');room.append(code,list);if(r.host===socket.id&&!r.started){const start=document.createElement('button');start.type='button';start.className='primary';start.textContent='ورود به بازی و پخش کارت‌ها';start.addEventListener('click',()=>socket.emit('start-game',{category:'all',spyCount:1}));room.append(start);} $('vote').hidden=r.host!==socket.id;if(voiceEnabled)connectVoicePeers(roomPlayers);setStatus(r.started?'مأموریت در حال اجراست.':(r.host===socket.id?'اتاق آماده است؛ برای شروع، ورود به بازی را بزن.':'منتظر شروع بازی توسط میزبان بمان.'));});
    socket.on('signal',async({from,data})=>{try{const pc=pcs[from]||makePeer(from);if(data.description){await pc.setRemoteDescription(data.description);for(const candidate of (pendingCandidates[from]||[]))await pc.addIceCandidate(candidate);delete pendingCandidates[from];if(data.description.type==='offer'){await pc.setLocalDescription(await pc.createAnswer());socket.emit('signal',{to:from,data:{description:pc.localDescription}})}}else if(data.candidate){if(pc.remoteDescription)await pc.addIceCandidate(data.candidate);else(pendingCandidates[from]||=([])).push(data.candidate)}}catch(e){console.error('WebRTC signaling error',e);setStatus('خطا در مذاکره اتصال صوتی؛ دوباره میکروفون را روشن کن.')}});
  });
}
$('create').addEventListener('click',async()=>{const name=$('onlineName').value.trim();if(!name)return setStatus('نام مأمور را وارد کن.');try{const s=await connectSocket();s.emit('create-room',{name,playerId:getPlayerId()});}catch(e){/* message shown above */}});
$('join').addEventListener('click',async()=>{const name=$('onlineName').value.trim();if(!name)return setStatus('نام مأمور را وارد کن.');const code=prompt('کد اتاق دوستت را وارد کن:');if(!code)return;try{const s=await connectSocket();s.emit('join-room',{code:code.trim().toUpperCase(),name,playerId:getPlayerId()});}catch(e){/* message shown above */}});
function makePeer(id){const pc=new RTCPeerConnection(rtcConfig||{iceServers:[{urls:'stun:stun.l.google.com:19302'}]});pcs[id]=pc;if(stream)stream.getAudioTracks().forEach(t=>pc.addTrack(t,stream));pc.onicecandidate=e=>{if(e.candidate&&socket?.connected)socket.emit('signal',{to:id,data:{candidate:e.candidate}})};pc.ontrack=e=>{let audio=document.getElementById('remote-'+id);if(!audio){audio=document.createElement('audio');audio.id='remote-'+id;audio.autoplay=true;audio.playsInline=true;audio.controls=false;$('remoteAudio').append(audio)}audio.srcObject=e.streams[0];audio.play().catch(()=>setStatus('برای شنیدن صدای بازیکنان، پخش صدا را در مرورگر مجاز کن.'))};pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'){setStatus('اتصال صوتی ناموفق شد؛ تنظیم TURN لازم است.')}else if(pc.connectionState==='connected'){setStatus('تماس صوتی برقرار است؛ صدای هم‌تیمی‌ها وصل شد.')}};return pc;}
async function connectVoicePeers(players){if(!stream||!socket?.connected)return;for(const p of players){if(!p.id||p.id===socket.id)continue;const id=p.id;if(pcs[id])continue;const pc=makePeer(id);if(socket.id.localeCompare(id)<0){try{await pc.setLocalDescription(await pc.createOffer());socket.emit('signal',{to:id,data:{description:pc.localDescription}})}catch(e){console.error(e);setStatus('اتصال صوتی با یکی از بازیکنان برقرار نشد.')}}}}
$('mic').addEventListener('click',async()=>{try{if(!socket?.connected||!roomPlayers.some(p=>p.id===socket.id)){setStatus('اول یک اتاق بساز یا با کد وارد اتاق شو؛ بعد میکروفون را روشن کن.');return;}if(stream){const currentlyOn=stream.getAudioTracks().some(t=>t.enabled);stream.getAudioTracks().forEach(t=>t.enabled=!currentlyOn);$('mic').textContent=currentlyOn?'روشن کردن میکروفون':'خاموش کردن میکروفون';setStatus(currentlyOn?'میکروفون خاموش شد.':'میکروفون روشن شد.');return;}if(!navigator.mediaDevices?.getUserMedia)throw new Error('secure-context');rtcConfig=await fetch(($('server').value.trim().replace(/\\/$/,'')+'/api/rtc-config'),{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('rtc-config');return r.json()});stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});voiceEnabled=true;$('mic').textContent='خاموش کردن میکروفون';setStatus('میکروفون روشن شد؛ در حال اتصال به بازیکنان...');await connectVoicePeers(roomPlayers);if(roomPlayers.length<2)setStatus('میکروفون روشن است؛ با ورود دوستان، تماس خودکار وصل می‌شود.');}catch(e){console.error(e);setStatus(e.name==='NotAllowedError'?'دسترسی میکروفون رد شد؛ مجوز Microphone را برای سایت فعال کن.':'میکروفون یا تنظیمات تماس در دسترس نیست؛ HTTPS و تنظیمات سرور را بررسی کن.')}});
window.addEventListener('beforeunload',()=>{Object.values(pcs).forEach(pc=>pc.close());if(stream)stream.getTracks().forEach(t=>t.stop());});
