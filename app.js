'use strict';
(()=>{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let fullMotion=!reduce.matches;
const paths={
 calendar:'M5 5h14q2 0 2 2v13H3V7q0-2 2-2M3 10h18M8 3v4m8-4v4M7 14h2m3 0h1m3 0h1M7 17h2m3 0h1',
 gift:'M2 8h20v5H2zM4 13v8h16v-8M12 8v13M12 8C4 8 4 3 7 3q3 0 5 5 2-5 5-5C20 3 20 8 12 8Z',
 check:'M5 12l4 4L19 6',ok:'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9M8 12l3 3 5-6',
 key:'M14 6a5 5 0 1 0 1 6 5 5 0 0 0-1-6ZM8 14l-6 6m3-3 2 2m-5 1 2 2M12 8v.5',
 lock:'M6 10h12q2 0 2 2v8q0 1-2 1H6q-2 0-2-1v-8q0-2 2-2M7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 14v3',
 help:'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9M9.5 9a2.5 2.5 0 1 1 4 2q-1.5.8-1.5 2m0 3v.1',
 group:'M11 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM2 19q0-5 6-5t6 5m1-14a3 3 0 0 1 0 6m1 3q6 0 6 5',
 sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q6 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3ZM16 10l5 5m0-5-5 5',
 spin:'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0M12 3v6m0 6v6M3 12h6m6 0h6M6 6l4 4m4 4 4 4m0-12-4 4m-4 4-4 4',
 arrow:'M4 12h16m-7-7 7 7-7 7',close:'M6 6l12 12M18 6 6 18',down:'M6 9l6 6 6-6',
 next:'M9 5l7 7-7 7',prev:'M15 5l-7 7 7 7',star:'M12 2Q12 12 22 12 12 12 12 22 12 12 2 12 12 12 12 2Z',
 eye:'M2 12Q12-2 22 12 12 26 2 12M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
};
const ico=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65"><path d="${paths[k]}"/></svg>`;
document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=ico(i.dataset.i));
const dialog=$('dialog'), $all=s=>document.querySelectorAll(s);
const art=[[215,224],[623,225],[1036,220],[210,625],[619,626],[1041,625],[209,1033],[617,1034],[1035,1035]];
function praline(n){
 const [x,y]=art[n%9],pos=t=>((t-1254/6.2)/(1254-1254/3.1)*100).toFixed(3)+'%';
 return `<span aria-hidden="true" class="praline v${n%9}" style="--x:${pos(x)};--y:${pos(y)}"></span>`;
}
const order=[0,1,2,3,7,4,5,6,8,5,0,1];
const S={st:null,me:null,pw:null,token:null,adminPw:null,page:0,sound:true,busy:false};
const drawn=()=>S.st?.cfg.phase==='sorteado';
const round=()=>S.st?.cfg.drawId;
const list=()=>S.st?.players||[];
const mine=()=>list().find(p=>p.key===S.me?.key);
const set=(id,html)=>{const el=$(id);if(el._last!==html){el.innerHTML=html;el._last=html}};
const btn=(go,txt,style='gold',icon='')=>`<button class="${style}" data-go="${go}">${icon?ico(icon):''}${txt}</button>`;
let pageFocus=true,lastPoll=0,screen='',timer,holdOff=null;
function toast(text){$('toast').textContent=text;$('toast').classList.add('on');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('on'),4000)}
function close(force=false){
 if(S.busy&&!force)return;
 holdOff?.();holdOff=null;screen='';dialog.close();dialog.replaceChildren();render();
}
function modal(id,body,style=''){
 holdOff?.();holdOff=null;screen=id;
 dialog.className=style;
 dialog.innerHTML=`<button class="round x" data-go="close" aria-label="Fechar">${ico('close')}</button>${body}`;
 if(!dialog.open) dialog.showModal();
 dialog.scrollTop=0;
 dialog.querySelector('input,.gold,[autofocus]')?.focus({preventScroll:true});
}
dialog.oncancel=e=>{e.preventDefault();close()};
function fail(text){if($('error'))$('error').textContent=text;else toast(text)}
function soundIcons(){
 $all('[data-go=sound]').forEach(b=>{b.innerHTML=ico(S.sound?'sound':'mute');b.setAttribute('aria-label',S.sound?'Desativar som':'Ativar som');b.title=b.getAttribute('aria-label')});
}
function render(){
 const n=list().length,op=list().filter(p=>p.opened).length,me=mine(),ad=!!S.adminPw;
 const account=S.me?.name||(ad?'Organizador':'');
 set('account',account?btn('profile',`<b>${esc(account[0].toUpperCase())}</b><span>${esc(account)}</span>${ico('down')}`,'profile'):btn('login','Entrar','outline'));
 const a=!S.st?['poll',S.off?'Tentar novamente':'Abrindo a caixa…','gift',S.off?'Sem conexão':'Conectando…']
 :!me?['login',drawn()?'Entrar para girar':'Entrar na caixa','gift',drawn()?'Use o nome e a senha do cadastro.':'Cada pessoa tem um único giro.']
 :!drawn()?['mine','Meu bombom','gift','Aguardando o sorteio do organizador.']
 :me.opened?['mine','Consultar resultado','eye','Seu giro já foi registrado.']
 :['mine','Girar a roleta','spin','Você tem apenas um giro.'];
 set('action',btn(a[0],a[1],'gold',a[2])+`<div class="sub">${ico('lock')}${a[3]}</div>`);
 if(!S.st){set('tray',`<div class="empty">${S.off?'Não foi possível carregar os bombons.':'Preparando os bombons…'}</div>`);return}
 if(pageFocus&&me){S.page=Math.floor(list().indexOf(me)/12);pageFocus=false}
 const max=Math.max(1,Math.ceil(n/12));S.page=Math.max(0,Math.min(S.page,max-1));
 const start=S.page*12,items=list().slice(start,start+12),cells=[];
 for(let i=0;i<Math.max(8,Math.ceil(items.length/4)*4);i++){
   const p=items[i],k=order[i],own=!!p&&p.key===me?.key;
   if(!p){
     if(!n&&!drawn()){
       cells.push(`<button class="cell invite" style="--i:${i}" data-go="login" aria-label="Entrar na caixa"><span class="cup">${praline(k)}</span></button>`);
       continue;
     }
     cells.push(`<div aria-hidden="true" class="cell vacant"><span class="cup">${ico('star')}</span><span class="name">–</span></div>`);
     continue;
   }
   const title=esc(p.name+(own?' (você)':'')+(p.opened?' • Já girou':''));
   cells.push(`<button class="cell ${own?'own':''}" aria-label="${title}" title="${title}" style="--i:${i}" data-id="${start+i}" data-go="candy"><span class="cup">${praline(k)}${p.opened?'<span class="tick">'+ico('check')+'</span>':''}</span><span class="name">${own?'Você':esc(p.name)}</span></button>`);
 }
 set('tray',cells.join(''));
 set('pages',max>1?`<button aria-label="Caixa anterior" data-go="prev">${ico('prev')}</button>${S.page+1} / ${max}<button aria-label="Próxima caixa" data-go="next">${ico('next')}</button>`:'');
 set('status',`<span>${ico('group')}${n} ${n===1?'participante':'participantes'}</span><span>${ico(drawn()?'ok':'gift')}${drawn()?op+(op===1?' já girou':' já giraram'):'Inscrições abertas'}</span>`);
}
function logout(){S.me=S.pw=S.token=S.adminPw=null;S.page=0;pageFocus=true;close(true)}
async function poll(){
 const seq=++lastPoll;
 try{
   const state=await api('state');
   if(seq!==lastPoll)return;
   const before=round();
   state.players.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
   S.st=state;S.off=false;
   if(S.me&&!mine()){logout();toast('Seu cadastro mudou. Entre novamente.');return}
   if(before!==round()&&before!==undefined){
     pageFocus=true;
     if(['spin','peek','confirm','admin','wait','candy'].includes(screen))close(true);
     toast(drawn()?'Nova rodada disponível.':'Inscrições reabertas.');
   }else if(screen==='spin'&&mine()?.opened&&!S.busy)close();
 }catch{S.off=true}
 render();
}
const norm=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
const keyOf=n=>(norm(n).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'p'+Date.now().toString(36)).slice(0,40);
async function sha(t){return b64(await C.digest('SHA-256',enc.encode(t)))}


