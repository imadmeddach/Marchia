import { useEffect, useRef } from 'react';

const vertex = `attribute vec2 position;void main(){gl_Position=vec4(position,0.,1.);}`;

// Real-time lighting around a triangular occluder tuned for MARCH|IA Obsidian (#0D0E0D), Forest (#1B3028), and Gold (#FACC15).
const fragment = `precision highp float;
uniform vec2 resolution;uniform float time;uniform float colorMix;uniform vec2 pointer;uniform float inside;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float segment(vec2 p,vec2 a,vec2 b){vec2 v=b-a;return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));}
float smax(float a,float b,float k){float h=clamp(.5+.5*(a-b)/k,0.,1.);return mix(b,a,h)+k*h*(1.-h);}
float band(float i,float t,float velocity,float widthRate,float phase,float powerRate,float powerPhase){float c=mod(6.+velocity*t,72.);float d=abs(mod(i-c+108.,72.)-36.);float w=.5*(32.4+8.4*sin(t*widthRate+phase));float amp=.5+.5*sin(t*powerRate+powerPhase);return clamp(1.-max(0.,d-w*.5)/(w*.5),0.,1.)*amp;}
vec3 rgbToLab(vec3 c){return pow(mat3(.412165612,.211859107,.088309795,.536275208,.680718958,.281847417,.051457565,.107406579,.630261362)*c,vec3(1./3.));}
vec3 labToRgb(vec3 c){return mat3(4.076724529,-1.268143773,-.004111988,-3.307216883,2.609332323,-.703476310,.230759054,-.341134429,1.706862569)*(c*c*c);}
float angleWeight(float a,float b){return exp(2.4*cos(a-b));}
void main(){
vec2 p=vec2(gl_FragCoord.x,resolution.y-gl_FragCoord.y);float scale=min(resolution.y,560.)/560.;
vec2 center=resolution*.5;float r=110.86*scale;float w=r*.8660254;
vec2 a=center+vec2(0.,-r),b=center+vec2(-w,r*.5),c=center+vec2(w,r*.5);
float e0=dot(p-a,vec2(-.8660254,-.5));float e1=p.y-b.y;float e2=dot(p-c,vec2(.8660254,-.5));
bool inTri=max(max(e0,e1),e2)<0.;float dist=min(segment(p,a,b),min(segment(p,b,c),segment(p,c,a)));
float sdf=inTri?-dist:dist;float smoothDist=max(0.,smax(smax(e0,e1,r*.25),e2,r*.25));
float radiance=0.;float nearLight=0.;float t=time;
for(int i=0;i<72;i++){
float index=float(i);float edge=floor(index/24.);float q=(mod(index,24.)+.5)/24.;vec2 l;vec2 n;
if(edge<.5){l=mix(a,b,q);n=vec2(-.8660254,-.5);}else if(edge<1.5){l=mix(b,c,q);n=vec2(0.,1.);}else{l=mix(c,a,q);n=vec2(.8660254,-.5);}
float bright=max(band(index,t,-3.302,.41,0.,.52,1.5708),max(band(index,t,-2.355,.31,2.1,.38,.4),band(index,t,-1.636,.23,4.2,.28,-.6)));
vec2 delta=p-l+n*3.*scale;float d=length(delta)/scale;float facing=max(0.,dot(normalize(delta+.0001),n));
float brush=exp(-length(l-pointer)/90.);bright=mix(bright,1.,brush*.8*(1.-inside));
radiance+=bright*facing*exp(-d/92.)*.07;
nearLight+=bright*facing*exp(-d/11.)*.68;
}
vec3 obsidian=vec3(0.05098,0.05490,0.05098);
vec3 forest=vec3(0.10588,0.18824,0.15686);
vec3 gold=vec3(0.98039,0.80000,0.08235);
vec3 ivory=vec3(0.95686,0.95686,0.94902);
float ao=.24*pow(max(0.,1.-dist/(r*.95)),3.2)+.22*pow(max(0.,1.-smoothDist/(r*.22)),1.6)+.28*pow(max(0.,1.-smoothDist/(r*.28)),3.5);
float light=clamp((pow(radiance/3.,.71)*1.2*1.06-.03)*1.45+nearLight,0.,1.);
float edgeFade=smoothstep(0.,75.*scale,min(min(p.x,resolution.x-p.x),min(p.y,resolution.y-p.y)));
vec3 mono=mix(obsidian,forest*1.55,clamp(ao*1.8,0.,1.));
mono=mix(mono,mix(ivory,gold,.55),light*.55*edgeFade);
mono=mix(mono,gold,exp(-dist/(2.2*scale))*.45);
float angle=atan(p.y-center.y,p.x-center.x);float red=angleWeight(angle,-2.8),green=angleWeight(angle,1.5708),blue=angleWeight(angle,-.34);float total=max(.001,red+green+blue);
vec3 cr=rgbToLab(vec3(.9804,.8000,.0824));vec3 cg=rgbToLab(vec3(.18,.62,.42));vec3 cb=rgbToLab(vec3(.1059,.35,.27));
vec3 lab=(cr*red+cg*green+cb*blue)/total;vec2 hue=cr.yz*red+cg.yz*green+cb.yz*blue;float sat=(length(cr.yz)*red+length(cg.yz)*green+length(cb.yz)*blue)/total;lab.yz=normalize(hue)*sat;
vec3 tint=clamp(labToRgb(lab),0.,1.);float colorRadius=mix(1.,.78,green/total);float colorGlow=.72*exp(-dist/(105.*scale*colorRadius))+.12*exp(-dist/(160.*scale*colorRadius));
colorGlow*=1.+.025*sin(time*.52+angle*2.);
colorGlow*=edgeFade;
float grain=(hash(p+floor(time*30.))-.5)*.045*exp(-dist/(55.*scale));
vec3 colored=mix(obsidian,min(tint*1.45,vec3(1.)),clamp(colorGlow+grain,0.,1.));
colored=mix(colored,gold,exp(-dist/(2.6*scale))*.75);
vec3 outColor=mix(mono,colored,colorMix);
vec3 innerColor=mix(vec3(0.035,0.042,0.038),forest*.55,exp(-dist/(18.*scale))*.7);
innerColor+=gold*exp(-dist/(3.5*scale))*.18*(.5+.5*colorMix);
float coverage=smoothstep(-.6,.6,sdf);
outColor=mix(innerColor,outColor,coverage);
gl_FragColor=vec4(outColor,1.);
}`;

