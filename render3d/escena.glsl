#version 300 es
precision highp float; precision highp int;
//DEFINES
uniform vec2 uRes; uniform int uFrame; uniform float uOpen; uniform sampler2D uPrev; out vec4 o;
uint sd; float rnd(){sd=sd*747796405u+2891336453u;uint w=((sd>>((sd>>28)+4u))^sd)*277803737u;return float((w>>22)^w)/4294967296.;}
vec3 h33(vec3 p){uvec3 q=uvec3(ivec3(floor(p)))*uvec3(1597334673u,3812015801u,2798796415u);uint n=(q.x^q.y^q.z);uvec3 r=n*uvec3(1597334673u,3812015801u,2798796415u);r^=r>>15;r*=2246822519u;return vec3(r)/4294967295.;}
float h1(float x){return fract(sin(x*127.1+3.7)*43758.5453);}
float hc(vec3 p){return h33(p).x;}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hc(i),hc(i+vec3(1,0,0)),f.x),mix(hc(i+vec3(0,1,0)),hc(i+vec3(1,1,0)),f.x),f.y),mix(mix(hc(i+vec3(0,0,1)),hc(i+vec3(1,0,1)),f.x),mix(hc(i+vec3(0,1,1)),hc(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .5*vn(p)+.25*vn(p*2.03+7.)+.125*vn(p*4.1+3.)+.0625*vn(p*8.2);}
vec2 cel(vec3 p){vec3 i=floor(p),f=fract(p);float b=0.,id=0.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(x,y,z),h=h33(i+g);vec3 r=g+h*.9-f;float s=.45+.5*h.z;vec3 ax=normalize(h-.5);float al=dot(r,ax);float d=length(r-ax*al*.45)/s;float v=(1.-d)*s;if(v>b){b=v;id=h.x*.99+.005;}}return vec2(b,id);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float caja(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
int M;vec3 LP;float LI; // material, punto local del ingrediente, su id
void u(inout float d,float e,int m){if(e<d){d=e;M=m;}}
// ---- ingredientes: 10 brocoli 11 tallo 12 calabaza 13 queso cubo 14 roquefort 15 batata 16 choclo 17 cebolla 18 arveja 19 huevo 20 garbanzo
float flor(vec3 p,out float t){
 t=cap(p,vec3(0,-.25,-.02),vec3(0,-.02,0.),.062);t=smin(t,cap(p,vec3(0,-.09,0),vec3(-.14,.06,.02),.034),.04);t=smin(t,cap(p,vec3(0,-.09,0),vec3(.14,.07,.02),.034),.04);
 float d=length(p-vec3(0,.14,.02))-.125;d=min(d,length(p-vec3(-.15,.09,.03))-.098);d=min(d,length(p-vec3(.155,.1,.02))-.1);d=min(d,length(p-vec3(-.075,.09,.12))-.088);d=min(d,length(p-vec3(.085,.085,.125))-.086);d=min(d,length(p-vec3(-.08,.2,-.02))-.085);d=min(d,length(p-vec3(.085,.205,.0))-.085);d=min(d,length(p-vec3(0.,.19,.09))-.075);
 if(d<.06)d-=.036*cel(p*30.).x;else d-=.03;return d;}
void pieza(inout float d,vec3 p,int t,float id,float s){
 float L=length(p);float R=(t==10?.42:t==19?.30:.24)*s;if(L>R+.12){u(d,L-R,t);return;}
 vec3 h=h33(vec3(id*3.+11.,t,2.));p/=s;float e=1e9;
 if(t==10){
#ifdef BROC
  p.xy*=rot((h.x-.5)*.9);p.xz*=rot((h.y-.5)*1.6);float ta;float f=flor(p,ta);u(d,ta*s,11);e=f*.75;
#endif
 }else if(t==16){
#ifdef CHOC
  p.xy*=rot(h.x*3.);p.xz*=rot((h.y-.5)*2.);e=length(p*vec3(1.15,.85+.35*smoothstep(-.1,.12,p.y),1.35))-.118;e*=.75;
#endif
 }else if(t==17){
#ifdef CEBO
  p.xy*=rot((h.x-.5)*2.4);p.yz*=rot((h.y-.5)*1.);vec3 q=p;q.y+=.05;for(int i=0;i<2;i++){float r=.15-.062*float(i);float a=max(-q.y-.03,0.);vec2 w=vec2(length(q.xy)-r,q.z);float g=length(max(abs(w)-vec2(.008,.035),0.))-.012;e=min(e,max(g,-q.y-.03));}
#endif
 }else if(t==18){e=length(p)-.115;e+=.006*sin(p.x*30.)*sin(p.y*28.);}
 else if(t==19){
#ifdef HUEV
  p.xy*=rot((h.x-.5)*1.2);p.yz*=rot(-.25);vec3 q=p*vec3(1.,.82+.12*p.y,1.);e=smax(length(q)-.215,p.z-.06,.02);e=min(e,length((p-vec3(0,-.01,.045))*vec3(1.,1.,1.9))-.115)*.8;
#endif
 }else if(t==20){p.xy*=rot(h.x*6.);e=length(p*vec3(1.,.95,1.))-.125;e=smin(e,length(p-vec3(.05,.115,0))-.035,.06);e+=.014*smoothstep(.03,.0,abs(p.x))*step(0.,p.z);}
 else{p.xy*=rot((h.x-.5)*1.5);p.yz*=rot(-.5+(h.y-.5));p.xz*=rot((h.z-.5)*2.+.6);e=caja(p,vec3(.125,.115,.12),.022)+.008*(vn(p*22.)-.5);
#ifdef QUES
  if(t==13){e=max(e,-(length(p-vec3(.1,.05,.1))-.045));e=max(e,-(length(p-vec3(-.07,-.03,.12))-.035));e=max(e,-(length(p-vec3(.0,.115,.02))-.04));}
#endif
 }
 e*=s;if(e<d){d=e;M=t;LP=p;LI=h.x;}}
int tipo(int i){int k=i%NT;return k==0?T0:k==1?T1:k==2?T2:T3;}
// fila de ingredientes sobre el corte (X a lo largo, Y arriba, Z hacia afuera)
void fila(inout float d,vec3 p,float medio,float cw,float s){float n=floor(medio/cw);float k=clamp(floor(p.x/cw+.5),-n,n);for(int jj=min(uFrame,0);jj<3;jj++){float id=k+float(jj)-1.;if(abs(id)>n)continue;vec3 h=h33(vec3(id+20.,3.,5.));vec3 q=p-vec3(id*cw+(h.x-.5)*cw*.2,.02+(h.y-.5)*.12,.03+.09*h.z);pieza(d,q,tipo(int(id+40.)),id,s*(.95+.22*h.z));}}
const vec3 MIL=vec3(2.05,1.42,.35);
#if BASE==2
#define RAD vec3(1.72,1.50,.36)
#else
#define RAD vec3(2.05,1.42,.35)
#endif
float base(vec3 p){vec2 r=RAD.xy;float a=atan(p.z/r.y,p.x/r.x);r*=1.+.02*sin(a*5.+1.)+.012*sin(a*9.+4.);float k0=length(p.xz/r),k1=length(p.xz/(r*r));float d2=k0*(k0-1.)/max(k1,.001);float top=RAD.z+.05*(fbm(vec3(p.xz*1.3,1.))-.5)*2.-.07*k0*k0;vec2 w=vec2(d2,abs(p.y)-top)+.2;return min(max(w.x,w.y),0.)+length(max(w,0.))-.2;}
float corteza(vec3 p,float b){if(b>.14)return b-.1;if(b<-.1)return b;
#if BASE==2
 return b-.05*cel(p*7.).x-.018*cel(p*19.).x-.02*vn(p*4.);
#elif BASE==1
 return b-.048*cel(p*vec3(17.,19.,17.)).x-.022*cel(p*34.).x;
#else
 return b-.066*cel(p*vec3(12.,14.,12.)).x-.026*cel(p*27.+5.).x;
#endif
}
#if BASE<=2
float queso(vec3 p){float n=.05*sin(p.x*7.+1.)+.04*sin(p.x*13.+2.);vec3 q=p-vec3(0,-.07+n*.5,-.03);return length(vec3(max(abs(q.x)-1.6,0.),q.y*1.05,max(abs(q.z+.1)-.12,0.)))-.165-n*.5;}
void comida(inout float d,vec3 p){
 vec3 bq=abs(p-vec3(0,.05,uOpen*.5))-vec3(2.3,.66,1.7+uOpen*.5);float bb=length(max(bq,0.));if(bb>.25){u(d,bb,1);return;}
 float b=base(p);float c=corteza(p,b);float cara=p.z+.03*(vn(vec3(p.xy*6.,2.))-.5);float at=max(c,cara);u(d,at,(b<-.075&&cara>-.05)?2:1);
 vec3 f=p-vec3(0,0,uOpen);float b2=base(f);float ca2=-f.z+.02*(vn(vec3(f.xy*6.,9.))-.5);u(d,max(corteza(f,b2),ca2),(b2<-.075&&ca2>-.05)?2:1);
 if(uOpen>.03){float ab=smoothstep(.0,.75,uOpen);
#ifdef DERR
  float qd=smin(queso(p),queso(vec3(p.x,p.y,-f.z)),.02);float hi=1e9;for(int i=0;i<6;i++){float fi=float(i);float x=-1.5+fi*.60+.10*(h1(fi)-.5);float t=clamp(p.z/uOpen,0.,1.);float y=-.09-(.1+.09*h1(fi+9.))*4.*t*(1.-t)*ab;float r=.034+.10*pow(abs(2.*t-1.),3.)*(.6+.8*h1(fi+4.));hi=min(hi,length(vec3(p.x-x-.05*sin(t*3.+fi),(p.y-y)*.85,max(max(-p.z,p.z-uOpen),0.)))-r);}
  u(d,smin(qd,hi,.07)*.8,3);
#endif
  fila(d,p,RAD.x-.55,CW,ESC*(.45+.55*ab));}}
#elif BASE==3
// roll: cilindro a lo largo de x, partido al medio; el corte de la mitad izquierda mira a la camara
float rollo(vec3 p){float l=2.0;vec3 q=p;q.x=max(abs(q.x)-(l-.42),0.);float r=length(vec3(q.x*1.35,q.y*1.08,q.z))-.66;return r;}
float masa(vec3 p,float b){if(b>.14)return b-.05;return b-.035*fbm(p*3.)-.010*vn(p*28.)-.02*smoothstep(.75,.95,cel(p*vec3(5.,9.,5.)).y)*cel(p*vec3(5.,9.,5.)).x+.045*smoothstep(.055,.0,abs(fract(p.x*1.6+p.z*.35)-.5)/1.6)*smoothstep(.2,.5,p.y);}
void comida(inout float d,vec3 p){p.y-=.13;vec3 bq=abs(p)-vec3(2.2+uOpen*.75,.8,.85);float bb=length(max(bq,0.));if(bb>.25){u(d,bb,1);return;}
 vec3 a=p+vec3(uOpen*.64,0,0);float b=rollo(a);float cara=a.x+.02*(vn(vec3(2.,a.yz*7.))-.5);u(d,max(masa(a,b),cara),(b<-.03&&cara>-.05)?2:1);
 vec3 f=p-vec3(uOpen*.64,0,0);f.xz*=rot(-.16*uOpen);float b2=rollo(f);float c2=-f.x;u(d,max(masa(f,b2),c2),(b2<-.03&&c2>-.05)?2:1);
 if(uOpen>.03){float ab=smoothstep(0.,.75,uOpen);vec3 q=vec3(-a.z,a.y,a.x);for(int i=min(uFrame,0);i<10;i++){float fi=float(i);float an=fi*2.4,r=.13+.36*sqrt(fi/9.);vec3 h=h33(vec3(fi,9.,4.));pieza(d,q-vec3(r*cos(an)*.98,r*sin(an)*.92,.0+.07*h.x),tipo(i),fi,ESC*(.5+.5*ab));}}}
#else
// tarta: una porcion (un cuarto) se corre hacia adelante
const float RT=2.0;
float forma(vec3 p){float r=length(p.xz),a=atan(p.z,p.x);float rr=RT-.16*(.30-p.y)+.022*sin(a*44.)*smoothstep(-.3,.1,p.y);float lado=(r-rr)*.9;float tapa=p.y-mix(.27,.38,smoothstep(1.72,1.82,r))-.02*vn(p*5.);return smax(smax(lado,tapa,.05),-p.y-.34,.04)-.012*vn(p*24.);}
void trozos(inout float d,vec3 p){if(p.y<.0||length(p.xz)>2.)return;vec2 g=p.xz/.44;vec2 c=floor(g+.5);for(int y=-1+min(uFrame,0);y<=1;y++)for(int x=-1+min(uFrame,0);x<=1;x++){vec2 k=c+vec2(x,y);vec3 h=h33(vec3(k+30.,6.));vec2 w=(k+(h.xy-.5)*.55)*.44;if(length(w)>1.55)continue;pieza(d,p-vec3(w.x,.29,w.y),tipo(int(h.z*99.)),k.x+k.y*13.,ESC);}}
float cuna(vec3 p){return (abs(p.x)-p.z)*.7071;}
void comida(inout float d,vec3 p){p.y-=-.06;p.z+=.1;vec3 bq=abs(p-vec3(0,.1,uOpen*.35))-vec3(2.1,.62,2.1+uOpen*.4);float bb=length(max(bq,0.));if(bb>.25){u(d,bb,1);return;}
 vec3 f=p-vec3(0,0,uOpen*.95);float e=1e9;int m0=M;M=0;u(e,forma(p),1);trozos(e,p);float w=cuna(p);float cw=.012-w;if(max(e,cw)>e+.0&&cw>e)M=(M==1)?2:M;e=max(e,cw);if(e<d)d=e;else M=m0;
 int m1=M;float e2=1e9;vec3 lp=LP;float li=LI;u(e2,forma(f),1);trozos(e2,f);float w2=cuna(f)+.012;if(w2>e2&&M==1)M=2;e2=max(e2,w2);if(e2<d)d=e2;else{M=m1;LP=lp;LI=li;}}
#endif
float map(vec3 p){M=0;float d=1e9;u(d,p.y+.62,7);float rr=length(p.xz*vec2(1.,1.08));float py=-.5+.17*smoothstep(2.1,3.2,rr);float pl=length(max(vec2(rr-3.1,abs(p.y-py)-.01),0.))+min(max(rr-3.1,abs(p.y-py)-.01),0.)-.028;u(d,pl*.8,6);comida(d,p);
#if BASE<=1
 if(p.y<-.3){vec2 g=p.xz*2.6;vec2 i=floor(g);vec3 h=h33(vec3(i,4.));if(h.x>.72&&rr<2.75){vec2 c=(i+.3+.4*h.yz)/2.6;u(d,(length(p-vec3(c.x,py+.045,c.y))-.018-.026*h.z-.012*vn(p*50.))*.8,8);}}
#endif
 return d;}
vec3 nor(vec3 p,float e){vec3 n=vec3(0);for(int i=min(uFrame,0);i<4;i++){vec3 k=.5773*(2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.);n+=k*map(p+k*e);}return normalize(n);}
float tr(vec3 o,vec3 r,float mx,int n){float t=.01;for(int i=0;i<n;i++){float d=map(o+r*t);if(d<.0007*(1.+t*.3))return t;t+=d*.74;if(t>mx)break;}return -1.;}
vec3 cielo(vec3 r){vec3 c=mix(vec3(.60,.56,.49),vec3(.82,.88,.93),.5+.5*r.y)*.85;return c+vec3(1.,.93,.82)*smoothstep(.55,.9,dot(r,normalize(vec3(-.75,.62,-.25))))*1.6;}
void mat(vec3 p,int m,out vec3 a,out float ru,out float sp,out float ss){a=vec3(.5);ru=.6;sp=.04;ss=0.;vec3 q=p;
#if BASE<=2
 if(p.z>uOpen*.5&&m<=2)q.z-=uOpen;
#elif BASE==4
 q.y+=.06;q.z+=.1;if(cuna(q-vec3(0,0,uOpen*.5))<0.)q.z-=uOpen*.95;
#endif
 float br=fbm(q*2.2+3.);
 if(m==1){
#if BASE==0
  vec2 c=cel(q*vec3(12.,14.,12.));a=mix(vec3(.52,.21,.035),vec3(.72,.37,.08),smoothstep(.3,.62,br));a=mix(a,vec3(.84,.53,.17),smoothstep(.65,1.,c.y)*.45);a=mix(a,vec3(.36,.12,.022),smoothstep(.3,.0,c.y)*.4);a*=.72+.5*smoothstep(0.,.5,c.x);
#elif BASE==1
  vec2 c=cel(q*vec3(17.,19.,17.));a=mix(vec3(.62,.32,.06),vec3(.82,.52,.14),smoothstep(.3,.62,br));a=mix(a,vec3(.92,.70,.30),smoothstep(.6,1.,c.y)*.5);a*=.76+.42*smoothstep(0.,.5,c.x);
#elif BASE==2
  vec2 c=cel(q*13.);a=mix(vec3(.24,.19,.045),vec3(.40,.35,.10),smoothstep(.3,.65,br));a=mix(a,vec3(.72,.31,.04),smoothstep(.78,.84,c.y)*smoothstep(.1,.35,c.x)*.8);a=mix(a,vec3(.24,.36,.05),smoothstep(.22,.16,c.y)*smoothstep(.1,.35,c.x)*.8);float g=abs(fract((q.x+q.z*.35)*1.15)-.5);a*=mix(1.,.30,smoothstep(.13,.07,g)*smoothstep(.12,.28,q.y)*(.6+.6*br));
#elif BASE==3
  a=mix(vec3(.46,.19,.04),vec3(.80,.48,.16),smoothstep(.25,.65,br));a=mix(a,a*vec3(.62,.48,.36),smoothstep(-.1,-.6,p.y));a=mix(a,vec3(.88,.68,.36),smoothstep(.8,.95,cel(q*vec3(5.,9.,5.)).y)*.7);a*=.8+.35*vn(q*30.);ru=.32;sp=.05;
#else
  float r=length(q.xz);if(q.y>.18&&r<1.77){a=mix(vec3(.93,.60,.13),vec3(.96,.76,.32),br*1.3);a=mix(a,vec3(.62,.27,.05),smoothstep(.56,.72,fbm(q*3.+9.))*.65);ru=.3;sp=.05;ss=.3;}else{a=mix(vec3(.50,.23,.055),vec3(.76,.46,.17),smoothstep(.3,.65,br))*(.8+.35*vn(q*30.));}
#endif
#if BASE<=1
  ru=.45;sp=.045;
#endif
 }else if(m==2){float n=vn(q*34.),n2=fbm(q*9.);
#if BASE==1
  a=mix(vec3(.74,.50,.17),vec3(.88,.70,.34),n2*1.4);
#elif BASE==2
  a=mix(vec3(.27,.31,.07),vec3(.44,.48,.14),n2*1.4);
#elif BASE==4
  float r=length(q.xz);a=(r>1.70||q.y<-.22)?vec3(.66,.38,.13):mix(vec3(.93,.62,.16),vec3(.97,.80,.40),n2*1.4);vec2 c=cel(q*5.);if(r<1.68&&q.y>-.2){if(c.y>.72&&c.x>.12)a=vec3(.90,.34,.03);else if(c.y<.22&&c.x>.12)a=vec3(1.,.66,.05);else if(c.y>.45&&c.y<.55&&c.x>.14)a=vec3(.95,.88,.68);}
#elif BASE==3
  a=mix(vec3(.80,.56,.27),vec3(.90,.72,.44),n2*1.4);
#else
  a=mix(vec3(.55,.31,.12),vec3(.74,.50,.24),n2*1.4);
#endif
  a*=.78+.36*n;ru=.7;ss=.25;}
 else if(m==3){a=mix(vec3(.98,.55,.07),vec3(1.,.74,.22),fbm(p*5.)*1.2);
#ifdef PALIDO
  a=mix(a,vec3(1.,.84,.50),.55);
#endif
  ru=.18;sp=.05;ss=.5;}
 else if(m==6){a=vec3(.86,.84,.79);ru=.12;sp=.05;}
 else if(m==7){a=vec3(.70,.77,.64);ru=.8;}
 else if(m==8){a=mix(vec3(.45,.18,.04),vec3(.85,.52,.18),vn(p*20.));}
 else if(m==10){vec2 c=cel(p*30.);a=mix(vec3(.045,.115,.016),vec3(.16,.29,.045),smoothstep(.0,.55,c.x));a=mix(a,vec3(.33,.44,.10),smoothstep(.45,.9,c.y)*.35);ru=.4;ss=.2;}
 else if(m==11){a=mix(vec3(.42,.56,.17),vec3(.62,.72,.33),vn(p*vec3(40.,6.,40.)));ru=.35;ss=.4;}
 else if(m==12){a=mix(vec3(.86,.26,.012),vec3(.98,.46,.05),fbm(LP*vec3(14.,40.,14.))*1.3);ru=.28;sp=.05;ss=.45;}
 else if(m==13){a=mix(vec3(.96,.60,.10),vec3(1.,.76,.26),vn(LP*12.));ru=.25;sp=.05;ss=.45;}
 else if(m==14){float v=smoothstep(.54,.64,fbm(LP*13.+LI*20.));a=mix(vec3(.90,.86,.72),vec3(.10,.22,.25),v*.85);ru=.4;ss=.4;}
 else if(m==15){a=mix(vec3(.80,.24,.03),vec3(.92,.38,.08),fbm(LP*vec3(12.,30.,12.))*1.3);ru=.35;ss=.4;}
 else if(m==16){a=mix(vec3(.96,.55,.02),vec3(1.,.78,.13),smoothstep(-.12,.1,LP.y)+.2*vn(LP*20.));a=mix(a,vec3(.98,.90,.62),smoothstep(-.09,-.13,LP.y));ru=.16;sp=.06;ss=.5;}
 else if(m==17){a=mix(vec3(.90,.80,.56),vec3(.98,.94,.80),vn(LP*vec3(20.,20.,6.)));ru=.22;sp=.05;ss=.6;}
 else if(m==18){a=mix(vec3(.16,.36,.025),vec3(.34,.56,.07),vn(LP*9.));ru=.24;sp=.05;ss=.35;}
 else if(m==19){float y=length((LP-vec3(0,-.01,.045)).xy);a=mix(vec3(1.,.52,.03),vec3(.96,.94,.88),smoothstep(.108,.116,y+.004*vn(LP*40.)));if(LP.z<.03)a=vec3(.96,.94,.88);ru=.22;sp=.05;ss=.5;}
 else if(m==20){a=mix(vec3(.78,.50,.17),vec3(.92,.70,.34),vn(LP*14.));ru=.4;ss=.35;}}
vec3 hemi(vec3 n){float a=6.28318*rnd(),z=2.*rnd()-1.;float r=sqrt(1.-z*z);return normalize(n+vec3(r*cos(a),r*sin(a),z)*.999);}
void main(){ivec2 px=ivec2(gl_FragCoord.xy);sd=uint(px.x)*1973u+uint(px.y)*9277u+uint(uFrame)*26699u+1u;for(int i=0;i<3;i++)rnd();
 vec2 uv=(gl_FragCoord.xy+vec2(rnd(),rnd())-.5-.5*uRes)/uRes.y;
 vec3 ta=vec3(0.05,-.12,.30),of=CAM;vec3 ro=ta+of;vec3 w=normalize(ta-ro),uu=normalize(cross(w,vec3(0,1,0))),v=cross(uu,w);
 uv.x+=.115;vec3 rd=normalize(uv.x*uu+uv.y*v+1.92*w);float fd=length(of);vec3 fp=ro+rd*fd/dot(rd,w);float la=6.283*rnd(),lr=.04*sqrt(rnd());ro+=(uu*cos(la)+v*sin(la))*lr;rd=normalize(fp-ro);
 vec3 L0=normalize(vec3(-.62,.78,-.10));vec3 col=vec3(0),thr=vec3(1);
 for(int b=0;b<3;b++){float t=tr(ro,rd,b==0?40.:5.,b==0?190:64);if(t<0.){col+=thr*cielo(rd)*(b==0?.8:1.);break;}
  vec3 p=ro+rd*t;int m=M;vec3 lp=LP;float li=LI;vec3 n=nor(p,b==0?.0022:.005);LP=lp;LI=li;if(dot(n,rd)>0.)n=normalize(n-rd*dot(n,rd)*1.05);vec3 a;float ru,sp,ss;mat(p,m,a,ru,sp,ss);
  vec3 l=normalize(L0+.18*(vec3(rnd(),rnd(),rnd())*2.-1.));float nl=dot(n,l);float wr=max((nl+ss)/(1.+ss),0.);
  if(wr>0.){float s=tr(p+n*.006,l,6.,64);float vis=s<0.?1.:ss*.35*smoothstep(.0,.25,s)*step(s,.3);vec3 kc=vec3(1.,.90,.74)*3.1;col+=min(thr*a*wr*kc*vis/1.6,vec3(4.));
   vec3 h=normalize(l-rd);float g=ru*ru;float nh=max(dot(n,h),0.);float D=g*g/(3.1416*pow(nh*nh*(g*g-1.)+1.,2.));if(nl>0.)col+=min(thr*kc*vis*D*sp*nl*1.3,vec3(2.5));}
  float fr=sp+(1.-sp)*pow(1.-max(dot(n,-rd),0.),5.)*(1.-ru);
  if(rnd()<fr){rd=normalize(reflect(rd,n)+ru*ru*(vec3(rnd(),rnd(),rnd())*2.-1.));if(dot(rd,n)<0.)break;}else{thr*=a;rd=hemi(n);}
  ro=p+n*.006;}
 col=min(col,vec3(4.));vec4 pv=texelFetch(uPrev,px,0);o=vec4(pv.rgb+col,pv.a+1.);}
