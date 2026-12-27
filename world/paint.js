// Turns the rendered 3D frame into an illustration: brushed colour, stepped light, ink lines, paper.
import * as THREE from 'three';

// Alpha tells the painter how to treat a surface: 1 = paint and ink it, .85 = paint with few lines, .5 = leave crisp (signs, mosaics)
export const treat = (m, a) => Object.assign(m, { transparent: true, blending: THREE.NoBlending, opacity: a, depthWrite: true });

const vertexShader = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const noise = `float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;

export function buildPainter(gl, small) {
  const rt = o => new THREE.WebGLRenderTarget(8, 8, { depthBuffer: false, generateMipmaps: false, ...o });
  const raw = rt({ type: THREE.HalfFloatType, samples: small ? 2 : 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(8, 8, THREE.FloatType) }), flat = rt(), brushed = rt();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), stage = new THREE.Scene(); quad.frustumCulled = false; stage.add(quad);
  const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader, fragmentShader });

  // 1. Light to pigment
  const develop = pass({ a: { value: raw.texture } }, `varying vec2 u;uniform sampler2D a;
    vec3 tone(vec3 c){float s=.76,d=.15,x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float e=1.-s,q=1.-e*e/(p+e-s);c*=q/p;return mix(c,vec3(q),1.-1./(d*(p-q)+1.));}
    void main(){vec4 s=texture2D(a,u);vec3 c=tone(max(s.rgb,0.));gl_FragColor=vec4(mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)),min(s.a,1.));}`);

  // 2. Brush: each pixel takes the calmest of the four patches around it, which pools colour into strokes
  // Four taps per patch, each placed between texels so the hardware averages 2 x 2 of them for free.
  const FAR = small ? '2.' : '2.5', brush = pass({ a: { value: flat.texture }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, `varying vec2 u;uniform sampler2D a;uniform vec2 px;uniform float k;
    void main(){vec4 here=texture2D(a,u);if(here.a<.7){gl_FragColor=here;return;}vec3 best=vec3(0.);float low=1e9;
      for(int q=0;q<4;q++){vec2 s=vec2(q==0||q==2?-1.:1.,q<2?-1.:1.);vec3 m=vec3(0.),v=vec3(0.);
        for(int i=0;i<4;i++){vec3 c=texture2D(a,u+s*vec2(i==0||i==2?.5:${FAR},i<2?.5:${FAR})*px*k).rgb;m+=c;v+=c*c;}
        m*=.25;v=abs(v*.25-m*m);float e=v.r+v.g+v.b;if(e<low){low=e;best=m;}}
      gl_FragColor=vec4(best,here.a);}`);

  // 3. Ink, print and paper
  const ink = pass({ a: { value: brushed.texture }, z: { value: raw.depthTexture }, px: { value: new THREE.Vector2() }, k: { value: 1 }, x: { value: 0 }, beat: { value: 0 }, asp: { value: 1 }, tint: { value: new THREE.Color() }, glow: { value: new THREE.Color() } }, `varying vec2 u;uniform sampler2D a,z;uniform vec2 px;uniform float k,x,beat,asp;uniform vec3 tint,glow;
    ${noise}
    float d(vec2 p){return texture2D(z,p).r;} float L(vec3 c){return dot(c,vec3(.3,.59,.11));} float l(vec2 p){return L(texture2D(a,p).rgb);}
    void main(){
      vec2 w=vec2(u.x*asp+x,u.y);                                             // paper travels with the world
      vec2 shake=(vec2(n(w*46.+beat*7.1),n(w*46.+31.+beat*3.7))-.5)*px*k*1.5;  // the hand is never quite steady
      vec2 p=u+shake; float c=d(p), near=clamp((1.-c)*4.2,0.,1.), wide=k*mix(.75,1.55,near)*(.7+.6*n(w*17.)); vec2 e=px*wide;
      float b=max(1.-c,.0045), line=max(abs(d(p+vec2(e.x,0.))+d(p-vec2(e.x,0.))-2.*c),abs(d(p+vec2(0.,e.y))+d(p-vec2(0.,e.y))-2.*c))/b;
      float edge=smoothstep(.012,.05,line);
      vec4 src=texture2D(a,u); if(src.a<.7){gl_FragColor=vec4(src.rgb,1.);return;} float few=smoothstep(.86,.98,src.a); edge*=mix(.4,1.,few); vec3 col=src.rgb; float lum=L(col);
      float s=length(vec2(l(p+vec2(e.x,0.))-l(p-vec2(e.x,0.)),l(p+vec2(0.,e.y))-l(p-vec2(0.,e.y)))); float detail=smoothstep(.16,.42,s)*smoothstep(.0,.22,near+.06)*step(c,.99999);
      float bristle=n(vec2(dot(w,vec2(.94,.34))*26.,dot(w,vec2(-.34,.94))*210.))-.5, blot=n(w*9.)-.5;
      float steps=6., t=lum*steps+bristle*.24+blot*.45, q=(floor(t)+smoothstep(.32,.68,fract(t)))/steps;
      col*=mix(1.,clamp(q/max(lum,.02),.6,1.5),.62);
      float g=L(col); col=mix(vec3(g),col,1.32);                                // richer pigment
      col=mix(col,tint*(.55+g*1.1),(1.-smoothstep(.0,.46,g))*.5); col=mix(col,col*glow,smoothstep(.4,.95,g)*.55);
      float hatch=sin((w.x+w.y*.8)*560.+n(w*24.)*5.); col+=tint*.2*smoothstep(.45,.95,hatch)*(1.-smoothstep(.08,.22,g))*step(c,.99999);
      vec3 pen=mix(vec3(.30,.33,.42),vec3(.07,.06,.12),smoothstep(.02,.35,near)); col=mix(col,pen,max(edge*mix(.42,.94,near),detail*.5*few));
      col+=bristle*.022+(h(floor(gl_FragCoord.xy/k)+floor(x*900.))-.5)*.03;
      gl_FragColor=vec4(col,1.);
    }`);

  const run = (m, target) => { quad.material = m; gl.setRenderTarget(target); gl.render(stage, cam); };
  return {
    size(w, h, vh) { for (const t of [raw, flat, brushed]) t.setSize(w, h); const k = Math.max(.8, h / 900); for (const m of [brush, ink]) { m.uniforms.px.value.set(1 / w, 1 / h); m.uniforms.k.value = k; } ink.uniforms.asp.value = w / h; },
    mood(tint, glow) { ink.uniforms.tint.value.copy(tint); ink.uniforms.glow.value.copy(glow); },
    raw,
    compile: () => [[develop, flat], [brush, brushed], [ink, null]].map(([m, target]) => { quad.material = m; gl.setRenderTarget(target); return gl.compileAsync(stage, cam); }),
    draw(scene, camera, x, t) { gl.setRenderTarget(raw); gl.render(scene, camera); ink.uniforms.x.value = x; ink.uniforms.beat.value = Math.floor(t * 5) % 7; run(develop, flat); run(brush, brushed); run(ink, null); },
  };
}
