
/* ============ THEME TOGGLE ============ */
function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  html.setAttribute('data-theme', isDark ? 'light' : 'dark');
  document.getElementById('themeIcon').textContent = isDark ? '☀️' : '🌙';
  document.getElementById('themeLabel').textContent = isDark ? 'LIGHT' : 'DARK';
  localStorage.setItem('hl-theme', isDark ? 'light' : 'dark');
  updateMatrixOpacity();
}

function updateMatrixOpacity() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  document.getElementById('matrixCanvas').style.opacity = isDark ? '0.55' : '0';
}

(function initTheme() {
  const saved = localStorage.getItem('hl-theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  if (saved === 'light') {
    document.getElementById('themeIcon').textContent = '☀️';
    document.getElementById('themeLabel').textContent = 'LIGHT';
  }
  setTimeout(updateMatrixOpacity, 50);
})();

/* ============ SHARED UTILITIES ============ */
function showOnly(id) {
  const ids = [
    'hubScreen','g1HomeScreen','g1GameScreen','g1_levelComplete','g1_gameOverScreen',
    'g2HomeScreen','g2GameScreen','g2_completeScreen'
  ];
  ids.forEach(i => {
    const el = document.getElementById(i);
    if (el) { i === id ? el.classList.remove('hidden') : el.classList.add('hidden'); }
  });
}
function backToHub() { showOnly('hubScreen'); }
function showG1Home() { g1_lbPanelVisible=false; document.getElementById('g1_lbPanel').style.display='none'; showOnly('g1HomeScreen'); }
function showG2Home() { showOnly('g2HomeScreen'); }

let soundOn = true;
const _ac = new (window.AudioContext || window.webkitAudioContext)();
function _tone(freq, dur, type='sine', vol=0.15, delay=0) {
  if (!soundOn) return;
  try {
    const o = _ac.createOscillator(), g = _ac.createGain();
    o.connect(g); g.connect(_ac.destination);
    o.type=type; o.frequency.setValueAtTime(freq, _ac.currentTime+delay);
    g.gain.setValueAtTime(vol, _ac.currentTime+delay);
    g.gain.exponentialRampToValueAtTime(0.001, _ac.currentTime+delay+dur);
    o.start(_ac.currentTime+delay); o.stop(_ac.currentTime+delay+dur);
  } catch(e){}
}
const SFX = {
  correct: () => { _tone(523,.08,'square',.12); _tone(659,.08,'square',.12,.1); _tone(784,.15,'square',.12,.2); },
  wrong:   () => { _tone(200,.2,'sawtooth',.12); _tone(150,.2,'sawtooth',.1,.2); },
  levelup: () => [523,659,784,1047].forEach((f,i)=>_tone(f,.12,'square',.13,i*.1)),
  gameover:() => { const o=_ac.createOscillator(),g=_ac.createGain(); o.connect(g);g.connect(_ac.destination); o.type='sawtooth'; o.frequency.setValueAtTime(300,_ac.currentTime); o.frequency.linearRampToValueAtTime(80,_ac.currentTime+0.8); g.gain.setValueAtTime(.2,_ac.currentTime); g.gain.exponentialRampToValueAtTime(.001,_ac.currentTime+.9); o.start(); o.stop(_ac.currentTime+.9); },
  streak:  () => [659,784,880,1047].forEach((f,i)=>_tone(f,.1,'square',.15,i*.08)),
  tick:    () => _tone(880,.05,'sine',.05),
  countdown:()=> _tone(440,.15,'square',.1),
  go:      () => _tone(880,.2,'square',.15),
};
function playSound(type) { if (soundOn && SFX[type]) SFX[type](); }
function toggleSound() {
  soundOn=!soundOn;
  document.getElementById('soundBtn').textContent = soundOn ? '🔊 SFX' : '🔇 SFX';
  const lbl = document.getElementById('g2_soundLabel');
  if (lbl) lbl.textContent = soundOn ? 'ON' : 'OFF';
}

