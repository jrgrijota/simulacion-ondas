// ═══════════════════════════════════════════════════════════════════
//  DIBUJOS DE LA ESCENA DE ONDAS
//  Cada objeto del boceto aprobado (capturas/escena-ondas/boceto.html),
//  pasado a p5 con sus mismas coordenadas, contornos, degradados y brillos.
//  Una sola perspectiva: todo de frente (alzado), con la luz desde arriba
//  a la izquierda. Usa las primitivas de js/dibujo-comun.js (forma, R, E, T…).
// ═══════════════════════════════════════════════════════════════════

const INK = '#071a2b';

// Colores fijos de los objetos (no cambian con el tema)
Object.assign(CF, {
    headBg: '#0e2238', headEdge: '#9fb9cc',
    cuerda: '#efe2c4', trenza: '#c4a977', cuerdaLuz: '#fffaf0', marcaCuerda: '#3b5a78',
    acero: '#aebfce', aceroLuz: '#eef5fb', aceroFondo: '#6d8296', aceroFondoLuz: '#93a8bb',
    sello: '#a5281b', selloFondo: '#fff6d6',
});

// Degradados del boceto (en unidades de la caja de cada forma)
Object.assign(GR, {
    cuerpo:  ['l', [0, 0, 0, 1], [[0, '#557591'], [0.18, '#46627a'], [1, '#2a3f52']]],
    cuerpoL: ['l', [0, 0, 1, 0], [[0, 'rgba(255,255,255,.18)'], [0.25, 'rgba(255,255,255,0)']]],
    cromoV:  ['l', [0, 0, 1, 0], [[0, '#6f879b'], [0.35, '#f2f8fc'], [0.6, '#b6c7d5'], [1, '#58708a']]],
    cromoH:  ['l', [0, 0, 0, 1], [[0, '#6f879b'], [0.35, '#f2f8fc'], [0.6, '#b6c7d5'], [1, '#58708a']]],
    pomo:    ['r', [0.38, 0.32, 0.75], [[0, '#f4f8fb'], [0.55, '#a9b9c7'], [1, '#5f7487']]],
    madera:  ['l', [0, 0, 0, 1], [[0, '#f6dfab'], [0.55, '#e9c483'], [1, '#d3a560']]],
    crono:   ['l', [0, 0, 0, 1], [[0, '#fbfdff'], [0.6, '#e3ebf2'], [1, '#c3d0dc']]],
    cinta:   ['l', [0, 0, 1, 1], [[0, '#ff7a86'], [0.6, '#e83a4c'], [1, '#b0202f']]],
    cintaQ:  ['l', [0, 0, 1, 1], [[0, '#cfb2ff'], [0.6, '#9566ea'], [1, '#6a3fc0']]],
});
// Banco: depende del tema (el del boceto en Pizarra)
function gradBanco() {
    const b = THEME.banco || ['#2a5a82', '#143651'];
    GR.banco = ['l', [0, 0, 0, 1], [[0, b[0]], [1, b[1]]]];
}

