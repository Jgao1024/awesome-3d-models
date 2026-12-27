import * as T from 'three';

// Elizabeth Tower. Distances are metres before scaling to the gallery.
// Clock proportions: UK Parliament, "Great Clock facts".
// https://www.parliament.uk/about/living-heritage/building/palace/big-ben/facts-figures/great-clock-facts/
const {sin,cos,PI,hypot,atan2}=Math, tau=PI*2;
const ashlar=0xc49d6b, light=0xe0ba85, honey=0xa27950, ochre=0x876643, joint=0x594531,
  slate=0x263641, lead=0x405059, dark=0x19242a, blue=0x0b2a52, opal=0xfffbef,
  gilt=0xffc453, brass=0xcb8524, red=0x922c25, pane=0x37434a;
const v3=(x,y,z)=>new T.Vector3(x,y,z);

// Static relief is indexed by finish. The same meshes are shared on the
// four elevations, while the moving clock hands keep their own origins.
class Batch {
  pos=[]; colors=[]; idx=[];
  quad(a,b,c,d,hex){
    const n=this.pos.length/3, rgb=new T.Color(hex).toArray();
    // The cusp of a lancet collapses to one triangle.
    if(c.every((v,i)=>v===d[i])||a.every((v,i)=>v===b[i])){
      this.pos.push(...a,...(a.every((v,i)=>v===b[i])?c:b),...d);
      this.colors.push(...rgb,...rgb,...rgb);
      this.idx.push(n,n+1,n+2);
      return;
    }
    this.pos.push(...a,...b,...c,...d);
    this.colors.push(...rgb,...rgb,...rgb,...rgb);
    this.idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  box(x,y,z,w,h,d,col,rot=0) {
    const p=[];
    for(let k of [-.5,.5]) for(let j of [-.5,.5]) for(let i of [-.5,.5]){
      p.push([x+i*w*cos(rot)-j*h*sin(rot),y+i*w*sin(rot)+j*h*cos(rot),z+k*d]);
    }
    for(const ids of [[4,5,7,6],[1,0,2,3],[6,7,3,2],[0,1,5,4],[0,4,6,2],[5,1,3,7]])
      this.quad(...ids.map(i=>p[i]),col);
  }
  stroke(x1,y1,x2,y2,z,w,d,col){
    this.box((x1+x2)/2,(y1+y2)/2,z,hypot(x2-x1,y2-y1)+w*.18,w,d,col,atan2(y2-y1,x2-x1));
  }
  // Coloured annuli in the XY plane, with a narrow rim for grazing views.
  ring(x,y,z,ri,ro,col,n=48,depth=.008) {
    const p=(i,r,t=0)=>[x+cos(tau*i/n)*r,y+sin(tau*i/n)*r,z+t];
    for(let i=0;i<n;i++){
      this.quad(p(i,ri),p(i,ro),p(i+1,ro),p(i+1,ri),col);
      if(depth>0)this.quad(p(i,ro,-depth),p(i+1,ro,-depth),p(i+1,ro),p(i,ro),col);
    }
  }
  // Polygonal towers, pyramids, posts and mouldings aligned to +Y.
  shaft(x,z,profile,col,n=8,phase=PI/n) {
    for(let j=1;j<profile.length;j++){
      const p=(i,k)=>{
        const [r,y]=profile[k],a=phase+i*tau/n;
        return [x+sin(a)*r,y,z+cos(a)*r];
      };
      for(let i=0;i<n;i++)this.quad(p(i,j-1),p(i+1,j-1),p(i+1,j),p(i,j),profile[j-1][2]??col);
    }
  }
  // Beams with true 3D axes for the ribs on the two pitched roofs.
  rod(a,b,r,col,n=6){
    const axis=b.clone().sub(a).normalize();
    const u=axis.clone().cross(v3(1,0,0)).normalize(),v=axis.clone().cross(u);
    const p=(base,i)=>base.clone().addScaledVector(u,r*cos(tau*i/n)).addScaledVector(v,r*sin(tau*i/n)).toArray();
    for(let i=0;i<n;i++)this.quad(p(a,i),p(a,i+1),p(b,i+1),p(b,i),col);
  }
  mesh(mat,name) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    const o=new T.Mesh(g,mat);
    o.name=name;
    return o;
  }
}