const confC = document.getElementById('confettiCanvas');
const confX = confC.getContext('2d');
confC.width = window.innerWidth; confC.height = window.innerHeight;
window.addEventListener('resize',()=>{confC.width=window.innerWidth;confC.height=window.innerHeight;});
let confParticles = [];
function launchConfetti() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const colors = isDark
    ? ['#00ff41','#00e5ff','#ff3aac','#ffdd00','#ff6b00']
    : ['#44624a','#8ba888','#f1ebe1','#c9a96e','#e8d5b7'];
  for (let i=0;i<130;i++) confParticles.push({
    x:Math.random()*confC.width, y:-10,
    w:7+Math.random()*8, h:4+Math.random()*4,
    color:colors[Math.floor(Math.random()*colors.length)],
    vx:(Math.random()-.5)*6, vy:3+Math.random()*5,
    rot:Math.random()*360, rotV:(Math.random()-.5)*8, life:1
  });
  _animConf();
}
function _animConf() {
  if (!confParticles.length) { confX.clearRect(0,0,confC.width,confC.height); return; }
  confX.clearRect(0,0,confC.width,confC.height);
  confParticles = confParticles.filter(p=>p.life>.01);
  confParticles.forEach(p=>{
    p.x+=p.vx; p.y+=p.vy; p.rot+=p.rotV; p.vy+=.1; p.life-=.008;
    confX.save(); confX.globalAlpha=p.life; confX.translate(p.x,p.y);
    confX.rotate(p.rot*Math.PI/180); confX.fillStyle=p.color;
    confX.fillRect(-p.w/2,-p.h/2,p.w,p.h); confX.restore();
  });
  requestAnimationFrame(_animConf);
}

function flashScreen(type) {
  const f = document.getElementById('screenFlash');
  f.className = 'flash-'+type; f.style.opacity='1';
  setTimeout(()=>{f.style.opacity='0';f.className='';},300);
}

(function(){
  const cv=document.getElementById('matrixCanvas');
  const ctx=cv.getContext('2d');
  cv.width=window.innerWidth; cv.height=window.innerHeight;
  const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%^&*()アイウエオカキクケコ';
  const fs=14; let cols=Math.floor(cv.width/fs); let drops=Array(cols).fill(1);
  setInterval(()=>{
    ctx.fillStyle='rgba(10,14,10,0.05)'; ctx.fillRect(0,0,cv.width,cv.height);
    ctx.fillStyle='rgba(0,255,65,0.45)'; ctx.font=fs+'px monospace';
    for(let i=0;i<drops.length;i++){
      ctx.fillText(chars[Math.floor(Math.random()*chars.length)],i*fs,drops[i]*fs);
      if(drops[i]*fs>cv.height&&Math.random()>.975)drops[i]=0;
      drops[i]++;
    }
  },50);
  window.addEventListener('resize',()=>{cv.width=window.innerWidth;cv.height=window.innerHeight;cols=Math.floor(cv.width/fs);drops=Array(cols).fill(1);});
})();

function startCountdown(cb) {
  const ov=document.getElementById('countdownOverlay');
  const ne=document.getElementById('countdownNumber');
  let c=3; ov.classList.add('active'); ne.textContent=c; ne.classList.add('pop'); playSound('countdown');
  const iv=setInterval(()=>{
    c--; ne.classList.remove('pop'); void ne.offsetWidth;
    if(c>0){ne.textContent=c;ne.classList.add('pop');playSound('countdown');}
    else{ne.textContent='GO!';ne.classList.add('pop');playSound('go');clearInterval(iv);setTimeout(()=>{ov.classList.remove('active');cb();},700);}
  },900);
}

function showHub_Leaderboard() {
  const el = document.getElementById('hub_lb');
  if (el.style.display==='none'||!el.style.display) {
    const board=JSON.parse(localStorage.getItem('hl-lb-g1')||'[]');
    const list=document.getElementById('hub_lbList');
    list.innerHTML = board.length ? board.map((e,i)=>`<div class="lb-row"><span class="lb-rank">${['🥇','🥈','🥉','4️⃣','5️⃣'][i]}</span><span class="lb-name">${e.name}</span><span class="lb-score">${e.score} PTS</span><span class="lb-level">LVL ${e.level}</span></div>`).join('') : '<p class="lb-empty">> NO RECORDS YET</p>';
    el.style.display='block';
  } else el.style.display='none';
}

