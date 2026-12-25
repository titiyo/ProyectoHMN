// d = opciones de la escena por producto
const N=(t)=>`#define NT ${t.length}\n`+[0,1,2,3].map(i=>`#define T${i} ${t[i]??t[0]}`).join('\n');
const D=(base,t,cw,esc,extra='',cam='vec3(1.9,5.5,6.9)')=>`#define BASE ${base}\n${N(t)}\n#define CW ${cw}\n#define ESC ${esc}\n#define CAM ${cam}\n${extra.split(' ').filter(Boolean).map(x=>'#define '+x).join('\n')}\n`;
window.RECETAS={
 'soja-brocoli':D(0,[10],'.60','1.18','BROC DERR'),
 'soja-4-quesos':D(0,[13,14],'.36','1.25','QUES DERR'),
 'soja-calabaza':D(0,[12],'.36','1.25','DERR'),
 'soja-calabaza-choclo-y-cebolla':D(0,[12,16,17],'.31','1.22','CHOC CEBO DERR'),
 'garbanzo-batata-y-queso':D(1,[15,13],'.36','1.25','QUES DERR'),
 'garbanzo-choclo-y-huevo':D(1,[19,16],'.38','1.2','HUEV CHOC'),
 'roll-calabaza-choclo-y-cebolla':D(3,[12,16,17],'.3','1.15','CHOC CEBO','vec3(5.0,5.4,6.2)'),
 'tarta-calabaza-choclo-y-cebolla':D(4,[12,16,17],'.3','1.0','CHOC CEBO','vec3(1.4,6.3,7.0)'),
 'hamburguesa-arveja-y-calabaza':D(2,[18,12],'.29','1.25','')};