function flower(m,x,y,z,r,c,center,n=5){
  for(let i=0;i<n;i++){
    const a=i*tau/n;
    m.ring(x+r*.6*sin(a),y+r*.6*cos(a),z,.15*r,.408*r,c,10);
  }
  m.ring(x,y,z+.017,.001,r*.336,center,10,.025);
}

// Compound pointed arches and paired trefoil head lights.
function lancet(m,x,y,z,w,h,c,trim,glass) {
  const r=w*.5, head=h-r*1.47;
  m.box(x,y+head*.5,z,w,head,.085,glass);
  for(let side of [-1,1]){
    m.box(x+side*r,y+head*.5,z+.066,trim,head,.128,c);
    let px=x+r*side,py=y+head;
    for(let i=1;i<=6;i++){
      const t=i/6,xx=x+side*r*(1-t*t),yy=y+head+r*1.47*t*(1.29-.29*t);
      const pts=[[x,py,z+.041],[px,py,z+.041],[xx,yy,z+.041],[x,yy,z+.041]];
      m.quad(...(side>0?pts:pts.reverse()),glass);
      m.stroke(px,py,xx,yy,z+.067,trim,.128,c);
      px=xx; py=yy;
    }
  }
}

function shaftWindows(m) {
  // Eight recessed lights between the stronger corner piers.
  for(let i=0;i<8;i++){
    const x=(i-3.5)*1.075;
    for(const [bottom,top] of [[7.4,12.6],[13.46,28.4],[29.32,44.26]]){
      const h=top-bottom;
      m.box(x,bottom+h/2,5.396,.892,h,.27,ochre);
      lancet(m,x,bottom+.1,5.554,.768,h-.27,honey,.082,joint);
      const levels=h>10?3:1;
      for(let j=0;j<levels;j++){
        const height=(h-1.1)/levels, y=bottom+.18+j*height;
        for(let k=0;k<6;k++){
          const shade=[0x26333b,0x3b464b,0x27343c,0x37434a][(k+j+i)%4];
          m.box(x,y+height*(k+.5)/6,5.617,.535,height/6-.045,.033,shade);
        }
        m.box(x,y+height*.5,5.647,.036,height-.03,.052,ochre);
        m.box(x,y,5.68,.718,.148,.162,honey);
      }
      for(let side of [-1,1]){
        m.box(x+side*.332,bottom+h*.5-.289,5.683,.085,h-.82,.178,ashlar);
        lancet(m,x+side*.163,top-1.12,5.678,.282,.685,light,.046,dark);
      }
      m.ring(x,top-.428,5.79,.097,.142,ashlar,12);
    }
  }
  for(let j=0;j<9;j++){
    const x=(j-4)*1.075;
    for(const [low,high] of [[7.25,12.61],[13.29,28.41],[29.18,44.5]]){
      const y=(low+high)/2,h=high-low;
      m.box(x,y,5.556,.32,h,.695,ashlar);
      m.box(x,y,5.907,.21,h,.124,light);
      m.box(x,y,5.982,.104,h,.067,ashlar);
      for(const k of [low,high-.3]){
        m.box(x,k+.164,5.734,.434,.342,.671,honey);
        m.box(x,k+.242,5.787,.471,.123,.696,light);
      }
    }
  }
}

