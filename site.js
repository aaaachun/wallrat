(()=>{
"use strict";
const $=id=>document.getElementById(id);
const D=window.EXHIBIT;
const home="https://aaaachun.github.io/wallrat/";
const num=i=>String(i).padStart(2,"0");
const icon=(id,cls="")=>`<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const button=(cmd,value,label,cls="",pressed,extra="")=>`<button data-do="${cmd}" data-v="${value}" class="${cls}" ${pressed==null?"":`aria-pressed="${pressed}"`} ${extra}>${label}</button>`;
const cycle=(n,l)=>((n%l)+l)%l;
const dialog=$("viewer");
const small=matchMedia("(max-width:700px)");
const reduced=matchMedia("(prefers-reduced-motion:reduce)");
let noticeTimer,scene=0,room=0,day=false,investigate=false,rat=0,turn=0,family=0,face=0,
    lab="heads",heart="SBH00",modal=null,chapter="entrance",returnTo="",lastFocus,overlayTrigger;
const seen=new Set();
const directions=["南面","东面","北面"];
const memory={};
function sprite(group,id,name="",cls=""){
  const {n}=D.atlases[group],file=Math.floor(id/(n*n)),x=id%n,y=Math.floor(id/n)%n;
  return `<span class="art ${cls}" ${name?`role="img" aria-label="${name}"`:'aria-hidden="true"'} style="background-image:url(art/${group}-${file}.webp);background-size:${n*100}% ${n*100}%;background-position:${100*x/(n-1)}% ${100*y/(n-1)}%"></span>`;
}
function note(message){
  const box=$("notice");box.textContent=message;box.hidden=false;
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>box.hidden=true,2800);
}
function replace(anchor){
  if(location.hash!=="#"+anchor){
    try{history.replaceState(null,"","#"+anchor)}catch{}
  }
}
function remember(key,value){
  memory[key]=value;replace(value);
}
function closeMenu(){
  $("nav").classList.remove("open");$("menu").setAttribute("aria-expanded","false");
}
$("menu").onclick=()=>{
  const open=$("nav").classList.toggle("open");
  $("menu").setAttribute("aria-expanded",String(open));
};
document.addEventListener("click",e=>{
  if(!e.target.closest("#menu"))closeMenu();
});
const sections=[...document.querySelectorAll("main>section")];
function scrollState(){
  $("mast").classList.toggle("lowered",scrollY>48);
  const current=sections.filter(s=>s.getBoundingClientRect().top<=innerHeight*.33).pop();
  chapter=current?.id||"entrance";
  for(const a of $("nav").children){
    if(a.hash==="#"+chapter)a.setAttribute("aria-current","location");
    else a.removeAttribute("aria-current");
  }
}
addEventListener("scroll",scrollState,{passive:true});
const scenes=[
  ["entrance","红门","老鼠比殖民地来得早。<br>墙里的世界比老鼠老。","进入墙内","walls"],
  ["letter","异响","等到人听见墙里的声音，<br>它们已经是那里的东西了。","追踪鼠群","rats"],
  ["mother","三头九宫者","一颗在看，一颗在生，<br>还有一颗，正在叫你的名字。","观察母体","mother"]
];
function showScene(i,save=true){
  scene=cycle(i,scenes.length);
  const [file,name,quote,cta,key]=scenes[scene];
  const active=$("entrance").dataset.scene;
  if(String(scene)!==active){
    $("entrance").dataset.scene=String(scene);
    $("backdrop").innerHTML=`<picture>${scene===0?'<source media="(max-width:700px)" srcset="art/portrait.webp">':""}<img id="cover" src="art/${file}.webp" alt="${name}"></picture>`;
  }
  $("lead").innerHTML=quote;
  $("enter").href="#"+key;
  $("enter").querySelector("span").textContent=cta;
  $("slides").innerHTML=scenes.map((s,j)=>button("choose",j,`<span>${num(j+1)}</span>`,"slide",j===scene,`aria-label="插图 ${s[1]}"`)).join("");
  if(save)remember("entrance","entrance/"+(scene+1));
}

function setRoom(index,save=true){
  room=cycle(index,D.rooms.length);
  investigate=false;
  const a=D.rooms[room];
  $("roomList").innerHTML=D.rooms.map((g,i)=>button("room",i,`<small>${num(i+1)}</small>${g.name}<i></i>`,
    "room-option"+(seen.has(i)?" seen":""),room===i)).join("");
  const list=$("roomList"),chosen=list.children[room];
  list.scrollLeft=chosen.offsetLeft-(list.clientWidth-chosen.offsetWidth)/2;
  $("roomNum").textContent="ROOM  "+num(room+1)+" / 13";
  $("roomName").textContent=a.name;
  $("roomSize").textContent=a.size.join(" × ")+" 格　·　"+a.light;
  $("roomIntro").textContent=a.intro;
  $("roomBox").style.aspectRatio=a.w+"/"+a.h;
  $("roomBox").style.setProperty("--wh",a.w/a.h);
  $("spot").style.left=a.point[0]+"%";$("spot").style.top=a.point[1]+"%";
  $("spot").setAttribute("aria-label","调查 · "+a.clue);
  illumination();finding();
  if(save)remember("walls","walls/"+num(room+1));
}
function illumination(){
  const source="art/room-"+num(room+1)+"-"+(day?"day":"lit")+".webp";
  $("roomArt").src=source;
  $("roomArt").alt=D.rooms[room].name+(day?" · 均匀照明":" · 原有光线");
  $("roomStage").style.setProperty("--scene",`url(${source})`);
  $("light").setAttribute("aria-pressed",String(day));
  $("light").querySelector("span").textContent=day?"还原灯光":"开灯";
}
function finding(){
  const a=D.rooms[room];
  $("spot").setAttribute("aria-pressed",String(investigate));
  $("finding").innerHTML=(investigate?`<strong>${icon("mark")} ${a.clue}</strong><p>${a.note}</p>`:
    button("trace","",icon("mark")+(seen.has(room)?"重读线索":"调查亮点"),"investigate"));
  $("found").textContent=seen.size===13?"线索已集齐　13 / 13":"已发现　"+num(seen.size)+" / 13";
  if(seen.has(room))$("roomList").children[room].classList.add("seen");
}

const dossiers=[
  ["窃","粮仓里的访客","它只拿一份粮食，原路带回鼠洞。守在粮堆旁，等不了太久，你就会看见另一只。","粮仓、田地","偷取食物"],
  ["守","离巢最近的守卫","背上的黄绿色囊泡沿着墙根移动。它走得慢，很少离开洞口。你靠近时，它忽然从脚边滑开。","鼠洞周围","守住巢口"],
  ["斗","拖着鬃毛的影子","仓库的门开始出现深深的牙印。巨鼠吃饱时还会绕开人，等它饿了，木门就拦不住它了。","大鼠洞外","饥饿时异常活跃"],
  ["孕","鼠窝里的呼吸","每吞下两份食物，它的腹部就会鼓动。没过多久，鼠窝里又多了一道细小的呼吸声。","卧室、育崽房","繁育与呼唤鼠群"],
  ["母","所有鼠群的源头","探进洞口的三颗头共用一个身体。你还在想它们能不能听懂人话，左边那颗先问起了粮食。","母体九宫","三颗头，各有主张"]
];
function directionButtons(value,cmd){
  return `<div class="toggle">${directions.map((n,i)=>button(cmd,i,n,"",i===value)).join("")}</div>`;
}
function species(index,save=true){
  rat=cycle(index,5);
  const [name,frames]=D.rats[rat],[seal,title,story,home,trait]=dossiers[rat];
  $("species").innerHTML=D.rats.map(([n,arr],i)=>button("rat",i,sprite("colony",arr[0])+n,"",rat===i)).join("");
  $("specimen").innerHTML=`<div class="paper chart">
    <div class="ruler"></div><div class="mapcross"></div>
    <div class="corner">FIG. ${num(rat+1)}　 /　 ${directions[turn]}</div>
    ${button("zoomRat","",sprite("colony",frames[turn],name+" "+directions[turn])+icon("expand"),"ratArt")}
    ${directionButtons(turn,"turn")}</div>
    <article><div class="number">观察记录　/　${num(rat+1)}</div><h3>${name} <em class="seal">${seal}</em></h3>
    <h4>${title}</h4><p>${story}</p>
    <dl><dt>出没地点</dt><dd>${home}</dd><dt>习性</dt><dd>${trait}</dd></dl>
    ${rat===4?'<a class="textLink" href="#mother">查看母体研究 '+icon("arr")+'</a>':button("rat",rat+1,"观察下一种 "+icon("arr"),"textLink")}</article>`;
  if(save)remember("rats","rats/"+(rat+1)+"/"+(turn+1));
}

const headText={
  "窥":"窥在观察。它总能比你先一步察觉动静，也愿意坐下来谈条件。",
  "噬":"噬只在意粮食。这一窝的幼鼠生得快，每一张嘴都在等着下一顿。",
  "嚎":"嚎的声音沿墙传得很远。你话还没说完，附近的鼠群已经到了。"
};
const beats=["空","窥","噬","嚎"];
const alphabet="ESBH";
function chamber(code){
  return ((alphabet.indexOf(code[0])*4+alphabet.indexOf(code[1]))*4+alphabet.indexOf(code[2]))*4+parseInt(code.slice(3),2);
}
function describe(keys){
  const repeated=keys.find(k=>keys.filter(n=>n===k).length>1);
  return repeated?headText[repeated]:"窥负责看，噬负责生，嚎负责叫。三张嘴轮流说话，你得自己决定听哪一张。";
}
function study(save=true){
  const heads=lab==="heads";
  $("studyMode").innerHTML=button("mode","heads","三头九宫者","",heads)+button("mode","heart","母体心脏","",!heads);
  let content="";
  if(heads){
    const [name,types,arr]=D.families[family];
    content=`<div class="labtop">
      ${button("zoomLab","",sprite("colony",arr[face],name+" "+directions[face])+icon("expand"),"stageArt")}
      <div><div class="number">形态　${num(family+1)} / 10</div><h3>${name}</h3><div class="types">${types.split("·").map(n=>sprite("colony",D.heads["窥噬嚎".indexOf(n)][face],"")+n).join("")}</div>
      ${directionButtons(face,"face")}</div></div>
      <p>${describe(types.split("·"))}</p>
      <div class="families">${D.families.map(([n],i)=>button("family",i,n,"",i===family)).join("")}</div>`;
  }else{
    const count=heart.slice(0,3).split("").filter(k=>k!=="E").length;
    content=`<div class="labtop">
      ${button("zoomLab","",sprite("chamber",chamber(heart),"母体心脏")+icon("expand"),"stageArt"+(heart[4]==="0"?" alive":""))}
      <div><div class="number">状态　${String(chamber(heart)+1).padStart(3,"0")} / 256</div><h3>${heart[4]==="1"?"停跳":heart[3]==="1"?"觉醒":"搏动"}</h3>
      <div class="heartcount">三个眼窝已填入 ${count} 个脑</div></div></div>
      <p>${heart[4]==="1"?"心脏停了。贴近些，还能听见墙后有人在敲。":heart[3]==="1"?"第四只眼睛睁开了。你向左移了一步，它也跟着动了一下。":"母体留下的心脏还在跳。换一颗脑，看看它睁开哪只眼。"}</p>
      <div class="eyes">${[0,1,2].map(i=>`<label>眼窝 ${i+1}<select aria-label="眼窝 ${i+1}" data-eye="${i}">${beats.map((n,j)=>`<option value="${alphabet[j]}" ${heart[i]===alphabet[j]?"selected":""}>${n}</option>`).join("")}</select></label>`).join("")}</div>
      <div class="switches">${button("pulse",3,"第四眼","switch",heart[3]==="1")}${button("pulse",4,"停跳","switch",heart[4]==="1")}${button("resetLab","","复原","link")}</div>`;
  }
  $("experiment").innerHTML=content;
  if(save)remember("mother",heads?"mother/"+(family+1)+"/"+(face+1):"mother/heart/"+heart);
}

const books={
  flesh:{atlas:"concept",entries:D.concepts.map(([n,c,frames])=>[n,c,frames.map((a,i)=>[frames.length>1?"方案 "+String.fromCharCode(65+i):"设计稿",a])])},
  objects:{atlas:"collection",entries:D.objects}
};
function setupBook(k){
  const b=books[k];
  b.filter="全部";b.q="";b.all=false;
  b.labels=["全部",...new Set(b.entries.map(g=>g[1]))];
  if(k==="flesh")b.labels.splice(1,0,"多版本");
  $(k+"-list").innerHTML=`<div class="shelf-top"><div class="tabs" id="${k}-labels"></div>
    <label class="find">${icon("find")}<input type="search" autocomplete="off" aria-label="${k==="flesh"?"搜索血肉武器":"搜索物品与建筑"}" placeholder="搜索名称" id="${k}-search"></label></div>
    <div id="${k}-grid" class="cards"></div>
    <div class="more" id="${k}-more"></div>`;
  const search=e=>{if(e.isComposing)return;b.q=e.target.value.trim().toLowerCase();b.all=false;renderBook(k)};
  $(k+"-search").addEventListener("input",search);
  $(k+"-search").addEventListener("compositionend",search);
  renderBook(k);
}
const counts=k=>books[k].entries.reduce((v,a)=>v+a[2].length,0);
function renderBook(k){
  const b=books[k];
  $(k+"-labels").innerHTML=b.labels.map((c,i)=>button("filter",i,c,"",b.filter===c,`data-book="${k}"`)).join("");
  const matches=b.entries.map((_,i)=>i).filter(i=>{
    const g=b.entries[i];
    const eligible=b.filter==="全部"||g[1]===b.filter||(b.filter==="多版本"&&g[2].length>1);
    return eligible&&[g[0],...g[2].map(f=>f[0])].join(" ").toLowerCase().includes(b.q);
  });
  b.matches=matches;
  const set=matches.slice(0,b.all?matches.length:6);
  $(k+"-grid").innerHTML=set.map(i=>{
    const [name,category,views]=b.entries[i],more=views.length>1;
    return button("entry",i,`<span class="plate paper">${sprite(b.atlas,views[0][1])}
      ${more?`<small>${views.length} ${k==="flesh"?"版":"态"}</small>`:""}${icon("expand")}</span>
      <span class="idLine"><span>${name}<small>${category}</small></span>${icon("arr")}</span>`,"card",null,`data-book="${k}"`);
  }).join("")||`<div class="empty">没有找到匹配的图。${button("resetBook",k,"清除筛选","link")}</div>`;
  $(k+"-more").innerHTML=`<span>已展示 ${set.length} / ${matches.length} 组</span>${matches.length>6?button("more",k,(b.all?"收起图集":"展开全部")+" "+icon("next",b.all?"up":"down"),"cta ghost"):""}<span>共 ${counts(k)} 幅${k==="flesh"?"设计稿":"图"}</span>`;
}

const chapters=[
  ["异响","粮仓的账本","殖民地建好没多久，库管来报，粮袋又少了一只。夜里你把耳朵贴在墙上，里面传来细小的刮擦声。","老鼠先发现了这里。墙后还有一个比鼠群更古老的世界，里面的房间比整座殖民地还大。"],
  ["鼠巢","回去的门","鼠群吃得越多，墙上的洞就越大。封住一处，声音便从另一面墙传来。拆开鼠洞，你可以走进墙的里面。","先记住回去的门。但只要穿过隔壁房间，再回头，连门带整间屋子都可能已经消失。"],
  ["蔓延","房子也在长","潮斑变成裂缝。粮食不断被拖走，越来越多的老鼠从大洞里钻出来。宫鼠开始在旧床下筑巢。","有人学会了用粉笔记路。越往深处走，那些记号越不可靠。留在原地的人也开始听见墙里有人说话。"],
  ["母体","先开口的那一颗","三头九宫者从最大的洞里出现。窥在衡量你的条件，噬在清点你的口粮，嚎不愿意等。","你可以选择清剿，或是与母体立下契约。按时交付口粮，鼠群就能成为邻居。洞口会慢慢长成门。"],
  ["之后","他在听","吃鼠肉、接受活体移植、与鼠群长期共处，都会让人发生变化。有人开始听懂鼠语。有人彻夜睡不着。","“墙里有声音。以前是刮擦，现在它们在说一件事。我听懂了，但说不出来。我试过。”"]
];
let leaf=0;
function readChapter(i,save=true){
  leaf=i;
  const [stage,title,p1,p2]=chapters[i];
  $("lore").innerHTML=`<div class="tabs">${chapters.map((ch,j)=>button("page",j,sprite("collection",D.stages[j])+ch[0],"",j===i)).join("")}</div>
    <div class="prose"><div class="number">第 ${num(i+1)} 份记录　 /　 ${stage}</div><h3>${title}</h3><p>${p1}</p><p>${p2}</p>
    ${i===4?`<details><summary>揭开三种结局 · 含剧透</summary><p>鼠化到达极限，有人离开已经没有鼠群的殖民地，有人加入墙里的族群。还有一种可能，他会成为母体心脏的第四颗脑。</p><p>“你能听见他在箱子里说话。他问外面今天有没有下雨。没有人敢回答。”</p></details>`:button("page",i+1,"下一份　"+chapters[i+1][0]+icon("arr"),"textLink")}</div>`;
  if(save)remember("archive","archive/"+(leaf+1));
}
function openModal(title,body,kind){
  if(!dialog.open){
    lastFocus=document.activeElement;
    document.body.classList.add("locked");
  }
  dialog.className=kind;
  dialog.innerHTML=`<div class="dialogtop"><h3 id="dialogTitle">${title}</h3><button class="circle" data-do="close" aria-label="关闭">${icon("close")}</button></div>${body}`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function dismiss(){
  if(dialog.open)dialog.close();
}
dialog.addEventListener("close",()=>{
  if(dialog.open)return;
  document.body.classList.remove("locked");
  if(modal&&!overlayTrigger)replace(returnTo);
  overlayTrigger=false;modal=null;
  lastFocus?.focus({preventScroll:true});
});
dialog.addEventListener("click",e=>{
  const r=dialog.getBoundingClientRect();
  if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dismiss();
});
function fullImage(src,title){
  openModal(title,`<div class="blow"><img src="${src}" alt="${title}"></div>`,"large");
}
function fullSprite(group,id,title){
  openModal(title,`<div class="blow paper">${sprite(group,id,title)}</div>`,"large square");
}
function reel(k,i,n=0){
  const book=books[k];
  const [name,c,views]=book.entries[i];
  n=cycle(n,views.length);
  if(!modal)returnTo=k;
  modal={k,i,n};
  const previous=button("adjacent",-1,icon("next","prev"),"circle",null,'aria-label="上一件"');
  const next=button("adjacent",1,icon("next"),"circle",null,'aria-label="下一件"');
  openModal(name,`<div class="sheet">
    <div class="paper focusArt">${previous}${sprite(book.atlas,views[n][1],name+" "+views[n][0])}${next}<small>${num(i+1)} / ${book.entries.length}</small></div>
    <div class="viewDetails"><div class="number">${c}　 /　 ${k==="flesh"?"开发中设计稿":"美术预览"}</div>
    <h4>${views[n][0]}</h4>
    ${views.length>1?`<div class="variants">${views.map(([label,id],j)=>button("variant",j,`<span class="paper">${sprite(book.atlas,id)}</span>${label}`,"",j===n)).join("")}</div>`:""}
    <p>${k==="flesh"?(views.length>1?"切换小图查看不同画稿，最终形态尚未确定。":"当前展示一份画稿，最终形态尚未确定。"):views.length>1?"切换小图，查看同一组的不同方向或状态。":"这是一组独立画稿。"}</p>
    ${button("link","","复制这一页的链接 "+icon("copy"),"textLink")}</div></div>`,"entry");
  replace(k+"/"+(i+1)+"/"+(n+1));
}
function adjacent(dir){
  if(!modal)return;
  const {k,i}=modal,b=books[k],list=b.matches.includes(i)?b.matches:b.entries.map((_,j)=>j);
  reel(k,list[cycle(list.indexOf(i)+dir,list.length)]);
}
function share(){
  const here=memory[chapter]||chapter;
  const url=home+(chapter==="entrance"&&scene===0?"":"#"+here);
  openModal("分享这面墙",`<div class="shareCard">
    <img class="banner" src="art/share.jpg" alt="墙中之鼠">
    <div class="qrRow"><img src="art/qr.png" alt="打开网站首页的二维码"><div><b>扫码进入首页</b>
     <a href="art/poster.jpg" download="墙中之鼠_分享海报.jpg">保存分享海报 ${icon("down")}</a>
     <a href="art/qr.png" download="墙中之鼠_二维码.png">保存二维码 ${icon("down")}</a></div></div>
    <div class="linkline"><input id="linkText" readonly aria-label="当前章节链接" value="${url}">
       ${button("link","","复制链接","cta prime")}</div>
    ${navigator.share?button("native","","使用系统分享 "+icon("share"),"textLink"):""}
    <div class="message" role="status"></div></div>`,"sharing");
}
async function copyLink(native){
  const input=$("linkText"),url=input?input.value:home+location.hash;
  if(native&&navigator.share){
    try{await navigator.share({title:"墙中之鼠",url});return}catch(e){if(e.name==="AbortError")return}
  }
  let ok=false;
  try{await navigator.clipboard.writeText(url);ok=true}catch{}
  if(!ok){
    const field=input||document.createElement("input");
    if(!input){dialog.appendChild(field);field.value=url}
    field.select();
    try{ok=document.execCommand("copy")}catch{}
    if(!input&&ok)field.remove();
  }
  const target=dialog.querySelector(".message")||dialog.querySelector("[data-do=link]");
  if(target)target.textContent=ok?"链接已复制":"请选中链接手动复制";
}

let context,mixer;
async function sound(){
  try{
    if(!context){
      context=new (window.AudioContext||window.webkitAudioContext)();
      mixer=context.createGain();mixer.gain.value=0;mixer.connect(context.destination);
      function oscillator(freq,gain,destination){
        const osc=context.createOscillator(),vol=context.createGain();osc.frequency.value=freq;
        vol.gain.value=gain;osc.connect(vol);vol.connect(destination);osc.start();
      }
      const hum=context.createGain();hum.gain.value=.45;hum.connect(mixer);
      oscillator(.117,.24,hum.gain);
      for(const hz of [55,82.4,110.5,164.7])oscillator(hz,hz>120?.045:.12,hum);
      const buf=context.createBuffer(1,context.sampleRate*7,context.sampleRate);
      const samples=buf.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
      const noise=context.createBufferSource(),tone=context.createBiquadFilter();
      noise.buffer=buf;noise.loop=true;tone.type="lowpass";tone.frequency.value=265;
      oscillator(.071,76,tone.frequency);
      noise.connect(tone);tone.connect(mixer);noise.start();
    }
    if(context.state!=="running")await context.resume();
    const on=$("sound").getAttribute("aria-pressed")!=="true";
    $("sound").setAttribute("aria-pressed",String(on));$("sound").title=on?"关闭环境音":"开启环境音";
    mixer.gain.setTargetAtTime(on?.46:0,context.currentTime,.2);
    if(!on)setTimeout(()=>{if($("sound").getAttribute("aria-pressed")==="false")context.suspend()},1200);
  }catch{note("此浏览器暂时无法播放环境音")}
}
$("sound").onclick=sound;
const canvas=$("dust"),ctx=canvas.getContext("2d");
const specks=Array.from({length:70},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
let anim=0,prevTick=0;
function draw(time){
  anim=0;
  if(reduced.matches||document.hidden||scrollY>$("entrance").offsetHeight)return;
  if(time-prevTick>36){
    prevTick=time;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
    ctx.clearRect(0,0,w,h);
    for(const [a,b,c,d] of specks){
      const t=time/1000,amt=.65+.35*Math.sin(t*.57+d*110);
      const x=(a*.65+.3)*w+Math.sin(2*a+t*.28)*16,y=(1-((b+t*(.007+c*.012))%1))*h;
      ctx.fillStyle="rgba(255,201,118,"+amt*(c*.56+.08)+")";ctx.beginPath();
      ctx.arc(x,y,c*.93+.3,0,Math.PI*2);ctx.fill();
    }
  }
  anim=requestAnimationFrame(draw);
}
function wake(){
  if(!anim&&scrollY<innerHeight*2)anim=requestAnimationFrame(draw);
}
addEventListener("scroll",wake,{passive:true});
document.addEventListener("visibilitychange",()=>{
  if(document.hidden&&context)context.suspend();
  if(!document.hidden&&context&&$("sound").getAttribute("aria-pressed")==="true")context.resume();
  wake();
});
reduced.addEventListener?.("change",()=>{ctx.clearRect(0,0,canvas.width,canvas.height);wake()});
const actions={
  close:dismiss,share,link:()=>copyLink(false),native:()=>copyLink(true),
  scene:v=>showScene(scene+Number(v)),choose:v=>showScene(Number(v)),
  zoomHero:()=>fullImage("art/"+scenes[scene][0]+".webp",scenes[scene][1]),
  zoomMother:()=>fullImage("art/mother.webp","三头九宫者"),
  zoomLetter:()=>fullImage("art/letter.webp","异响"),
  room:v=>setRoom(Number(v)),step:v=>setRoom(room+Number(v)),light:()=>{day=!day;illumination()},
  trace:()=>{investigate=!investigate;seen.add(room);finding()},
  zoomRoom:()=>fullImage($("roomArt").getAttribute("src"),D.rooms[room].name),
  rat:v=>{turn=0;species(Number(v))},turn:v=>{turn=Number(v);species(rat)},
  zoomRat:()=>fullSprite("colony",D.rats[rat][1][turn],D.rats[rat][0]+" · "+directions[turn]),
  mode:v=>{lab=v;study()},face:v=>{face=Number(v);study()},family:v=>{family=Number(v);study()},
  pulse:v=>{const i=Number(v);heart=heart.slice(0,i)+(heart[i]==="1"?"0":"1")+heart.slice(i+1);study()},
  resetLab:()=>{heart="SBH00";study()},
  zoomLab:()=>lab==="heart"?fullSprite("chamber",chamber(heart),"母体心脏"):fullSprite("colony",D.families[family][2][face],D.families[family][0]+" · "+directions[face]),
  page:v=>readChapter(Number(v)),entry:(v,k)=>reel(k,Number(v)),adjacent:v=>adjacent(Number(v)),
  variant:v=>reel(modal.k,modal.i,Number(v)),
  filter:(v,k)=>{const b=books[k];b.filter=b.labels[Number(v)];b.all=false;renderBook(k)},
  more:k=>{
    books[k].all=!books[k].all;renderBook(k);
    if(!books[k].all)$(k).scrollIntoView();
  },
  resetBook:k=>{$(k+"-search").value="";books[k].q="";books[k].filter="全部";renderBook(k)}
};
document.addEventListener("click",e=>{
  const node=e.target.closest("button[data-do]");
  if(!node)return;
  const {do:cmd,v,book}=node.dataset;
  const prev=document.activeElement===node&&e.detail===0;
  actions[cmd](v,book);
  if(prev&&!node.isConnected){
    const parent=dialog.open?dialog:document;
    const replacement=[...parent.querySelectorAll('[data-do="'+cmd+'"]')].find(n=>n.dataset.v===v&&n.dataset.book===book);
    replacement?.focus({preventScroll:true});
  }
});
$("experiment").addEventListener("change",e=>{
  if(!e.target.hasAttribute("data-eye"))return;
  const n=Number(e.target.dataset.eye);
  heart=heart.slice(0,n)+e.target.value+heart.slice(n+1);
  study();$("experiment").querySelectorAll("select")[n].focus({preventScroll:true});
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape")closeMenu();
  if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches("input,textarea,select"))return;
  if(!["ArrowLeft","ArrowRight"].includes(e.key))return;
  const step=e.key==="ArrowLeft"?-1:1;
  if(dialog.open){if(modal)adjacent(step);else return}
  else if(chapter==="entrance")showScene(scene+step);
  else if(chapter==="walls")setRoom(room+step);
  else if(chapter==="rats")species(rat+step);
  else if(chapter==="mother"&&lab==="heads"){family=cycle(family+step,10);study()}
  else if(chapter==="archive")readChapter(cycle(leaf+step,5));
  else return;
  e.preventDefault();
});
function swipe(element,fn){
  let x=0,y=0;
  element.addEventListener("touchstart",e=>{
    x=e.touches.length===1?e.touches[0].clientX:null;
    y=e.touches[0].clientY;
  },{passive:true});
  element.addEventListener("touchend",e=>{
    const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
    if(x!==null&&Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy))fn(dx<0?1:-1);
  },{passive:true});
}
swipe($("entrance"),n=>showScene(scene+n));
swipe($("roomStage"),n=>setRoom(room+n));
swipe(dialog,adjacent);
function route(){
  closeMenu();
  const [section,r,v]=location.hash.slice(1).split("/");
  if(dialog.open){overlayTrigger=true;dismiss();modal=null}
  const index=(n,max)=>/^\d{1,3}$/.test(n)&&Number(n)>=1&&Number(n)<=max?Number(n)-1:0;
  if(!sections.some(s=>s.id===section))return;
  if(r){
    if(section==="entrance")showScene(index(r,3));
    if(section==="walls")setRoom(index(r,13));
    if(section==="rats"){turn=index(v,3);species(index(r,5))}
    if(section==="mother"){
      lab=r==="heart"?"heart":"heads";
      if(lab==="heart")heart=/^[ESBH]{3}[01]{2}$/.test(v)?v:"SBH00";
      else{family=index(r,10);face=index(v,3)}
      study();
    }
    if(section==="archive")readChapter(index(r,5));
  }
  if(r){
    $(section).scrollIntoView({behavior:"instant"});
    if(books[section]){
      overlayTrigger=false;
      const i=index(r,books[section].entries.length);
      reel(section,i,index(v,books[section].entries[i][2].length));
    }
  }
  scrollState();
}
showScene(0,false);setRoom(0,false);species(0,false);study(false);
setupBook("flesh");setupBook("objects");readChapter(0,false);
addEventListener("hashchange",route);
addEventListener("resize",()=>{
  if(innerWidth>980)closeMenu();
  const l=$("roomList"),c=l.children[room];
  l.scrollLeft=c.offsetLeft-(l.clientWidth-c.offsetWidth)/2;
  scrollState();wake();
});
route();scrollState();wake();
})();
