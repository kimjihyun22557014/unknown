/* Real three-dimensional celestial meshes. No planet image textures. */
window.createCelestialWorld=function(){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
 if(!gl)return null;
 const vertex=
 'attribute vec3 aPosition; attribute vec3 aNormal; uniform mat3 uRotation; uniform vec3 uCenter,uCamera; uniform vec4 uView; uniform vec2 uProjection; uniform float uRadius; varying vec3 vLocal,vNormal,vWorld;'+
 'void main(){vec3 world=uCenter+uRotation*(aPosition*uRadius); vec3 d=world-uCamera; float x=d.x*uView.x-d.z*uView.y; float z=d.x*uView.y+d.z*uView.x; float y=d.y*uView.z-z*uView.w; float depth=z*uView.z+d.y*uView.w; gl_Position=vec4(x*uProjection.x,y*uProjection.y+.14*depth,1.003339*depth-2.003339,depth); vLocal=aPosition;vNormal=uRotation*aNormal;vWorld=world;}';
 const fragment=`
 precision highp float;
 varying vec3 vLocal,vNormal,vWorld;
 uniform vec3 uCamera; uniform int uKind;
 vec3 rainbow(float t){return .56+.44*cos(6.28318*(t+vec3(0.,.67,.34)));}
 float hash(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
 void main(){
 vec3 n=normalize(vNormal),v=normalize(uCamera-vWorld);
 vec3 r=reflect(-v,n);
 float f=pow(1.-abs(dot(n,v)),2.);
 float wave=.28*r.x+.37*r.y+.22*r.z+.07*sin(vLocal.x*8.+vLocal.y*5.);
 vec3 foil=rainbow(wave);
 vec3 base=uKind==0?vec3(.98,.57,.13):vec3(.72,.66,.92);
 if(uKind==3)base=vec3(.81,.76,.95);
 float broad=.55+.45*dot(n,normalize(vec3(-.45,.8,-.65)));
 vec3 col=base*(.65+.35*broad);
 col=mix(col,foil,.40+.28*f);
 float h1=pow(max(0.,dot(r,normalize(vec3(-.65,.72,-.3)))),34.);
 float h2=pow(max(0.,dot(r,normalize(vec3(.65,-.25,-.7)))),24.);
 float strip=pow(max(0.,1.-abs(r.y-.36-.18*r.x)*5.),4.)*.37;
 col+=vec3(1.,.94,.83)*(h1*.87+strip)+vec3(.57,.87,1.)*h2*.7;
 col+=f*.22;
 float grain=hash(floor(vLocal*115.))-.5;
 col+=grain*.065;
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
 }`;
 function shader(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const loc={};for(const n of ['uRotation','uCenter','uCamera','uView','uProjection','uRadius','uKind'])loc[n]=gl.getUniformLocation(program,n);
 const pos=gl.getAttribLocation(program,'aPosition'),norm=gl.getAttribLocation(program,'aNormal');
 function mesh(vertices,indices){const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);return {vb,ib,count:indices.length}}
 function sphere(){const v=[],idx=[],lat=48,lon=64;for(let i=0;i<=lat;i++){const p=i*Math.PI/lat;for(let j=0;j<=lon;j++){const t=j*2*Math.PI/lon,x=Math.sin(p)*Math.cos(t),y=Math.cos(p),z=Math.sin(p)*Math.sin(t);v.push(x,y,z,x,y,z)}}for(let i=0;i<lat;i++)for(let j=0;j<lon;j++){const a=i*(lon+1)+j,b=a+lon+1;idx.push(a,b,a+1,a+1,b,b+1)}return mesh(v,idx)}
 // Closed rounded meshes with actual depth; no raster cutouts.
 function puff(outline,inner,thickness){
  const v=[],idx=[],N=outline.length,steps=24;
  function point(i,j){const t=j*Math.PI*2/steps,f=(1+Math.cos(t))/2,A=outline[i%N],B=inner[i%N];return [B[0]+(A[0]-B[0])*f,B[1]+(A[1]-B[1])*f,Math.sin(t)*thickness*(A[2]||1)]}
  for(let i=0;i<=N;i++)for(let j=0;j<=steps;j++){
   const p=point(i,j),a=point((i+N-1)%N,j),b=point((i+1)%N,j),c=point(i,(j+steps-1)%steps),d=point(i,(j+1)%steps);
   const u=b.map((q,k)=>q-a[k]),w=d.map((q,k)=>q-c[k]);
   let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n)||1;
   v.push(...p,...n.map(q=>-q/l));
  }
  for(let i=0;i<N;i++)for(let j=0;j<steps;j++){const a=i*(steps+1)+j,b=a+steps+1;idx.push(a,b,a+1,a+1,b,b+1)}
  return mesh(v,idx)
 }
 function sunRays(){const a=[],b=[];for(let i=0;i<160;i++){const t=i*Math.PI*2/160,r=1.08+.32*Math.pow(.5+.5*Math.cos(t*10),2);a.push([r*Math.cos(t),r*Math.sin(t)]);b.push([.72*Math.cos(t),.72*Math.sin(t)])}return puff(a,b,.19)}
 function crescent(){
  const v=[],idx=[],N=100,M=32,delta=.65,ri=.86;
  const intersect=Math.acos((1+delta*delta-ri*ri)/(2*delta));
  // Circle segment excluding the overlapping offset inner circle; rounded front and back.
  const top=[],bottom=[];
  for(let i=0;i<=N;i++){const a=intersect+(2*Math.PI-2*intersect)*i/N;top.push([Math.cos(a),Math.sin(a)]);const b=Math.atan2(Math.sin(intersect),Math.cos(intersect)-delta);const u=b+(2*Math.PI-2*b)*i/N;bottom.push([delta+ri*Math.cos(u),ri*Math.sin(u)])}
  function point(i,j){const a=top[i],b=bottom[i],t=j*2*Math.PI/M,f=(1+Math.cos(t))/2;return [b[0]+(a[0]-b[0])*f,b[1]+(a[1]-b[1])*f,.46*Math.hypot(a[0]-b[0],a[1]-b[1])*Math.sin(t)]}
  for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const p=point(i,j),a=point(Math.max(0,i-1),j),b=point(Math.min(N,i+1),j),c=point(i,(j+M-1)%M),d=point(i,(j+1)%M),u=b.map((q,k)=>q-a[k]),w=d.map((q,k)=>q-c[k]);let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n)||1;v.push(...p,...n.map(q=>-q/l))}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;idx.push(a,b,a+1,a+1,b,b+1)}
  return mesh(v,idx)
 }
 function rings(){const v=[],idx=[],N=128,M=24;for(let i=0;i<=N;i++){const a=i*2*Math.PI/N;for(let j=0;j<=M;j++){const b=j*2*Math.PI/M,r=1.62+.48*Math.cos(b);v.push(r*Math.cos(a),.10*Math.sin(b),r*Math.sin(a),Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a))}}for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;idx.push(a,b,a+1,a+1,b,b+1)}return mesh(v,idx)}
 const ball=sphere(),ring=rings(),rays=sunRays(),moon=crescent();
 function rotation(y,x,z){const cy=Math.cos(y),sy=Math.sin(y),cx=Math.cos(x),sx=Math.sin(x),cz=Math.cos(z),sz=Math.sin(z);
  return new Float32Array([cy*cz+sy*sx*sz,cx*sz,-sy*cz+cy*sx*sz,-cy*sz+sy*sx*cz,cx*cz,sy*sz+cy*sx*cz,sy*cx,-sx,cy*cx])}
 function draw(m,kind,center,radius,rot){gl.uniformMatrix3fv(loc.uRotation,false,rot);gl.uniform3fv(loc.uCenter,center);gl.uniform1f(loc.uRadius,radius);gl.uniform1i(loc.uKind,kind);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(norm);gl.vertexAttribPointer(norm,3,gl.FLOAT,false,24,12);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0)}
 return {canvas,render(view,bodies,time){
  const {width,height,dpr,focal,camera,cosYaw,sinYaw,cosPitch,sinPitch}=view;
  const w=Math.max(1,Math.round(width*dpr)),h=Math.max(1,Math.round(height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
  gl.uniform3fv(loc.uCamera,camera);gl.uniform4f(loc.uView,cosYaw,sinYaw,cosPitch,sinPitch);gl.uniform2f(loc.uProjection,2*focal/width,2*focal/height);
  for(const p of bodies){const rot=rotation(p.kind===2?time*.12+p.phase:.32*Math.sin(time*.45+p.phase)+p.angle,p.tilt||0,p.roll||0);if(p.kind===0){draw(rays,0,p.center,p.radius,rot);draw(ball,0,p.center,p.radius*.79,rot)}else if(p.kind===1){draw(moon,1,p.center,p.radius,rot)}else{draw(ball,2,p.center,p.radius,rot);draw(ring,3,p.center,p.radius,rotation(p.angle,.28+Math.sin(time*.21)*.09,-.24))}}
 }};
};