// Horizontal stone belts, small recessed panels and quatrefoil carving.
function frieze(m,y,count,width,height,z){
  const pitch=width/count;
  m.box(0,y,z,width,height,.39,honey);
  for(let i=0;i<count;i++){
    const x=(i-(count-1)*.5)*pitch;
    m.box(x,y,z+.2,pitch*.82,height*.77,.065,ochre);
    flower(m,x,y,z+.269,Math.min(pitch,height)*.337,ashlar,honey,4);
    m.box(x-pitch*.48,y,z+.198,.077,height,.174,light);
  }
  for(let s of [-1,1]){
    m.box(0,y+s*height*.51,z+.08,width+.13,.137,.624,light);
    m.box(0,y+s*(height*.51+.117),z+.042,width+.06,.095,.507,honey);
  }
}

function elevation(m){
  shaftWindows(m);
  frieze(m,6.71,10,9.51,.883,5.82);
  frieze(m,12.971,14,9.54,.57,5.78);
  frieze(m,28.874,14,9.54,.57,5.78);
  frieze(m,44.95,10,9.49,1.04,5.81);
  for(let i=0;i<8;i++){
    const x=(i-3.5)*1.075;
    lancet(m,x,45.68,5.771,.857,2.684,ashlar,.135,joint);
    m.box(x,46.6,5.853,.12,1.878,.183,honey);
    m.ring(x,47.78,5.921,.132,.243,light,16);
    m.box(x+.53,47.023,5.704,.206,2.726,.568,light);
  }
  // The lower storey is rusticated stone, punctuated by short lancets.
  for(let i=0;i<5;i++) {
    const x=(i-2)*1.766;
    lancet(m,x,1.28,5.717,1.22,4.362,light,.166,ochre);
    for(let s of [-1,1])lancet(m,x+s*.267,1.53,5.808,.423,3.126,ashlar,.088,pane);
    m.box(x,1.326,5.841,1.565,.203,.436,light);
    m.box(x+.844,3.64,5.68,.316,4.803,.642,ashlar);
    m.ring(x,4.807,5.842,.177,.262,light,16);
  }
}

const dialY=54.58;
const dialZ=5.903;
function numerals(m) {
  const values=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  values.forEach((value,i)=>{
    const a=tau*i/12;
    const w=g=>g==='I'?.147:.411;
    let x=-Array.from(value).reduce((total,g)=>total+w(g)+.046,0)/2;
    function line(x1,y1,x2,y2,width){
      const rotate=(u,v)=>[u*cos(a)+v*sin(a),v*cos(a)-u*sin(a)];
      m.stroke(...rotate(x1,y1+2.787),...rotate(x2,y2+2.787),.144,width,.052,blue);
    }
    for(const letter of value){
      const c=x+(w(letter)+.046)/2, e=w(letter)/2;
      if(letter==='I')line(c,-.283,c,.283,.087);
      else if(letter==='V'){
        line(c-.14,.28,c,-.28,.082);
        line(c,-.28,c+.14,.28,.048);
      }else{
        line(c-.139,.278,c+.139,-.278,.083);
        line(c+.139,.278,c-.139,-.278,.052);
      }
      for(let sign of [-1,1]){
        const extent=sign<0&&letter==='V'?.06:e;
        if(letter==='X'||(letter==='V'&&sign>0)) {
          for(let side of [-1,1])line(c+side*.14-.047,sign*.28,c+side*.14+.047,sign*.28,.039);
        } else line(c-extent,sign*.28,c+extent,sign*.28,.039);
      }
      x+=w(letter)+.046;
    }
  });
}