export default function Triangle({ color, onToggle }) {
  const canvas = useRef(null);
  const colorRef = useRef(color);
  colorRef.current = color;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const gl = el.getContext('webgl', { alpha: false, antialias: true });
    if (!gl) return;
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(s));
      return s;
    };
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const pos = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(
      ['resolution', 'time', 'colorMix', 'pointer', 'inside'].map((k) => [
        k,
        gl.getUniformLocation(program, k),
      ])
    );
    let animation;
    let mix = 0;
    let last = performance.now();
    let elapsed = 10;
    let pointer = { x: -1000, y: -1000, inside: false };

    const move = (e) => {
      const rect = el.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      const r = (Math.min(rect.height, 560) * 110.86) / 560;
      const x = pointer.x - rect.width / 2;
      const y = pointer.y - rect.height / 2;
      pointer.inside = y >= -r && y <= r * 0.5 && Math.abs(x) < (y + r) / 1.732;
      el.parentElement?.classList.toggle('over-triangle', pointer.inside);
    };
    const leave = () => {
      pointer = { x: -1000, y: -1000, inside: false };
      el.parentElement?.classList.remove('over-triangle');
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('blur', leave);
    document.addEventListener('pointerleave', leave);

    const render = (now) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      elapsed += dt;
      mix += (Number(colorRef.current) - mix) * (1 - Math.exp(-dt / 0.16));
      const width = Math.round(el.clientWidth);
      const height = Math.round(el.clientHeight);
      if (width > 0 && height > 0 && (el.width !== width || el.height !== height)) {
        el.width = width;
        el.height = height;
        gl.viewport(0, 0, width, height);
      }
      if (width > 0 && height > 0) {
        gl.uniform2f(u.resolution, width, height);
        gl.uniform1f(u.time, elapsed);
        gl.uniform1f(u.colorMix, mix);
        gl.uniform2f(u.pointer, pointer.x, pointer.y);
        gl.uniform1f(u.inside, Number(pointer.inside));
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      animation = requestAnimationFrame(render);
    };
    animation = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animation);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('blur', leave);
      document.removeEventListener('pointerleave', leave);
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
    };
  }, []);

  return (
    <div className="graphic">
      <canvas ref={canvas} aria-hidden="true" />
      <button
        type="button"
        className="triangle-toggle"
        aria-label="Activer l'éclairage prisme MARCH|IA"
        aria-pressed={color}
        onClick={onToggle}
      />
    </div>
  );
}