/* AUTH_BEGIN */
const enc=new TextEncoder(),dec=new TextDecoder(),C=crypto.subtle;
const b64=b=>{let s='';new Uint8Array(b).forEach(x=>s+=String.fromCharCode(x));return btoa(s)};
const ub64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
async function pwKey(pw,salt){const base=await C.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveKey']);return C.deriveKey({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function lockWith(pw,bytes){const salt=rnd(16),iv=rnd(12),k=await pwKey(pw,salt);return{salt:b64(salt),iv:b64(iv),ct:b64(await C.encrypt({name:'AES-GCM',iv},k,bytes))}}
async function openWith(pw,o){const k=await pwKey(pw,ub64(o.salt));return C.decrypt({name:'AES-GCM',iv:ub64(o.iv)},k,ub64(o.ct))}
async function fpOf(pub){const h=await C.digest('SHA-256',enc.encode(pub));return b64(h).slice(0,22)}
async function makeKeys(pw){
  const kp=await C.generateKey({name:'RSA-OAEP',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['encrypt','decrypt']);
  const pub=b64(await C.exportKey('spki',kp.publicKey)),priv=await C.exportKey('pkcs8',kp.privateKey);
  return{pub,fp:await fpOf(pub),wk:await lockWith(pw,priv)};
}
async function unseal(pw,wk,ct){
  const pk=await C.importKey('pkcs8',await openWith(pw,wk),{name:'RSA-OAEP',hash:'SHA-256'},false,['decrypt']);
  return dec.decode(await C.decrypt({name:'RSA-OAEP'},pk,ub64(ct)));
}

async function api(path,data){
  const r=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{cache:'no-store'});
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok){const e=new Error(j.error||('HTTP '+r.status));e.status=r.status;throw e}
  return j;
}