function clockFace(m,metal){
  m.box(0,0,-.202,8.368,8.368,.462,ochre);
  for(let s of [-1,1]){
    m.box(0,4.185*s,-.028,8.684,.228,.373,light);
    m.box(4.185*s,0,-.028,.228,8.684,.373,light);
    metal.box(0,4.046*s,.064,8.07,.084,.127,gilt);
    metal.box(4.046*s,0,.064,.084,8.07,.127,gilt);
  }
  m.ring(0,0,.079,.001,3.545,opal,128,.126);
  for(const [r,w,c] of [[.458,.044,blue],[.86,.034,blue],[1.505,.04,blue],
    [2.338,.066,blue],[2.422,.026,blue],[3.151,.039,blue],[3.394,.043,blue],[3.537,.142,blue]])
    m.ring(0,0,.111,r-w*.5,r+w*.5,c,112,.042);
  for(const [r,w,c] of [[3.447,.052,gilt],[3.592,.069,gilt],[3.688,.133,brass],[3.792,.066,gilt]])
    metal.ring(0,0,.156,r-w*.5,r+w*.5,c,128,.122);
  // The opal panels are bounded by real spokes and cast iron glazing bars.
  for(let i=0;i<60;i++){
    const a=tau*i/60,x=sin(a),y=cos(a);
    m.box(x*3.267,y*3.267,.11,i%5===0?.108:.054,.229,.039,blue,-a);
    if(i%5===0)metal.ring(x*3.534,y*3.534,.165,.001,.053,gilt,10);
    if(i%5===2){
      const t=a+tau/120;
      m.box(sin(t)*2.789,cos(t)*2.789,.121,.024,.732,.046,blue,-t);
    }
  }
  for(let i=0;i<24;i++){
    const a=tau*i/24, x=sin(a),y=cos(a),lower=i%2?.866:.47;
    m.stroke(x*lower,y*lower,x*2.316,y*2.316,.101,.035,.034,blue);
    {
      const inward=a+PI/24;
      m.ring(sin(inward)*1.903,cos(inward)*1.903,.111,.223,.255,blue,24);
    }
  }
  for(let sx of [-1,1])for(let sy of [-1,1]){
    const x=sx*3.343,y=sy*3.343;
    metal.ring(x,y,.131,.565,.644,gilt,32,.077);
    flower(metal,x,y,.151,.498,gilt,brass,8);
    m.ring(x,y,.146,.01,.398,red,24);
    for(let s of [-1,1]){
      const dx=sx*(s>0?2.31:3.618),dy=sy*(s>0?3.618:2.31);
      flower(metal,dx,dy,.117,.344,gilt,brass);
      metal.ring(dx,dy,.118,.377,.415,gilt,24,.043);
    }
  }
  numerals(m);
}

function makeHand(mat,isHour){
  const m=new Batch(),tip=isHour?2.297:3.401,w=isHour?.172:.118;
  m.box(0,tip*.427,0,w,tip*.95,.072,blue);
  m.box(0,isHour?-.159:-.35,0,w*.71,isHour?.433:.87,.066,blue);
  const tail=isHour?-.305:-.614;
  m.ring(0,tail,.043,.051,.15,blue,24,.086);
  const center=tip*.71,spread=isHour?.314:.206;
  for(let s of [-1,1]){
    m.stroke(0,tip*.535,s*spread,center,0,w*.544,.079,blue);
    m.stroke(s*spread,center,0,tip-.115,0,w*.544,.079,blue);
    m.ring(s*spread*.633,center-.089,.037,.062,.121,blue,14,.075);
  }
  m.box(0,tip-.16,0,.177,.177,.079,blue,PI/4);
  m.ring(0,0,.045,.001,isHour?.206:.152,blue,24,.09);
  if(!isHour)m.ring(0,0,.063,.001,.085,gilt,20,.032);
  return m.mesh(mat,isHour?'Hour':'Minute');
}

// Line-engraved capitals on a 3 by 5 grid. A blank splits pen strokes.
function inscription(g){
  const text='DOMINE SALVAM FAC REGINAM NOSTRAM VICTORIAM PRIMAM';
  const alphabet={
    D:'015BDC0', O:'15BD931', M:'C072E', I:'02 1D CE', N:'C0E2',
    E:'20CE 68', S:'2068EC', A:'C1E 68', L:'0CE', V:'0D2',
    F:'C02 68', C:'20CE', R:'C0286 7E', G:'20CE87', T:'02 1D', P:'C0286'
  };
  const pitch=8.02/text.length;
  for(let i=0;i<text.length;i++){
    const x=(i-text.length*.5+.5)*pitch;
    if(text[i]===' '){
      g.box(x,49.888,6.11,.046,.046,.03,gilt,PI/4);
      continue;
    }
    const coord=c=>{
      const n=parseInt(c,16);
      return [x+(n%3-1)*.052,49.89+(2-Math.floor(n/3))*.066];
    };
    for(const path of alphabet[text[i]].split(' ')){
      for(let j=1;j<path.length;j++)
        g.stroke(...coord(path[j-1]),...coord(path[j]),6.104,.021,.028,gilt);
    }
  }
}

