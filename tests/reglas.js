const fs=require('fs'),vm=require('vm');const A=require('assert');const R=__dirname+'/../';
const x=vm.createContext({console,Math});vm.runInContext(fs.readFileSync(R+'piezas.js','utf8')+fs.readFileSync(R+'sala.js','utf8').split('const Sala = ')[0]+';globalThis.X={Reglas,T_VER,T_TURNO,ENFRIA,elegible,TREGUA,Bots}',x);
const {Reglas:L}=x.X;const id=i=>'j'+String(i).padStart(11,'0');const mundo={cuantas:12,sitios:(n)=>Array.from({length:n},()=>({x:Math.random()*100,y:Math.random()*100}))};
let r=L.nueva();for(let i=0;i<30;i++)A(L.entra(r,id(i),'Ana'));A(!L.entra(r,id(30),'x'));A.equal(new Set(r.jug.map(j=>j.n)).size,30);A.equal(new Set(r.jug.map(j=>j.c)).size,30);r.jug.length=10;
A(L.empieza(r,mundo,[]));A.equal(r.cajas.length,30);const [a,b,c]=r.jug;
let k=r.cajas[0];L.opera(r,a,{k:'coge',i:k.i});L.opera(r,b,{k:'coge',i:k.i});A(a.ult&&!b.ult,'dos a la vez: solo uno');A.equal(r.cajas.length,29);
L.opera(r,a,{k:'coge',i:r.cajas[0].i});A.equal(r.cajas.length,29,'enfriamiento');for(let i=0;i<110;i++)L.tic(r,.2,mundo,[]);L.opera(r,a,{k:'coge',i:r.cajas[0].i});A(a.enf>0);
for(let i=0;i<250;i++)L.tic(r,.2,mundo,[]);A.equal(r.cajas.length,30,'vuelven');
L.opera(r,a,{k:'seis',seis:['tijera5']});A(!a.seis.includes('tijera5')||a.pz.tijera5,'no se inventan piezas');
b.pz={piedra1:4};b.seis=['piedra1'];L.opera(r,b,{k:'fus',p:'piedra1'});A.equal(JSON.stringify(b.pz),'{"piedra1":1,"piedra2":1}');L.opera(r,b,{k:'fus',p:'__proto__'});
r.oroEn=.1;L.tic(r,.2,mundo,[]);A(r.oro);const enf=a.enf;L.opera(r,a,{k:'coge',i:r.oro.i});A(+a.ult.p.slice(-1)>=3&&a.enf===enf&&!r.oro);
// Tregua: nadie reta hasta pasados 3 minutos
A.equal(x.X.TREGUA,180);A(r.tregua>0);r.duelos=[];L.opera(r,a,{k:'reto',a:b.id});A.equal(r.duelos.length,0,'en tregua no se reta');while(r.tregua>0)L.tic(r,1,mundo,[]);r.duelos=[];r.jug.forEach(j=>j.ban={});L.opera(r,a,{k:'reto',a:b.id});A.equal(r.duelos[0].fase,'reto');r.duelos=[];
let gana=0,emp=0;for(let q=0;q<300;q++){for(const j of[a,b]){j.ban={};j.pz={piedra1:2,papel2:2,tijera3:2};j.seis=['piedra1','papel2','tijera3','piedra1']}r.queda=9999;r.duelos=[];const ch=a.ch+b.ch;
 L.opera(r,a,{k:'reto',a:b.id});L.opera(r,c,{k:'reto',a:b.id});A.equal(r.duelos[1].fase,'no');A.equal(r.duelos[1].m,'ocupado');L.opera(r,b,{k:'resp',si:true});const d=r.duelos[0];A.equal(d.fase,'juego');A(!('e' in L.publica(r).duelos[0]));let n=0;while(d.fase!=='fin'&&n++<400){if(d.fase==='juego'&&Math.random()<.5){L.opera(r,a,{k:'saca',x:x.X.elegible(d.p[0])});if(Math.random()<.7)L.opera(r,b,{k:'saca',x:x.X.elegible(d.p[1])})}L.tic(r,.5,mundo,[])}A.equal(d.fase,'fin');A(d.g);d.des?emp++:gana++;A.equal(a.ch+b.ch-ch,d.g?1:0);A(a.ban[b.id]>0);L.opera(r,a,{k:'reto',a:b.id});A.equal(r.duelos.at(-1).m,'ocupado');
 }