/* ============ GAME 1 ============ */
const G1_Q = [
  {type:'text', question:'Translate: "Komputer"', answer:'computer'},
  {type:'text', question:'Translate: "Jaringan"', answer:'network'},
  {type:'text', question:'Translate: "Keyboard"', answer:'keyboard'},
  {type:'text', question:'Translate: "Mouse"', answer:'mouse'},
  {type:'text', question:'Translate: "Layar"', answer:'screen'},
  {type:'text', question:'Translate: "Perangkat Lunak"', answer:'software'},
  {type:'text', question:'Translate: "Basis Data"', answer:'database'},
  {type:'text', question:'Translate: "Pengguna"', answer:'user'},
  {type:'text', question:'Translate: "Sandi"', answer:'password'},
  {type:'text', question:'Translate: "Peramban"', answer:'browser'},
  {type:'mc', question:'Fix: "He go to school"', answer:'He goes to school', choices:['He go to school','He goes to school','He going to school','He gone to school']},
  {type:'mc', question:'Fix: "She eat rice"', answer:'She eats rice', choices:['She eat rice','She eaten rice','She eats rice','She eating rice']},
  {type:'mc', question:'Fix: "They was happy"', answer:'They were happy', choices:['They was happy','They are happy','They were happy','They is happy']},
  {type:'mc', question:'Fix: "I am study now"', answer:'I am studying now', choices:['I am study now','I am studied now','I am studies now','I am studying now']},
  {type:'mc', question:'Fix: "He have a laptop"', answer:'He has a laptop', choices:['He have a laptop','He having a laptop','He has a laptop','He had a laptop']},
  {type:'mc', question:'What is the meaning of "Encryption"?', answer:'Data protection', choices:['Data deletion','Data protection','Data transfer','Data backup']},
  {type:'mc', question:'Complete: CYB_RSEC_RITY', answer:'Cybersecurity', choices:['Cyberservice','Cybersecurity','Cybersociety','Cybersensory']},
  {type:'text', question:'Translate: "Kecerdasan Buatan"', answer:'artificial intelligence'},
  {type:'mc', question:'Fix: "The system have crashed"', answer:'The system has crashed', choices:['The system have crashed','The system had crashed','The system has crashed','The system is crashed']},
  {type:'mc', question:'What device is used to connect networks?', answer:'Router', choices:['Monitor','Keyboard','Router','Speaker']},
  {type:'text', question:'Translate: "Pengembangan Perangkat Lunak"', answer:'software development'},
  {type:'mc', question:'Fix: "She do not understand coding"', answer:'She does not understand coding', choices:['She do not understand coding','She does not understand coding','She did not understands coding','She doing not understand coding']},
  {type:'mc', question:'What does CPU stand for?', answer:'Central Processing Unit', choices:['Core Power Unit','Central Processing Unit','Computer Program Utility','Control Panel Unit']},
  {type:'mc', question:'Complete: ALGOR_THM', answer:'Algorithm', choices:['Algorythm','Algoritem','Algorithm','Algorhythm']},
  {type:'mc', question:'What is the meaning of "Debugging"?', answer:'Fixing errors', choices:['Writing code','Fixing errors','Running tests','Deleting files']},
];

let g1 = {
  q:0, level:1, total:0, levelScore:0,
  correct:0, wrong:0, lives:3, timer:null, time:10,
  agent:'', username:'', streak:0, powerUps:[], lbVisible:false
};
let g1_lbPanelVisible = false;

function g1_selectAgent(a) {
  g1.agent = a;
  document.getElementById('agentAlpha').classList.toggle('selected', a==='alpha');
  document.getElementById('agentZero').classList.toggle('selected', a==='zero');
}