const decodeSecret=ct=>unseal(S.pw,S.me.wk,ct);
function loginModal(admin=false,preset=''){
 modal('login',`<div class="kicker">Amigolate</div><h2 id="title">${admin?'Organizador':'Entre na caixa'}</h2>
 <p>${admin?'Use a senha do organizador para gerenciar a rodada.':drawn()?'Entre com o nome e a senha que você usou na inscrição.':'Na primeira vez, escolha uma senha exclusiva. Se já entrou, use a mesma senha.'}</p>
 <form id="login">${admin?'':`<label>Seu nome<input name="name" autocomplete="username" value="${esc(preset)}" required maxlength="30" minlength="2"></label>`}
 <label>Senha<input name="pw" type="password" autocomplete="current-password" required></label>
 <p id="error" role="alert"></p><button class="gold" type="submit">Entrar ${ico('arrow')}</button></form>`);
 $('login').onsubmit=e=>{e.preventDefault();signIn(e.target,admin)};
}
async function signIn(form,admin){
 const data=new FormData(form),name=(data.get('name')||'gui').trim().replace(/\s+/g,' '),pw=data.get('pw');
 if(S.busy)return;
 if(!admin&&(name.length<2||!/[a-z0-9]/.test(norm(name))))return fail('Confira seu nome.');
 const b=form.querySelector('button');S.busy=true;b.textContent='Entrando…';b.disabled=true;
 try{
   if(!C) throw Error('Abra o site com HTTPS para entrar.');
   if(['gui','guilherme'].includes(norm(name))){
     try{await api('admin',{password:pw,action:'check'});admin=true}
     catch(e){if(admin||norm(name)==='gui'||e.status!==401)throw e}
   }
   const pname=admin?'Guilherme':name,key=keyOf(pname),token=await sha('amigolate-auth|'+key+'|'+pw);
   let r;
   try{r=await api('login',{key,token})}
   catch(e){
     if(admin&&(e.status===401||(e.status===404&&drawn()))){S.adminPw=pw;close(true);await poll();panel();return}
     if(e.status===401)throw Error('Senha incorreta. Confira o nome e tente de novo.');
     if(e.status!==404)throw e;
     if(drawn())throw Error('Inscrições encerradas. Confira o nome cadastrado.');
     if(pw.length<4)throw Error('Escolha uma senha com pelo menos 4 caracteres.');
     const k=await makeKeys(pw);
     await api('join',{key,name:pname,token,...k});r=await api('login',{key,token});
   }
   S.me=r;S.token=token;S.pw=pw;S.adminPw=admin?pw:null;pageFocus=true;
   close(true);await poll();
   if(admin)panel();else toast(drawn()?'Olá, '+pname+'!':'Seu bombom já está na caixa!');
 }catch(e){fail(({exists:'Esse nome já entrou. Use também o sobrenome.',closed:'Inscrições encerradas.'})[e.message]||e.message)}
 finally{S.busy=false;b.textContent='Entrar';b.disabled=false}
}
/* AUTH_END */