function dialFrame(m,g) {
  frieze(m,49.04,11,9.445,.852,5.727);
  m.box(0,49.876,5.681,9.43,.695,.644,ochre);
  m.box(0,49.903,6.027,8.41,.512,.092,slate);
  inscription(g);
  for(let j=0;j<6;j++){
    const x=(j-2.5)*1.394;
    m.box(x,59.77,5.753,1.35,1.48,.446,honey);
    lancet(m,x,59.151,5.978,1.043,1.214,light,.077,ochre);
    m.box(x,59.673,6.041,.652,.649,.077,opal);
    m.box(x,59.673,6.084,.137,.655,.034,red);
    m.box(x,59.673,6.09,.655,.139,.034,red);
    g.box(x,60.162,6.081,.171,.171,.071,gilt,PI/4);
  }
  frieze(m,60.999,14,9.63,.759,5.914);
  // Bell chamber louvres recessed behind seven pairs of lancets.
  for(let i=-3;i<=3;i++){
    const x=i*1.275;
    for(let k=0;k<16;k++)m.box(x,61.84+k*.337,5.757,1.12,.152,.289,k%2?slate:lead);
    for(let s of [-1,1]){
      m.box(x+s*.591,65.009,5.897,.19,6.998,.597,ashlar);
      m.box(x+s*.591,65.009,6.193,.101,7.014,.155,light);
      lancet(m,x+s*.249,66.75,5.974,.48,1.426,ashlar,.087,dark);
    }
    m.box(x,64.225,5.965,.133,5.352,.412,honey);
    m.box(x,64.225,6.164,.082,5.352,.137,light);
    m.ring(x,68.136,6.051,.176,.255,light,14);
    g.ring(x,68.149,6.079,.001,.114,gilt,12);
  }
  frieze(m,69.079,14,9.848,.877,5.898);
}

function corner(m,g) {
  // One corner post. Four copies wrap both edges of the elevations.
  const p=5.257;
  for(const [bottom,top,w] of [[.6,6.23,1.638],[6.23,48.492,1.49],
    [48.492,61.4,1.814],[61.4,69.798,1.602]]){
    const h=top-bottom,y=(top+bottom)*.5;
    m.box(p,y,p,w,h,w,honey);
    for(const i of [-1,0,1]){
      const x=p+i*.466,z=p+w*.5;
      m.box(x,y,z,.338,h,.385,ashlar);
      m.box(z,y,x,.385,h,.338,ashlar);
      m.box(x,y,z+.185,.163,h,.142,light);
      m.box(z+.185,y,x,.142,h,.163,light);
    }
    for(const s of [-1,1]){
      const x=p+s*.364;
      m.box(x,y,p+w*.5+.121,.044,h,.025,ochre);
      m.box(p+w*.5+.121,y,x,.025,h,.044,ochre);
    }
  }
  for(const y of [1,6.636,12.965,28.826,44.98,48.956,50.14,59.038,60.998,68.99]){
    m.box(p,y,p,2.089,.612,2.089,ashlar);
    m.box(p,y+.19,p,2.303,.185,2.303,light);
    m.box(p,y-.291,p,2.194,.102,2.194,honey);
  }
  const c=5.986;
  m.shaft(c,c,[[.303,61.418],[.303,69.303],[.372,69.48],[.372,69.641],[.261,69.812],
    [.235,70.416],[.031,72.477]],light,8);
  g.shaft(c,c,[[.041,72.35],[.153,72.477],[.043,72.705],[.009,73.22]],gilt,8);
}

