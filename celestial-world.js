/* Real three-dimensional celestial meshes. No planet image textures. */
window.createCelestialWorld=function(){
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
 if(!gl)return null;
 const vertex=
 'attribute vec3 aPosition; attribute vec3 aNormal; uniform mat3 uRotation; uniform vec3 uCenter,uCamera; uniform vec4 uView; uniform vec2 uProjection; uniform float uRadius; varying vec3 vLocal,vNormal,vWorld;'+
 'void main(){vec3 world=uCenter+uRotation*(aPosition*uRadius); vec3 d=world-uCamera; float x=d.x*uView.x-d.z*uView.y; float z=d.x*uView.y+d.z*uView.x; float y=d.y*uView.z-z*uView.w; float depth=z*uView.z+d.y*uView.w; gl_Position=vec4(x*uProjection.x,y*uProjection.y+.14*depth,1.003339*depth-2.003339,depth); vLocal=aPosition;vNormal=uRotation*aNormal;vWorld=world;}';
 const fragment=
 'precision highp float; varying vec3 vLocal,vNormal,vWorld; uniform vec3 uCamera; uniform int uKind;'+
 'float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.23,.43))*17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}'+
 'float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}'+
 'float fbm(vec3 p){return .55*noise(p)+.28*noise(p*2.03)+.12*noise(p*4.13)+.05*noise(p*8.21);}'+
 'float crater(vec3 p){vec3 q=p*6.,i=floor(q);float value=0.;for(int x=-1;x<=1;x++){for(int y=-1;y<=1;y++){for(int z=-1;z<=1;z++){vec3 k=i+vec3(float(x),float(y),float(z));vec3 c=k+vec3(hash(k),hash(k+7.1),hash(k+18.7));float r=.22+.19*hash(k+33.);float d=length(q-c)/r;value+=-.24*(1.-smoothstep(.38,.85,d))+.19*exp(-((d-.86)*9.)*((d-.86)*9.));}}}return value;}'+
 'void main(){vec3 n=normalize(vNormal),v=normalize(uCamera-vWorld),light=normalize(vec3(-.58,.77,-.72));float lit=max(0.,dot(n,light)),rim=pow(1.-max(0.,dot(n,v)),2.);float spec=pow(max(0.,dot(n,normalize(light+v))),24.);vec3 col;'+
 'if(uKind==0){float f=fbm(vLocal*5.);col=mix(vec3(.81,.36,.045),vec3(1.,.91,.43),.35+.65*f);col*=.72+.28*lit;col+=vec3(.14,.11,.035)*spec;col+=vec3(.13,.04,0.)*rim;}'+
 'else if(uKind==1){float f=fbm(vLocal*4.2);float cr=crater(normalize(vLocal));vec3 base=mix(vec3(.46,.48,.65),vec3(.92,.90,.80),smoothstep(.12,.8,f));base+=cr;float phase=max(0.,dot(n,normalize(vec3(-.83,.30,-.50))));col=base*(.22+.78*phase)+vec3(.055,.055,.10)*(1.-phase);col+=vec3(.08,.07,.07)*spec;}'+
 'else if(uKind==2){float f=fbm(vLocal*3.);float band=.5+.5*sin(vLocal.y*25.+f*2.);vec3 base=mix(vec3(.66,.57,.33),vec3(.91,.86,.57),.35+.45*band+.2*f);col=base*(.30+.70*lit)+vec3(.13,.11,.065)*spec;}'+
 'else {float r=length(vLocal.xz);if((r>1.58&&r<1.64)||(r>1.92&&r<1.97))discard;float band=.5+.5*sin(r*83.);vec3 base=mix(vec3(.58,.48,.32),vec3(.90,.84,.57),.36+.64*band);float side=abs(dot(n,light));col=base*(.65+.35*side);}'+
 'float grain=hash(vec3(floor(gl_FragCoord.xy),2.))-.5;col+=grain*.035;gl_FragColor=vec4(clamp(col,0.,1.),1.);}';
 function shader(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const loc={};for(const n of ['uRotation','uCenter','uCamera','uView','uProjection','uRadius','uKind'])loc[n]=gl.getUniformLocation(program,n);
 const pos=gl.getAttribLocation(program,'aPosition'),norm=gl.getAttribLocation(program,'aNormal');
 function mesh(vertices,indices){const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);return {vb,ib,count:indices.length}}
 function sphere(){const v=[],idx=[],lat=48,lon=64;for(let i=0;i<=lat;i++){const p=i*Math.PI/lat;for(let j=0;j<=lon;j++){const t=j*2*Math.PI/lon,x=Math.sin(p)*Math.cos(t),y=Math.cos(p),z=Math.sin(p)*Math.sin(t);v.push(x,y,z,x,y,z)}}for(let i=0;i<lat;i++)for(let j=0;j<lon;j++){const a=i*(lon+1)+j,b=a+lon+1;idx.push(a,b,a+1,a+1,b,b+1)}return mesh(v,idx)}
 function rings(){const v=[],idx=[],segments=160;for(let j=0;j<=segments;j++){const t=j*2*Math.PI/segments;for(const r of [1.25,2.24])v.push(r*Math.cos(t),0,r*Math.sin(t),0,1,0)}for(let j=0;j<segments;j++){const a=j*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}return mesh(v,idx)}
 const ball=sphere(),ring=rings();
 function rotation(y,x,z){const cy=Math.cos(y),sy=Math.sin(y),cx=Math.cos(x),sx=Math.sin(x),cz=Math.cos(z),sz=Math.sin(z);
  return new Float32Array([cy*cz+sy*sx*sz,cx*sz,-sy*cz+cy*sx*sz,-cy*sz+sy*sx*cz,cx*cz,sy*sz+cy*sx*cz,sy*cx,-sx,cy*cx])}
 function draw(m,kind,center,radius,rot){gl.uniformMatrix3fv(loc.uRotation,false,rot);gl.uniform3fv(loc.uCenter,center);gl.uniform1f(loc.uRadius,radius);gl.uniform1i(loc.uKind,kind);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(norm);gl.vertexAttribPointer(norm,3,gl.FLOAT,false,24,12);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0)}
 return {canvas,render(view,bodies,time){
  const {width,height,dpr,focal,camera,cosYaw,sinYaw,cosPitch,sinPitch}=view;
  const w=Math.max(1,Math.round(width*dpr)),h=Math.max(1,Math.round(height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
  gl.uniform3fv(loc.uCamera,camera);gl.uniform4f(loc.uView,cosYaw,sinYaw,cosPitch,sinPitch);gl.uniform2f(loc.uProjection,2*focal/width,2*focal/height);
  for(const p of bodies){const rot=rotation(time*p.spin+p.phase,p.tilt||0,p.roll||0);draw(ball,p.kind,p.center,p.radius,rot);if(p.kind===2)draw(ring,3,p.center,p.radius,rotation(p.phase*.3+time*.012,.48+Math.sin(time*.11)*.08,-.28))}
 }};
};