function panel(){
 if(!S.adminPw)return loginModal(true);
 const played=list().filter(x=>x.opened).length;
 modal('admin',`<div class="kicker">Organizador</div><h2 id="title">${drawn()?'Rodada em curso':'Inscrições abertas'}</h2>
 <p>${drawn()?played+' de '+list().length+' pessoas já giraram. Um novo sorteio substitui os resultados de todos.':list().length+' na caixa. São necessárias pelo menos 3 pessoas para sortear.'}</p>
 <div class="roster">${list().map((p,i)=>`<div class="row">${esc(p.name)}${drawn()?'<span>'+(p.opened?'Já girou':p.ready?'Pendente':'Sem envelope')+'</span>':`<button data-go="remove" data-id="${i}" aria-label="Excluir ${esc(p.name)}">${ico('close')}</button>`}</div>`).join('')}</div>
 ${drawn()?btn('redraw','Refazer sorteio')+btn('reopen','Reabrir inscrições','text'):list().length>=3?btn('draw','Sortear agora'):''}
 ${btn('logout','Sair da conta','text')}`,'panel');
}
function confirmAction(action,idx){
 const player=list()[idx],id=round();
 const [title,note]={
   remove:['Retirar da caixa?',(player?.name||'')+' precisará se inscrever novamente.'],
   redraw:['Refazer o sorteio?','Os resultados atuais serão substituídos. Cada pessoa terá um novo giro.'],
   draw:['Sortear agora?','As inscrições serão fechadas e cada pessoa terá um giro.'],
   reopen:['Reabrir inscrições?','Os resultados serão apagados. A roleta ficará indisponível até o próximo sorteio.']
 }[action];
 modal('confirm',`<div class="kicker">Organizador</div><h2 id="title">${title}</h2><p>${esc(note)}</p><div id="error" role="alert"></div>${btn('confirm','Confirmar')+btn('admin','Cancelar','text')}`);
 dialog.querySelector('[data-go=confirm]').onclick=async e=>{
   if(S.busy)return;
   S.busy=true;e.currentTarget.disabled=true;
   try{
     await api('admin',{action,key:player?.key,drawId:id,password:S.adminPw});
     close(true);await poll();if(action==='remove'||action==='reopen')panel();
   }catch(e){close(true);await poll();toast(e.message)}
   finally{S.busy=false}
 };
}
function help(){
 modal('help',`<div class="kicker">Amigolate</div><h2 id="title">Como funciona</h2>
 <ol><li>Entre com seu nome e uma senha exclusiva. Um bombom representa você na caixa.</li>
 <li>Quando o organizador fizer o sorteio, toque no seu bombom e gire a roleta uma vez.</li>
 <li>Segure o botão para ver o nome em segredo. Depois, você pode consultar o mesmo resultado.</li>
 <li>Prepare um chocolate de R$ 50 para a troca em 30/12.</li></ol>${btn('close','Entendi')}`);
}
function candy(i){
 const p=list()[i];if(!p)return;
 if(p.key===mine()?.key)return myTurn();
 modal('candy',`<div class="sample">${praline(order[i%12])}</div><h2 id="title">${esc(p.name)}</h2>
 <p>${drawn()?p.opened?'Já girou a roleta.':'Ainda não girou a roleta.':'Está na caixa de bombons.'}</p>
 ${S.me?btn('close','Voltar à caixa'):btn('as','Entrar com este nome')}`);
 if(!S.me)dialog.querySelector('[data-go=as]').onclick=()=>loginModal(false,p.name);
}
async function myTurn(){
 if(!mine())return loginModal();
 if(!drawn())return modal('wait',`<div class="sample">${praline(order[list().indexOf(mine())%12])}</div><h2 id="title">Você está na caixa!</h2><p>A roleta fica disponível assim que o organizador fizer o sorteio.</p>${btn('close','Voltar à caixa')}`);
 if(!mine().ready)return toast('Peça ao organizador para verificar esta rodada.');
 if(!mine().opened)return wheel();
 const me=S.me,id=round();S.busy=true;
 try{
   const r=await api('login',{key:me.key,token:S.token});
   if(r.drawId!==id||!r.opened||!r.sealed){await poll();return toast('Confira a rodada atual.')}
   const target=await decodeSecret(r.sealed);
   if(S.me===me&&round()===id)reveal(target);
 }catch{toast('Não foi possível consultar. Entre novamente com a sua senha.')}
 finally{S.busy=false}
}
function reveal(target){
 modal('peek',`<div class="kicker">Resultado secreto</div>
 <div class="medal">${praline(1)}</div>
 <h2 id="title">Seu <em>amigolate</em></h2>
 <p>O nome só aparece enquanto você segura o botão.</p>
 <button id="peek" class="gold">${ico('eye')}Segure para revelar</button>
 ${btn('close','Voltar à caixa','text')}`,'result');
 const b=$('peek'),title=$('title'),normal=title.innerHTML,label=b.innerHTML;
 let timeout;
 const hide=()=>{clearTimeout(timeout);b.classList.remove('held');title.innerHTML=normal;b.innerHTML=label};
 const show=()=>{b.classList.add('held');title.textContent=target;b.innerHTML=ico('lock')+'Solte para esconder';clearTimeout(timeout);timeout=setTimeout(hide,5500)};
 b.onpointerdown=e=>{if(e.button!==0||!e.isPrimary)return;e.preventDefault();b.setPointerCapture?.(e.pointerId);show()};
 b.oncontextmenu=e=>e.preventDefault();
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=b.onblur=hide;
 b.onpointermove=e=>{const r=b.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hide()};
 b.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)show()}};
 b.onkeyup=hide;holdOff=hide;
}
window.addEventListener('blur',()=>holdOff?.());
document.addEventListener('visibilitychange',()=>{holdOff?.();if(!document.hidden)poll()});