// ── Utilidades ─────────────────────────────────────────────────────
const fx = (n, d = 2) => i18n.num(n, d);
const fxs = (n, d = 2) => (n < -0.5 * Math.pow(10, -d) ? '−' : '+') + i18n.num(Math.abs(n), d);
function hexA(hex, a) {
    if (!hex || hex[0] !== '#') return hex;
    let h = hex.slice(1); if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
// Color que se desvanece de xa a xb (el final de la cuerda o del muelle: «la cuerda sigue»)
function fundido(col, xa, xb) {
    const g = cx2().createLinearGradient(xa, 0, xb, 0);
    g.addColorStop(0, col); g.addColorStop(1, hexA(col, 0));
    return g;
}
// Texto con espaciado entre letras (rótulos en mayúsculas)
function TL(x, y, s, o) {
    const ctx = cx2(), ls = o.ls || 0;
    if (ls && 'letterSpacing' in ctx) { ctx.letterSpacing = ls + 'px'; T(x, y, s, o); ctx.letterSpacing = '0px'; }
    else T(x, y, s, o);
}
// Texto en trozos de colores: [[texto, color, peso], …]
function Tc(x, y, trozos, o = {}) {
    const ws = trozos.map(([s, c, w]) => anchoT(s, Object.assign({}, o, { w: w || o.w })));
    const total = ws.reduce((a, b) => a + b, 0);
    let xx = o.a === 'end' ? x - total : o.a === 'middle' ? x - total / 2 : x;
    trozos.forEach(([s, c, w], i) => { T(xx, y, s, Object.assign({}, o, { a: 'start', c: c || o.c, w: w || o.w })); xx += ws[i]; });
    return total;
}
// Tamaño de letra que hace caber un texto en un ancho
function caber(s, w, o) { let fs = o.fs; while (fs > 9 && anchoT(s, Object.assign({}, o, { fs })) > w) fs -= 0.5; return fs; }
// Parte un texto en líneas de ancho w con la fuente o
function partir(txt, w, o) {
    const pal = pegarUnidades(txt).split(/\s+/), out = []; let l = '';
    for (const p of pal) { const pr = l ? l + ' ' + p : p; if (l && anchoT(pr, o) > w) { out.push(l); l = p; } else l = pr; }
    if (l) out.push(l);
    return out;
}

// ── Piezas de interfaz dibujadas ───────────────────────────────────
function card(x, y, w, h, r = 24, fill) {
    if (THEME.fun) forma(R(x + 4, y + 5, w, h, r), { f: INK, op: 0.55 });
    forma(R(x, y, w, h, r), { f: fill || THEME.cardBg, s: THEME.cardEdge, sw: 1.5 });
}
function flecha(x1, y1, x2, y2, col, w = 2.4, hd = 9, borde) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const p = (t) => [x2 - hd * Math.cos(a + t), y2 - hd * Math.sin(a + t)];
    const ex = x2 - hd * 0.7 * Math.cos(a), ey = y2 - hd * 0.7 * Math.sin(a);
    const tri = P([x2, y2], p(0.45), p(-0.45));
    if (borde) {
        forma(`M${x1} ${y1}L${ex} ${ey}`, { s: INK, sw: w + 3.5, lc: 'round' });
        forma(tri, { f: INK, s: INK, sw: 3.5, lj: 'round' });
    }
    forma(`M${x1} ${y1}L${ex} ${ey}`, { s: col, sw: w, lc: 'round' });
    forma(tri, { f: col, s: col, sw: 1, lj: 'round' });
}
// Rótulo en píldora (cresta, valle, frente, compresión…)
function chip(x, y, lab, col, fs = 14.5) {
    const w = anchoT(lab, { fs, w: 600 }) + 18, h = fs + 9;
    forma(R(x - w / 2, y - h / 2, w, h, h / 2), { f: THEME.chipBg, fo: 0.92, s: col, sw: 1.8 });
    T(x, y + fs * 0.36, lab, { fs, w: 600, a: 'middle', c: col });
}
// Cota horizontal con extremos y rótulo en píldora
function cota(xa, xb, y, col, lab, fs = 17) {
    const w = anchoT(lab, { fs, w: 700 }) + 22, h = fs + 11, xm = (xa + xb) / 2;
    forma(`M${xa} ${y - 8}V${y + 8}M${xb} ${y - 8}V${y + 8}`, { s: col, sw: 2.4, lc: 'round' });
    if (xb - xa > w + 30) {
        flecha(xm - w / 2 - 2, y, xa + 1, y, col, 2.2, 9);
        flecha(xm + w / 2 + 2, y, xb - 1, y, col, 2.2, 9);
    } else forma(`M${xa} ${y}H${xb}`, { s: col, sw: 2.2 });
    forma(R(xm - w / 2 + 2, y - h / 2 + 3, w, h, h / 2), { f: INK, op: THEME.fun ? 1 : 0 });
    forma(R(xm - w / 2, y - h / 2, w, h, h / 2), { f: THEME.cotaBg, s: col, sw: 2 });
    T(xm, y + fs * 0.36, lab, { fs, w: 700, a: 'middle', c: col });
}
function chispaB(x, y, r) {
    let p = '';
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, rr = i % 2 ? r * 0.42 : r; p += `${i ? 'L' : 'M'}${x + Math.cos(a) * rr} ${y + Math.sin(a) * rr}`; }
    forma(p + 'Z', { f: CF.cam, s: INK, sw: 1.8, lj: 'round' });
}
// Sello del momento clave (el del boceto: doble borde, girado −5°)
function selloOndas(x, y, t, sub, m, t0) {
    const w = m ? 250 : 316, h = m ? 68 : 82;
    push();
    translate(x + w / 2, y + h / 2); rotate(radians(-5)); scale(salto(t0)); translate(-w / 2, -h / 2);
    forma(R(3, 4, w, h, 10), { f: INK, op: 0.35 });
    forma(R(0, 0, w, h, 10), { f: CF.selloFondo, s: CF.sello, sw: 3.5 });
    forma(R(5, 5, w - 10, h - 10, 7), { s: CF.sello, sw: 1.2 });
    const fsT = caber(t, w - 24, { fs: m ? 19 : 23, w: 700 });
    TL(w / 2, m ? 31 : 38, t, { fs: fsT, w: 700, a: 'middle', c: CF.sello, ls: 1.2 });
    const fsS = caber(sub, w - 22, { fs: m ? 13 : 15, w: 600 });
    T(w / 2, m ? 53 : 63, sub, { fs: fsS, w: 600, a: 'middle', c: CF.sello });
    pop();
    chispaB(x - 4, y + 12, m ? 7 : 9); chispaB(x + w + 6, y + 6, m ? 6 : 7);
}