function g1_startGame() {
  if (!g1.agent) { alert('Choose your agent first!'); return; }
  g1.username = prompt('ENTER YOUR CALLSIGN:') || 'AGENT';
  g1.q=0; g1.level=1; g1.total=0; g1.levelScore=0;
  g1.correct=0; g1.wrong=0; g1.lives=3; g1.streak=0; g1.powerUps=[];
  document.getElementById('g1_usernameDisplay').textContent = g1.username.toUpperCase();
  document.getElementById('g1_avatarDisplay').textContent = g1.agent==='alpha'?'Agent Alpha 👨‍💻':'Agent Zero 👩‍💻';
  showOnly('g1GameScreen');
  g1_updateLives(); g1_renderPowerUps();
  const out = document.getElementById('g1_output');
  out.innerHTML = '<p>> SYSTEM ONLINE...</p><p>> ACCESSING ENGLISH DATABASE...</p>';
  out.innerHTML += `<p>> WELCOME, ${g1.username.toUpperCase()}</p>`;
  document.getElementById('g1_answer').addEventListener('keydown',e=>{ if(e.key==='Enter') g1_checkAnswer(); });
  startCountdown(()=>{ g1_loadQuestion(); g1_startTimer(); });
}

function g1_loadQuestion() {
  const q = G1_Q[g1.q];
  const qEl = document.getElementById('g1_question');
  qEl.classList.remove('glitch-in'); void qEl.offsetWidth; qEl.classList.add('glitch-in');
  qEl.textContent = q.question;
  if (q.type==='mc') {
    document.getElementById('g1_textArea').style.display='none';
    document.getElementById('g1_choicesArea').style.display='block';
    g1_renderChoices(q);
  } else {
    document.getElementById('g1_textArea').style.display='block';
    document.getElementById('g1_choicesArea').style.display='none';
    document.getElementById('g1_answer').value='';
    setTimeout(()=>document.getElementById('g1_answer').focus(),50);
  }
}

function g1_renderChoices(q) {
  const grid = document.getElementById('g1_choicesGrid');
  grid.innerHTML='';
  [...q.choices].sort(()=>Math.random()-.5).forEach(c=>{
    const b=document.createElement('button');
    b.className='choice-btn'; b.textContent=c;
    b.onclick=()=>g1_checkMC(c,q.answer,b);
    grid.appendChild(b);
  });
}

function g1_startTimer() {
  clearInterval(g1.timer);
  g1.time = g1.level<=2 ? 10 : 15;
  if (g1.agent==='alpha') g1.time+=2;
  const tEl=document.getElementById('g1_timer');
  g1.timer = setInterval(()=>{
    tEl.textContent=`Time: ${g1.time}s`;
    tEl.style.color = g1.time<=3 ? 'var(--red)' : 'var(--accent)';
    if(g1.time<=3) playSound('tick');
    g1.time--;
    if(g1.time<0){
      clearInterval(g1.timer);
      g1.wrong++; g1.streak=0; g1_updateStreak();
      g1_log('TIME OUT ❌');
      playSound('wrong'); flashScreen('wrong');
      if(!g1_loseLife()) { g1.q++; g1_updateProgress(); g1_nextStep(); }
    }
  },1000);
}

function g1_updateProgress() {
  document.getElementById('g1_progressBar').style.width=`${(g1.q/G1_Q.length)*100}%`;
  document.getElementById('g1_levelText').textContent=`LEVEL ${g1.level}`;
}

function g1_updateLives() {
  document.getElementById('g1_livesDisplay').textContent='❤️'.repeat(g1.lives)+'🖤'.repeat(3-g1.lives);
}

function g1_loseLife() {
  g1.lives--;
  g1_updateLives();
  if(g1.lives<=0){g1_triggerGameOver();return true;}
  const card=document.getElementById('g1GameScreen');
  card.classList.add('shake'); setTimeout(()=>card.classList.remove('shake'),500);
  return false;
}

function g1_triggerGameOver() {
  clearInterval(g1.timer);
  playSound('gameover'); flashScreen('gameover');
  g1_saveScore();
  document.getElementById('g1_go_score').textContent=g1.total;
  document.getElementById('g1_go_level').textContent=g1.level;
  showOnly('g1_gameOverScreen');
}

function g1_handleCorrect() {
  g1.correct++; g1.streak++;
  playSound(g1.streak>=3?'streak':'correct'); flashScreen('correct');
  g1_updateStreak();
  const msgs=['ACCESS GRANTED ✅','SYSTEM UNLOCKED 🔓','DATA VERIFIED 📁','FIREWALL BYPASSED 🔥'];
  g1_log(msgs[Math.floor(Math.random()*msgs.length)]);
  let pts=g1.agent==='zero'?15:10;
  if(g1.streak>=3){pts+=5;g1_log('🔥 STREAK BONUS +5 PTS!');}
  g1.total+=pts; g1.levelScore+=pts;
  document.getElementById('g1_score').textContent=`Score: ${g1.total}`;
}