function structure(){
  const m=new Batch();
  m.box(0,34.752,0,10.461,69.504,10.461,ochre);
  m.box(0,3.439,0,11.37,6.255,11.37,honey);
  m.box(0,54.75,0,11.218,12.78,11.218,ashlar);
  m.box(0,65.01,0,11.122,7.799,11.122,dark);
  for(const [width,y,h,c] of [[15.25,.143,.286,ochre],[14.52,.359,.214,honey],
    [13.84,.559,.209,light],[13.08,.791,.297,ashlar],[12.676,1.026,.203,honey],
    [12.648,6.054,.323,light],[12.588,48.485,.262,light],[12.874,61.53,.201,honey],
    [12.893,69.639,.31,light],[12.76,69.91,.265,honey]])
    m.box(0,y,0,width,h,width,c);
  return m;
}

// Slate courses on a truncated square spire. The ribs are straight in 3D.
function pitch(m,g,lower,upper,y0,y1,count,rows,narrow=false){
  const r=t=>lower*(1-t)+upper*t, h=t=>y0+(y1-y0)*t;
  for(let j=0;j<rows;j++){
    const a=j/rows, b=(j+1)/rows;
    m.quad([-r(a),h(a),r(a)],[r(a),h(a),r(a)],
      [r(b),h(b),r(b)],[-r(b),h(b),r(b)],j%3===0?0x304453:slate);
    m.box(0,h(a),r(a),2*r(a),.058,.084,lead);
  }
  for(let i=-count;i<=count;i++){
    const k=i/count;
    const outer=Math.abs(i)===count;
    const overlay=outer||i===0||(!narrow&&i%3===0);
    const radius=outer?.087:narrow?.032:.049;
    (overlay?g:m).rod(v3(lower*k,y0,lower),v3(upper*k,y1,upper),radius,overlay?gilt:lead);
    if(overlay)for(let j=1;j<7;j++){
      const t=j/7;
      g.box(k*r(t),h(t),r(t)+.051,radius*2.61,radius*2.61,radius*2.89,gilt,PI/4);
    }
  }
}

function roofSide(m,g){
  pitch(m,g,6.268,2.411,70.204,79.644,9,17);
  pitch(m,g,2.457,.157,84.469,93.302,4,11,true);
  // Gilded open parapet and pointed dormers at the base of the roof.
  for(let i=-7;i<=7;i++){
    const x=i*.829;
    g.box(x,70.882,6.229,.083,1.486,.097,gilt);
    g.stroke(x-.342,70.653,x,71.203,6.229,.057,.076,gilt);
    g.stroke(x+.342,70.653,x,71.203,6.229,.057,.076,gilt);
    g.box(x,71.592,6.229,.153,.153,.13,gilt,PI/4);
  }
  g.box(0,70.534,6.244,12.463,.085,.112,gilt);
  for(let i=-1;i<=1;i++){
    const x=i*3.242;
    m.box(x,72.119,5.316,1.224,2.353,.821,slate);
    lancet(m,x,71.143,5.759,1.158,2.596,lead,.11,dark);
    for(let j=0;j<6;j++)m.box(x,71.362+j*.224,5.861,.994,.094,.12,lead);
    for(const s of [-1,1])g.stroke(x+s*.783,72.646,x,74.028,5.914,.075,.097,gilt);
    g.box(x,74.137,5.914,.142,.519,.146,gilt);
  }
  for(let i=-2;i<=2;i++){
    const x=i*.873;
    m.box(x,82.061,2.188,.723,3.29,.167,dark);
    lancet(m,x,80.692,2.27,.671,2.918,lead,.114,i===0?0xf6dfac:pane);
    m.box(x,81.894,2.351,.074,2.558,.107,slate);
    g.box(x+.432,82.03,2.307,.067,3.388,.147,gilt);
    m.box(x,82.264,2.317,.686,.095,.084,lead);
    g.ring(x,83.296,2.409,.093,.136,gilt,10);
  }
  g.shaft(2.253,2.253,[[.121,79.626],[.121,84.119],[.16,84.31],[.009,85.632]],gilt);
}