// ═════════ OBJETOS ═════════
// Vibrador mecánico: caja metálica con pantalla (lee f y T) y pomo de amplitud.
// Se dibuja en sus coordenadas (caja de 152 por 82, esquina en 0, 0).
function cajaVibrador(o) {
    forma(R(5, 6, 152, 82, 13), { f: INK, op: 0.55 });
    forma(R(0, 0, 152, 82, 13), { f: 'g:cuerpo', bb: [0, 0, 152, 82], s: INK, sw: 3 });
    forma(R(0, 0, 152, 82, 13), { f: 'g:cuerpoL', bb: [0, 0, 152, 82] });
    forma('M12 4.5H140', { s: '#a9c3d8', sw: 2.2, lc: 'round', op: 0.7 });
    // pantalla: cabeza oscura de lectura, como la del termómetro
    forma(R(12, 13, 92, 46, 8), { f: CF.headBg, s: CF.headEdge, sw: 2 });
    forma(R(16, 16, 38, 4, 2), { f: '#fff', op: 0.12 });
    T(58, 38, o.f, { fs: caber(o.f, 86, { fs: 21, w: 700 }), w: 700, a: 'middle', c: '#ffffff' });
    T(58, 54, o.T, { fs: 12.5, fija: true, w: 600, a: 'middle', c: '#9fc4e0', sys: true });   // letra de la pantalla del aparato: tamaño fijo para que no se monte en la frecuencia
    TL(58, 74, i18n.t('vibrador'), { fs: 11, w: 600, a: 'middle', c: '#b9d0e3', ls: 0.6 });
    // pomo de la amplitud con su escala
    const kx = 128, ky = 36, ang = -225 + o.aFr * 270;
    let marcas = '';
    for (let i = 0; i <= 6; i++) { const a = (-225 + i * 45) * Math.PI / 180; marcas += `M${kx + Math.cos(a) * 16} ${ky + Math.sin(a) * 16}L${kx + Math.cos(a) * 20} ${ky + Math.sin(a) * 20}`; }
    forma(marcas, { s: '#cfe0ee', sw: 1.6, lc: 'round', op: 0.8 });
    forma(E(kx + 1.5, ky + 2, 13, 13), { f: INK, op: 0.5 });
    forma(E(kx, ky, 12.5, 12.5), { f: 'g:pomo', bb: [kx - 12.5, ky - 12.5, 25, 25], s: INK, sw: 2.5 });
    const ar = ang * Math.PI / 180;
    forma(`M${kx} ${ky}L${kx + Math.cos(ar) * 9} ${ky + Math.sin(ar) * 9}`, { s: INK, sw: 2.6, lc: 'round' });
    T(kx, ky + 33, 'A', { fs: 12, w: 700, a: 'middle', c: '#cfe0ee' });
    // piloto encendido (apagado en pausa)
    forma(E(140, 68, 3.6, 3.6), { f: o.parado ? '#5d7386' : '#7fe3b7', s: INK, sw: 1.4 });
    if (!o.parado) forma(E(139, 67, 1.2, 1.2), { f: '#fff' });
}
// Vibrador vertical (cuerda): caja, vástago que sube y brazo con pinza en x = 0.
function vibradorV(bx, by, ax, yArm, o, k = 1) {
    const sx = bx + 128 * k;   // vástago encima del pomo
    forma(R(sx - 6, yArm, 12, by - yArm, 3), { f: 'g:cromoV', bb: [sx - 6, yArm, 12, by - yArm], s: INK, sw: 2.5 });
    // collarín de goma
    forma(R(sx - 13, by - 11, 26, 12, 4), { f: '#1b2a37', s: INK, sw: 2.5 });
    forma(`M${sx - 9} ${by - 7}H${sx + 9}M${sx - 9} ${by - 3}H${sx + 9}`, { s: '#46627a', sw: 1.4 });
    push(); translate(bx, by); scale(k); cajaVibrador(o); pop();
    // brazo horizontal y pinza
    forma(R(sx - 8, yArm - 6, ax - sx + 2, 12, 4), { f: 'g:cromoH', bb: [sx - 8, yArm - 6, ax - sx + 2, 12], s: INK, sw: 2.5 });
    forma(R(ax - 9, yArm - 12, 16, 24, 4), { f: '#2f4558', s: INK, sw: 2.5 });
    forma(E(ax - 1, yArm - 6, 2.6, 2.6), { f: '#b6c7d5', s: INK, sw: 1.2 });
    forma(`M${ax - 2.6} ${yArm - 6}H${ax + 0.6}`, { s: INK, sw: 1 });
    // flecha del movimiento del foco
    flecha(sx - 22, yArm - 2, sx - 22, yArm - 20, (THEME.flechaFoco || '#5f86a6'), 1.8, 6);
    flecha(sx - 22, yArm + 2, sx - 22, yArm + 20, (THEME.flechaFoco || '#5f86a6'), 1.8, 6);
}
// Vibrador horizontal (muelle): la misma caja sobre un pie, con el vástago a la derecha y un disco que empuja.
function vibradorH(bx, by, cy, xDisco, Rm, o, suelo, k = 1) {
    const bw = 152 * k, bh = 82 * k;
    if (suelo != null) {
        const ph = suelo - by - bh - 8;
        if (ph > 0) forma(R(bx + bw / 2 - 6, by + bh, 12, ph, 0), { f: 'g:cromoV', bb: [bx + bw / 2 - 6, by + bh, 12, ph], s: INK, sw: 2.5 });
        forma(R(bx + bw / 2 - 44 * Math.min(1, k + 0.2), suelo - 11, 88 * Math.min(1, k + 0.2), 12, 5), { f: '#2f4558', s: INK, sw: 2.5 });
    }
    // vástago
    const vw = Math.max(4, xDisco - bx - bw + 2);
    forma(R(bx + bw - 2, cy - 6, vw, 12, 3), { f: 'g:cromoH', bb: [bx + bw - 2, cy - 6, vw, 12], s: INK, sw: 2.5 });
    forma(R(bx + bw - 4, cy - 14, 13, 28, 4), { f: '#1b2a37', s: INK, sw: 2.5 });
    push(); translate(bx, by); scale(k); cajaVibrador(o); pop();
    // disco que empuja (de canto)
    forma(R(xDisco - 5, cy - Rm - 8, 11, 2 * Rm + 16, 5), { f: 'g:cromoV', bb: [xDisco - 5, cy - Rm - 8, 11, 2 * Rm + 16], s: INK, sw: 2.5 });
    if (o.flechas !== false) {
        // sobre el vástago, entre la caja y el disco (los rótulos del muelle no lo tapan)
        const xm = (bx + bw + xDisco) / 2, ya = cy - 24;
        flecha(xm - 3, ya, xm - 23, ya, (THEME.flechaFoco || '#5f86a6'), 1.8, 6);
        flecha(xm + 1, ya, xm + 21, ya, (THEME.flechaFoco || '#5f86a6'), 1.8, 6);
    }
}
// Regla de madera colgada en la pared, de frente: 0 justo debajo del foco.
function regla(x0, PX, y, h = 26, fsN = 13) {
    const xa = x0 - 14, xb = x0 + 4 * PX + 16;
    forma(R(xa + 3, y + 4, xb - xa, h, 4), { f: INK, op: 0.5 });
    forma(R(xa, y, xb - xa, h, 4), { f: 'g:madera', bb: [xa, y, xb - xa, h], s: INK, sw: 2.5 });
    const L = xb - xa;   // vetas proporcionales a la regla
    recortar(R(xa, y, xb - xa, h, 4), () => {
        forma(`M${xa + 0.04 * L} ${y + h * 0.72}C${xa + 0.19 * L} ${y + h * 0.6} ${xa + 0.31 * L} ${y + h * 0.85} ${xa + 0.49 * L} ${y + h * 0.7}` +
              `M${xa + 0.57 * L} ${y + h * 0.35}C${xa + 0.71 * L} ${y + h * 0.25} ${xa + 0.85 * L} ${y + h * 0.45} ${xa + 0.95 * L} ${y + h * 0.3}`, { s: '#c9995a', sw: 1.2, op: 0.55 });
    });
    forma(`M${xa + 6} ${y + 3}H${xb - 6}`, { s: '#fff6df', sw: 1.6, op: 0.8 });
    let fina = '', gruesa = '';
    for (let i = 0; i <= 40; i++) {
        const x = x0 + i * PX / 10, Lm = i % 10 === 0 ? h * 0.55 : i % 5 === 0 ? h * 0.38 : h * 0.22;
        if (i % 10 === 0) gruesa += `M${x} ${y + 1.5}V${y + 1.5 + Lm}`; else fina += `M${x} ${y + 1.5}V${y + 1.5 + Lm}`;
    }
    forma(fina, { s: '#4a3216', sw: 1.1 }); forma(gruesa, { s: '#4a3216', sw: 1.8 });
    for (let i = 0; i <= 40; i += 10) {
        const x = x0 + i * PX / 10;
        T(x + (i ? (i === 40 ? -4 : 0) : 4), y + h - 4, String(i / 10) + (i === 40 ? ' m' : ''), { fs: fsN, w: 700, a: i ? (i === 40 ? 'end' : 'middle') : 'start', c: '#4a3216' });
    }
    forma(E(xa + 7, y + h / 2, 2.6, 2.6), { f: '#8b6a3e', s: '#4a3216', sw: 1 });
    forma(E(xb - 7, y + h / 2, 2.6, 2.6), { f: '#8b6a3e', s: '#4a3216', sw: 1 });
}
// Cronómetro de pizarra (magnético), de frente. En pausa, su pantalla lo dice.
function cronometro(x, y, t, sc = 1, nota) {
    push(); translate(x, y); scale(sc);
    forma(R(22, -7, 18, 9, 3), { f: '#9aaab8', s: INK, sw: 2.2 });
    forma(R(72, -7, 18, 9, 3), { f: '#ff8a6a', s: INK, sw: 2.2 });
    forma(R(4, 5, 112, 58, 14), { f: INK, op: 0.5 });
    forma(R(0, 0, 112, 58, 14), { f: 'g:crono', bb: [0, 0, 112, 58], s: INK, sw: 3 });
    forma(R(10, 9, 92, 40, 8), { f: CF.headBg, s: CF.headEdge, sw: 2 });
    forma(R(14, 12, 34, 4, 2), { f: '#fff', op: 0.12 });
    if (nota) {
        T(56, 31, t, { fs: 18, w: 700, a: 'middle', c: '#fff' });
        T(56, 44, nota, { fs: caber(nota, 84, { fs: 10.5, w: 700 }), w: 700, a: 'middle', c: '#ffd84a', sys: true });
    } else T(56, 37, t, { fs: 22, w: 700, a: 'middle', c: '#fff' });
    pop();
}
// Cinta atada a la cuerda: nudo y dos colas que cuelgan. sc: escala (móvil).
function cinta(x, y, ang, grad = 'cinta', nombre = 'P', col, etq = true, sc = 1) {
    push(); translate(x, y); scale(sc);
    forma('M-2 4C-6 12 -10 20 -12 31L-7 27L-4 32C-2 22 0 13 1 5Z', { f: 'g:' + grad, bb: [-12, 4, 13, 28], s: INK, sw: 1.8, lj: 'round' });
    forma('M2 4C5 12 9 19 12 29L7 26L5 31C3 21 1 13 -1 5Z', { f: 'g:' + grad, bb: [-1, 4, 13, 27], s: INK, sw: 1.8, lj: 'round' });
    rotate(radians(ang));
    forma(R(-6, -8.5, 12, 17, 4), { f: 'g:' + grad, bb: [-6, -8.5, 12, 17], s: INK, sw: 2 });
    forma('M-3 -5.5V5', { s: '#fff', sw: 1.6, op: 0.55, lc: 'round' });
    pop();
    if (etq) {
        const ex = x + 17 * sc, ey = y - 17 * sc;
        forma(E(ex, ey, 11.5 * sc, 11.5 * sc), { f: col, s: INK, sw: 2.2 });
        T(ex, ey + 5.5 * sc, nombre, { fs: 15 * sc, w: 700, a: 'middle', c: INK });
    }
}
// Cuerda de algodón trenzada, con marcas pintadas cada 20 cm.
// yOf(x en m) → elongación en m. La cuerda se desvanece al final («la cuerda sigue»).
function cuerda(X0, PX, cy, yOf, xFin, o = {}) {
    const w = o.w || 7, fade = o.fade || 90, xa = xFin - fade, xb = xFin - 6;
    // Un solo trazado suave (curvas por los puntos medios, cada 5 px) en dos tramos: hasta xa, en colores lisos
    // (más baratos de pintar), y el final, que se desvanece con degradado.
    const ctx = cx2(), tramo = new Path2D(), cola = new Path2D(), paso = 5;
    let px = X0, py = cy - yOf(0) * PX, enCola = false, p = tramo;
    p.moveTo(px, py);
    for (let x = X0 + paso; ; x += paso) {
        const fin = x >= xFin;
        const xx = fin ? xFin : x, yy = cy - yOf((xx - X0) / PX) * PX;
        const mx = (px + xx) / 2, my = (py + yy) / 2;
        p.quadraticCurveTo(px, py, mx, my);
        px = xx; py = yy;
        if (fin) { p.lineTo(px, py); break; }
        if (!enCola && x >= xa) { enCola = true; p = cola; p.moveTo(mx, my); }
    }
    const trazar = (col, sw, o2 = {}) => {
        ctx.save();
        if (o2.dy) ctx.translate(0, o2.dy);
        forma(tramo, Object.assign({ s: col, sw, lj: 'round', lc: 'round' }, o2));
        forma(cola, Object.assign({ s: fundido(col, xa, xb), sw, lj: 'round', lc: 'round' }, o2));
        ctx.restore();
    };
    trazar(INK, w + 4.5);
    trazar(CF.cuerda, w);
    trazar(CF.trenza, w, { dash: [1.6, 3.4], op: 0.85 });
    trazar(CF.cuerdaLuz, w * 0.22, { op: 0.75, dy: -w * 0.24 });
    // marcas pintadas (puntos de la cuerda), perpendiculares a la cuerda
    let m = '';
    for (let xm = 0.2; X0 + xm * PX < xFin - 8; xm += 0.2) {
        const px = X0 + xm * PX, py = cy - yOf(xm) * PX, py2 = cy - yOf(xm + 0.01) * PX;
        const a = Math.atan2(py2 - py, 0.01 * PX) + Math.PI / 2, L = w * 0.62 + 1;
        m += `M${(px - Math.cos(a) * L).toFixed(1)} ${(py - Math.sin(a) * L).toFixed(1)}L${(px + Math.cos(a) * L).toFixed(1)} ${(py + Math.sin(a) * L).toFixed(1)}`;
    }
    forma(new Path2D(m), { s: fundido(CF.marcaCuerda, xa, xb), sw: w * 0.42, lc: 'round' });
}
// Muelle largo de acero, de frente: cada espira con su tramo de detrás (oscuro) y el de delante (brillante).
// xs: posiciones dibujadas de las espiras; marca: { índice: color } (espiras pintadas P y Q).
function muelle(xs, cy, Rm, o = {}) {
    const xa = o.xFin - (o.fade || 90), xb = o.xFin - 6, g = o.grosor || 1, ctx = cx2();
    // Cada trazo se hace en dos tramos: las espiras de antes de xa, en colores lisos (más baratos), y las del final,
    // que se desvanecen con degradado. Los trazados se arman con Path2D (sin pasar por texto).
    const par = () => ({ a: new Path2D(), b: new Path2D() });
    const back = par(), front = par(), hi = par();
    const marcadas = [];
    for (let i = 0; i < xs.length - 1; i++) {
        const a = xs[i], b = xs[i + 1], m = (a + b) / 2, col = o.marca && o.marca[i], cola = m >= xa;
        const bk = (cola ? back.b : back.a);
        bk.moveTo(m, cy + Rm); bk.bezierCurveTo(m + (b - m) * 0.55, cy + Rm * 0.55, m + (b - m) * 0.55, cy - Rm * 0.55, b, cy - Rm);
        const fr = col ? new Path2D() : (cola ? front.b : front.a), h = col ? new Path2D() : (cola ? hi.b : hi.a);
        fr.moveTo(a, cy - Rm); fr.bezierCurveTo(a + (m - a) * 0.45, cy - Rm * 0.55, a + (m - a) * 0.45, cy + Rm * 0.55, m, cy + Rm);
        h.moveTo(a + (m - a) * 0.12, cy - Rm * 0.78);
        h.bezierCurveTo(a + (m - a) * 0.3, cy - Rm * 0.5, a + (m - a) * 0.36, cy - Rm * 0.2, a + (m - a) * 0.42, cy - Rm * 0.02);
        if (col) marcadas.push([fr, h, col]);
    }
    const trazar = (pp, col, sw, dx, o2) => {
        ctx.save(); if (dx) ctx.translate(dx, 0);
        forma(pp.a, Object.assign({ s: col, sw, lc: 'round' }, o2));
        forma(pp.b, Object.assign({ s: fundido(col, xa, xb), sw, lc: 'round' }, o2));
        ctx.restore();
    };
    trazar(back, INK, 7.5 * g, 0, {});
    trazar(back, CF.aceroFondo, 4 * g, 0, {});
    trazar(back, CF.aceroFondoLuz, 1.3 * g, g, { op: 0.7 });
    trazar(front, INK, 8.5 * g, 0, {});
    trazar(front, CF.acero, 5 * g, 0, {});
    trazar(front, CF.aceroLuz, 2 * g, -1.2 * g, { op: 0.9 });
    trazar(hi, '#ffffff', 1.3 * g, 0, { op: 0.8 });
    marcadas.forEach(([fr, h, col]) => {
        forma(fr, { s: INK, sw: 8.5 * g, lc: 'round' });
        forma(fr, { s: col, sw: 5 * g, lc: 'round' });
        ctx.save(); ctx.translate(-1.2 * g, 0); forma(fr, { s: '#ffffff', sw: 2 * g, lc: 'round', op: 0.35 }); ctx.restore();
        forma(h, { s: '#ffffff', sw: 1.3 * g, lc: 'round', op: 0.55 });
    });
}
// Encimera del laboratorio, de frente
function banco(x0, x1, y, h) {
    gradBanco();
    forma(R(x0, y, x1 - x0, h, 0), { f: 'g:banco', bb: [x0, y, x1 - x0, h] });
    forma(`M${x0} ${y}H${x1}`, { s: INK, sw: 3 });
    forma(`M${x0 + 14} ${y + 5}H${x1 - 14}`, { s: THEME.bancoLuz || '#6fa6d1', sw: 2.4, lc: 'round', op: 0.55 });
}
// Flecha de la propagación con su rótulo
function propagacion(x, y, col, fs = 15, largo = 150) {
    T(x - 12, y + 5, i18n.t('propagación'), { fs, w: 600, a: 'end', c: col });
    flecha(x, y, x + largo, y, col, 3.4, 13, true);
}