function g1_handleWrong(ans) {
  g1.wrong++; g1.streak=0; g1_updateStreak();
  playSound('wrong'); flashScreen('wrong');
  const msgs=['ACCESS DENIED ❌','SECURITY ALERT 🚨','INVALID COMMAND ⚠️','CONNECTION FAILED 🔌'];
  g1_log(msgs[Math.floor(Math.random()*msgs.length)]);
  g1_log(`Correct: ${ans}`);
  return g1_loseLife();
}

function g1_checkAnswer() {
  const inp=document.getElementById('g1_answer');
  const ua=inp.value.toLowerCase().trim();
  const ca=G1_Q[g1.q].answer.toLowerCase();
  if(ua===ca) g1_handleCorrect();
  else { if(g1_handleWrong(G1_Q[g1.q].answer)){inp.value='';return;} }
  inp.value=''; g1.q++; g1_updateProgress(); clearInterval(g1.timer); g1_nextStep();
}

function g1_checkMC(sel, correct, btn) {
  document.querySelectorAll('#g1_choicesGrid .choice-btn').forEach(b=>b.disabled=true);
  if(sel===correct){ btn.classList.add('correct'); g1_handleCorrect(); }
  else {
    btn.classList.add('wrong');
    document.querySelectorAll('#g1_choicesGrid .choice-btn').forEach(b=>{if(b.textContent===correct)b.classList.add('correct');});
    if(g1_handleWrong(correct)) return;
  }
  g1.q++; g1_updateProgress(); clearInterval(g1.timer);
  setTimeout(()=>g1_nextStep(),700);
}

function g1_nextStep() {
  if(g1.q%5===0 && g1.q<G1_Q.length){ playSound('levelup'); g1_showLevelComplete(); }
  else if(g1.q<G1_Q.length){ g1_loadQuestion(); g1_startTimer(); }
  else g1_finishGame();
}

function g1_showLevelComplete() {
  document.getElementById('g1_completeText').textContent=`LEVEL ${g1.level} COMPLETE ✅`;
  document.getElementById('g1_lc_level').textContent=g1.level;
  document.getElementById('g1_lc_total').textContent=g1.total;
  document.getElementById('g1_lc_correct').textContent=`${g1.correct}/5`;
  document.getElementById('g1_lc_wrong').textContent=g1.wrong;
  g1_showBadge(g1.correct,5);
  const rw=g1_grantReward();
  document.getElementById('g1_rewardText').textContent=`🎁 REWARD: ${rw}`;
  g1.levelScore=0; g1.correct=0; g1.wrong=0; g1.level++;
  document.getElementById('g1_nextBtn').style.display='inline-block';
  document.getElementById('g1_homeBtn').style.display='none';
  launchConfetti();
  showOnly('g1_levelComplete');
}

function g1_finishGame() {
  clearInterval(g1.timer);
  playSound('levelup'); g1_saveScore(); launchConfetti();
  document.getElementById('g1_completeText').textContent='MISSION COMPLETE 🎉';
  document.getElementById('g1_lc_level').textContent='5';
  document.getElementById('g1_lc_total').textContent=g1.total;
  document.getElementById('g1_lc_correct').textContent=`${g1.correct}/5`;
  document.getElementById('g1_lc_wrong').textContent=g1.wrong;
  document.getElementById('g1_rewardText').textContent='';
  g1_showBadge(g1.correct,5);
  document.getElementById('g1_nextBtn').style.display='none';
  document.getElementById('g1_homeBtn').style.display='inline-block';
  showOnly('g1_levelComplete');
}

function g1_showBadge(c,t) {
  const b = c===t?{icon:'🏆',label:'PERFECT HACK!',desc:'All correct!'}
    : c>=t*.8?{icon:'🥇',label:'ELITE AGENT',desc:'80%+ correct!'}
    : c>=t*.6?{icon:'🥈',label:'FIELD AGENT',desc:'60%+ correct!'}
    : {icon:'🥉',label:'TRAINEE',desc:'Keep practicing!'};
  document.getElementById('g1_badgeDisplay').innerHTML=`<span class="badge-icon">${b.icon}</span><span class="badge-label">${b.label}</span><span class="badge-desc">${b.desc}</span>`;
}