A(L.sano(JSON.parse(JSON.stringify(L.publica(r)))));const m=JSON.parse(JSON.stringify(r));m.jug[0].seis=['<img>1'];A(!L.sano(m));
r.duelos=[];a.ban={};b.ban={};L.opera(r,a,{k:'reto',a:b.id});L.opera(r,b,{k:'resp',si:true});const h=b.ch;L.opera(r,a,{k:'rinde'});A.equal(b.ch,h+1);r.queda=.1;L.tic(r,.2,mundo,[]);A.equal(r.fase,'fin');
// Bots: una partida entera con 1 persona quieta y 5 bots
{const g=L.nueva();L.entra(g,id(0),'Yo');for(let i=1;i<6;i++)L.entra(g,id(i),'Bot').bot=true;A(L.sano(JSON.parse(JSON.stringify(L.publica(g)))));g.dura=30;const mu={...mundo,camp:[50,50],pasa:(p,q)=>q.every(v=>v>-5&&v<105)},pos=new Map();A(L.empieza(g,mu,[]));let antes=0;
 while(g.fase==='juego'){L.tic(g,.2,mu,[...pos.values()]);x.X.Bots.tic(g,.2,mu,pos);if(g.tregua>0)A.equal(g.duelos.length,0);else antes||=g.queda;for(const j of g.jug){A(j.seis.length<=6);for(const p of j.seis)A(j.pz[p]>=j.seis.filter(q=>q===p).length)}}
 A(Math.abs(antes-(1800-180))<2);const bs=g.jug.slice(1);A(bs.every(j=>j.ult),'todos los bots abren cajas');A(bs.reduce((s,j)=>s+j.ch,0)>5,'los bots combaten');A.equal(g.jug[0].ch,0);A(bs.every(j=>j.st.caj>3&&j.st.top<=j.ch));A.equal(g.cmb,g.jug.reduce((s,j)=>s+j.de,0),'cada combate, una derrota');A(Math.abs(g.hecho-1800)<1);L.tic(g,1,mu,[]);A.equal(g.tras,1);A(L.sano(JSON.parse(JSON.stringify(L.publica(g)))));console.log('bots bien; chapas',bs.map(j=>j.ch).join(' '))}
// Zonas: ninguna caja fuera de lo dibujado
{const y=vm.createContext({console,Math});vm.runInContext(fs.readFileSync(R+'mapas.js','utf8')+';globalThis.X={Mapas,dentro,circulo}',y);const{Mapas:Q,dentro,circulo}=y.X;const c=(a,b,r)=>circulo(r).map(p=>[p[0]+a,p[1]+b]);
 const m={r:120,edif:[[[-5,-5],[5,-5],[5,5],[-5,5]]],caminos:[[2,[[-60,0],[-20,0]]]],agua:[],zonas:[c(-40,0,14),c(50,30,20)]};const l=Q.sitios(m,null,Q.cuantas(m));A(l.length>=4);let n=[0,0];for(let i=0;i<30;i++)for(const k of Q.sitios(m,null,8)){const z=m.zonas.findIndex(z=>dentro([k.x,k.y],z));A(z>=0,'caja fuera de zona');n[z]++}A(n[0]&&n[1],'salen en todas');delete m.zonas;A(Q.sitios(m,null,8).length===8);console.log('zonas bien',n.join(' '))}
console.log('reglas bien; de 300 combates',gana,'directos y',emp,'con desempate');
{ // aspecto: camiseta única, valores raros fuera y solo en la sala
  const q=L.nueva();L.entra(q,id(0),'A',{c:3,pi:4,pe:3,so:12});L.entra(q,id(1),'B',{c:3,pi:99,pe:4,so:-1});const [u,v]=q.jug;
  A.deepEqual([u.c,u.pi,u.pe,u.so],[3,4,3,12]);A(v.c!==3&&v.pi===1&&v.pe===0&&v.so===1,'color repetido o valores raros');
  L.opera(q,v,{k:'av',c:3});A(v.c!==3,'no se puede quitar el color a otro');L.opera(q,v,{k:'av',c:7,pi:0,so:0});A.deepEqual([v.c,v.pi,v.so],[7,0,0]);
  L.opera(q,v,{k:'av',c:'x',pi:1.5,so:null});A.deepEqual([v.c,v.pi,v.so],[7,0,0]);
  L.empieza(q,mundo,[]);L.opera(q,v,{k:'av',c:8});A.equal(v.c,7,'en partida no se cambia');console.log('aspecto bien');
}
{const q=L.nueva();L.entra(q,id(0),'A');q.dura=2;L.empieza(q,mundo,[]);A.equal(q.tregua,36,'partida corta, tregua corta')}
{ // caritas: solo combatiendo, valores válidos y sin ametrallar
  const q=L.nueva();L.entra(q,id(0),'A');L.entra(q,id(1),'B');q.dura=30;L.empieza(q,mundo,[]);while(q.tregua>0)L.tic(q,1,mundo,[]);const [u,v]=q.jug;
  L.opera(q,u,{k:'cara',i:1});L.opera(q,u,{k:'reto',a:v.id});const d=q.duelos[0];L.opera(q,u,{k:'cara',i:1});A(!d.c?.[0],'retando aún no');L.opera(q,v,{k:'resp',si:true});
  L.opera(q,u,{k:'cara',i:9});L.opera(q,u,{k:'cara',i:'x'});A(!d.c?.[0]);L.opera(q,u,{k:'cara',i:2});const n=d.c[0].n;A.equal(d.c[0].i,2);L.opera(q,u,{k:'cara',i:3});A.equal(d.c[0].n,n,'demasiado seguidas');
  L.tic(q,1,mundo,[]);L.opera(q,u,{k:'cara',i:3});A.equal(d.c[0].i,3);L.opera(q,v,{k:'cara',i:0});A.equal(d.c[1].i,0);
  const c=JSON.parse(JSON.stringify(L.publica(q)));A(L.sano(c));c.duelos[0].c[1].i=7;A(!L.sano(c),'carita que no existe');console.log('caritas bien');
}
