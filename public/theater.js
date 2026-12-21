// Cena da roleta. A animação só conhece os nomes públicos, nunca o par sorteado.
function cenaAmigolate(surface,nomes) {
 const ctx=surface.getContext('2d',{alpha:false}),TAU=Math.PI*2;
 const {sin,cos,abs,PI,sqrt,pow,max,min}=Math;
 const clamp=x=>min(1,max(0,x)),s=(x,a,b)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
 let seed=78223; const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const make=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const N=nomes.length<7?Math.ceil(7/max(1,nomes.length))*nomes.length:min(nomes.length,28);
 const piece=TAU/max(1,N), tex=make(2048);
 const stage=new Image();stage.src='stage.jpg';
 const sparkle=make(128),cs=sparkle.getContext('2d');
 function gradient(c,x,y,r,colors){const g=c.createRadialGradient(x,y,0,x,y,r);colors.forEach(([k,v])=>g.addColorStop(k,v));return g}
 cs.fillStyle=gradient(cs,64,64,64,[[0,'#ffffef'],[.05,'#fff8d2'],[.13,'#ffcb7acc'],[.36,'#ff8b342e'],[1,'#f6580c00']]);cs.fillRect(0,0,128,128);
 const fog=make(256),fc=fog.getContext('2d');
 fc.fillStyle=gradient(fc,128,128,128,[[0,'#ffe490'],[.22,'#ffa144ac'],[.56,'#f3351136'],[1,'#ff3c0000']]);fc.fillRect(0,0,256,256);
 function dot(c,x,y,r,col){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill()}
 function arc(c,r,width,col){c.beginPath();c.arc(0,0,r,0,TAU);c.strokeStyle=col;c.lineWidth=width;c.stroke()}
 function path(c,p,col,w=0){c.beginPath();for(const v of p)c.lineTo(...v);if(w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}else{c.closePath();c.fillStyle=col;c.fill()}}
 function face(){
  const c=tex.getContext('2d');c.fillStyle='#1c0508';c.fillRect(0,0,2048,2048);c.translate(1024,1024);
  for(let i=0;i<N;i++){
   const ang=i*piece-PI/2, a=piece/2;
   c.save();c.rotate(ang);
   const palette=[['#360711','#a4182b','#640914','#1d0306'],['#140905','#502419','#2d0e08','#120605'],['#4b0508','#c72c32','#680919','#2e0608'],['#230308','#650a21','#37071a','#10040a']];
   const colors=palette[i%4];
   c.beginPath();c.moveTo(0,0);c.arc(0,0,1002,-a,a);c.closePath();
   const g=c.createRadialGradient(0,0,180,0,0,1000);
   [0,.58,.86,1].forEach((v,j)=>g.addColorStop(v,colors[j]));c.fillStyle=g;c.fill();
   c.save();c.clip();
   // Stries fines et ornement gravé.
   for(let j=-24;j<=24;j++){
    let b=j*a/24;
    path(c,[[210*cos(b),210*sin(b)],[980*cos(b),980*sin(b)]],j%3?'#ffdda009':'#ffda9c12',1.5)
   }
   const h=sin(a)*840;
   for(const side of [-1,1]){
     c.save();c.scale(1,side);
     c.beginPath();c.moveTo(300,300*Math.tan(a)-18);c.lineTo(820*cos(a),820*sin(a)-20);
     c.bezierCurveTo(902, h*.91,853,h*.43,951,0);
     c.strokeStyle='#efb75898';c.lineWidth=2.2;c.stroke();
     c.beginPath();c.moveTo(774*cos(a),774*sin(a)-29);c.lineTo(835*cos(a),835*sin(a)-31);c.quadraticCurveTo(875,h*.45,886,h*.39);c.stroke();
     c.restore();
   }
   const d=min(1,10/N);
   c.save();c.translate(856,0);c.scale(d,d);
   path(c,[[-53,0],[-13,-10],[0,-31],[13,-10],[54,0],[13,10],[0,31],[-13,10]],'#eaac55');
   dot(c,0,0,8,'#fff7cb');c.restore();
   const name=N>21?'✧':nomes[i%nomes.length];
   const t=name.length>15?name.slice(0,13)+'…':name;
   const sz=Math.min(85,Math.floor(piece*175));
   c.font=`500 ${sz}px Georgia,serif`;c.textBaseline='middle';c.textAlign='center';
   c.fillStyle='#270b01';c.fillText(t,573,5,394);
   const gold=c.createLinearGradient(0,-38,0,36);['#dd9940','#fff6cb','#ffd994','#fff2b5'].forEach((v,k)=>gold.addColorStop(k/3,v));
   c.fillStyle=gold;c.fillText(t,573,0,394);
   c.restore();
   c.rotate(-a);c.fillStyle='#1f0805';c.fillRect(205,-10,790,21);
   c.fillStyle='#bd7129';c.fillRect(214,-6,798,12);c.fillStyle='#ffdf9a';c.fillRect(215,-5,791,4);
   c.restore();
  }
  for(let j=0;j<13000;j++){
   let t=rand()*TAU,r=sqrt(rand())*1010;
   c.fillStyle=j%2?'#ffcb8d19':'#2b090a33';c.fillRect(cos(t)*r,sin(t)*r,rand()*3,.9);
  }
  arc(c,962,4,'#f5c675');arc(c,952,2,'#bd7d3c');
  arc(c,320,4,'#d69950');arc(c,336,2,'#b27b3c');
 }
 face();
 const engine=make(2),gl=engine.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,premultipliedAlpha:true});
 const rings=56,bulbs=[],vertices=[];
 const mat={gold:1,brass:2,wood:3,velvet:4,face:5,light:6,gem:7,dark:8,leaf:9};
 // Lathed body, stepped metal rims, tapered dividers, bezel and center.
 function emit(p,n,m,group=0,aux=0){vertices.push(...p,...n,m,group,aux)}
 function tri(a,b,c,m,g){
  const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
  let h=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const f=(h[2]<0?-1:1)/(Math.hypot(...h)||1);h=h.map(d=>d*f);
  for(const p of [a,b,c])emit(p,h,m,g)
 }
 function lathe(profile,group=0,offX=0,offY=0,count=160,aux=0){
  for(let j=0;j<profile.length-1;j++){
   let [r0,z0,m]=profile[j],[r1,z1]=profile[j+1],nr=z0-z1,nz=r1-r0,l=Math.hypot(nr,nz);
   let add=(r,z,a)=>emit([offX+r*cos(a),offY+r*sin(a),z],[nr*cos(a)/l,nr*sin(a)/l,nz/l],m,group,aux);
   for(let i=0;i<count;i++){
    const a=TAU*i/count,b=TAU*(i+1)/count;
    add(r0,z0,a);add(r1,z1,a);add(r1,z1,b);add(r1,z1,b);add(r0,z0,b);add(r0,z0,a);
   }
  }
 }
 function rib(r,z,w,m=1,g=0,n=160){
  const a=[];for(let i=0;i<=7;i++){const b=i*PI/7;a.push([r-w*cos(b),z+w*sin(b),m])}lathe(a,g,0,0,n)
 }
 function bead(x,y,z,r,m,group=0,id=0){
  const a=[];for(let i=0;i<=5;i++){let t=i*1.76/5;a.push([r*sin(t),z+r*cos(t),m])}lathe(a,group,x,y,12,id)
 }
 if(gl){
  lathe([[0,.00,5],[.835,.00,2],[.844,.013,1],[.859,.024,1],[.868,.040,2],[.876,.045,4],[.961,.045,1],[.972,.065,1],[.99,.059,2],[1,.039,1],[1,.017,3],[.994,-.014,3],[.994,-.103,1],[1,-.115,2],[.997,-.145,1],[.975,-.16,3],[0,-.16]],1);
  rib(.838,.013,.011,1);rib(.876,.046,.009);rib(.962,.061,.009);
  rib(.997,.003,.006);rib(.996,-.092,.008);rib(.997,-.106,.005);
  // Caneluras na lateral escura.
  for(let j=0;j<160;j++){
   const a=j*TAU/160,q=ang=>[.996*cos(ang),.996*sin(ang)];
   let p=q(a),r=q(a+.007);
   tri([...p,-.082],[...p,-.006],[...r,-.006],2,1);tri([...p,-.082],[...r,-.006],[...r,-.082],2,1)
  }
  for(let i=0;i<rings;i++){
   const a=TAU*i/rings,x=.92*cos(a),y=.92*sin(a);
   bulbs.push([x,y,.066]);
   lathe([[.012,.052,2],[.028,.058,1],[.032,.046]],0,x,y,12);
   bead(x,y,.056,.0215,6,0,i);
   bead(.92*cos(a+PI/rings),.92*sin(a+PI/rings),.049,.009,1)
  }
  for(let j=0;j<N;j++){
   const a=(j-.5)*piece-PI/2;
   for(const f of [-1,1]){
    const pt=(r,w,z)=>[r*cos(a)-w*sin(a),r*sin(a)+w*cos(a),z];
    const p=pt(.26,0,.013),q=pt(.83,0,.014),u=pt(.83,.006*f,.001),v=pt(.26,.006*f,.001);
    tri(p,q,u,1,1);tri(p,u,v,1,1)
   }
   bead(.808*cos(a),.808*sin(a),.012,.015,1,1);
  }
  lathe([[0,.107,4],[.207,.107,1],[.224,.122,2],[.238,.109,1],[.239,.082,4],[.264,.061,1],[.275,.059,1],[.286,.039,2],[.288,.012,8],[.304,.001]]);
  rib(.226,.119,.009);rib(.278,.050,.008);
  for(let j=0;j<46;j++){let a=j*TAU/46;bead(.251*cos(a),.251*sin(a),.078,.008,1,1)}
  // Ponteira fixa de latão, com cristal em corte losango.
  for(let i=0;i<2;i++){
    const ring=i?[[0,-1.028,.165],[.061,-.955,.165],[0,-.838,.165],[-.061,-.955,.165]]:[[0,-1.089,.085],[.098,-.953,.092],[0,-.75,.045],[-.098,-.953,.092]];
    for(let j=0;j<4;j++)tri(ring[j],ring[(j+1)%4],[0,-.956,i?.217:.198],i?7:1,0);
  }
  // Bombom de chocolate rubi facetado com filete dourado.
  const points=32;
  const hp=(i,r,z)=>{
    let a=i*TAU/points;
    return [r*.174*pow(sin(a),3),r*.168*(-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16-.15),z];
  };
  const heart=[[.001,.206,7],[.42,.202,7],[.78,.188,7],[.965,.156,7],[1,.135,1],[1,.124,2],[.99,.102,3],[.75,.065,3],[.05,.06,3]];
  for(let j=0;j<heart.length-1;j++){
    const [r,z,m]=heart[j],[r1,z1]=heart[j+1];
    for(let i=0;i<points;i++){
      const a=hp(i,r,z),b=hp(i+1,r,z),c=hp(i,r1,z1),d=hp(i+1,r1,z1);
      tri(a,b,c,m,2);tri(c,d,b,m,2);
    }
  }
 }

 let program,VAO;
 const uni={},VS=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec3 flags;
 uniform vec4 lens;
 uniform vec4 ang;
 uniform vec4 release;
 uniform float clock;
 out vec3 P;
 out vec3 L;
 out vec3 N;
 flat out vec3 F;
 vec2 rotate(vec2 v,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*v;}
 void main(){
   vec3 p=pos,n=normal;
   L=p;F=flags;
   if(flags.y==1.){p.xy=rotate(p.xy,ang.w);n.xy=rotate(n.xy,ang.w);}
   if(flags.y==2.){
      p.z-=.145;
      p.xz=rotate(p.xz,release.y);n.xz=rotate(n.xz,release.y);
      p.xy=rotate(p.xy,.04*sin(clock*1.5));n.xy=rotate(n.xy,.04*sin(clock*1.5));
      p*=release.z;
      p.z+=.145+release.x;
   }
   p.xz=rotate(p.xz,ang.y);n.xz=rotate(n.xz,ang.y);
   p.yz=rotate(p.yz,ang.x);n.yz=rotate(n.yz,ang.x);
   p.xy=rotate(p.xy,ang.z);n.xy=rotate(n.xy,ang.z);
   P=p;N=n;float w=1.-p.z/3.5;
   vec2 q=p.xy*lens.xy+lens.zw*w;
   gl_Position=vec4(q.x,-q.y,-p.z*.36,w);
 }`;
 const FS=`#version 300 es
 precision highp float;
 in vec3 P; in vec3 L; in vec3 N; flat in vec3 F;
 uniform sampler2D atlas;
 uniform vec4 light;
 uniform vec4 release;
 uniform float clock;
 out vec4 color;
 float power(float x,float n){return pow(clamp(x,0.,1.),n);}
 float stripe(float q,float w){return exp(-q*q/w);}
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 void main(){
   vec3 n=normalize(N),v=normalize(vec3(0,0,3.5)-P);
   if(dot(n,v)<0.) n=-n;
   vec3 ref=reflect(-v,n);
   vec3 sun=normalize(vec3(-1.15+.74*sin(clock*.87),-.75,.78));
   vec3 rim=normalize(vec3(1.,.3*cos(clock),-.12));
   float lam=.32+.58*max(0.,dot(n,sun))+.28*max(0.,dot(n,rim));
   float spec=power(dot(ref,sun),23.)+power(dot(ref,rim),25.);
   float fres=power(1.-dot(n,v),3.);
   float bar=ref.x*.93+ref.y*.44+.34*sin(2.*ref.z+clock*.45);
   float flare=stripe(bar-.18,.0024)+stripe(bar+.55,.019)*.58;
   float soft=stripe(bar-.18,.09);
   float sparkle=.5+.5*sin(33.*ref.x+8.*ref.z+clock*1.1);
   float id=F.x;
   float r=length(L.xy);
   vec3 c=vec3(0.);
   float grain=hash(floor(L.xy*1900.));
   float pass=stripe(P.x+P.y*.54-light.z,.018);
   vec3 highlight=vec3(1.,.74,.43);
   if(id<2.5){
     float k=.13+.20*lam+.31*soft+.07*sparkle+.27*fres;
     c=vec3(1.,.545,.177)*k+vec3(1.,.87,.52)*(.76*flare+.83*spec+.56*pass);
     c+=.23*highlight*stripe(ref.y+.5,.02);
     c+=.26*power(sparkle,6.)*highlight;
     if(id>1.5)c*=vec3(.77,.6,.48);
     c+=.046*(grain-.5);
   }else if(id<4.5||id>7.5){
     c=(id<3.5?vec3(.195,.039,.012):vec3(.26,.018,.038))*(.34+lam*.66);
     c+=highlight*(.065*flare+.28*spec+.09*soft+.16*pass+.14*fres);
     c*=.95+.09*grain;
   }else if(id<5.5){
     vec2 uv=L.xy/1.69+.5;
     c=texture(atlas,uv).rgb;
     float occlusion=smoothstep(.269,.38,r)*(1.-.69*smoothstep(.745,.84,r));
     c*= (.80+.34*lam)*occlusion;
     c+=highlight*(pass*.21+soft*.043+fres*.145+spec*.25);
     c+=vec3(.18,.045,.01)*smoothstep(.5,.9,r);
   }else if(id<6.5){
     float chase=.5+.5*cos(F.z*.6732-clock*8.);
     float lit=smoothstep(0.,1.,light.y*1.85-F.z/56.);
     float b=lit*(.65+.32*chase);
     c=mix(vec3(.34,.108,.037),vec3(1.8,1.24,.64),b);
     c+=highlight*(power(dot(n,v),4.)*b+.4*spec);
   }else{
     float k=clamp(.4+dot(n,sun)*.54+.2*ref.x,0.,1.);
     c=vec3(.27,.001,.019)+vec3(.62,.042,.057)*k;
     c+=vec3(.55,.034,.013)*power(1.-dot(n,v),1.48);
     c+=vec3(1.,.74,.62)*(spec*.77+flare*.29+.25*pass+fres*.35);
     c*=.82+.27*hash(floor(n.xy*188.));
     float flake=hash(floor(L.xy*351.));
     if(F.y==2.&&flake>.972&&L.x+.65*L.y>.042&&L.x+.65*L.y<.128)c=vec3(1.,.71,.26)*(.68+grain);
   }
   float dim=F.y==2.?1.:1.-release.w;
   float vig=1.-.23*abs(P.y+.25);
   float l=light.x+light.w*pass*.9;
   c*=dim*vig*l;
   c+=highlight*(max(0.,l-.41)*power(pass,5.)*.14*dim);
   color=vec4(c,1.);
 }`;
 function compile(){
   const shader=(type,src)=>{
    const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    return sh;
   };
   program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,VS));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,FS));gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);
   for(const n of ['lens','ang','release','light','clock'])uni[n]=gl.getUniformLocation(program,n);
   const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
   for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,12*i)}
   gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tex);gl.generateMipmap(gl.TEXTURE_2D);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 }
 let gpu=!!gl;
 if(gpu){try{compile()}catch(e){console.warn(e.message);gpu=false}}
 // Plano alternativo para aparelhos que não oferecem aceleração 3D.
 function basic(c,x,y,R,spin,ax,ay,rz,light,heart){
   c.save();c.translate(x,y);c.rotate(rz);c.scale(R*cos(ay),R*cos(ax));c.scale(.001,.001);
   c.globalAlpha=clamp(light)*(1-.965*heart);
   dot(c,0,31,1000,'#502317');dot(c,0,0,1000,'#d7a35d');dot(c,0,0,973,'#421019');
   c.save();c.rotate(spin);c.drawImage(tex,-846,-846,1692,1692);c.restore();
   arc(c,850,21,'#e1ad5e');arc(c,870,4,'#fff3b8');arc(c,962,7,'#f4cd79');
   for(const [u,v] of bulbs)dot(c,u*1000,v*1000,18,'#fff1ad');
   path(c,[[0,-740],[87,-945],[0,-1070],[-87,-945]],'#e7b871');
   path(c,[[0,-839],[55,-945],[0,-1020],[-55,-945]],'#af1323');
   dot(c,0,0,280,'#dba55c');dot(c,0,0,250,'#481012');arc(c,229,6,'#fff2ae');
   c.globalAlpha=1;
   c.scale(1+heart,1+heart);
   const gold=gradient(c,-56,-98,252,[[0,'#ffc294'],[.18,'#e93831'],[.46,'#951127'],[1,'#43040b']]);
   const h=[];for(let i=0;i<48;i++){let a=TAU*i/48;h.push([pow(sin(a),3)*171,(-13*cos(a)+5*cos(2*a)+2*cos(3*a)+cos(4*a))*10.6-26])}
   path(c,h,gold);c.restore()
 }

 const motes=Array.from({length:235},()=>[rand(),rand(),rand(),rand(),rand()]);
 const bits=Array.from({length:340},()=>[rand()*TAU,rand(),rand(),rand(),rand()]);
 function flash(x,y,c,w,amount){
  c.globalAlpha=clamp(amount);c.drawImage(fog,x-w,y-w*.56,w*2,w*1.12);
  c.drawImage(sparkle,x-2.1*w,y-.065*w,4.2*w,.13*w);c.drawImage(sparkle,x-.09*w,y-.49*w,.18*w,.98*w);
 }
 function frame(time,now=time,mode='movie',px=0,py=0){
  const c=ctx,W=surface.width,H=surface.height,D=min(W,H),portrait=W<H*1.03,ph=portrait?1:0;
  const idle=mode==='ready',end=mode==='end',t=idle?0:end?10.5:time;
  const level=s(t,.34,1.9),latch=s(t,7.36,8.85),lift=s(t,8.05,9.4),gone=s(t,8.3,9.4);
  const energy=s(t,1.57,3.28)*(1-s(t,5.9,8.66));
  const streak=x=>Math.exp(-x*x),pulse=(k,size)=>streak((t-k)/size);
  let ax=.13,ay=.28,rz=-.07,rad=(portrait?min(.412,.305*H/D):.305),anchor=[0,0,0],cx=.5,cy=.48;
  let spin=idle?.07*sin(now*.65):-(t*.34+29.9*s(t,1.22,8.8)+.48*s(t,7.4,9.65));
  const f1=s(t,0,.36),f2=s(t,.36,2.38),f3=s(t,2.38,4.95),f4=s(t,4.95,6.45),f5=s(t,6.45,8.14);
  if(idle){
   ax=.17+.05*cos(now*.6)+py*.24;ay=.23*sin(now*.58+.8)+px*.42;rz=.035*sin(now*.47);cy=.477;
  }else if(t<.36){
   rad+=.12*f1;ay+=.23*f1;rz-=.09*f1;
  }else if(t<2.38){
   // Travelling rasante sobre o metal e as luzes da coroa.
   ax=mix(1.04,.53,f2);ay=mix(-.47,.07,f2);rz=mix(.32,-.26,f2);
   rad=mix(1.18,.83,f2);
   anchor=[mix(-.49,.31,f2),mix(.52,.57,f2),.025];cy=.55;
  }else if(t<4.95){
   ax=mix(.38,-.14,f3);ay=mix(-.95,.66,f3);rz=mix(-.21,.24,f3);
   rad=(.413+.022*ph)+.2*pow(1-f3,3)+.075*pow(f3,4);
   cx=.5+(.5-f3)*(portrait?.09:.27);cy=.5;
  }else if(t<6.45){
   // Corte para a pedra da ponteira e os nomes passando debaixo dela.
   ax=-.39+.11*f4;ay=mix(.65,-.43,f4);rz=mix(.3,-.28,f4);
   anchor=[.16-.32*f4,-.758,.08];cy=.47;rad=1.18-.26*f4;
  }else{
   ax=.18*(1-f5);ay=mix(-.6,.0,f5);rz=mix(-.135,0,f5);cy=mix(.51,portrait?.373:.36,lift);
   rad=(portrait?.434:.415)+.077*(1-f5)+.43*latch-.30*lift;
  }
  const R=rad*D;
  const rot=(x,y,t)=>[x*cos(t)-y*sin(t),x*sin(t)+y*cos(t)];
  const pos=(a,b,z)=>{
    [a,z]=rot(a,z,ay);[b,z]=rot(b,z,ax);[a,b]=rot(a,b,rz);
    const k=R/(1-z/3.5);return [a*k,b*k,k]
  };
  const ref=pos(...anchor),x=cx*W-ref[0],y=cy*H-ref[1];
  const project=(a,b,z)=>{const [u,v,k]=pos(a,b,z);return [u+x,v+y,k]};
  const lumin=idle?1.1:(1-.99*pulse(.34,.127))*(.32+.78*s(t,.37,1.86)+.22*pulse(2.41,.36)+.17*pulse(6.6,.46)-.20*pulse(7.8,.36));
  const chase=idle?1:s(t,.27,1.98);
  const scan=idle?sin(now*1.28)*1.38:(t<2.4?mix(-1.3,1.38,f2):sin(2.45*t)*1.19);
  const roll=idle?.08*sin(now*.61):TAU*s(t,8.1,9.38)+gone*.19*sin(2.9*now);
  const bright=pulse(2.375,.105)+.68*pulse(4.95,.108)+.47*pulse(6.45,.081)+1.5*pulse(8.62,.245);
  c.globalCompositeOperation='source-over';c.globalAlpha=1;
  c.fillStyle='#100005';c.fillRect(0,0,W,H);
  if(stage.naturalWidth){
    const k=max(W/stage.naturalWidth,H/stage.naturalHeight)*(1.065+.057*energy+.018*cos(now));
    const w=k*stage.naturalWidth,h=k*stage.naturalHeight;
    c.globalAlpha=(.65+.13*energy-.22*gone)*clamp(lumin);
    c.drawImage(stage,(W-w)*.5+sin(now*.64)*W*.023,(H-h)*.47+.023*H*ay,w,h);
  }
  c.globalAlpha=1;
  const shade=c.createLinearGradient(0,0,0,H);
  shade.addColorStop(0,'#080007ac');shade.addColorStop(.36,'#14000221');shade.addColorStop(.59,'#18050311');shade.addColorStop(1,'#0a0104ef');
  c.fillStyle=shade;c.fillRect(0,0,W,H);
  c.save();c.globalCompositeOperation='lighter';
  for(let side of [-1,1]){
   c.save();c.translate(W*(.5+side*.34),-H*.12);c.rotate(side*(.31+.14*sin(now*1.13)));
   const glow=c.createLinearGradient(0,0,0,1.04*H);
   glow.addColorStop(0,'#ffcb70ae');glow.addColorStop(.78,'#ff9c2812');glow.addColorStop(1,'#fc982200');
   c.globalAlpha=.28*clamp(lumin);path(c,[[-.023*D,0],[.023*D,0],[.21*D,H],[-.21*D,H]],glow);c.restore()
  }
  const halo=idle?.33:.28+.49*energy+.47*lift;
  c.globalAlpha=halo*clamp(lumin);
  c.drawImage(fog,x-1.8*R,y-1.8*R,R*3.6,R*3.6);
  if(energy>0||lift>0){
   c.save();c.translate(x,y);c.rotate(.12*now);
   for(let j=0;j<76;j++){
    let v=motes[j];c.rotate(TAU/76);
    let l=(.7+.93*v[3])*R;
    let g=c.createLinearGradient(0,0,l,0);g.addColorStop(0,'#fff7ae');g.addColorStop(1,'#ff730000');
    c.globalAlpha=(.035+.165*v[1])*(.71*energy+.74*lift);path(c,[[0,0],[l,.04*l*v[0]],[l,-.04*l*v[0]]],g);
   }
   c.restore()
  }
  c.restore();
  if(gpu&&!gl.isContextLost()){
    if(engine.width!==W||engine.height!==H){engine.width=W;engine.height=H;gl.viewport(0,0,W,H)}
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(uni.lens,R*2/W,R*2/H,x*2/W-1,2*y/H-1);
    gl.uniform4f(uni.ang,ax,ay,rz,spin);
    gl.uniform4f(uni.release,.48*lift,roll,1+.47*lift,.945*gone);
    gl.uniform4f(uni.light,lumin,chase,scan,.33+.49*energy);
    gl.uniform1f(uni.clock,now);
    gl.drawArrays(gl.TRIANGLES,0,vertices.length/9);
    c.drawImage(engine,0,0);
  }else basic(c,x,y,R,spin,ax,ay,rz,lumin,gone);
  c.save();c.globalCompositeOperation='lighter';
  for(let j=0;j<bulbs.length;j++){
   let [u,v,k]=project(...bulbs[j]);if(u<-D*.2||v<-D*.2||u>W+D*.2||v>H+D*.2)continue;
   const hot=(.64+.35*sin(j*.6732-8*now))*clamp(chase*1.9-j/rings)*clamp(lumin)*(1-gone);
   const b=k*(.088+.05*hot);c.globalAlpha=hot*.85;c.drawImage(sparkle,u-b,v-b,2*b,2*b);
   if(j%7===0&&hot>.67)flash(u,v,c,k*.19,(hot-.67)*.88);
  }
  const highlight=project(0,-.944,.216);
  flash(highlight[0],highlight[1],c,D*.23,(.15+.14*sin(now*4)+pulse(5.15,.36)*.51)*(1-gone));
  // Partículas projetadas, poeira no ar e chuva de folhas de ouro.
  for(const [a,b,d,e,h] of motes){
    let u=W*((a+.03*sin(now*e+a*4)+1)%1),v=H*((b+2-.047*now*(d+.6))%1);
    let r=D*(.0018+.014*pow(d,4))*(.6+.4*sin(now*2+e*TAU));
    c.globalAlpha=(.19+.65*h)*clamp(lumin)*(.64+.3*energy);
    c.drawImage(sparkle,u-r*1.8,v-r*1.8,r*3.6,r*3.6);
  }
  for(let j=0;j<bits.length;j++){
    let [a,b,d,e,h]=bits[j],burst=t>8.4?8.4:2.28;
    let f=(t-burst)-h*.61;
    if(f<=0||f>4.4)continue;
    const endBurst=burst>8,vel=(.25+.88*b),r=(endBurst?.09:.38)+vel*(1-Math.exp(-f*(endBurst?1.15:2.1)))*1.02;
    const ang=a+f*.15*(h-.5);
    const u=W*.5+cos(ang)*D*r,v=H*(endBurst?.365:.49)+D*(sin(ang)*r+f*f*(.038+.034*e)-.105*f);
    if(u<0||u>W||v<0||v>H)continue;
    c.globalAlpha=clamp(f*6)*clamp((4.3-f)*.62)*(.44+.53*h);
    const k=(.0014+.0075*pow(d,3))*D;
    c.save();c.translate(u,v);c.rotate(a+f*(4+h*7));c.fillStyle=j%3?'#ffbf4c':'#fffce0';c.fillRect(-k,-k*.33,2*k,k*.66*cos(f*13+b));c.restore();
    if(j%4===0)c.drawImage(sparkle,u-k*6,v-k*6,k*12,k*12);
  }
  if(bright>.007){
   const px=t<3?.56*W:t<5.8?.46*W:W*.5,py=t>8?.4*H:.44*H;
   flash(px,py,c,D*1.75,bright);c.globalAlpha=clamp(bright*.49);c.fillStyle='#ffdd89';c.fillRect(0,0,W,H)
  }
  c.restore();
  if(gone>.001){
   c.save();c.globalCompositeOperation='source-over';
   c.fillStyle=gradient(c,x,y,.84*D,[[0,'#1a040200'],[.27,'#19040000'],[.48,'#1a0605a3'],[1,'#10000692']]);c.globalAlpha=gone;c.fillRect(0,0,W,H);
   c.globalCompositeOperation='lighter';
   for(let j=0;j<9;j++){
     const a=j*TAU/9+now*.28,r=D*(.225+.018*sin(now*1.6+j*3));
     flash(x+cos(a)*r,y+sin(a)*r,c,D*(.055+.016*cos(now+j)),gone*pow(.5+.5*sin(3*now+j*12),3))
   }
   c.restore()
  }
  const edge=gradient(c,W*.5,H*.47,Math.hypot(W,H)*.55,[[0,'#11000100'],[.54,'#09000106'],[1,'#090001d9']]);
  c.fillStyle=edge;c.fillRect(0,0,W,H);
  if(!idle&&t>.02&&t<9.88){
    const bh=H*(portrait?.032:.052)*s(t,.05,.58)*(1-s(t,8.75,9.88));c.fillStyle='#050103';c.fillRect(0,0,W,bh);c.fillRect(0,H-bh,W,bh);
  }
 }
 function dispose(){if(gl&&!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();engine.width=tex.width=1}
 return {frame,dispose,gpu,ready:stage.decode().catch(()=>{})};
}
