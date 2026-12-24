/* Galáxia da abertura da home: a mesma da tela de entrada do Nexus & PJ, desenhada no contexto
 * WebGL do cena.js. Lá o mergulho até o Sol é por tempo; aqui quem manda é a rolagem (`k`, 0..1).
 */
window.CenaGalaxia = function (m) {
  'use strict';
  var A = window.NexusAstro, TAU = A.TAU, D2R = A.D2R, clamp = A.clamp, lerp = A.lerp, lerp3 = A.lerp3,
      sub = A.sub, add = A.add, scl = A.scl, norm = A.norm, gl = m.gl, buf = m.buf, attr = m.attr, solta = m.solta, U = m.U;
  var PREC = m.PREC, PASSO_BRACO = 1 / Math.tan(16 * D2R);
  function rnd(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var VS_GX = ['attribute vec3 aP;attribute vec4 aC;uniform mat4 uVP;uniform float uRot,uSc,uB;varying vec3 vC;varying float vA;',
    'void main(){float c=cos(uRot);float s=sin(uRot);vec3 p=vec3(aP.x*c-aP.z*s,aP.y,aP.x*s+aP.z*c);',
    ' vec4 q=uVP*vec4(p,1.0);gl_Position=q;float d=max(q.w,.03);',
    ' gl_PointSize=clamp(aC.a*uSc*6.0/d,1.0,7.0);vC=aC.rgb*uB;vA=smoothstep(.25,1.4,d);}'].join('\n');
  var FS_GX = PREC + 'varying vec3 vC;varying float vA;void main(){vec2 p=gl_PointCoord*2.0-1.0;float d=dot(p,p);if(d>1.0)discard;gl_FragColor=vec4(vC*exp(-d*3.5)*vA,1.0);}';
  // névoa do disco: um quad no plano da galáxia, brilho radial modulado pelos braços e pontilhado (sem faixas)
  var VS_H = 'attribute vec2 aQ;uniform mat4 uVP;uniform float uRot,uR;varying vec2 vP;void main(){vP=aQ*uR;float c=cos(uRot);float s=sin(uRot);vec3 p=vec3(vP.x*c-vP.y*s,0.0,vP.x*s+vP.y*c);gl_Position=uVP*vec4(p,1.0);}';
  var FS_H = PREC + ['varying vec2 vP;uniform float uK,uB;',
    'float dith(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))))-.5;}',
    'void main(){float r=length(vP);float th=atan(vP.y,vP.x);',
    ' float bracos=.55+.45*cos(2.0*(th-uK*log(max(r,.3)/1.6)));bracos=bracos*bracos*bracos;',
    ' float disco=exp(-r/3.4)*(.35+.65*bracos)*(1.0-smoothstep(11.0,16.0,r));float bojo=exp(-r*r/1.4);',
    ' vec3 c=vec3(.55,.62,.95)*disco*.95+vec3(1.0,.82,.58)*bojo*.8;c*=uB;c+=dith(gl_FragCoord.xy)/255.0;gl_FragColor=vec4(c,1.0);}'].join('\n');

  /* A Via Láctea vista de fora: ~15 kpc de raio (1 unidade = 1 kpc), dois braços principais e dois menores em espiral
     logarítmica, bojo amarelado e regiões de formação de estrelas rosadas. O Sol fica a 8,2 kpc do centro, entre os
     braços — é para lá que a câmera mergulha depois do login. */
  function gerar(nivel) {
    var r = rnd(7777), N = nivel === 'full' ? 40000 : 16000, P = [], C = [], i;
    var gauss = function () { var u = r() || 1e-9, v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
    for (i = 0; i < N; i++) {
      var t = r(), x, y, z, cor, tam, bri;
      if (t < 0.15) {                                   // bojo
        var rb = Math.abs(gauss()) * 1.1, tb = r() * TAU, pb = Math.acos(2 * r() - 1);
        x = rb * Math.sin(pb) * Math.cos(tb); y = rb * Math.cos(pb) * 0.55; z = rb * Math.sin(pb) * Math.sin(tb);
        bri = 0.35 + r() * 0.5; cor = [1, 0.82, 0.58]; tam = 1.0 + r() * 1.2;
      } else if (t < 0.85) {                            // braços
        var braco = (r() * 4) | 0;
        if (braco % 2 === 1 && r() < 0.45) braco -= 1;  // os dois braços menores têm menos estrelas
        var rr = 1.6 - Math.log(1 - r() * 0.985) * 3.4;
        if (rr > 15.5) rr = 15.5 - r();
        var th = braco * TAU / 4 + PASSO_BRACO * Math.log(rr / 1.6) + gauss() * (0.11 + 0.22 / rr);
        x = rr * Math.cos(th) + gauss() * 0.22; z = rr * Math.sin(th) + gauss() * 0.22; y = gauss() * 0.1 * (1 + rr * 0.03);
        if (r() < 0.035) { cor = [1, 0.45, 0.62]; bri = 0.9; tam = 2.2; }
        else { var k = clamp(rr / 15 * 0.5 + r() * 0.35, 0, 1); cor = lerp3([0.62, 0.75, 1], [1, 0.95, 0.85], k); bri = 0.25 + Math.pow(r(), 2) * 0.75; tam = 0.8 + r() * 1.4; }
      } else {                                          // disco difuso entre os braços
        var rd = -Math.log(1 - r() * 0.98) * 4.2, td = r() * TAU;
        x = rd * Math.cos(td); z = rd * Math.sin(td); y = gauss() * 0.16;
        cor = [1, 0.88, 0.72]; bri = 0.12 + r() * 0.25; tam = 0.8 + r();
      }
      P.push(x, y, z); C.push(cor[0] * bri, cor[1] * bri, cor[2] * bri, tam);
    }
    var sol = [8.2 * Math.cos(4.1), 0.02, 8.2 * Math.sin(4.1)];
    P.push(sol[0], sol[1], sol[2]); C.push(1, 0.9, 0.7, 3.2);        // o Sol: um ponto morno
    return { p: buf(new Float32Array(P)), c: buf(new Float32Array(C)), n: P.length / 3, sol: sol };
  }
  function rodar(v, a) { var c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c]; }

  var PH = m.prog(VS_H, FS_H, m.erros), PGX = m.prog(VS_GX, FS_GX, m.erros), dados = null, nivel = '', rot = 0.3;

  /* forca = 1 (galáxia cheia) .. 0 (apagada, o sistema solar já tomou o lugar) */
  function desenhar(k, forca, dt, fx, asp, dpr) {
    if (nivel !== fx) { if (dados) { gl.deleteBuffer(dados.p); gl.deleteBuffer(dados.c); } dados = gerar(fx); nivel = fx; }
    // só gira parada no topo: durante o mergulho o Sol precisa ficar no lugar
    if (k < 0.02) rot += dt * 0.00002;
    var el = 50 * D2R, D = 12, eye = [D * Math.cos(el) * Math.cos(0.6), D * Math.sin(el), D * Math.cos(el) * Math.sin(0.6)],
        fov0 = asp < 1 ? Math.min(62, 50 / Math.max(asp, 0.75)) : 50, sol = rodar(dados.sol, rot),
        e = k * k * (3 - 2 * k), dir = norm(sub(eye, sol)), d0 = Math.hypot(eye[0] - sol[0], eye[1] - sol[1], eye[2] - sol[2]);
    // distância em escala logarítmica: a aproximação parece constante do começo ao fim
    var cam = add(sol, scl(dir, d0 * Math.pow(0.07, e))), alvo = lerp3([0, 0, 0], sol, A.ss(0, 0.55, k)), fov = lerp(fov0, 60, e);
    var V = m.lookAt(cam, alvo, [0, 1, 0]), n = 0.01, hH = n * Math.tan(fov / 2 * D2R), hW = hH * asp,
        VP = m.mmul(m.frustum(-hW, hW, -hH, hH, n, 400), V);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(PH.p); gl.uniformMatrix4fv(U(PH, 'uVP'), false, VP); gl.uniform1f(U(PH, 'uRot'), rot);
    gl.uniform1f(U(PH, 'uR'), 16); gl.uniform1f(U(PH, 'uK'), PASSO_BRACO); gl.uniform1f(U(PH, 'uB'), (1 - 0.92 * e) * forca);
    attr(PH, 'aQ', m.quad(), 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); solta();
    gl.useProgram(PGX.p); gl.uniformMatrix4fv(U(PGX, 'uVP'), false, VP); gl.uniform1f(U(PGX, 'uRot'), rot);
    gl.uniform1f(U(PGX, 'uSc'), dpr); gl.uniform1f(U(PGX, 'uB'), 1.7 * (1 - 0.5 * e) * forca);
    attr(PGX, 'aP', dados.p, 3); attr(PGX, 'aC', dados.c, 4); gl.drawArrays(gl.POINTS, 0, dados.n); solta();
  }
  return { desenhar: desenhar };
};