function g1_grantReward() {
  const types=['time','skip','life'];
  const t=types[Math.floor(Math.random()*types.length)];
  g1.powerUps.push(t); g1_renderPowerUps();
  return {time:'⏱️ +10 Seconds',skip:'⏭️ Skip Question',life:'💚 Extra Life'}[t];
}

function g1_renderPowerUps() {
  document.getElementById('g1_powerUpBar').innerHTML = g1.powerUps.map((p,i)=>`<button class="pu-btn" onclick="g1_usePowerUp(${i})" title="${{time:'+10s',skip:'Skip',life:'+Life'}[p]}">${{time:'⏱️',skip:'⏭️',life:'💚'}[p]}</button>`).join('');
}

function g1_usePowerUp(i) {
  const t=g1.powerUps[i]; if(!t)return;
  g1.powerUps.splice(i,1); g1_renderPowerUps();
  if(t==='time'){g1.time+=10;g1_log('⏱️ +10 SECONDS!');playSound('correct');}
  else if(t==='skip'){g1_log('⏭️ QUESTION SKIPPED!');clearInterval(g1.timer);g1.q++;g1_updateProgress();g1_nextStep();playSound('levelup');}
  else if(t==='life'){if(g1.lives<3)g1.lives++;g1_updateLives();g1_log('💚 EXTRA LIFE!');playSound('correct');}
}

function g1_updateStreak() {
  const el=document.getElementById('g1_streakDisplay');
  if(g1.streak>=2){el.textContent=`🔥 ${g1.streak} STREAK`;el.style.display='block';}
  else el.style.display='none';
}

function g1_log(msg) {
  const out=document.getElementById('g1_output');
  out.innerHTML+=`<p>> ${msg}</p>`; out.scrollTop=out.scrollHeight;
}

function g1_nextLevel() {
  showOnly('g1GameScreen');
  const msgs={2:['LEVEL 2 INITIALIZED 🚀','NEW MISSION DETECTED 📡'],3:['LEVEL 3: GRAMMAR ACTIVE 📘'],4:['LEVEL 4: ADVANCED CYBER ENGLISH 💻'],5:['FINAL MISSION ⚠️ MAXIMUM SECURITY 🔥']};
  if(msgs[g1.level])msgs[g1.level].forEach(m=>g1_log(m));
  document.getElementById('g1_levelText').textContent=`LEVEL ${g1.level}`;
  startCountdown(()=>{g1_loadQuestion();g1_startTimer();});
}

function g1_retryLevel() {
  g1.q=(g1.level-1)*5;
  showOnly('g1GameScreen');
  startCountdown(()=>{g1_loadQuestion();g1_startTimer();});
}

function g1_retryFromGameOver() {
  g1.lives=3; g1.levelScore=0; g1.correct=0; g1.wrong=0; g1.streak=0;
  g1.q=(g1.level-1)*5;
  showOnly('g1GameScreen');
  g1_updateLives(); g1_updateStreak();
  g1_log('REBOOTING SYSTEM... 🔄');
  g1_log('LIVES RESTORED ❤️❤️❤️');
  startCountdown(()=>{g1_loadQuestion();g1_startTimer();});
}

function g1_goHome() { clearInterval(g1.timer); showOnly('g1HomeScreen'); }

function g1_saveScore() {
  const b=JSON.parse(localStorage.getItem('hl-lb-g1')||'[]');
  b.push({name:g1.username.toUpperCase(),score:g1.total,level:g1.level,date:new Date().toLocaleDateString()});
  b.sort((a,z)=>z.score-a.score); b.splice(5);
  localStorage.setItem('hl-lb-g1',JSON.stringify(b));
}

