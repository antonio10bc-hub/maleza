const fs=require('fs'),vm=require('vm');const A=require('assert');const R=__dirname+'/../';
const x=vm.createContext({console,Math});vm.runInContext(fs.readFileSync(R+'piezas.js','utf8')+fs.readFileSync(R+'sala.js','utf8').split('const Sala = ')[0]+';globalThis.X={Reglas,T_VER,T_TURNO,ENFRIA,elegible}',x);
const {Reglas:L}=x.X;const id=i=>'j'+String(i).padStart(11,'0');const mundo={cuantas:12,sitios:(n)=>Array.from({length:n},()=>({x:Math.random()*100,y:Math.random()*100}))};
let r=L.nueva();for(let i=0;i<10;i++)A(L.entra(r,id(i),'Ana'));A(!L.entra(r,id(10),'x'));A.equal(new Set(r.jug.map(j=>j.n)).size,10);A.equal(new Set(r.jug.map(j=>j.c)).size,10);
A(L.empieza(r,mundo,[]));A.equal(r.cajas.length,30);const [a,b,c]=r.jug;
let k=r.cajas[0];L.opera(r,a,{k:'coge',i:k.i});L.opera(r,b,{k:'coge',i:k.i});A(a.ult&&!b.ult,'dos a la vez: solo uno');A.equal(r.cajas.length,29);
L.opera(r,a,{k:'coge',i:r.cajas[0].i});A.equal(r.cajas.length,29,'enfriamiento');for(let i=0;i<110;i++)L.tic(r,.2,mundo,[]);L.opera(r,a,{k:'coge',i:r.cajas[0].i});A(a.enf>0);
for(let i=0;i<250;i++)L.tic(r,.2,mundo,[]);A.equal(r.cajas.length,30,'vuelven');
L.opera(r,a,{k:'seis',seis:['tijera5']});A(!a.seis.includes('tijera5')||a.pz.tijera5,'no se inventan piezas');
b.pz={piedra1:4};b.seis=['piedra1'];L.opera(r,b,{k:'fus',p:'piedra1'});A.equal(JSON.stringify(b.pz),'{"piedra1":1,"piedra2":1}');L.opera(r,b,{k:'fus',p:'__proto__'});
r.oroEn=.1;L.tic(r,.2,mundo,[]);A(r.oro);const enf=a.enf;L.opera(r,a,{k:'coge',i:r.oro.i});A(+a.ult.p.slice(-1)>=3&&a.enf===enf&&!r.oro);
let gana=0,emp=0;for(let q=0;q<300;q++){for(const j of[a,b]){j.ban={};j.pz={piedra1:2,papel2:2,tijera3:2};j.seis=['piedra1','papel2','tijera3','piedra1']}r.queda=9999;r.duelos=[];const ch=a.ch+b.ch;
 L.opera(r,a,{k:'reto',a:b.id});L.opera(r,c,{k:'reto',a:b.id});A.equal(r.duelos[1].fase,'no');A.equal(r.duelos[1].m,'ocupado');L.opera(r,b,{k:'resp',si:true});const d=r.duelos[0];A.equal(d.fase,'juego');A(!('e' in L.publica(r).duelos[0]));let n=0;while(d.fase!=='fin'&&n++<400){if(d.fase==='juego'&&Math.random()<.5){L.opera(r,a,{k:'saca',x:x.X.elegible(d.p[0])});if(Math.random()<.7)L.opera(r,b,{k:'saca',x:x.X.elegible(d.p[1])})}L.tic(r,.5,mundo,[])}A.equal(d.fase,'fin');A(d.g);d.des?emp++:gana++;A.equal(a.ch+b.ch-ch,d.g?1:0);A(a.ban[b.id]>0);L.opera(r,a,{k:'reto',a:b.id});A.equal(r.duelos.at(-1).m,'ocupado');
 }
A(L.sano(JSON.parse(JSON.stringify(L.publica(r)))));const m=JSON.parse(JSON.stringify(r));m.jug[0].seis=['<img>1'];A(!L.sano(m));
r.duelos=[];a.ban={};b.ban={};L.opera(r,a,{k:'reto',a:b.id});L.opera(r,b,{k:'resp',si:true});const h=b.ch;L.opera(r,a,{k:'rinde'});A.equal(b.ch,h+1);r.queda=.1;L.tic(r,.2,mundo,[]);A.equal(r.fase,'fin');
console.log('reglas bien; de 300 combates',gana,'directos y',emp,'con desempate');