function lantern(m,g){
  m.box(0,82.041,0,4.212,4.523,4.212,dark);
  for(const [y,width,h,c] of [[70.101,12.752,.214,slate],[70.295,12.481,.087,gilt],
    [79.614,5.54,.332,lead],[79.874,5.448,.203,gilt],[80.202,4.859,.493,slate],
    [80.516,4.892,.157,gilt],[83.923,4.899,.456,slate],[84.218,5.42,.173,gilt],
    [84.421,5.251,.238,lead]]){
    (c===gilt?g:m).box(0,y,0,width,h,width,c);
  }
  g.shaft(0,0,[[.224,93.124],[.234,93.57],[.322,93.769],[.191,94.076],
    [.091,94.307],[.09,95.674],[.174,95.782],[.009,96.3]],gilt,12);
  for(const a of [0,PI/2,PI,3*PI/2]){
    const x=sin(a),z=cos(a);
    g.rod(v3(0,94.642,0),v3(.52*x,95.253,.52*z),.07,gilt);
    g.rod(v3(.52*x,95.253,.52*z),v3(.43*x,95.584,.43*z),.064,gilt);
  }
}

export const labels={ TwelveHours:'十二小时快进' };

export function createModel(){
  const root=new T.Group();
  root.name='ElizabethTower';
  root.scale.setScalar(.052);
  const stone=new T.MeshStandardMaterial({name:'Anston stone and slate',vertexColors:true,roughness:.789});
  const gilding=new T.MeshStandardMaterial({name:'Gilded details',vertexColors:true,metalness:.68,roughness:.331});
  const iron=new T.MeshStandardMaterial({name:'Prussian blue enamel',vertexColors:true,metalness:.257,roughness:.332});
  const shell=structure(), finial=new Batch(), facade=new Batch(), trim=new Batch();
  const face=new Batch(), carving=new Batch();
  lantern(shell,finial);
  root.add(shell.mesh(stone,'Core'),finial.mesh(gilding,'AyrtonLight'));
  elevation(facade);
  dialFrame(facade,trim);
  corner(facade,trim);
  roofSide(facade,trim);
  clockFace(face,carving);
  const front=facade.mesh(stone,'Arcades'), crest=trim.mesh(gilding,'Filigree');
  const plate=face.mesh(stone,'Dial'), gold=carving.mesh(gilding,'Rim');
  const hour=makeHand(iron,true),minute=makeHand(iron,false);

  // One twelve-hour period. Quaternions at intervals of 45° or less avoid
  // full-turn ambiguity, including the final minute hand revolution.
  const tracks=[], duration=30, start=10*60+7;
  for(let i=0;i<4;i++){
    const side=new T.Group(),clock=new T.Group();
    side.name='Elevation'+i;
    side.rotation.y=i*PI/2;
    clock.name='Clock'+i;
    clock.position.set(0,dialY,dialZ);
    root.add(side);
    side.add(front.clone(),crest.clone(),clock);
    clock.add(plate.clone(),gold.clone());
    for(const [prototype,period,z] of [[hour,720,.254],[minute,60,.384]]){
      const hand=prototype.clone(), times=[],values=[];
      hand.name=prototype.name+i;
      hand.position.z=z;
      hand.rotation.z=-tau*start/period;
      clock.add(hand);
      for(let j=0;j<=96;j++){
        const t=j/96, a=-PI*(start+720*t)/period;
        times.push(t*duration);
        values.push(0,0,sin(a),cos(a));
      }
      tracks.push(new T.QuaternionKeyframeTrack(hand.name+'.quaternion',times,values));
    }
  }
  return {root,animations:[new T.AnimationClip('TwelveHours',duration,tracks)]};
}