function g1_toggleLeaderboard() {
  g1_lbPanelVisible=!g1_lbPanelVisible;
  const p=document.getElementById('g1_lbPanel');
  if(g1_lbPanelVisible){
    const b=JSON.parse(localStorage.getItem('hl-lb-g1')||'[]');
    document.getElementById('g1_lbList').innerHTML=b.length?b.map((e,i)=>`<div class="lb-row"><span class="lb-rank">${['🥇','🥈','🥉','4️⃣','5️⃣'][i]}</span><span class="lb-name">${e.name}</span><span class="lb-score">${e.score} PTS</span><span class="lb-level">LVL ${e.level}</span></div>`).join(''):'<p class="lb-empty">> NO RECORDS YET</p>';
    p.style.display='block';
  } else p.style.display='none';
}

/* ============ GAME 2 ============ */
const G2_Q = [
  {question:'A fruit that is yellow and curved',answer:'banana'},
  {question:'An animal known for its loud roar and mane',answer:'lion'},
  {question:'The color of the sky on a clear day',answer:'blue'},
  {question:'You drink this when you are thirsty',answer:'water'},
  {question:'Opposite of night',answer:'day'},
  {question:'A tool used to cut paper or fabric',answer:'scissors'},
  {question:'The star at the center of our solar system',answer:'sun'},
  {question:'A musical instrument with black and white keys',answer:'piano'},
  {question:'You read this to get the daily news',answer:'newspaper'},
  {question:'A flying vehicle with wings and jet engines',answer:'airplane'},
  {question:'The planet we live on',answer:'earth'},
  {question:'A cold dessert made from milk and sugar',answer:'icecream'},
  {question:'A place where books are kept and borrowed',answer:'library'},
  {question:'The organ that pumps blood in your body',answer:'heart'},
  {question:'A large body of salt water covering most of Earth',answer:'ocean'},
  {question:'The season when leaves change color and fall',answer:'autumn'},
  {question:'A person who treats sick animals',answer:'vet'},
  {question:'A device you use to take photos',answer:'camera'},
  {question:'An imaginary creature that breathes fire',answer:'dragon'},
  {question:'The fastest land animal on Earth',answer:'cheetah'},
  {question:'The study of stars, planets and outer space',answer:'astronomy'},
  {question:'A doctor who performs surgical operations',answer:'surgeon'},
  {question:'The currency used in the United States',answer:'dollar'},
  {question:'A person who designs buildings',answer:'architect'},
  {question:'The invisible force that keeps us on the ground',answer:'gravity'},
];

let g2 = { q:0, score:0, hints:3, timer:null, time:20 };

function g2_startGame() {
  g2.q=0; g2.score=0; g2.hints=3;
  showOnly('g2GameScreen');
  g2_loadQuestion();
}

function g2_loadQuestion() {
  clearInterval(g2.timer);
  g2.time=20;
  const q=G2_Q[g2.q];
  document.getElementById('g2_question').textContent=q.question;
  document.getElementById('g2_result').textContent='';
  document.getElementById('g2_hintBtn').disabled=false;
  g2_createBoxes(q.answer.length);
  g2_updateUI();
  g2_startTimer();
}

function g2_updateUI() {
  const lvl=Math.floor(g2.q/5)+1, inLvl=g2.q%5;
  document.getElementById('g2_levelBadge').textContent=`LEVEL ${lvl}`;
  document.getElementById('g2_score').textContent=g2.score;
  document.getElementById('g2_progressLabel').textContent=`Question ${g2.q+1} / 25`;
  document.getElementById('g2_levelProgress').textContent=`${inLvl} / 5`;
  document.getElementById('g2_progressFill').style.width=`${(g2.q/25)*100}%`;
}

function g2_startTimer() {
  g2_updateArc(20,20);
  document.getElementById('g2_timerNum').textContent=g2.time;
  g2.timer=setInterval(()=>{
    g2.time--;
    document.getElementById('g2_timerNum').textContent=g2.time;
    g2_updateArc(g2.time,20);
    if(g2.time<=5) playSound('tick');
    if(g2.time<=0){ clearInterval(g2.timer); g2_timeOut(); }
  },1000);
}

function g2_updateArc(cur,max) {
  const r=18,circ=2*Math.PI*r;
  const arc=document.getElementById('g2_timerArc');
  arc.style.strokeDasharray=circ;
  arc.style.strokeDashoffset=circ-(cur/max)*circ;
  arc.style.stroke=cur>5?'var(--accent3)':'var(--red)';
}