const tau=Math.PI*2;
let audio;
function unlock(){
 if(!S.sound)return;
 try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{})}catch{}
}
function tone(freq,length,volume,type='sine',delay=0,end=freq){
 if(!audio||!S.sound)return;
 const osc=audio.createOscillator(),amp=audio.createGain(),t=audio.currentTime+delay;
 osc.type=type;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+length);
 amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(volume,t+Math.min(.018,length/7));amp.gain.exponentialRampToValueAtTime(.0001,t+length);
 osc.connect(amp);amp.connect(audio.destination);osc.start(t);osc.stop(t+length+.02);
}
function wheel(){
 modal('spin',`<button class="round sound" data-go="sound" aria-label="Som"></button>
 <div class="stage">
 <div class="eyebrow"><span class="flourish"></span>Giro único<span class="flourish"></span></div>
 <h2 id="title">A roleta de <em>${esc(mine().name)}</em></h2>
 <div class="frame">
 <div class="orbit"><canvas id="wheel" width="1400" height="1400" aria-label="Roleta com os outros participantes"></canvas></div>
 <div class="pin"><svg id="pointer" viewBox="0 0 54 70"><defs><linearGradient id="pg"><stop stop-color="#996230"/><stop offset=".3" stop-color="#fff4bc"/><stop offset=".68" stop-color="#dc9644"/><stop offset="1" stop-color="#784219"/></linearGradient></defs><path d="M27 2 50 23 27 67 4 23Z" fill="url(#pg)" stroke="#ffe8a2" stroke-width="2"/><path d="M27 8 43 23 27 52 11 23Z" fill="#8e1930" stroke="#480716"/><path fill="#ee6670" d="M12 23 27 9v14z"/><path fill="#510719" d="M27 23h15L27 51z"/></svg></div>
 <div class="hub"><span>${praline(7)}</span></div>
 <div class="iris">${ico('lock')}</div>
 </div>
 <div class="spinAction">${btn('begin','Girar agora','gold','spin')}<p id="cue">A roleta se esconde antes de parar.</p><label class="motion"><input id="motion" type="checkbox" ${fullMotion?'checked':''}>Animação completa</label></div>
 </div>`,'cinema');
 dialog.classList.toggle('full',fullMotion);
 $('motion').onchange=()=>{fullMotion=$('motion').checked;dialog.classList.toggle('full',fullMotion)};
 soundIcons();paintWheel();
}
function paintWheel(){
 const cvs=$('wheel'),x=cvs.getContext('2d'),r=cvs.width/2;
 const others=list().filter(p=>p.key!==mine().key);
 const count=Math.max(8,Math.min(20,others.length));
 const n=others.length<count?Math.ceil(count/Math.max(1,others.length))*others.length:count;
 const step=tau/n;
 x.translate(r,r);
 function circle(radius,col,line=0){
   x.beginPath();x.arc(0,0,radius,0,tau);
   if(line){x.strokeStyle=col;x.lineWidth=line;x.stroke()}else{x.fillStyle=col;x.fill()}
 }
 const metal=x.createLinearGradient(-r,-r,r,r);
 ['#63350e','#f1ac4f','#ffebae','#bc6929','#ffdb81','#fff6c7','#c38337','#ffe4a2','#64320d'].forEach((c,i)=>metal.addColorStop(i/8,c));
 circle(698,metal);circle(687,'#63361d');circle(682,metal);circle(674,'#441415');circle(665,'#270709');circle(632,metal);
 const colors=[['#3d0d0e','#a2333a','#69101f'],['#170605','#4d1c12','#2a0d09'],['#812e23','#de945d','#ac5a32'],['#30070e','#781627','#4d0918']];
 x.save();x.rotate(-Math.PI/2-step/2);
 for(let i=0;i<n;i++){
   const ci=i===n-1&&n%4===1?1:i%4;
   const g=x.createRadialGradient(0,0,152,0,0,630);
   colors[ci].forEach((c,j)=>g.addColorStop(j/2,c));
   x.beginPath();x.moveTo(0,0);x.arc(0,0,620,0,step);x.closePath();
   x.fillStyle=g;x.fill();x.strokeStyle='#e2ad66';x.lineWidth=3;x.stroke();
   x.save();x.rotate(step/2);
   x.fillStyle='#ffdaa0';x.beginPath();x.moveTo(550,0);x.lineTo(566,6);x.lineTo(585,0);x.lineTo(566,-6);x.closePath();x.fill();
   const name=others[i%others.length]?.name||'';
   const txt=others.length>20?'✦':name.length>13?name.slice(0,12)+'…':name;
   x.fillStyle='#fff0d6';x.textAlign='center';x.textBaseline='middle';
   x.font='500 '+Math.min(57,Math.floor(step*165))+'px Georgia, serif';
   x.shadowColor='#2c0307';x.shadowBlur=5;x.fillText(txt,384,0,296);
   x.restore();x.rotate(step);
 }
 x.restore();circle(608,'#ffdb873d',2);circle(198,metal);circle(190,'#4c1411');
 for(let i=0;i<60;i++){
   x.rotate(tau/60);x.save();x.translate(654,0);
   x.shadowColor=i%2?'#ff9900':'#ffce7c';x.shadowBlur=14;circle(i%2?6:9,i%2?'#eeac54':'#ffebae');x.restore();
 }
}
async function spin(){
 const id=round(),me=S.me;
 if(screen!=='spin'||!me||S.busy||mine()?.opened)return;
 S.busy=true;unlock();
 const c=$('wheel'),stage=dialog.querySelector('.stage'),b=dialog.querySelector('[data-go=begin]'),pin=$('pointer');
 b.disabled=true;$('motion').disabled=true;b.textContent='Confirmando…';dialog.querySelector('.x').hidden=true;
 try{
   const receipt=await api('opened',{key:me.key,token:S.token,drawId:id});
   if(receipt.drawId!==round()||!receipt.ok||!receipt.sealed||S.me!==me||screen!=='spin')throw Error('stale_draw');
   ++lastPoll;mine().opened=true;render();
   const secret=await decodeSecret(receipt.sealed);
   if(id!==round()||screen!=='spin')return;
   b.textContent='Girando…';$('cue').textContent='Seu giro foi registrado.';
   stage.classList.add('rolling');
   const start=performance.now(),duration=fullMotion?5850:550;
   let tick=-1,last=0;
   if(fullMotion){tone(73,2.8,.11,'sine',0,146);tone(110,3.8,.065,'sine',.2,220)}
   await new Promise(done=>{
    function frame(now){
      if(!c.isConnected)return done();
      const p=Math.max(0,Math.min(1,(now-start)/duration));
      // A animação nunca usa o nome sorteado ou sua posição na roda.
      const t=1-Math.pow(1-p,3)*(1+3*p);
      c.style.transform='rotate('+(!fullMotion?0:-(t*2620+8))+'deg)';
      const idx=Math.floor(t*90);
      if(idx!==tick&&now-last>64&&p<.9&&fullMotion){
        tick=idx;last=now;tone(820+135*p,.048,.045,'triangle',0,420);
        pin.animate([{transform:'rotate(0deg)'},{transform:'rotate(12deg)'},{transform:'rotate(0deg)'}],{duration:76});
      }
      if(p>.66&&!stage.classList.contains('veiled')){stage.classList.add('veiled');b.textContent='Segredo guardado';$('cue').textContent='Prepare-se para espiar.'}
      if(p<1)requestAnimationFrame(frame);else done();
    }
    requestAnimationFrame(frame);
   });
   if(round()!==id||screen!=='spin'||S.me!==me)return;
   await poll();
   if(round()!==id||screen!=='spin'||S.me!==me)return;
   if(S.off)throw Error('offline');
   [392,493.88,587.33,783.99].forEach((f,i)=>tone(f,1.4,.06,'sine',.105*i));
   reveal(secret);
 }catch(e){
   close(true);await poll();
   toast(e.message==='already_opened'?'Você já girou. Consulte o resultado.':e.message==='stale_draw'?'A rodada mudou. Confira a caixa.':mine()?.opened?'Giro registrado. Consulte o resultado.':'Confira a conexão e tente novamente.');
 }finally{S.busy=false}
}

