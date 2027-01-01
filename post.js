// The finishing pass for strong graphics cards: soft contact shading in corners and under things, a gentle glow round bright sky, and a light photo grade.
import*as T from'./three.module.js';
export function makePost(R){
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),tri=new T.BufferGeometry;tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));tri.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2));const q=new T.Mesh(tri);q.frustumCulled=false;const sc=new T.Scene;sc.add(q);
 const V='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',mk=(U,F)=>new T.ShaderMaterial({uniforms:U,vertexShader:V,fragmentShader:F,depthTest:false,depthWrite:false});
 const H={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};let main=null,ao,ab,b1,b2,W=0,Hh=0;
 const POS='uniform sampler2D dp;uniform vec4 pj;uniform vec2 nf;float zv(vec2 p){float d=texture2D(dp,p).r;return nf.x*nf.y/((nf.y-nf.x)*d-nf.y);}vec3 at(vec2 p){float z=zv(p);return vec3((p*2.-1.)*pj.xy*-z,z);}';
 const mAO=mk({dp:{value:null},pj:{value:new T.Vector4},nf:{value:new T.Vector2},px:{value:new T.Vector2}},`varying vec2 u;uniform vec2 px;${POS}
  void main(){vec3 p=at(u);float z=-p.z;if(z>70.){gl_FragColor=vec4(1.);return;}
   vec3 r=at(u+vec2(px.x,0.)),l=at(u-vec2(px.x,0.)),t=at(u+vec2(0.,px.y)),b=at(u-vec2(0.,px.y));vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l,dy=abs(t.z-p.z)<abs(p.z-b.z)?t-p:p-b;vec3 n=normalize(cross(dx,dy));
   float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,o=0.;const int N=12;
   for(int i=0;i<N;i++){float k=(float(i)+.5)/float(N),w=a+float(i)*2.39996,rad=.55*sqrt(k)+.02;vec2 e=vec2(cos(w),sin(w))*rad/(z*pj.xy)*.5;vec3 d=at(u+e)-p;float L=length(d);o+=max(0.,dot(d,n)-.012*z*.12-.01)/(L+.02)*smoothstep(1.1,.25,L);}
   gl_FragColor=vec4(vec3(mix(1.-clamp(o/float(N)*2.1,0.,.82),1.,smoothstep(45.,70.,z))),1.);}`);
 const mBl=mk({t:{value:null},dp:{value:null},pj:mAO.uniforms.pj,nf:mAO.uniforms.nf,px:mAO.uniforms.px},`varying vec2 u;uniform sampler2D t;uniform vec2 px;${POS}void main(){float z=zv(u),s=0.,w=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 p=u+(vec2(float(i),float(j))+.5)*px;float k=exp(-abs(zv(p)-z)*6./max(1.,-z*.12));s+=texture2D(t,p).r*k;w+=k;}gl_FragColor=vec4(vec3(s/max(w,1e-4)),1.);}`);
 const mG=mk({t:{value:null},d:{value:new T.Vector2},th:{value:1}},'varying vec2 u;uniform sampler2D t;uniform vec2 d;uniform float th;vec3 g(vec2 p){vec3 c=min(texture2D(t,p).rgb,vec3(6.));return th>0.?c*smoothstep(.75,2.2,max(c.r,max(c.g,c.b))):c;}void main(){vec3 c=g(u)*.227;c+=(g(u+d*1.38)+g(u-d*1.38))*.316;c+=(g(u+d*3.23)+g(u-d*3.23))*.0703;gl_FragColor=vec4(c,1.);}');
 const mO=mk({t:{value:null},ao:{value:null},gl:{value:null}},`varying vec2 u;uniform sampler2D t,ao,gl;void main(){vec3 c=texture2D(t,u).rgb*texture2D(ao,u).r;c+=texture2D(gl,u).rgb*.10;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,.95);vec2 v=u-.5;c*=1.-.55*dot(v,v);gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`);
 const pass=(m,to)=>{q.material=m;R.setRenderTarget(to);R.render(sc,cam)};
 const drop=()=>{if(main){main.depthTexture.dispose();for(const t of[main,ao,ab,b1,b2])t.dispose()}main=null;W=Hh=0};
 return{off:drop,render(scene,c){const s=R.getDrawingBufferSize(new T.Vector2);if(s.x!==W||s.y!==Hh){drop();W=s.x;Hh=s.y;const w=W>>1,h=Hh>>1;main=new T.WebGLRenderTarget(W,Hh,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(W,Hh,T.UnsignedIntType)});ao=new T.WebGLRenderTarget(w,h,H);ab=new T.WebGLRenderTarget(w,h,H);b1=new T.WebGLRenderTarget(w>>1,h>>1,H);b2=new T.WebGLRenderTarget(w>>1,h>>1,H)}
  const sh=R.shadowMap.autoUpdate;R.setRenderTarget(main);R.render(scene,c);R.shadowMap.autoUpdate=false;const U=mAO.uniforms;U.dp.value=mBl.uniforms.dp.value=main.depthTexture;const ty=Math.tan(c.fov*Math.PI/360);U.pj.value.set(ty*c.aspect,ty,0,0);U.nf.value.set(c.near,c.far);U.px.value.set(2/W,2/Hh);
  pass(mAO,ao);mBl.uniforms.t.value=ao.texture;pass(mBl,ab);const g=mG.uniforms;g.t.value=main.texture;g.th.value=1;g.d.value.set(4/W,0);pass(mG,b1);g.th.value=0;g.t.value=b1.texture;g.d.value.set(0,8/Hh);pass(mG,b2);g.t.value=b2.texture;g.d.value.set(8/W,0);pass(mG,b1);
  const o=mO.uniforms;o.t.value=main.texture;o.ao.value=ab.texture;o.gl.value=b1.texture;pass(mO,null);R.shadowMap.autoUpdate=sh}}}