function g2_timeOut() {
  const res=document.getElementById('g2_result');
  res.textContent="⏰ TIME'S UP!"; res.style.color='var(--red)';
  playSound('wrong');
  const boxes=document.querySelectorAll('#g2_puzzleBox .letter-box');
  const ans=G2_Q[g2.q].answer.toUpperCase();
  boxes.forEach((b,i)=>{b.value=ans[i];b.classList.add('wrong');});
  setTimeout(()=>{ g2.q++; if(g2.q>=25) g2_showComplete(); else g2_loadQuestion(); },1800);
}

function g2_createBoxes(len) {
  const pb=document.getElementById('g2_puzzleBox');
  pb.innerHTML='';
  for(let i=0;i<len;i++){
    const inp=document.createElement('input');
    inp.className='letter-box'; inp.maxLength=1;
    inp.setAttribute('autocomplete','off'); inp.setAttribute('autocorrect','off'); inp.setAttribute('spellcheck','false');
    inp.addEventListener('input',function(){
      this.value=this.value.replace(/[^a-zA-Z]/g,'').toUpperCase();
      if(this.value.length===1){const n=this.nextElementSibling;if(n)n.focus();}
    });
    inp.addEventListener('keydown',function(e){
      if(e.key==='Backspace'&&!this.value){const p=this.previousElementSibling;if(p){p.focus();p.value='';}}
      if(e.key==='Enter') g2_checkAnswer();
    });
    pb.appendChild(inp);
  }
  setTimeout(()=>pb.querySelector('.letter-box')?.focus(),80);
}

function g2_getAnswer() {
  return [...document.querySelectorAll('#g2_puzzleBox .letter-box')].map(b=>b.value).join('').toLowerCase();
}

function g2_checkAnswer() {
  const user=g2_getAnswer();
  const correct=G2_Q[g2.q].answer.toLowerCase();
  const res=document.getElementById('g2_result');
  const boxes=document.querySelectorAll('#g2_puzzleBox .letter-box');
  if(user.length<correct.length){res.textContent='⚠ Fill all boxes first!';res.style.color='var(--muted)';return;}
  if(user===correct){
    clearInterval(g2.timer);
    boxes.forEach(b=>b.classList.add('correct'));
    const bonus=g2.time>0?Math.floor(g2.time/2):0;
    g2.score+=10+bonus;
    res.textContent=`✅ CORRECT! +${10+bonus} pts`;
    res.style.color='#00ff88';
    playSound('correct');
    const prevLvl=Math.floor(g2.q/5);
    g2.q++;
    if(g2.q>=25){ launchConfetti(); setTimeout(g2_showComplete,1100); }
    else{
      if(Math.floor(g2.q/5)>prevLvl){ playSound('levelup'); launchConfetti(); document.getElementById('levelFlash').classList.add('show'); setTimeout(()=>document.getElementById('levelFlash').classList.remove('show'),400); }
      setTimeout(g2_loadQuestion,900);
    }
  } else {
    boxes.forEach(b=>b.classList.add('wrong'));
    setTimeout(()=>boxes.forEach(b=>b.classList.remove('wrong')),400);
    res.textContent='❌ WRONG! Try again.'; res.style.color='var(--red)';
    playSound('wrong');
  }
}

function g2_useHint() {
  if(g2.hints<=0)return;
  const ans=G2_Q[g2.q].answer.toUpperCase();
  const boxes=document.querySelectorAll('#g2_puzzleBox .letter-box');
  let filled=false;
  boxes.forEach((b,i)=>{ if(!b.value&&!filled){ b.value=ans[i]; b.classList.add('correct'); filled=true; } });
  if(filled){
    g2.hints--;
    const t=document.getElementById('g2_hintToast');
    t.textContent=`Hint used! ${g2.hints} left`;
    t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),2000);
    if(g2.hints<=0)document.getElementById('g2_hintBtn').disabled=true;
  }
}

function g2_showComplete() {
  clearInterval(g2.timer);
  document.getElementById('g2_finalScore').textContent=g2.score;
  playSound('levelup'); launchConfetti();
  showOnly('g2_completeScreen');
}

function g2_goHome() { clearInterval(g2.timer); showOnly('g2HomeScreen'); }