document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-go]');if(!b||b.disabled)return;
 const go=b.dataset.go;
 if(go==='sound'){
   S.sound=!S.sound;soundIcons();
   if(S.sound){unlock();tone(784,.2,.045)}else audio?.suspend().catch(()=>{});
   return;
 }
 if(S.busy)return;
 switch(go){
  case 'close':close();break;
  case 'help':help();break;
  case 'admin':panel();break;
  case 'login':loginModal();break;
  case 'candy':candy(Number(b.dataset.id));break;
  case 'mine':myTurn();break;
  case 'poll':poll();break;
  case 'next':case 'prev':S.page=(S.page+(go==='next'?1:-1)+Math.ceil(list().length/12))%Math.ceil(list().length/12);render();break;
  case 'begin':spin();break;
  case 'logout':logout();break;
  case 'profile':modal('profile',`<div class="kicker">Minha conta</div><h2 id="title">${esc(S.me?.name||'Organizador')}</h2>
  ${S.adminPw?btn('admin','Área do organizador','outline'):''}${btn('logout','Sair da conta','gold')}`);break;
  case 'draw':case 'redraw':case 'reopen':case 'remove':confirmAction(go,Number(b.dataset.id));break;
 }
});
const tray=$('case');
tray.onpointermove=e=>{
 if(e.pointerType!=='mouse'||reduce.matches)return;
 const r=tray.getBoundingClientRect();
 tray.style.setProperty('--rx',6-(e.clientY-r.top)/r.height*6+'deg');
 tray.style.setProperty('--ry',(e.clientX-r.left)/r.width*6-3+'deg');
};
tray.onpointerleave=()=>{tray.style.removeProperty('--rx');tray.style.removeProperty('--ry')};
function ambient(){
 const c=$('dust'),ctx=c.getContext('2d');
 let last=0,width,height;
 const specks=Array.from({length:105},()=>[Math.random(),Math.random(),Math.random()*Math.PI*2,Math.random()*1.45+.4]);
 function light(t){
   if((t-last>42||!last)&&(!dialog.open||!width)){
     last=t;
     if(width!==innerWidth||height!==innerHeight){width=c.width=innerWidth;height=c.height=innerHeight}
     ctx.clearRect(0,0,width,height);
     for(const [x,y,a,r] of specks){
       const xx=x*width+6*Math.sin(t/5000+a),yy=y*height+10*Math.cos(a+t/7000);
       ctx.fillStyle='rgba(251,195,103,'+(.3+.23*Math.sin(a+t/1000))+')';
       ctx.beginPath();ctx.arc(xx,yy,r,0,tau);ctx.fill();
     }
   }
   if(!reduce.matches)requestAnimationFrame(light);
 }
 light(0);
}
soundIcons();render();poll();ambient();
setInterval(()=>{if(!document.hidden&&!S.busy)poll()},5500);
})();