// ═════════ PAPEL (gráficas de Bachillerato) ═════════
function papel(x, y, w, h, titulo, grande, reservado = 0) {
    if (THEME.fun) forma(R(x + 4, y + 5, w, h, 18), { f: INK, op: 0.55 });
    forma(R(x, y, w, h, 18), { f: THEME.paper, s: THEME.fun ? INK : THEME.paperLine, sw: THEME.fun ? 2.5 : 1.5 });
    const fs = grande ? 18 : 14;
    T(x + (grande ? 22 : 18), y + (grande ? 32 : 22), titulo, { fs: caber(titulo, w - (grande ? 44 : 90) - reservado, { fs, w: 700 }), w: 700, c: THEME.paperInk });
}
// Etiqueta sobre el papel: fondo del papel, borde y texto del color de la serie. lin: una o dos líneas.
function etiquetaPapel(x, y, lin, col, fs) {
    const w = Math.max(...lin.map(l => anchoT(l, { fs, w: 700, sys: true }))) + 18, h = lin.length * (fs + 3) + 7;
    forma(R(x - w / 2, y - h / 2, w, h, Math.min(h / 2, 15)), { f: THEME.paper, s: col, sw: 2 });
    lin.forEach((l, i) => T(x, y - h / 2 + 3.5 + (i + 1) * (fs + 3) - 4.5, l, { fs, w: 700, a: 'middle', c: col, sys: true }));
}
// o = { tit, x0, x1, dx, xl, yl, series: [{a, b, fn, c}], puntos, cota: [a, b, txt, col], ley, despues, lectura: [{x, y, c, a, b}] }
// gr = { grande, hueco }: ampliada (textos mayores, cuadrícula a medio paso y lectura de valores); hueco: sitio del botón ⤢
function grafica(x, y, w, h, o, gr = {}) {
    const G = !!gr.grande, hueco = gr.hueco || 0;
    const L = x + (G ? 66 : 52), Rr = x + w - (G ? 24 : 18), Tp = y + (G ? 58 : 44), B = y + h - (G ? 34 : 26);
    const X = (v) => L + (v - o.x0) / (o.x1 - o.x0) * (Rr - L), Y = (v) => (Tp + B) / 2 - v / 0.3 * (B - Tp) / 2;
    const fsXl = G ? 14 : 12.5;
    papel(x, y, w, h, o.tit, G, hueco + (o.xl ? anchoT(o.xl, { fs: fsXl, w: 600, sys: true }) + 12 : 0) + (o.resTit || 0));
    const v0 = Math.ceil(o.x0 / o.dx - 1e-9) * o.dx;
    if (G) {   // ampliada: cuadrícula más fina, a medio paso
        let fina = '';
        for (let v = v0 - o.dx / 2; v <= o.x1 + 1e-9; v += o.dx) if (v >= o.x0 - 1e-9) fina += `M${X(v)} ${Tp}V${B}`;
        [-0.225, -0.075, 0.075, 0.225].forEach(v => { fina += `M${L} ${Y(v)}H${Rr}`; });
        forma(fina, { s: THEME.paperGrid, sw: 1, op: 0.55 });
    }
    let rej = '';
    for (let v = v0; v <= o.x1 + 1e-9; v += o.dx) rej += `M${X(v)} ${Tp}V${B}`;
    [-0.3, -0.15, 0.15, 0.3].forEach(v => { rej += `M${L} ${Y(v)}H${Rr}`; });
    forma(rej, { s: THEME.paperGrid, sw: 1 });
    forma(`M${L} ${Y(0)}H${Rr}`, { s: THEME.ejePapel || '#6f8aa1', sw: 1.6 });
    const fsE = G ? 14 : 11.5;
    for (let v = v0; v <= o.x1 + 1e-9; v += o.dx) T(X(v), B + (G ? 21 : 15), String(Math.round(v)), { fs: fsE, a: 'middle', c: THEME.paperInk, sys: true });
    [-0.3, -0.15, 0, 0.15, 0.3].forEach(v => T(L - 7, Y(v) + (G ? 5 : 4), fx(v, 2).replace('-', '−'), { fs: G ? 14 : 11, a: 'end', c: THEME.paperInk, sys: true }));
    if (o.xl) T(Rr - hueco, y + (G ? 32 : 22), o.xl, { fs: fsXl, w: 600, a: 'end', c: THEME.paperInk, sys: true });
    T(L + 4, Tp - (G ? 9 : 4), o.yl, { fs: G ? 14 : 12, w: 600, c: THEME.paperInk, sys: true });
    recortar(R(L - 2, Tp - 4, Rr - L + 4, B - Tp + 8, 0), () => {
        o.series.forEach(se => {
            if (se.b <= se.a) return;
            let d = '';
            const paso = (o.x1 - o.x0) / Math.min(300, Math.round((Rr - L) / 2.5));   // un punto cada 2,5 px
            for (let v = se.a; v <= se.b + 1e-9; v += paso) d += (d ? 'L' : 'M') + X(v).toFixed(1) + ' ' + Y(se.fn(v)).toFixed(1);
            const p = new Path2D(d);
            forma(p, { s: INK, sw: G ? 7 : 5.5, lj: 'round', lc: 'round', op: 0.35 });
            forma(p, { s: se.c, sw: G ? 4.4 : 3.4, lj: 'round', lc: 'round' });
        });
    });
    if (o.cota) {
        const [a, b, l, c] = o.cota, yy = Tp + 2, xa = X(a), xb = X(b);
        forma(`M${xa} ${yy - 6}V${yy + 6}M${xb} ${yy - 6}V${yy + 6}`, { s: c, sw: 2 });
        if (xb - xa > 34) { flecha((xa + xb) / 2 - 12, yy, xa + 1, yy, c, 2, 7); flecha((xa + xb) / 2 + 12, yy, xb - 1, yy, c, 2, 7); }
        T((xa + xb) / 2, yy + 5, l, { fs: G ? 16 : 14, w: 700, a: 'middle', c });
    }
    (o.puntos || []).forEach(p => {
        forma(E(X(p.x), Y(p.y), G ? 8.5 : 6.5, G ? 8.5 : 6.5), { f: p.c, s: INK, sw: 2 });
        const arriba = Y(p.y) - (G ? 14 : 11) > Tp + 2;
        T(X(p.x), arriba ? Y(p.y) - (G ? 14 : 11) : Y(p.y) + (G ? 24 : 21), p.n, { fs: G ? 16 : 13, w: 700, a: 'middle', c: THEME.paperInk });
    });
    if (o.despues) o.despues(X, Y, L, Rr, Tp, B, y, G, hueco);
    if (G && o.lectura) lecturaGrafica(o.lectura, X, Y, L, Rr, Tp, B);
}
// Gráfica ampliada: el valor exacto de cada serie, en píldoras junto a su punto, sin que se monten
function lecturaGrafica(lect, X, Y, L, Rr, Tp, B) {
    const fs = 14, ancho = (l) => Math.max(...l.map(t => anchoT(t, { fs, w: 700, sys: true }))) + 18;
    const marcas = lect.map(r => {
        let lin = [r.a + ': ' + r.b];
        if (ancho(lin) > (Rr - L) * 0.6) lin = [r.a, r.b];
        const w = ancho(lin), h = lin.length * (fs + 3) + 7, px = X(r.x), py = Y(r.y);
        const der = px + 14 + w <= Rr;
        return { lin, w, h, x: Math.max(L + w / 2, Math.min(Rr - w / 2, der ? px + 14 + w / 2 : px - 14 - w / 2)), y: py, c: r.c };
    });
    marcas.sort((a, b) => a.y - b.y);
    marcas.forEach(m => { m.y = Math.max(Tp + 30 + m.h / 2, Math.min(B - 6 - m.h / 2, m.y)); });
    for (let i = 1; i < marcas.length; i++) { const min = marcas[i - 1].y + (marcas[i - 1].h + marcas[i].h) / 2 + 4; if (marcas[i].y < min) marcas[i].y = min; }
    for (let i = marcas.length - 2; i >= 0; i--) { const max = marcas[i + 1].y - (marcas[i + 1].h + marcas[i].h) / 2 - 4; if (marcas[i].y > max) marcas[i].y = max; }
    marcas.forEach(m => etiquetaPapel(m.x, m.y, m.lin, m.c, fs));
}
