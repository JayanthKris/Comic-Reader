'use strict';
/* ───────── DEMO COMIC (drawn on the fly, original art) ───────── */
async function buildDemo(){const W=900,H=1300;
  const rnd=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();
  const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#f4ecd8';g.fillRect(0,0,W,H);return[c,g]};
  const FONT='bold 27px "Comic Neue","Comic Sans MS",cursive';
  const wrap=(g,t,mw)=>{const ws=t.split(' '),L=[];let cur='';for(const w of ws){const x=cur?cur+' '+w:w;if(g.measureText(x).width>mw&&cur){L.push(cur);cur=w}else cur=x}L.push(cur);return L};
  const bubble=(g,cx,cy,t,o={})=>{g.font=FONT;const L=wrap(g,t,o.w||300),lh=33,w=Math.max(...L.map(l=>g.measureText(l).width))+44,h=L.length*lh+30,x=cx-w/2,y=cy-h/2;
    g.fillStyle=o.cap?'#ffe27a':'#fff';g.strokeStyle='#111';g.lineWidth=4;g.beginPath();
    if(o.cap)g.rect(x,y,w,h);else g.ellipse(cx,cy,w/2+6,h/2+8,0,0,7);g.fill();if(o.dash)g.setLineDash([9,7]);g.stroke();g.setLineDash([]);
    if(o.tail){g.beginPath();g.moveTo(cx-16,cy+h/2);g.lineTo(o.tail[0],o.tail[1]);g.lineTo(cx+14,cy+h/2-4);g.closePath();g.fill();g.stroke();g.fillStyle='#fff';g.fillRect(cx-14,cy+h/2-8,26,8)}
    g.fillStyle='#111';g.textAlign='center';L.forEach((l,i)=>g.fillText(l,cx,y+34+i*lh-(o.cap?0:2)));g.textAlign='left'};
  const frame=(g,b,paint)=>{g.save();g.beginPath();g.rect(...b);g.clip();paint(g,b);g.restore();g.lineWidth=7;g.strokeStyle='#111';g.strokeRect(...b)};
  const sky=(g,b,c1,c2)=>{const q=g.createLinearGradient(0,b[1],0,b[1]+b[3]);q.addColorStop(0,c1);q.addColorStop(1,c2);g.fillStyle=q;g.fillRect(...b)};
  const sea=(g,b,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(b[0],b[1]+b[3]);for(let x=0;x<=b[2];x+=10)g.lineTo(b[0]+x,b[1]+b[3]*.72+Math.sin(x/38)*10);g.lineTo(b[0]+b[2],b[1]+b[3]);g.fill()};
  const house=(g,x,y,sz,lit)=>{g.fillStyle='#d9d4c7';g.beginPath();g.moveTo(x-sz*.5,y+sz*2.2);g.lineTo(x-sz*.28,y);g.lineTo(x+sz*.28,y);g.lineTo(x+sz*.5,y+sz*2.2);g.fill();g.fillStyle='#b5271f';g.fillRect(x-sz*.42,y+sz*.7,sz*.84,sz*.35);g.fillRect(x-sz*.46,y+sz*1.5,sz*.92,sz*.35);
    g.fillStyle='#222';g.fillRect(x-sz*.3,y-sz*.45,sz*.6,sz*.45);g.fillStyle=lit?'#fff7b0':'#333';g.fillRect(x-sz*.2,y-sz*.36,sz*.4,sz*.27);g.fillStyle='#222';g.beginPath();g.moveTo(x-sz*.36,y-sz*.45);g.lineTo(x,y-sz*.8);g.lineTo(x+sz*.36,y-sz*.45);g.fill()};
  const rain=(g,b,n)=>{g.strokeStyle='rgba(200,220,255,.45)';g.lineWidth=2;for(let i=0;i<n;i++){const x=b[0]+rnd()*b[2],y=b[1]+rnd()*b[3];g.beginPath();g.moveTo(x,y);g.lineTo(x-10,y+30);g.stroke()}};
  const face=(g,cx,cy,r,eye,mouth)=>{g.fillStyle='#e8c39e';g.beginPath();g.arc(cx,cy,r,0,7);g.fill();g.stroke();g.fillStyle='#3a2a1e';g.beginPath();g.arc(cx,cy-r*.25,r*1.02,Math.PI,0);g.fill();
    for(const dx of[-r*.38,r*.38]){g.fillStyle='#fff';g.beginPath();g.arc(cx+dx,cy-r*.05,r*.2,0,7);g.fill();g.stroke();g.fillStyle='#111';g.beginPath();g.arc(cx+dx,cy-r*.05,r*eye,0,7);g.fill()}
    g.fillStyle='#5b1a1a';g.beginPath();g.ellipse(cx,cy+r*.5,r*mouth,r*mouth*1.2,0,0,7);g.fill();g.stroke()};
  const [c1,g1]=mk(),[c2,g2]=mk();
  const A=[40,40,820,480],B=[40,560,400,700],C=[480,560,380,700],D=[40,40,820,360],E=[40,440,820,420],F=[40,900,820,360];
  frame(g1,A,(g,b)=>{sky(g,b,'#0b1330','#27324f');rain(g,b,160);sea(g,b,'#0d2b3a');house(g,b[0]+590,b[1]+90,90,false)});
  frame(g1,B,(g,b)=>{sky(g,b,'#2b2118','#1a130d');g.fillStyle='#4b3524';g.fillRect(b[0]+120,b[1]+80,260,520);g.fillStyle='#120c08';g.fillRect(b[0]+150,b[1]+110,200,490);
    g.fillStyle='#e0a800';g.beginPath();g.moveTo(b[0]+40,b[1]+700);g.lineTo(b[0]+80,b[1]+420);g.lineTo(b[0]+200,b[1]+420);g.lineTo(b[0]+240,b[1]+700);g.fill();g.stroke();g.lineWidth=4;face(g,b[0]+140,b[1]+360,62,.09,.12)});
  frame(g1,C,(g,b)=>{g.fillStyle='#050507';g.fillRect(...b);const q=g.createRadialGradient(b[0]+190,b[1]+330,10,b[0]+190,b[1]+330,260);q.addColorStop(0,'#3a3a44');q.addColorStop(1,'#050507');g.fillStyle=q;g.fillRect(...b);
    g.fillStyle='#16161c';g.beginPath();g.ellipse(b[0]+190,b[1]+400,130,230,0,0,7);g.fill();g.fillStyle='#e8f0ff';for(const dx of[-38,38]){g.beginPath();g.ellipse(b[0]+190+dx,b[1]+300,16,10,0,0,7);g.fill()}});
  bubble(g1,480,150,'Storm Harbor. Eleven forty-eight at night. The lighthouse had been dark for three days.',{cap:true,w:400});
  bubble(g1,350,640,'Tom? Tom, are you in there?',{w:230,tail:[160,860]});
  bubble(g1,670,690,'Don\'t... turn on... the light.',{w:230,tail:[670,820]});bubble(g1,670,1000,'Why does he sound so afraid?',{w:230,dash:true});
  frame(g2,D,(g,b)=>{sky(g,b,'#2a1f3d','#101022');face(g,b[0]+190,b[1]+200,120,.1,.2);g.fillStyle='#e0a800';g.fillRect(b[0]+60,b[1]+300,260,80)});
  frame(g2,E,(g,b)=>{g.fillStyle='#07070a';g.fillRect(...b);const q=g.createRadialGradient(b[0]+600,b[1]+200,10,b[0]+600,b[1]+200,300);q.addColorStop(0,'#3b4a60');q.addColorStop(1,'#07070a');g.fillStyle=q;g.fillRect(...b);
    g.fillStyle='#1b1b22';g.beginPath();g.ellipse(b[0]+600,b[1]+300,140,170,0,0,7);g.fill();g.fillStyle='#fff';for(const dx of[-40,40]){g.beginPath();g.ellipse(b[0]+600+dx,b[1]+240,18,26,0,0,7);g.fill()}
    g.strokeStyle='#27ae9b';g.lineWidth=10;g.beginPath();for(let x=0;x<300;x+=8)g.lineTo(b[0]+40+x,b[1]+390+Math.sin(x/20)*14);g.stroke()});
  frame(g2,F,(g,b)=>{sky(g,b,'#12122a','#3a2d63');sea(g,b,'#0a0a1a');house(g,b[0]+410,b[1]+30,70,true);g.strokeStyle='#fff';g.lineWidth=9;g.beginPath();g.moveTo(b[0]+160,b[1]);g.lineTo(b[0]+220,b[1]+90);g.lineTo(b[0]+180,b[1]+100);g.lineTo(b[0]+270,b[1]+230);g.stroke();
    g.font='bold 96px Impact,sans-serif';g.save();g.translate(b[0]+560,b[1]+120);g.rotate(-.12);g.lineWidth=10;g.strokeStyle='#111';g.fillStyle='#e5383b';g.strokeText('BOOM!',0,0);g.fillText('BOOM!',0,0);g.restore()});
  bubble(g2,330,180,'Tom, why not?! Talk to me!',{w:320,tail:[230,300]});
  bubble(g2,350,560,'Because it isn\'t the sea out there, girl... it\'s WATCHING!',{w:380,tail:[560,640]});bubble(g2,300,1010,'Something enormous moved beneath the waves.',{cap:true,w:340});bubble(g2,660,1190,'RUN!',{w:120});
  const n=b=>[b[0]/W,b[1]/H,b[2]/W,b[3]/H];
  const L=(who,text,emotion,intensity,kind='speech',delivery='')=>({who,text,emotion,intensity,kind,orig:'',delivery});
  const pa=[{box:n(A),tension:.45,sfx:['thunder'],lines:[L('Narrator','Storm Harbor. Eleven forty-eight at night. The lighthouse had been dark for three days.','cold',2,'narration'),L('Narrator','And no one had seen old Tom since.','sad',2,'narration')]},
   {box:n(B),tension:.6,sfx:['knock'],lines:[L('Mara','Tom? Tom, are you in there?','nervous',2,'speech','calling out, voice shaking')]},
   {box:n(C),tension:.85,sfx:['heart'],lines:[L('Tom','Don\'t... turn on... the light.','whisper',3,'speech','barely breathing'),L('Mara','Why does he sound so afraid?','fearful',2,'thought')]}];
  const pb=[{box:n(D),tension:.7,sfx:[],lines:[L('Mara','Tom, why not?! Talk to me!','fearful',2)]},
   {box:n(E),tension:.9,sfx:['sting'],lines:[L('Tom','Because it isn\'t the sea out there, girl... it\'s WATCHING!','terrified',3,'speech','shaking'),L('Narrator','Something enormous moved beneath the waves.','menacing',2,'narration')]},
   {box:n(F),tension:1,sfx:['thunder','boom'],lines:[L('Mara','RUN!','shout',3)]}];
  const mkp=async(c,panels)=>{const b=await jpeg(c,.9);return{blob:b,url:URL.createObjectURL(b),w:W,h:H,name:'demo',a:{panels:panels.map(p=>({...p,preset:null}))},state:'ok',slice:null}};
  resetStory();S.demo=true;S.pages=[await mkp(c1,pa),await mkp(c2,pb)];S.genre='Horror Mystery';S.title='The Last Light';S.lang='en-US';S.srcLang='en-US';S.dir='ltr';S.preset='horror';S.kind='comic';
  addChar('Narrator','male','adult');addChar('Mara','female','young','hero','');addChar('Tom','male','old','mentor','gravelly');enterLobby()}
