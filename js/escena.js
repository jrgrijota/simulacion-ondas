// ═══════════════════════════════════════════════════════════════════
//  ESCENA DE ONDAS (plantilla v1.1)
//  Común: js/escena-comun.js, js/arranque-comun.js, js/dibujo-comun.js, js/retos-comun.js.
//  Física: js/wave.js. Dibujos del boceto aprobado: js/dibujo.js.
//
//  Retícula «escena ancha» (aprobada por Juanra el 29-11-2026): escena de
//  1330 × 372 arriba (4 m de cuerda a escala real) y tres columnas de 432
//  abajo: mandos del foco y del medio · panel de estado · «Energía, sí;
//  materia, no» (ESO) o las dos gráficas en papel (Bachillerato).
//  Móvil: una columna de 370 (escena → mandos → panel → energía o gráficas).
// ═══════════════════════════════════════════════════════════════════
let CV_W = 1330, CV_H = 680;       // usados por arranque-comun.js
let ESC_MOVIL = null;
let LAY = null;

const wave = new Wave();
const S = {
    modo: 'transversal',           // transversal | longitudinal | comparar
    bach: false,
    rotulos: true,                 // λ, A, crestas y valles (en ⚙)
    xP: 0.5,                       // posición del punto P (m)
    dx: 0.75,                      // distancia de P a Q (m), Bachillerato
    cambio: { tipo: null, t0: -1e9, dir: 0 },   // último mando tocado (para el panel)
    celebrados: new Set(),         // pulsos que ya pasaron por P
    tSello: -1e9,                  // momento clave: un pulso ha pasado por P
    tLlegaP: -1e9, llegoP: false,  // la onda continua llega a P
    tFinal: -1e9, llegoFin: false, // la onda continua llega al final de la regla
    baseE: { A: 0.2, f: 1 },       // para el reto «cuadruplica la energía sin tocar f»
    tag: '', tagT0: 0,
    zoom: null,                    // gráfica ampliada: 'g1' | 'g2' | null
    manuales: new Set(),           // pulsos enviados por el alumnado con el botón (solo esos cumplen el reto «pulso»)
    vTocada: false,                // el alumnado ha movido v (el reto «rápida» no cuenta lo que llega por la URL)
    subiendoA: false,              // la amplitud está subiendo (la referencia de energía es la A desde la que empieza a subir)
    movidoQ: false,                // el alumnado ha tocado Q, Δx, f o v (el reto de la oposición de fase no se cumple solo)
    focoP: false,                  // el teclado está sobre el punto P
    arrastre: null,
};

// Colores propios de cada tema: magnitudes (texto) y lo que rodea a los objetos.
// Los objetos (vibrador, cuerda, muelle, regla, cronómetro) tienen colores fijos.
const TAG = { v: '#ffb36b', cam: '#ffd84a', L: '#5ccfff', Q: '#b48cff', E: '#ff9a3c', P: '#ff6f7d', A: '#ff8f8f', f: '#d9a8ff' };
const TEMA_PROPIO = {
    pizarra: { A: '#ff8f8f', L: '#5ccfff', Tm: '#5ee89a', f: '#d9a8ff', v: '#ffb36b', E: '#ff9a3c', P: '#ff6f7d', Q: '#b48cff', cam: '#ffd84a',
        chipBg: '#0b2236', cotaBg: '#0f2d49', rotulo: '#8fb3d1', banco: ['#2a5a82', '#143651'], bancoLuz: '#6fa6d1', foco: 1,
        hund: '#0e2b45', linea: '#2d6996', mut: '#b5d3ec', eq: '#9fc4e0', flechaFoco: '#cfe0ee', panelBg: '#15395a' },
    dia: { A: '#c2364a', L: '#0b72a8', Tm: '#0f7a46', f: '#7c3aed', v: '#b45309', E: '#c2410c', P: '#d42a3d', Q: '#6d3fd6', cam: '#92400e',
        chipBg: '#f7fbff', cotaBg: '#f7fbff', rotulo: '#4f6f8a', banco: ['#bcd3e6', '#9dbad3'], bancoLuz: '#ffffff', foco: 0,
        hund: '#d3e2ef', linea: '#a9c6de', mut: '#3f5f7a', eq: '#5f86a6', panelBg: '#f7fbff' },
    marca: { A: '#dc2626', L: '#0369a1', Tm: '#047857', f: '#7c3aed', v: '#c2410c', E: '#ea580c', P: '#e11d48', Q: '#7c3aed', cam: '#6d28d9',
        chipBg: '#ffffff', cotaBg: '#ffffff', rotulo: '#64748b', banco: ['#e2e8f0', '#cbd5e1'], bancoLuz: '#ffffff', foco: 0,
        hund: '#e2e8f0', linea: '#cbd5e1', mut: '#475569', eq: '#94a3b8', panelBg: '#ffffff' },
    contraste: { A: '#ff7777', L: '#00ffff', Tm: '#00ff88', f: '#ff88ff', v: '#ffaa00', E: '#ffaa00', P: '#ff5577', Q: '#bb99ff', cam: '#ffff00',
        chipBg: '#000000', cotaBg: '#000000', rotulo: '#dddddd', banco: ['#222222', '#000000'], bancoLuz: '#ffff00', foco: 0,
        hund: '#222222', linea: '#ffff00', mut: '#dddddd', eq: '#ffffff', panelBg: '#000000' },
};

// ═════════ RETÍCULA ═════════
function calcularEscena() {
    const movil = esMovil(), cambia = movil !== ESC_MOVIL;
    ESC_MOVIL = movil;
    const antesH = CV_H;
    LAY = movil ? retMovil() : retEscritorio();
    CV_W = LAY.W; CV_H = LAY.H;
    if (cambia) S.zoom = null;
    colocarMandos();
    return cambia || antesH !== CV_H;
}
function retEscritorio() {
    const y = 388, h = 292, w = 432;
    return { W: 1330, H: 680, movil: false, esc: { x: 0, y: 0, w: 1330, h: 372 },
        mandos: { x: 0, y, w, h }, panel: { x: 449, y, w, h }, col3: { x: 898, y, w, h } };
}
function retMovil() {
    const HE = S.modo === 'comparar' ? 280 : 214;
    const hM = S.bach ? 292 : 226, hP = S.bach ? 300 : 290, h3 = S.bach ? 312 : 176;
    const y1 = HE + 16, y2 = y1 + hM + 16, y3 = y2 + hP + 16;
    return { W: 370, H: y3 + h3 + 8, movil: true, esc: { x: 0, y: 0, w: 370, h: HE },
        mandos: { x: 0, y: y1, w: 370, h: hM }, panel: { x: 0, y: y2, w: 370, h: hP }, col3: { x: 0, y: y3, w: 370, h: h3 } };
}
// Carriles de la escena (cuerda y muelle) según el modo y el ancho
function carriles() {
    const m = LAY.movil, modo = S.modo;
    if (!m) {
        if (modo === 'transversal') return [{ tipo: 'cuerda', cy: 160, X0: 212, PX: 260, w: 7, vib: { bx: 6, by: 246, k: 1.22 }, et: 'completas', regla: { y: 284, h: 26, fs: 13 } }];
        if (modo === 'longitudinal') return [{ tipo: 'muelle', cy: 196, R: 54, X0: 260, PX: 260, vib: { bx: 8, k: 1.05 }, suelo: 346, et: 'completas', regla: { y: 300, h: 24, fs: 12.5 }, aviso: [1306, 290] }];
        return [
            { tipo: 'cuerda', cy: 106, X0: 260, PX: 260, w: 7, vib: { bx: 8, by: 192, k: 0.8 }, et: 'compactas' },
            { tipo: 'muelle', cy: 292, R: 30, X0: 260, PX: 260, vib: { bx: 8, k: 0.8 }, suelo: 346, et: 'compactas', aviso: [1306, 365] },
        ];
    }
    if (modo === 'transversal') return [{ tipo: 'cuerda', cy: 104, X0: 84, PX: 67, w: 5, fade: 40, vib: { bx: 4, by: 152.5, k: 0.46 }, et: 'movil', regla: { y: 150, h: 20, fs: 11 } }];
    if (modo === 'longitudinal') return [{ tipo: 'muelle', cy: 100, R: 24, X0: 100, PX: 62, grosor: 0.6, fade: 40, vib: { bx: 4, k: 0.46 }, suelo: 190, et: 'movil', regla: { y: 148, h: 20, fs: 11 }, aviso: [356, 184] }];
    return [
        { tipo: 'cuerda', cy: 100, X0: 100, PX: 62, w: 5, fade: 40, vib: { bx: 4, by: 126, k: 0.46 }, et: 'movil' },
        { tipo: 'muelle', cy: 196, R: 22, X0: 100, PX: 62, grosor: 0.55, fade: 40, vib: { bx: 4, k: 0.46 }, suelo: 254, et: 'movil', aviso: [356, 247] },
    ];
}

// Mandos HTML sobre su tarjeta: posiciones del boceto (en unidades del lienzo, desde arriba de la tarjeta)
const POS_MANDOS = {
    eso:   { 'g-foco': 17, 'f-a': 43, 'f-f': 103, 'sep-1': 170, 'g-medio': 184, 'f-v': 209 },
    bach:  { 'f-a': 15, 'f-f': 65, 'f-v': 115, 'sep-2': 172, 'f-dx': 181, 'f-dxb': 238 },
    movil: { 'g-foco': 17, 'f-a': 37, 'f-f': 85, 'g-medio': 139, 'f-v': 159 },
};
function colocarMandos() {
    const el = $('mandos');
    if (!el || !LAY) return;
    const M = LAY.mandos, pad = LAY.movil ? 20 : 24;
    colocarSobreLienzo(el, { x: M.x + pad, y: M.y, w: M.w - 2 * pad }, CV_W, CV_H);
    el.style.height = `calc(var(--u) * ${M.h})`;
    const tabla = S.bach ? POS_MANDOS.bach : LAY.movil ? POS_MANDOS.movil : POS_MANDOS.eso;
    el.classList.toggle('compacto', S.bach || LAY.movil);
    el.querySelectorAll(':scope > *').forEach(n => {
        const t = tabla[n.id];
        n.hidden = t == null;
        if (t != null) n.style.top = `calc(var(--u) * ${t})`;
    });
    $('lim-v').hidden = S.bach || LAY.movil;
    colocarZoom();
}

// ═════════ ESTADO DEL PANEL ═════════
const ES_MUELLE = () => S.modo === 'longitudinal';
function clasifFase() {
    const xQ = S.xP + S.dx, dphi = wave.phaseDiff(S.dx), tol = 0.06;
    if (S.dx < 1e-6) return { c: 'mismo', dphi };
    if (xQ > L_MEDIO + 1e-9) return { c: 'fuera', dphi };
    if (dphi < tol || dphi > 2 * Math.PI - tol) return { c: 'fase', dphi };
    if (Math.abs(dphi - Math.PI) < tol) return { c: 'oposicion', dphi };
    return { c: 'retraso', dphi };
}
function estadoPanel() {
    const muelle = ES_MUELLE(), ahora = millis(), lam = wave.lambda;
    // 1. Un mando recién tocado
    const c = S.cambio, reciente = ahora - c.t0 < 3500;
    if (reciente && c.tipo === 'v') return { tag: i18n.t(muelle ? 'OTRO MUELLE' : 'OTRA CUERDA'), col: TAG.v,
        txt: i18n.t(muelle ? 'Cambiar v es cambiar el medio: un muelle más duro o más blando. La onda vuelve a empezar desde el vibrador y λ = v / f cambia.'
                           : 'Cambiar v es cambiar el medio: una cuerda más tensa o más floja. La onda vuelve a empezar desde el vibrador y λ = v / f cambia.') };
    if (reciente && c.tipo === 'f') return c.dir > 0
        ? { tag: i18n.t('λ SE ACORTA'), col: TAG.L, txt: i18n.t(muelle ? 'Con más frecuencia, las compresiones salen más juntas: λ = v / f se acorta. La velocidad no cambia: depende del medio, no del foco.' : 'Con más frecuencia, las crestas salen más juntas: λ = v / f se acorta. La velocidad no cambia: depende del medio, no del foco.') }
        : { tag: i18n.t('λ SE ALARGA'), col: TAG.L, txt: i18n.t(muelle ? 'Con menos frecuencia, las compresiones salen más separadas: λ = v / f se alarga. La velocidad no cambia: depende del medio, no del foco.' : 'Con menos frecuencia, las crestas salen más separadas: λ = v / f se alarga. La velocidad no cambia: depende del medio, no del foco.') };
    if (reciente && c.tipo === 'A') return c.dir > 0
        ? { tag: i18n.t('MÁS ENERGÍA'), col: TAG.E, txt: i18n.t('Más amplitud, más energía: al doble de amplitud, el cuádruple de energía. La longitud de onda y la velocidad no cambian.') }
        : { tag: i18n.t('MENOS ENERGÍA'), col: TAG.E, txt: i18n.t('Menos amplitud, menos energía: a la mitad de amplitud, la cuarta parte de energía. La longitud de onda y la velocidad no cambian.') };
    // 2. Bachillerato: cómo vibran P y Q
    if (S.bach) {
        const f = clasifFase(), d = fx(S.dx / wave.v, 2);
        if (f.c === 'mismo') return { tag: i18n.t('P Y Q, EL MISMO PUNTO'), col: TAG.Q, txt: i18n.t('Q está encima de P. Separa Q con el mando Δx o con los botones λ / 4, λ / 2 y λ.') };
        if (f.c === 'fuera') return { tag: i18n.t('Q, FUERA DE LA REGLA'), col: TAG.Q, txt: i18n.t('Q queda más allá de los 4 m dibujados. Acerca P al vibrador o reduce Δx para verla.') };
        const n = Math.round(S.dx / (lam / 2));
        const tarda = ' ' + i18n.t('La onda tarda {d} s en ir de P a Q.', { d });
        if (f.c === 'oposicion') return { tag: i18n.t('EN OPOSICIÓN DE FASE'), col: TAG.cam,
            txt: (n === 1 ? i18n.t(muelle ? 'Q está media longitud de onda detrás de P: cuando P avanza, Q retrocede.' : 'Q está media longitud de onda detrás de P: cuando P sube, Q baja.')
                          : i18n.t(muelle ? 'Q está {n} medias longitudes de onda detrás de P: cuando P avanza, Q retrocede.' : 'Q está {n} medias longitudes de onda detrás de P: cuando P sube, Q baja.', { n }))
                 + tarda };
        if (f.c === 'fase') { const nl = Math.round(S.dx / lam); return { tag: i18n.t('EN FASE'), col: TAG.cam,
            txt: (nl === 1 ? i18n.t(muelle ? 'Q está una longitud de onda detrás de P: P y Q avanzan y retroceden a la vez.' : 'Q está una longitud de onda detrás de P: P y Q suben y bajan a la vez.')
                           : i18n.t(muelle ? 'Q está {n} longitudes de onda detrás de P: P y Q avanzan y retroceden a la vez.' : 'Q está {n} longitudes de onda detrás de P: P y Q suben y bajan a la vez.', { n: nl }))
                 + tarda }; }
        return { tag: i18n.t('Q VA CON RETRASO'), col: TAG.Q, txt: i18n.t('Q repite lo que hace P con un retraso de Δx / v = {d} s. Prueba λ / 4, λ / 2 y λ.', { d }) };
    }
    // 3. Pulso
    if (wave.kind === 'pulso') {
        const comp = S.modo === 'comparar';
        if (comp) {
            if (ahora - S.tSello < 3500) return { tag: i18n.t('EL PULSO YA PASÓ POR P'), col: TAG.cam,
                txt: i18n.t('Los dos pulsos siguen su camino y llevan energía hacia la derecha. La cinta P solo subió y bajó; la espira P solo fue y volvió: ni la cuerda ni el muelle viajan con la onda.') };
            const pf = wave.pulseFront();
            if (pf == null || pf > L_MEDIO + lam) return { tag: i18n.t('UN PULSO'), col: TAG.v,
                txt: i18n.t('Pulsa «Emitir pulso»: el mismo vibrador lanza a la vez una cresta y un valle por la cuerda, y una compresión y un enrarecimiento por el muelle.') };
            return { tag: i18n.t('EL PULSO AVANZA'), col: TAG.v,
                txt: i18n.t('Los dos pulsos avanzan juntos hacia la derecha a {v} m/s. Mira la cinta P y la espira P: cuando llegue el pulso se moverán, pero no se irán con él.', { v: fx(wave.v, 2) }) };
        }
        if (ahora - S.tSello < 3500) return { tag: i18n.t('EL PULSO YA PASÓ POR P'), col: TAG.cam,
            txt: i18n.t(muelle ? 'El pulso sigue su camino y lleva energía hacia la derecha. La espira P solo fue y volvió: el muelle no viaja con la onda.'
                               : 'El pulso sigue su camino y lleva energía hacia la derecha. La cinta P solo subió y bajó: la cuerda no viaja con la onda.') };
        const pf = wave.pulseFront();
        if (pf == null || pf > L_MEDIO + lam) return { tag: i18n.t('UN PULSO'), col: TAG.v,
            txt: i18n.t(muelle ? 'Pulsa «Emitir pulso»: el vibrador empuja y tira una sola vez y por el muelle avanza una compresión y un enrarecimiento.'
                               : 'Pulsa «Emitir pulso»: el vibrador sube y baja una sola vez y por la cuerda avanza una cresta y un valle.') };
        return { tag: i18n.t('EL PULSO AVANZA'), col: TAG.v,
            txt: i18n.t(muelle ? 'El pulso avanza hacia la derecha a {v} m/s. Mira la espira P: cuando llegue el pulso se moverá, pero no se irá con él.'
                               : 'El pulso avanza hacia la derecha a {v} m/s. Mira la cinta P: cuando llegue el pulso se moverá, pero no se irá con él.', { v: fx(wave.v, 2) }) };
    }
    // 4. Onda continua
    if (S.modo === 'comparar') return { tag: i18n.t('MISMO FOCO, MISMO MEDIO'), col: TAG.v,
        txt: i18n.t('Arriba, cada punto de la cuerda vibra arriba y abajo: onda transversal. Abajo, cada espira vibra adelante y atrás: onda longitudinal. Las dos tienen la misma λ.') };
    if (ahora - S.tFinal < 4000) return { tag: i18n.t(muelle ? 'TODO EL MUELLE VIBRA' : 'TODA LA CUERDA VIBRA'), col: TAG.v,
        txt: i18n.t(muelle ? 'La onda ha llegado al final de la regla: ahora vibra todo el muelle, pero ninguna espira se ha ido hacia la derecha. Lo que avanza es la energía.'
                           : 'La onda ha llegado al final de la regla: ahora vibra toda la cuerda, pero ningún punto se ha ido hacia la derecha. Lo que avanza es la energía.') };
    if (ahora - S.tLlegaP < 3500) return { tag: i18n.t('LA ONDA LLEGA A P'), col: TAG.cam,
        txt: i18n.t(muelle ? 'La onda acaba de llegar a la espira P: empieza a ir y venir, pero sigue en su sitio. La onda sigue avanzando hacia la derecha.'
                           : 'La onda acaba de llegar a la cinta P: empieza a subir y bajar, pero sigue en su sitio. La onda sigue avanzando hacia la derecha.') };
    return { tag: i18n.t('LA ONDA AVANZA'), col: TAG.v,
        txt: i18n.t(muelle ? 'El vibrador empuja y tira del muelle. Las compresiones avanzan hacia la derecha, pero cada espira solo va adelante y atrás: mira la espira P.'
                           : 'El vibrador sube y baja la punta de la cuerda. La onda avanza hacia la derecha, pero cada punto de la cuerda solo sube y baja: mira la cinta P.') };
}

// ═════════ ESCENA ═════════
function extremos(fn, xEnd, minAbs) {
    const h = 0.01, out = { max: [], min: [] }, gap = wave.lambda / 4;
    const meter = (l, x, v, mejor) => { const u = l[l.length - 1]; if (u && x - u.x < gap) { if (mejor(v, u.v)) l[l.length - 1] = { x, v }; } else l.push({ x, v }); };
    let a = fn(0), b = fn(h);
    for (let x = 2 * h; x <= xEnd + 1e-9; x += h) {
        const c = fn(x);
        if (b > a && b >= c && b > minAbs) meter(out.max, x - h, b, (u, w) => u > w);
        if (b < a && b <= c && b < -minAbs) meter(out.min, x - h, b, (u, w) => u < w);
        a = b; b = c;
    }
    return { max: out.max.map(e => e.x), min: out.min.map(e => e.x) };
}
const finVisible = () => { const fr = wave.frontX(); return fr == null ? L_MEDIO : fr; };
const datosVib = () => ({ f: fx(wave.f, 2) + ' Hz', T: 'T = ' + fx(wave.T, 2) + ' s', aFr: (wave.A - A_MIN) / (A_MAX - A_MIN), parado: TIEMPO.pausa });
const xQ = () => S.xP + S.dx;

// Lo que no cambia en la escena (tarjeta, foco de luz, banco, rótulos fijos, flecha de propagación, regla
// y línea de equilibrio) va a la capa de fondo (ver capaFondo); aquí solo queda lo que se mueve.
function fondoEscena() {
    const E0 = LAY.esc, m = LAY.movil, W = E0.w, H = E0.h, comp = S.modo === 'comparar';
    card(0, 0, W, H, m ? 22 : 24);
    recortar(R(0, 0, W, H, m ? 22 : 24), () => {
        if (THEME.foco) focoD(W / 2, H * 0.47, W * 0.53, H * 0.56);
        const yb = m ? (comp ? 254 : 190) : 346;
        banco(0, W, yb, 30);
        const L = carriles();
        // rótulos de la condición del sistema
        const rot = THEME.rotulo;
        if (!m && !comp) T(24, 32, i18n.t(L[0].tipo === 'cuerda' ? 'Cuerda larga y tensa' : 'Muelle largo y blando'), { fs: 13.5, c: rot, sys: true });
        else if (m && !comp) T(14, 24, i18n.t(L[0].tipo === 'cuerda' ? 'Cuerda larga y tensa' : 'Muelle largo y blando'), { fs: 12.5, c: rot, sys: true });
        else if (!m) T(24, 24, i18n.t('Cuerda: onda transversal'), { fs: 13.5, c: rot, sys: true });
        else { T(14, 22, i18n.t('Cuerda'), { fs: 12.5, c: rot, sys: true }); T(110, 247, i18n.t('Muelle'), { fs: 12.5, c: rot, sys: true }); }
        if (!m) { if (comp) propagacion(1000, 214, THEME.v); else propagacion(980, 30, THEME.v); }
        L.forEach(l => { if (l.regla) regla(l.X0, l.PX, l.regla.y, l.regla.h, l.regla.fs); });
        // línea de equilibrio de la cuerda
        L.forEach(l => { if (l.tipo === 'cuerda') forma(`M${l.X0} ${l.cy}H${l.X0 + 4 * l.PX}`, { s: THEME.eq, sw: 1.5, dash: [5, 7], op: 0.55 }); });
    });
}
function dibujarEscena() {
    const E0 = LAY.esc, m = LAY.movil, W = E0.w, comp = S.modo === 'comparar';
    // Sin recorte con esquinas redondeadas (es caro en cada fotograma): nada de lo que se mueve llega a las esquinas
    // y la cuerda que sigue se sale del lienzo, que ya la corta.
    {
        const L = carriles();
        // cronómetro
        const nota = TIEMPO.pausa ? i18n.t('en pausa') : TIEMPO.ritmo === 0.5 ? i18n.t('ritmo: mitad') : TIEMPO.ritmo === 0.25 ? i18n.t('ritmo: cuarta parte') : null;
        const reloj = fx(wave.t, 1) + ' s';
        if (!m) { if (comp) cronometro(1196, 186, reloj, 0.9, nota); else cronometro(1170, 14, reloj, 1.22, nota); }
        else cronometro(m && comp ? 296 : 286, m && comp ? 8 : 10, reloj, comp ? 0.6 : 0.66, nota);
        L.forEach(l => l.tipo === 'cuerda' ? carrilCuerda(l, m) : carrilMuelle(l, m));
        // momento clave: un pulso ha pasado por P
        if (wave.kind === 'pulso' && millis() - S.tSello < 3500) {
            const l = L[0], xp = l.X0 + S.xP * l.PX;
            if (m) selloOndas(Math.max(14, Math.min(W - 264, xp + 30)), 6, i18n.t('ENERGÍA SÍ, MATERIA NO'), i18n.t(comp ? 'la cinta P y la espira P volvieron a su sitio' : ES_MUELLE() ? 'la espira P fue y volvió a su sitio' : 'la cinta P subió, bajó y volvió a su sitio'), true, S.tSello);
            else selloOndas(Math.max(24, Math.min(W - 340, xp + 58)), comp ? 150 : 34, i18n.t('ENERGÍA SÍ, MATERIA NO'), i18n.t(comp ? 'la cinta P y la espira P volvieron a su sitio' : ES_MUELLE() ? 'la espira P fue y volvió a su sitio' : 'la cinta P subió, bajó y volvió a su sitio'), false, S.tSello);
        }
      }
}

function carrilCuerda(l, m) {
    const { X0, PX, cy } = l, A = wave.A, yOf = (x) => wave.y(x);
    const X = (x) => X0 + x * PX, Y = (x) => cy - yOf(x) * PX, xFin = LAY.esc.w + 4;
    // huella de P (y de Q): el punto solo sube y baja en vertical
    const puntos = [[S.xP, THEME.P, 'P', 'cinta']];
    if (S.bach && xQ() <= L_MEDIO + 1e-9) puntos.push([xQ(), THEME.Q, 'Q', 'cintaQ']);
    const aPx = A * PX, r = m ? 7 : 9;
    puntos.forEach(([x, col]) => {
        const xp = X(x);
        forma(R(xp - r, cy - aPx - r, 2 * r, 2 * aPx + 2 * r, r), { f: col, op: 0.16 });
        if (!m) {
            forma(`M${xp} ${cy - aPx - 4}V${cy + aPx + 4}`, { s: col, sw: 2, dash: [3, 4], op: 0.85 });
            forma(`M${xp - 6} ${cy - aPx - 4}H${xp + 6}M${xp - 6} ${cy + aPx + 4}H${xp + 6}`, { s: col, sw: 2.2, lc: 'round' });
        }
    });
    // frente de la onda continua
    const fr = wave.frontX();
    if (fr != null && fr < L_MEDIO - 0.02) {
        const xf = X(fr);
        if (!m) { forma(`M${xf} ${cy - 74}V${cy + 60}`, { s: THEME.v, sw: 2.2, dash: [5, 5] }); chip(xf, cy - 86, i18n.t('frente'), THEME.v); }
        else { forma(`M${xf} ${cy - 24}V${cy + 22}`, { s: THEME.v, sw: 2, dash: [4, 4] }); if (l.et === 'movil' && S.modo !== 'comparar') chip(xf, cy + 34, i18n.t('frente'), THEME.v, 12); }
    }
    // vibrador y cuerda
    const v = l.vib;
    if (!m) vibradorV(v.bx, v.by, X0, cy - yOf(0) * PX, datosVib(), v.k);
    else { push(); translate(v.bx, v.by); scale(v.k); vibradorV(0, 0, (X0 - v.bx) / v.k, (cy - yOf(0) * PX - v.by) / v.k, datosVib()); pop(); }
    cuerda(X0, PX, cy, yOf, xFin, { w: l.w, fade: l.fade });
    if (!m && S.modo !== 'comparar') T(1322, cy + 30, i18n.t('la cuerda sigue →'), { fs: 12.5, a: 'end', c: THEME.rotulo, sys: true, borde: THEME.cardBg, bw: 4 });
    // etiquetas: crestas, valles, λ y A
    if (S.rotulos) etiquetasCuerda(l, m, X, Y);
    // cintas P y Q
    puntos.forEach(([x, col, n, g]) => {
        const xp = X(x), yp = Y(x), a = Math.atan2(-(yOf(x + 0.01) - yOf(x)) * PX, 0.01 * PX) * 180 / Math.PI;
        cinta(xp, yp, a, g, n, col, true, m ? 0.8 : 1);
        if (n === 'P' && S.focoP) forma(E(xp, yp, 20, 20), { s: THEME.accent, sw: 2.5, dash: [4, 4] });
    });
    // momento clave: el recorrido de P
    if (wave.kind === 'pulso' && millis() - S.tSello < 3500 && !m) T(X(S.xP) - 16, cy + aPx + 2, i18n.t('recorrido de P'), { fs: 12.5, a: 'end', c: THEME.P, sys: true });
}
function etiquetasCuerda(l, m, X, Y) {
    const { cy, PX } = l, A = wave.A;
    const ex = extremos(x => wave.y(x), finVisible(), 0.01);
    let cr = ex.max.slice(0, 2);
    const va = ex.min.slice(0, 2);
    // la cota de λ, entre dos crestas seguidas que no queden bajo el cronómetro
    if (!m && l.et === 'completas' && cr.length >= 2 && X(cr[1]) > 1160 && ex.max.length >= 2) {
        for (let i = 0; i + 1 < ex.max.length; i++) if (X(ex.max[i + 1]) <= 1160) { cr = ex.max.slice(i, i + 2); }
    }
    if (wave.kind === 'continua' && cr.length >= 2) {
        const fs = m ? 14 : l.et === 'compactas' ? 15 : 19;
        const top = m ? Math.max(cy - A * PX - 38, 14) : l.et === 'compactas' ? Math.max(cy - A * PX - 18, 16) : Math.max(cy - A * PX - 62, 30);
        S.cotaY = top;
        const sep = m ? 10 : l.et === 'compactas' ? 8 : 28;
        forma(`M${X(cr[0])} ${Y(cr[0]) - sep}V${top}M${X(cr[1])} ${Y(cr[1]) - sep}V${top}`, { s: THEME.L, sw: m ? 1.4 : 1.6, dash: [3, 4] });
        cota(X(cr[0]), X(cr[1]), top, THEME.L, 'λ = ' + fx(cr[1] - cr[0], 2) + ' m', fs);
    }
    if (wave.kind !== 'continua' || cr.length < 2) S.cotaY = -1e9;
    if (l.et === 'completas') {
        // las crestas cuyo rótulo chocaría con la cota ya quedan marcadas por ella
        const cintas = [S.xP]; if (S.bach) cintas.push(xQ());
        const libre = (x) => cintas.every(c => Math.abs(X(c) - X(x)) > 34);
        ex.max.slice(0, 2).forEach(x => { if (Y(x) - 32 > S.cotaY + 15 && libre(x)) chip(X(x), Y(x) - 20, i18n.t('cresta'), THEME.L); });
        va.forEach(x => { if (libre(x)) chip(X(x), Y(x) + 21, i18n.t('valle'), THEME.L); });
    }
    // A: de la línea de equilibrio a una cresta
    if (!m && cr.length && wave.kind === 'continua') {
        const xc = cr[cr.length > 1 ? 1 : 0], xa = X(xc) + 24, ya = Y(xc);
        if (cy - ya > 14) {
            forma(`M${X(xc) + 5} ${ya}H${xa + 7}`, { s: THEME.A, sw: 1.6, dash: [3, 3] });
            flecha(xa, cy - 2, xa, ya + 1, THEME.A, 2.4, 8); flecha(xa, ya + 3, xa, cy + 2, THEME.A, 2.4, 8);
            T(xa + 9, (cy + ya) / 2 + 7, 'A', { fs: 21, w: 700, c: THEME.A });
        }
    }
}
function carrilMuelle(l, m) {
    const { X0, PX, cy, R: Rm } = l, xFin = LAY.esc.w + 4, fade = l.fade || 90;
    const esc = Math.min(1, 0.6 / (wave.A * wave.k));
    const Xd = (x) => X0 + (x + esc * wave.y(x)) * PX;
    // compresiones y enrarecimientos: velo muy suave detrás del muelle (se oculta con los rótulos)
    if (S.rotulos) {
        const ctx = drawingContext, k = 0.16 * (THEME.fun ? 1 : 1.6), y0 = cy - Rm - 14, h = 2 * Rm + 28;
        ctx.save();
        for (let x = 0; x < 4.6; x += 0.025) {
            const c = esc * wave.vy(x) / wave.v;
            if (Math.abs(c) < 0.08) continue;
            const xa = Xd(x), xb = Xd(x + 0.025);
            const fd = Math.max(0, Math.min(1, (xFin - 6 - xa) / (fade - 6)));
            if (fd <= 0) continue;
            ctx.globalAlpha = Math.min(1, (Math.abs(c) / 0.6) ** 2) * k * fd;
            ctx.fillStyle = c > 0 ? '#5ccfff' : '#ffa25a';
            ctx.fillRect(xa, y0, xb - xa + 0.6, h);
        }
        ctx.restore();
    }
    // espiras (cada 10 cm), con P y Q pintadas
    const xs = [], marca = {};
    const iP = Math.round(S.xP * 10), iQ = Math.round(xQ() * 10);
    for (let i = 0; i <= 46; i++) xs.push(Xd(i * 0.1));
    marca[iP] = '#e83a4c';
    if (S.bach && xQ() <= L_MEDIO + 1e-9) marca[iQ] = '#9566ea';
    // recorrido de P y Q bajo el muelle
    const marcas = [[iP / 10, THEME.P, 'P']];
    if (S.bach && xQ() <= L_MEDIO + 1e-9) marcas.push([iQ / 10, THEME.Q, 'Q']);
    marcas.forEach(([x, c, n]) => {
        const x0 = X0 + x * PX, r = esc * wave.A * PX, yy = cy + Rm + (m ? 9 : 18), rc = m ? 7 : 10;
        forma(`M${x0 - r} ${yy}H${x0 + r}M${x0 - r} ${yy - (m ? 3.5 : 5)}V${yy + (m ? 3.5 : 5)}M${x0 + r} ${yy - (m ? 3.5 : 5)}V${yy + (m ? 3.5 : 5)}`, { s: c, sw: m ? 1.8 : 2.2, lc: 'round' });
        forma(E(x0 - r - rc - 3, yy, rc, rc), { f: c, s: INK, sw: m ? 1.6 : 2 });
        T(x0 - r - rc - 3, yy + (m ? 3.8 : 5), n, { fs: m ? 10 : 13.5, w: 700, a: 'middle', c: INK });
    });
    // vibrador que empuja el muelle
    const v = l.vib, dv = datosVib();
    if (!m) vibradorH(v.bx, cy - 41 * v.k, cy, xs[0], Rm, dv, l.suelo, v.k);
    else {
        const k = v.k;
        dv.flechas = false;
        push(); translate(v.bx, cy - 41 * k); scale(k);
        vibradorH(0, 0, 41, (xs[0] - v.bx) / k, Rm / k, dv, (l.suelo - (cy - 41 * k)) / k, 1);
        pop();
    }
    muelle(xs, cy, Rm, { marca, xFin, fade, grosor: l.grosor || 1 });
    if (S.focoP) forma(E(X0 + iP / 10 * PX + esc * wave.y(iP / 10) * PX, cy, 12, Rm + 8), { s: THEME.accent, sw: 2.5, dash: [4, 4] });
    // rótulos: compresiones, enrarecimientos y λ
    if (S.rotulos) {
        const deform = (x) => wave.vy(x) / wave.v;
        const ex = extremos(deform, finVisible(), 0.05 / esc);
        const labY = cy - Rm - 24;
        if (l.et === 'completas') {
            ex.max.slice(0, 2).forEach(x => chip(Xd(x), labY, i18n.t('compresión'), THEME.L));
            ex.min.slice(0, 2).forEach(x => chip(Xd(x), labY, i18n.t('enrarecimiento'), THEME.E));
        }
        if (wave.kind === 'continua' && ex.max.length >= 2) {
            const [a, b] = ex.max;
            const y = l.et === 'completas' ? labY - 40 : cy - Rm - (m ? 16 : 18);
            cota(Xd(a), Xd(b), y, THEME.L, 'λ = ' + fx(b - a, 2) + ' m', m ? 13 : l.et === 'compactas' ? 15 : 19);
        }
    }
    if (esc < 0.999 && l.aviso) {
        const txt = i18n.t(m ? 'Desplazamientos dibujados al {p} %' : 'Desplazamientos dibujados al {p} % para que las espiras no se crucen', { p: Math.round(esc * 100) });
        T(l.aviso[0], l.aviso[1], txt, { fs: m ? 10.5 : 12, a: 'end', c: THEME.rotulo, sys: true });
    }
    // en Comparar, el nombre del muelle va abajo, delante del aviso de escala
    if (!m && S.modo === 'comparar') {
        const ancho = esc < 0.999 ? anchoT(i18n.t('Desplazamientos dibujados al {p} % para que las espiras no se crucen', { p: Math.round(esc * 100) }), { fs: 12, sys: true }) + 18 : 0;
        T(1306 - ancho, 365, i18n.t('Muelle: onda longitudinal') + (ancho ? ' ·' : ''), { fs: 13.5, c: THEME.rotulo, a: 'end', sys: true });
    }
}

// ═════════ COLUMNAS DE ABAJO ═════════
// Tarjetas de las columnas de abajo y la raya del panel: también van a la capa de fondo
function fondoColumnas() {
    const M = LAY.mandos, Pn = LAY.panel, C3 = LAY.col3, m = LAY.movil, bach = S.bach;
    card(M.x, M.y, M.w, M.h, m ? 22 : 24);
    card(Pn.x, Pn.y, Pn.w, Pn.h, m ? 22 : 24, THEME.panelBg);
    const ly = Pn.y + (m ? (bach ? 172 : 190) : bach ? 170 : 196);
    forma(`M${Pn.x + 24} ${ly}H${Pn.x + Pn.w - 24}`, { s: THEME.linea, sw: 1.4 });
    if (!bach) card(C3.x, C3.y, C3.w, C3.h, m ? 22 : 24);
}
// Capa de fondo: se pinta una vez en un lienzo aparte y cada fotograma es un solo drawImage.
// Se rehace solo si cambia el modo, el nivel, el idioma, el tema, el tamaño, la densidad de píxeles o la fuente.
let FONDO = { clave: '', cv: null }, FUENTE_V = 0;
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { FUENTE_V++; });
function capaFondo() {
    const main = drawingContext.canvas;
    const clave = [S.modo, S.bach, i18n.lang, temaActual(), CV_W, CV_H, main.width, main.height, FUENTE_V].join('|');
    if (FONDO.clave === clave) return FONDO.cv;
    const c = FONDO.cv || (FONDO.cv = document.createElement('canvas'));
    c.width = main.width; c.height = main.height;
    const g = c.getContext('2d');
    g.setTransform(main.width / CV_W, 0, 0, main.height / CV_H, 0, 0);
    CTX_FUERA = g;
    try { fondoEscena(); fondoColumnas(); } finally { CTX_FUERA = null; }
    FONDO.clave = clave;
    return c;
}


let MEMO_PANEL = { ck: '', lin: [], fs: 16 };
function dibujarPanel() {
    const Pn = LAY.panel, m = LAY.movil, x = Pn.x, y = Pn.y, w = Pn.w, px = x + 24, iw = w - 48;
    const st = estadoPanel();
    if (st.tag !== S.tag) { S.tag = st.tag; S.tagT0 = millis(); }
    anunciar({ tag: st.tag, txt: st.txt });
    // rótulo de color
    const tw = anchoT(st.tag, { fs: 16, w: 700 }) + 34;
    push(); translate(px + tw / 2, y + 36); scale(salto(S.tagT0)); translate(-tw / 2, -17);
    if (THEME.fun) forma(R(3, 3, tw, 34, 17), { f: INK });
    forma(R(0, 0, tw, 34, 17), { f: st.col, s: INK, sw: 2.5 });
    TL(tw / 2, 23, st.tag, { fs: 16, w: 700, a: 'middle', c: INK, ls: 0.6 });
    pop();
    // mensaje didáctico (hasta 4 líneas)
    const bach = S.bach;
    // El texto partido en líneas solo se recalcula si cambia el mensaje, el ancho, la fuente o el tipo de panel
    const ck = [st.txt, iw, m, bach, THEME.fun, FUENTE_V].join('|');
    if (MEMO_PANEL.ck !== ck) {
        let fs0 = m ? 16.5 : bach ? 17.5 : 18.5, l0;
        do { l0 = partir(st.txt, iw, { fs: fs0, w: 500 }); if (l0.length > 4) fs0 -= 0.5; } while (l0.length > 4 && fs0 > 12);
        MEMO_PANEL = { ck, lin: l0, fs: fs0 };
    }
    const { lin, fs } = MEMO_PANEL;
    const my = m ? 84 : bach ? 84 : 88, lead = fs * 1.4;
    lin.forEach((t, i) => T(px, y + my + i * lead, t, { fs, w: 500 }));
    const ly = y + (m ? (bach ? 172 : 190) : bach ? 170 : 196);
    if (bach) datoBach(px, ly, iw, m); else magnitudes(px, ly, iw, m);
}
function magnitudes(px, ly, w, m) {
    const it = [['A', fx(wave.A, 2) + ' m', THEME.A], ['λ', fx(wave.lambda, 2) + ' m', THEME.L], ['T', fx(wave.T, 2) + ' s', THEME.Tm], ['f', fx(wave.f, 2) + ' Hz', THEME.f], ['v', fx(wave.v, 2) + ' m/s', THEME.v]];
    const cw = w / 5;
    it.forEach(([sym, val, col], i) => {
        const cx = px + cw * i + cw / 2;
        T(cx, ly + (m ? 28 : 30), sym, { fs: m ? 19 : 22, w: 700, a: 'middle', c: col });
        T(cx, ly + (m ? 48 : 52), val, { fs: caber(val, cw - 4, { fs: m ? 12.5 : 15.5, w: 700 }), w: 700, a: 'middle' });
    });
    const rel = wave.kind === 'pulso'
        ? i18n.t('el pulso mide {l} m y dura {T} s', { l: fx(wave.lambda, 2), T: fx(wave.T, 2) })
        : `${fx(wave.lambda, 2)} m · ${fx(wave.f, 2)} Hz = ${fx(wave.v, 2)} m/s`;
    const o = { fs: m ? 13.5 : 15, w: 500, sys: true };
    o.fs = caber('v = λ · f   →   ' + rel, w, o);
    Tc(px, ly + (m ? 80 : 82), [['v', THEME.v, 700], [' = ', null], ['λ', THEME.L, 700], [' · ', null], ['f', THEME.f, 700], ['   →   ' + rel, null]], o);
}
function datoBach(px, ly, w, m) {
    const muelle = ES_MUELLE(), sym = muelle ? 'ξ' : 'y';
    const om = wave.omega, k = wave.k, f0 = wave.phi0(), hasta = wave.validaHasta();
    let nota;
    if (wave.kind === 'pulso') nota = i18n.t('Ecuación (SI) de la onda continua: con un pulso, solo vale mientras pasa');
    else if (wave.huboCambio && hasta < L_MEDIO - 0.01) nota = i18n.t('Ecuación (SI): vale hasta x = {x} m, donde ha llegado el último cambio', { x: fx(hasta, 2) });
    else nota = i18n.t('Ecuación (SI)');
    const on = { fs: m ? 12 : 13, w: 600, c: THEME.rotulo, sys: true };
    on.fs = caber(nota, w, on);
    T(px, ly + (m ? 26 : 30), nota, on);
    const tr = [[sym + '(x, t) = ', null], [fx(wave.A, 2), THEME.A, 700], [' · ' + i18n.t('sen') + '(', null], [fx(om, 2), THEME.f, 700], [' · t − ', null], [fx(k, 2), THEME.L, 700], [' · x', null]];
    if (Math.abs(f0) > 0.005) tr.push([(f0 < 0 ? ' − ' : ' + ') + fx(Math.abs(f0), 2), THEME.cam, 700]);
    tr.push([')', null]);
    const oe = { fs: m ? 15.5 : 18, w: 600 };
    oe.fs = caber(tr.map(t => t[0]).join(''), w, oe);
    Tc(px, ly + (m ? 52 : 56), tr, oe);
    const o2 = { fs: m ? 12.5 : 14, c: THEME.mut, sys: true };
    const l1 = `ω = 2π · f = ${fx(om, 2)} rad/s`, l2 = `k = 2π / λ = ${fx(k, 2)} rad/m`;
    if (m) { T(px, ly + 76, l1, o2); T(px, ly + 94, l2, o2); }
    else { o2.fs = caber(l1 + '   ·   ' + l2, w, o2); T(px, ly + 84, l1 + '   ·   ' + l2, o2); }
    const raw = k * S.dx, n = Math.round(raw / Math.PI);
    const multiplo = S.dx > 1e-6 && Math.abs(raw - n * Math.PI) < 0.06 ? (n === 0 ? '' : ` = ${n === 1 ? '' : n}π`) : '';
    const o3 = { fs: m ? 12.5 : 14, w: 500, c: THEME.text, sys: true };
    const base = i18n.t('Desfase P–Q:') + `  Δφ = k · Δx = ${fx(k, 2)} · ${fx(S.dx, 2)} = `, res = `${fx(raw, 2)} rad${multiplo}`;
    o3.fs = caber(base + res, w, o3);
    Tc(px, ly + (m ? 118 : 110), [[base, null], [res, THEME.cam, 700]], o3);
}

function dibujarEnergia() {
    const C3 = LAY.col3, m = LAY.movil, x = C3.x, y = C3.y, px = x + (m ? 20 : 24), w = C3.w - (m ? 40 : 48);
    const muelle = ES_MUELLE();
    const fr = wave.frontX(), pf = wave.pulseFront();
    let lab1, val1, fr1;
    if (wave.kind === 'continua') { lab1 = i18n.t('La onda ha avanzado'); val1 = fx(fr, 2) + ' m'; fr1 = fr / L_MEDIO; }
    else { lab1 = i18n.t('El pulso ha avanzado'); fr1 = pf == null ? 0 : Math.min(1, pf / L_MEDIO); val1 = pf == null ? '0 m' : pf > L_MEDIO ? i18n.t('más de 4 m') : fx(pf, 2) + ' m'; }
    const comp = S.modo === 'comparar';
    const labP = i18n.t(comp ? 'La cinta P y la espira P han avanzado con la onda' : muelle ? 'La espira P ha avanzado con la onda' : 'La cinta P se ha movido hacia la derecha');
    const Ener = (wave.A / A_REF) ** 2 * (wave.f / F_REF) ** 2, valE = fx(Ener, Ener < 10 ? 2 : 1) + ' E₀';
    const barra = (bx, by, bw, bh, frac, col, minW) => {
        forma(R(bx, by, bw, bh, bh / 2), { f: THEME.hund, s: THEME.linea, sw: 1.5 });
        const fw = Math.max(minW || 0, bw * frac);
        if (fw <= 0.5) return;
        forma(R(bx, by, fw, bh, bh / 2), { f: col });
        if (fw > 14) forma(R(bx + 5, by + 3, fw - 14, bh * 0.25, bh * 0.12), { f: '#fff', op: 0.45 });
        forma(R(bx, by, fw, bh, bh / 2), { s: INK, sw: 2.2 });
    };
    if (m) {
        T(px, y + 32, i18n.t('Energía, sí; materia, no'), { fs: 17, w: 700 });
        const ol = { fs: 13.5, c: THEME.mut, sys: true };
        T(px, y + 62, lab1, ol); T(px + w, y + 62, val1, { fs: 15, w: 700, a: 'end', c: THEME.v });
        barra(px, y + 70, w, 12, fr1, TAG.v);
        const lp = i18n.t(comp ? 'La cinta P y la espira P han avanzado' : muelle ? 'La espira P ha avanzado' : 'La cinta P se ha movido a la derecha');
        T(px, y + 108, lp, Object.assign({}, ol, { fs: caber(lp, w - 40, ol) })); T(px + w, y + 108, '0 m', { fs: 15, w: 700, a: 'end', c: THEME.P });
        T(px, y + 138, i18n.t('Energía que transporta'), ol); T(px + w, y + 138, valE, { fs: 15, w: 700, a: 'end', c: THEME.E });
        barra(px, y + 146, w, 12, Ener / E_MAX, TAG.E, 14);
        return;
    }
    T(px, y + 36, i18n.t('Energía, sí; materia, no'), { fs: 19, w: 700 });
    const ol = { fs: 15, w: 500, sys: true, c: THEME.mut };
    T(px, y + 70, lab1, ol); T(px + w, y + 70, val1, { fs: 17, w: 700, a: 'end', c: THEME.v });
    barra(px, y + 80, w, 14, fr1, TAG.v);
    const labPc = caber(labP, w - 44, ol) >= 11 ? labP : i18n.t(comp ? 'La cinta P y la espira P han avanzado' : muelle ? 'La espira P ha avanzado' : 'La cinta P se ha movido a la derecha');
    T(px, y + 124, labPc, Object.assign({}, ol, { fs: caber(labPc, w - 44, ol) })); T(px + w, y + 124, '0 m', { fs: 17, w: 700, a: 'end', c: THEME.P });
    forma(R(px, y + 134, w, 14, 7), { f: THEME.hund, s: THEME.linea, sw: 1.5 });
    const xp = px + w * S.xP / L_MEDIO, yb = y + 141;
    forma(E(xp, yb, 8, 8), { f: TAG.P, s: INK, sw: 2.2 });
    const tx = i18n.t(comp ? 'la cinta sube y baja; la espira va y viene' : muelle ? 'solo va y viene' : 'solo sube y baja'), otx = { fs: 13, w: 600, c: THEME.P, sys: true };
    const tw = anchoT(tx, otx) + (comp ? 22 : 0), dcha = xp + 30 + tw < px + w - 6;
    const ax = dcha ? xp + 14 : xp - 14;
    // si no cabe a ningún lado de P, el rótulo va debajo de la barra (no se sale del panel)
    const debajo = !dcha && xp - 30 - tw < px + 6, Tp = (xx, yy, t, o) => debajo ? T(px, y + 167, t, Object.assign(o, { a: 'start' })) : T(xx, yy, t, o);
    if (comp) {
        // las dos flechas: la cinta sube y baja; la espira va y viene
        const s = dcha ? 1 : -1, ax2 = ax + s * 22;
        flecha(ax, yb, ax, yb - 12, THEME.P, 1.8, 5); flecha(ax, yb, ax, yb + 12, THEME.P, 1.8, 5);
        flecha(ax2, yb, ax2 + 8, yb, THEME.P, 1.8, 5); flecha(ax2, yb, ax2 - 8, yb, THEME.P, 1.8, 5);
        Tp(ax2 + s * 14, yb + 5, tx, Object.assign(otx, { a: dcha ? 'start' : 'end' }));
    } else {
        if (muelle) { flecha(ax, yb, ax + 8, yb, THEME.P, 1.8, 5); flecha(ax, yb, ax - 8, yb, THEME.P, 1.8, 5); }
        else { flecha(ax, yb, ax, yb - 12, THEME.P, 1.8, 5); flecha(ax, yb, ax, yb + 12, THEME.P, 1.8, 5); }
        Tp(dcha ? ax + (muelle ? 14 : 10) : ax - (muelle ? 14 : 10), yb + 5, tx, Object.assign(otx, { a: dcha ? 'start' : 'end' }));
    }
    forma(`M${px} ${y + 176}H${px + w}`, { s: THEME.linea, sw: 1.2, op: 0.7 });
    // energía: barra proporcional a E (al doble de amplitud, el cuádruple de barra)
    T(px, y + 200, i18n.t('Energía que transporta la onda'), ol);
    T(px + w, y + 200, 'E ∝ A² · f²', { fs: 14, w: 600, a: 'end', c: THEME.mut, sys: true });
    const bw = w - 84, by = y + 212;
    barra(px, by, bw, 20, Ener / E_MAX, TAG.E, 20);
    [[1, 'E₀'], [4, '4 E₀'], [9, '9 E₀']].forEach(([e, l]) => {
        const xx = px + bw * e / E_MAX - (e === 9 ? 10 : 0);
        forma(`M${xx} ${by + 22}V${by + 28}`, { s: THEME.rotulo, sw: 1.4 });
        T(xx, by + 42, l, { fs: 12, a: 'middle', c: THEME.rotulo, sys: true });
    });
    T(px + w, by + 16, valE, { fs: 17, w: 700, a: 'end', c: THEME.E });
    const pie = i18n.t('E₀: A = 0,20 m y f = 1,00 Hz, mismo medio'), op = { fs: 12, c: THEME.rotulo, sys: true };
    T(px, y + 278, pie, Object.assign(op, { fs: caber(pie, w, op) }));
}

// Las dos gráficas (Bachillerato): datos de cada una, para dibujarlas pequeñas o ampliadas
function especGraficas() {
    const muelle = ES_MUELLE(), comp = S.modo === 'comparar';
    const yl = comp ? 'y, ξ (m)' : muelle ? 'ξ (m)' : 'y (m)';
    const sym = comp ? 'y, ξ' : muelle ? 'ξ' : 'y';
    const menos = (n) => fx(n, 2).replace('-', '−');
    const nombre = comp ? i18n.t('Posición: foto en t = {t} s', { t: fx(wave.t, 1) })
        : i18n.t(muelle ? 'Desplazamiento – posición (foto en t = {t} s)' : 'Elongación – posición (foto en t = {t} s)', { t: fx(wave.t, 1) });
    const ox = (x0) => wave.y(x0), ok = xQ() <= L_MEDIO + 1e-9;
    let cotaL = null;
    if (wave.kind === 'continua') { const ex = extremos(ox, finVisible(), 0.01); if (ex.max.length >= 2) cotaL = [ex.max[0], ex.max[1], 'λ', THEME.paperLiquid || '#0a6b4c']; }
    const puntos = [{ x: S.xP, y: ox(S.xP), c: TAG.P, n: 'P' }];
    if (ok) puntos.push({ x: xQ(), y: ox(xQ()), c: TAG.Q, n: 'Q' });
    const lectura1 = puntos.map(p => ({ x: p.x, y: p.y, c: p.c, a: `${p.n} (x = ${fx(p.x, 2)} m)`, b: `${sym} = ${menos(p.y)} m` }));
    const g1 = { tit: nombre, x0: 0, x1: 4, dx: 1, xl: 'x (m)', yl, series: [{ a: 0, b: 4, fn: ox, c: '#1f7fb8' }], puntos, cota: cotaL, lectura: lectura1 };
    // frente al tiempo: P y Q
    const t1 = Math.max(8, wave.t), t0 = t1 - 8;
    const colP = '#e23b4f', colQ = '#7b4fd6';
    let cotaT = null;
    if (wave.kind === 'continua') {
        const maxi = []; const h = 0.01, fnP = (tt) => wave.yAt(S.xP, tt);
        let a = fnP(wave.t), b = fnP(wave.t - h);
        for (let tt = wave.t - 2 * h; tt >= t0; tt -= h) { const c = fnP(tt); if (b > a && b >= c && b > 0.01) maxi.push(tt + h); a = b; b = c; if (maxi.length >= 2) break; }
        if (maxi.length >= 2) cotaT = [maxi[1], maxi[0], 'T', '#0f7a46'];
    }
    const tq = `Q (Δx = ${fx(S.dx, 2)} m)`;
    const lectura2 = [{ x: wave.t, y: wave.yAt(S.xP, wave.t), c: colP, a: `P (t = ${fx(wave.t, 1)} s)`, b: `${sym} = ${menos(wave.yAt(S.xP, wave.t))} m` }];
    if (ok) lectura2.push({ x: wave.t, y: wave.yAt(xQ(), wave.t), c: colQ, a: `Q (t = ${fx(wave.t, 1)} s)`, b: `${sym} = ${menos(wave.yAt(xQ(), wave.t))} m` });
    const g2 = {
        tit: i18n.t(comp ? 'Frente al tiempo' : muelle ? 'Desplazamiento – tiempo' : 'Elongación – tiempo'), x0: t0, x1: t1, dx: 1, xl: '', yl,
        series: [{ a: t0, b: wave.t, fn: (tt) => wave.yAt(S.xP, tt), c: colP }, { a: t0, b: wave.t, fn: (tt) => wave.yAt(xQ(), tt), c: colQ }],
        cota: cotaT, lectura: lectura2,
        despues: (X, Y, L, Rr, Tp, B, yG, G, hueco) => {
            // leyenda en la fila del título
            const ol = { fs: G ? 14 : 12, w: 700, sys: true }, yt = yG + (G ? 32 : 22);
            const wq = anchoT(tq, ol);
            let lx = Rr - hueco - wq;
            T(lx, yt, tq, Object.assign({}, ol, { c: colQ })); forma(`M${lx - 20} ${yt - 4}h14`, { s: colQ, sw: 3.4, lc: 'round' });
            lx -= 20 + 14 + anchoT('P', ol);
            T(lx, yt, 'P', Object.assign({}, ol, { c: colP })); forma(`M${lx - 20} ${yt - 4}h14`, { s: colP, sw: 3.4, lc: 'round' });
            T(L - 8, B + (G ? 21 : 15), 't (s)', { fs: G ? 14 : 11.5, w: 600, a: 'end', c: THEME.paperInk, sys: true });
            // «P ahora»: lo que hace P en este instante, junto al final de su curva
            const yP = wave.y(S.xP), vP = wave.vy(S.xP), cx = X(wave.t), cyy = Y(yP);
            forma(E(cx, cyy, G ? 7 : 5, G ? 7 : 5), { f: colP, s: INK, sw: 1.8 });
            const l1 = `${muelle ? 'ξ' : 'y'} = ${fxs(yP, 2)} m`, l2 = `v = ${fxs(vP, 2)} m/s (${i18n.t('máx.')} A · ω = ${fx(wave.A * wave.omega, 2)})`;
            const oi = { fs: G ? 14 : 11, w: 600, sys: true, c: THEME.paperInk };
            const iw = Math.max(anchoT(l1, oi), anchoT(l2, oi)) + 14;
            if (G) {   // ampliada: la lectura va en las píldoras; aquí queda la velocidad, abajo a la izquierda
                const ih = 24;
                forma(R(L + 10, B - ih - 8, anchoT(l2, oi) + 14, ih, 7), { f: THEME.paper, fo: 0.95, s: colP, sw: 1.5 });
                T(L + 17, B - 8 - ih / 2 + 5, l2, oi);
                return;
            }
            let ix = cx + 10; if (ix + iw > Rr) ix = cx - 10 - iw;
            ix = Math.max(L + 2, Math.min(ix, Rr - iw));   // siempre dentro del papel
            const iy = cyy < (Tp + B) / 2 ? Math.min(cyy + 8, B - 34) : Math.max(cyy - 40, Tp - 2);
            forma(R(ix, iy, iw, 32, 7), { f: THEME.paper, fo: 0.95, s: colP, sw: 1.5 });
            T(ix + 7, iy + 13, l1, oi); T(ix + 7, iy + 27, l2, oi);
        },
    };
    g2.resTit = anchoT(tq, { fs: 14, w: 700, sys: true }) + anchoT('P', { fs: 14, w: 700, sys: true }) + 62;
    return { g1, g2, tit: { g1: g1.tit, g2: g2.tit } };
}
function geomGraficas() {
    const C3 = LAY.col3, m = LAY.movil, gh = m ? 150 : 138, gap = m ? 12 : 16;
    return { x: C3.x, w: C3.w, y1: C3.y, y2: C3.y + gh + gap, gh, gap };
}
function dibujarGraficas() {
    const g = geomGraficas(), m = LAY.movil, E = especGraficas(), hueco = 34;
    if (m && S.zoom) {   // móvil: la ampliada ocupa el sitio de las dos
        grafica(g.x, g.y1, g.w, g.gh * 2 + g.gap, E[S.zoom], { grande: true, hueco });
        return;
    }
    grafica(g.x, g.y1, g.w, g.gh, E.g1, { hueco });
    grafica(g.x, g.y2, g.w, g.gh, E.g2, { hueco });
    if (S.zoom) {        // escritorio: la ampliada, sobre la escena (los mandos y el panel siguen a mano)
        const Z = zonaZoom(), e = LAY.esc;
        forma(R(0, 0, e.w, e.h, 24), { f: THEME.panelBg, s: THEME.cardEdge, sw: 1.5 });
        grafica(Z.x, Z.y, Z.w, Z.h, E[S.zoom], { grande: true, hueco: 44 });
    }
}
// Dónde va la gráfica ampliada y dónde los botones ⤢
function zonaZoom() {
    if (LAY.movil) { const g = geomGraficas(); return { x: g.x, y: g.y1, w: g.w, h: g.gh * 2 + g.gap }; }
    return { x: 18, y: 18, w: LAY.esc.w - 36, h: LAY.esc.h - 36 };
}
function colocarZoom() {
    if (!LAY) return;
    const g = geomGraficas(), m = LAY.movil, sin = !S.bach;
    if (sin) S.zoom = null;
    const pos = { g1: { x: g.x + g.w - 34, y: g.y1 + 6 }, g2: { x: g.x + g.w - 34, y: g.y2 + 6 } };
    ['g1', 'g2'].forEach(k => {
        const b = $('zoom-' + k); if (!b) return;
        const p = m && S.zoom === k ? pos.g1 : pos[k];
        colocarSobreLienzo(b, { x: p.x, y: p.y, w: 28 }, CV_W, CV_H);
        b.hidden = sin || (m && !!S.zoom && S.zoom !== k);
        b.setAttribute('aria-pressed', String(S.zoom === k));
        b.textContent = S.zoom === k && m ? '✕' : '⤢';
        b.setAttribute('aria-label', i18n.t(S.zoom === k && m ? 'Volver a la escena' : k === 'g1' ? 'Ampliar la gráfica de posición' : 'Ampliar la gráfica de tiempo'));
        b.title = i18n.t(S.zoom === k && m ? 'Volver a la escena (Esc)' : 'Ampliar');
    });
    const c = $('zoom-cerrar');
    if (c) {
        const Z = zonaZoom();
        colocarSobreLienzo(c, { x: Z.x + Z.w - 40, y: Z.y + 8, w: 32 }, CV_W, CV_H);
        c.hidden = m || !S.zoom;
    }
}
function ampliar(k) {
    S.zoom = S.zoom === k ? null : k;
    colocarZoom();
    const nom = especGraficas().tit[k];
    anunciar({ tag: 'zoom-' + S.zoom + '-' + Date.now(), txt: S.zoom ? i18n.t('{g}, ampliada. Esc para volver.', { g: nom }) : i18n.t('Gráfica de nuevo en su sitio.') });
}

// ═════════ BUCLE ═════════
function setup() {
    if (document.fonts) { document.fonts.load('600 16px Fredoka'); document.fonts.load('700 16px Fredoka'); }
    calcularEscena();
    pixelDensity(1);   // se arranca en 1; fitCanvas() la ajusta al tamaño visto
    const cv = createCanvas(CV_W, CV_H);
    cv.parent('canvas-container');
    cv.elt.setAttribute('role', 'img');
    cv.elt.setAttribute('aria-label', i18n.t('Escena de ondas: un vibrador mueve una cuerda con una cinta atada o empuja un muelle. La onda avanza hacia la derecha y los puntos del medio solo vibran. Los cambios importantes se leen en voz alta.'));
    frameRate(60);
    iniciarSelectorTema();
    iniciarEventos(cv.elt);
    fitCanvas();
    actualizarUI();
    // Pestaña oculta: se para el bucle; al volver, el dt está acotado en avanzar() y se reinicia la medida de fps
    document.addEventListener('visibilitychange', () => { if (document.hidden) noLoop(); else { fpsMarca = { t: 0, f: 0 }; loop(); } });
    if (window.ResizeObserver) new ResizeObserver(colocarSello).observe($('escena'));
    window.addEventListener('resize', colocarSello);
    setTimeout(colocarSello, 50);
}
const DT_PASO = 1 / 60;   // un paso del transporte (⏭): un fotograma
function avanzar() {
    // Pausa, paso a paso y cámara lenta (js/escena-comun.js, apartado 10)
    const dt = dtDelFotograma(Math.min((deltaTime || 16.7) / 1000, 1 / 20), DT_PASO);
    if (dt <= 0) return;
    wave.step(dt);
    // ?pausa=1: corre 4 s de simulación (dtDelFotograma no cuenta pausarTras) y se para
    if (TIEMPO.pausarTras > 0 && (TIEMPO.pausarTras -= dt / DT_PASO) <= 0) { TIEMPO.pausarTras = 0; TIEMPO.ui.pausar(true); }
    // la onda continua llega a P y al final de la regla
    const fr = wave.frontX();
    if (fr != null) {
        if (!S.llegoP && fr >= S.xP && S.xP > 0.05) { S.llegoP = true; S.tLlegaP = millis(); }
        if (!S.llegoFin && fr >= L_MEDIO - 1e-6) {
            S.llegoFin = true; S.tFinal = millis();
            if (S.vTocada && wave.t <= 2 + 1e-6) RETOS_ESCENA.hecho('rapida');
        }
    }
    // momento clave: cada pulso que termina de pasar por P
    if (wave.kind === 'pulso') {
        wave.pulseStarts.forEach(te => {
            if (S.celebrados.has(te)) return;
            if (wave.t >= te + S.xP / wave.v + wave.T + 0.02) {
                S.celebrados.add(te); S.tSello = millis();
                if (S.manuales.has(te)) RETOS_ESCENA.hecho('pulso');
            }
        });
    }
}
function comprobarRetos() {
    if (wave.kind === 'continua' && Math.abs(wave.lambda - 0.5) < 0.005) RETOS_ESCENA.hecho('lambda');
    const r = (wave.A / S.baseE.A) ** 2;
    if (Math.abs(wave.f - S.baseE.f) < 1e-9 && r > 3.9 && r < 4.1) RETOS_ESCENA.hecho('energia');
    if (S.movidoQ && S.bach && S.modo === 'longitudinal' && clasifFase().c === 'oposicion') RETOS_ESCENA.hecho('oposicion');
}
function draw() {
    actualizarTema(TEMA_PROPIO);
    vigilarRendimiento();
    // fondo estático: un solo drawImage (con 'copy' sustituye al clear())
    const fondo = capaFondo(), ctx = drawingContext;
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(fondo, 0, 0, CV_W, CV_H);
    ctx.globalCompositeOperation = 'source-over';
    avanzar();
    comprobarRetos();
    dibujarEscena();
    dibujarPanel();
    if (S.bach) dibujarGraficas(); else dibujarEnergia();
}

// ═════════ INTERFAZ ═════════
function actualizarUI() {
    const b = document.body.classList;
    ['transversal', 'longitudinal', 'comparar'].forEach(k => b.toggle('modo-' + k, k === S.modo));
    b.toggle('nivel-bach', S.bach); b.toggle('onda-pulso', wave.kind === 'pulso');
    document.querySelectorAll('[data-modo]').forEach(x => { const on = x.dataset.modo === S.modo; x.classList.toggle('active', on); x.setAttribute('aria-selected', String(on)); });
    document.querySelectorAll('[data-nivel]').forEach(x => { const on = (x.dataset.nivel === 'bach') === S.bach; x.classList.toggle('active', on); x.setAttribute('aria-checked', String(on)); });
    document.querySelectorAll('[data-onda]').forEach(x => { const on = x.dataset.onda === wave.kind; x.classList.toggle('active', on); x.setAttribute('aria-checked', String(on)); });
    $('btn-pulso').disabled = wave.kind !== 'pulso';
    const muelle = S.modo === 'longitudinal';
    $('g-medio-txt').textContent = i18n.t(muelle ? 'depende del muelle, no del foco' : 'depende de la cuerda, no del foco');
    $('lim-v1').textContent = i18n.t(muelle ? 'muelle blando' : 'cuerda floja');
    $('lim-v2').textContent = i18n.t(muelle ? 'muelle duro' : 'muy tensa');
    escribirFrase();
    mostrarValores();
}
function escribirFrase() {
    const pulso = wave.kind === 'pulso', muelle = S.modo === 'longitudinal', comp = S.modo === 'comparar';
    let l1, l2;
    if (pulso) {
        l1 = i18n.t(muelle ? 'Pulsa «Emitir pulso» y sigue el pulso y la espira P.' : comp ? 'Pulsa «Emitir pulso» y sigue la cinta P y la espira P.' : 'Pulsa «Emitir pulso» y sigue el pulso y la cinta P.');
        l2 = i18n.t(muelle ? 'Un pulso es una sola compresión y un solo enrarecimiento que avanzan por el muelle.' : comp ? 'Cresta y valle en la cuerda; compresión y enrarecimiento en el muelle.' : 'Un pulso es una sola cresta y un solo valle que avanzan por la cuerda.');
    } else if (muelle) l1 = i18n.t('Longitudinal: las espiras vibran en la misma dirección en que avanza la onda.');
    else if (comp) l1 = i18n.t('El mismo foco y el mismo medio: arriba la cuerda y abajo el muelle.');
    else l1 = i18n.t('Cambia la amplitud y la frecuencia en el foco, y la velocidad en el medio.');
    if (!pulso) l2 = S.bach ? i18n.t('Mueve Q o usa λ / 4, λ / 2 y λ para comparar cómo vibran P y Q.')
        : i18n.t(muelle ? 'Arrastra la espira P para seguir otra.' : comp ? 'Mira cómo vibran la cinta P y la espira P.' : 'Arrastra la cinta P a otro punto de la cuerda para seguirlo.');
    const corta = pulso ? i18n.t('Pulsa 〰 para emitir un pulso.') : S.bach ? i18n.t('Mueve Q con Δx o con λ / 4, λ / 2 y λ.') : i18n.t('El foco marca A y f; el medio marca v.');
    $('frase').innerHTML = `<span class="solo-ancho"><strong>${l1}</strong><br><em>${l2}</em></span><span class="solo-movil"><strong>${corta}</strong></span>`;
}
function mostrarValores() {
    $('val-a').textContent = fx(wave.A, 2) + ' m';
    $('val-f').textContent = fx(wave.f, 2) + ' Hz';
    $('val-v').textContent = fx(wave.v, 2) + ' m/s';
    $('val-dx').textContent = fx(S.dx, 2) + ' m';
    document.querySelectorAll('#mandos input[type=range]').forEach(pintarRelleno);
}
function reiniciar() {
    wave.reset();
    S.celebrados.clear(); S.manuales.clear(); S.tSello = -1e9; S.llegoP = false; S.llegoFin = false; S.tLlegaP = S.tFinal = -1e9;
    if (wave.kind === 'pulso') wave.emitPulse();
}
function cambiarModo(m) {
    if (m === S.modo) return;
    S.modo = m; S.zoom = null;
    actualizarUI();
    rehacerComposicion();
    colocarSello();
    anunciar({ tag: 'modo-' + m, txt: i18n.t({ transversal: 'Onda transversal: los puntos de la cuerda vibran arriba y abajo mientras la onda avanza hacia la derecha.',
        longitudinal: 'Onda longitudinal: las espiras del muelle vibran adelante y atrás, en la dirección en que avanza la onda, y forman compresiones y enrarecimientos.',
        comparar: 'Comparación: arriba la onda transversal en la cuerda y abajo la longitudinal en el muelle, con el mismo foco y el mismo medio.' }[m]) });
}
function cambiarNivel(bach) {
    if (bach === S.bach) return;
    S.bach = bach; S.zoom = null;
    actualizarUI();
    rehacerComposicion();
    colocarSello();
}
function cambiarOnda(k) {
    if (k === wave.kind) return;
    wave.kind = k;
    reiniciar();
    actualizarUI();
}
function moverP(x) {
    S.xP = Math.max(0, Math.min(L_MEDIO, Math.round(x * 10) / 10));
    $('sl-p').value = S.xP;
    S.llegoP = (wave.frontX() || 0) >= S.xP;
    // los pulsos que ya pasaron por el nuevo P no se celebran
    wave.pulseStarts.forEach(te => { if (wave.t >= te + S.xP / wave.v + wave.T) S.celebrados.add(te); });
}
function coordsLienzo(e) {
    const cv = document.querySelector('#canvas-container canvas'), r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * CV_W, y: (e.clientY - r.top) / r.height * CV_H };
}
function carrilEn(p) {
    return carriles().find(l => {
        const alto = l.tipo === 'cuerda' ? Math.max(30, wave.A * l.PX + 24) : l.R + 26;
        return p.x >= l.X0 - 12 && p.x <= l.X0 + 4 * l.PX + 12 && Math.abs(p.y - l.cy) <= alto && p.y < LAY.esc.h;
    });
}
function iniciarEventos(cv) {
    document.querySelectorAll('[data-modo]').forEach(b => b.addEventListener('click', () => cambiarModo(b.dataset.modo)));
    document.querySelectorAll('[data-nivel]').forEach(b => b.addEventListener('click', () => cambiarNivel(b.dataset.nivel === 'bach')));
    document.querySelectorAll('[data-onda]').forEach(b => b.addEventListener('click', () => cambiarOnda(b.dataset.onda)));
    $('btn-pulso').addEventListener('click', () => { wave.emitPulse(); if (wave.pulseStarts.length) S.manuales.add(wave.pulseStarts[wave.pulseStarts.length - 1]); if (TIEMPO.pausa) TIEMPO.ui.pausar(false); anunciar({ tag: 'pulso-' + wave.pulses, txt: i18n.t('Pulso emitido.') }); });
    // Pausa, paso a paso y cámara lenta (barra espaciadora, «.»): js/escena-comun.js. Con ?pausa=1 corre 4 s y se para.
    iniciarTransporte({ hueco: '#transporte', calentar: 240 });
    $('btn-reiniciar').addEventListener('click', () => { reiniciar(); actualizarUI(); });
    $('check-rotulos').addEventListener('change', (e) => { S.rotulos = e.target.checked; });
    // Foco: A y f solo cambian la onda que sale después; el cambio avanza por el medio
    $('sl-a').addEventListener('input', (e) => {
        const nv = +e.target.value; S.cambio = { tipo: 'A', t0: millis(), dir: Math.sign(nv - wave.A) || S.cambio.dir };
        // la referencia de la energía es la A desde la que empieza a subir
        const sube = nv > wave.A;
        if (sube && !S.subiendoA) S.baseE = { A: wave.A, f: wave.f };
        if (nv !== wave.A) S.subiendoA = sube;
        wave.A = nv; wave.marcarCambio(); mostrarValores();
    });
    $('sl-f').addEventListener('input', (e) => {
        const nv = +e.target.value; S.cambio = { tipo: 'f', t0: millis(), dir: Math.sign(nv - wave.f) || S.cambio.dir };
        wave.f = nv; wave.marcarCambio(); S.baseE = { A: wave.A, f: wave.f }; S.subiendoA = false; S.movidoQ = true; mostrarValores();
    });
    // Medio: cambiar v es cambiar de cuerda (o de muelle): la onda vuelve a empezar
    $('sl-v').addEventListener('input', (e) => {
        wave.v = +e.target.value; S.cambio = { tipo: 'v', t0: millis(), dir: 0 }; S.movidoQ = true; S.vTocada = true;
        reiniciar(); mostrarValores();
    });
    $('sl-dx').addEventListener('input', (e) => { S.dx = +e.target.value; S.movidoQ = true; mostrarValores(); });
    document.querySelectorAll('.dx-btn').forEach(b => b.addEventListener('click', () => {
        S.dx = Math.min(+$('sl-dx').max, +b.dataset.frac * wave.lambda);
        $('sl-dx').value = S.dx; S.cambio.t0 = -1e9; S.movidoQ = true; mostrarValores();
    }));
    // Punto P con el teclado
    const slp = $('sl-p');
    slp.addEventListener('input', () => moverP(+slp.value));
    slp.addEventListener('focus', () => { S.focoP = true; });
    slp.addEventListener('blur', () => { S.focoP = false; });
    // Arrastrar o pulsar la cinta P (y Q en Bachillerato)
    cv.style.touchAction = 'pan-y';
    cv.addEventListener('pointerdown', (e) => {
        const p = coordsLienzo(e), l = carrilEn(p);
        if (!l || (S.zoom && !LAY.movil)) return;   // con una gráfica ampliada sobre la escena no se arrastra
        const xm = (p.x - l.X0) / l.PX;
        const que = S.bach && Math.abs(xm - xQ()) < Math.abs(xm - S.xP) && Math.abs(xm - xQ()) * l.PX < 24 ? 'Q' : 'P';
        S.arrastre = { l, que };
        mover(xm, que);
        cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    });
    const mover = (xm, que) => {
        if (que === 'Q') { S.movidoQ = true; S.dx = Math.max(0, Math.min(+$('sl-dx').max, Math.round((xm - S.xP) * 20) / 20)); $('sl-dx').value = S.dx; mostrarValores(); }
        else moverP(xm);
    };
    cv.addEventListener('pointermove', (e) => {
        const p = coordsLienzo(e);
        if (S.arrastre) { mover((p.x - S.arrastre.l.X0) / S.arrastre.l.PX, S.arrastre.que); return; }
        cv.style.cursor = carrilEn(p) ? 'pointer' : 'default';
    });
    const soltar = () => { S.arrastre = null; };
    cv.addEventListener('pointerup', soltar); cv.addEventListener('pointercancel', soltar);
    // Gráficas ampliables
    ['g1', 'g2'].forEach(k => $('zoom-' + k).addEventListener('click', () => ampliar(k)));
    $('zoom-cerrar').addEventListener('click', () => { if (S.zoom) ampliar(S.zoom); });
    // R reinicia (si no se está escribiendo ni hay un botón o deslizador con el foco)
    document.addEventListener('keydown', (e) => {
        if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target.closest && e.target.closest('input, select, textarea, button, a, summary'))) { reiniciar(); actualizarUI(); }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.zoom && !document.querySelector('.panel-flotante:not([hidden]), .panel-retos:not([hidden])')) ampliar(S.zoom); });
    // Paneles, pantalla completa, tema recordado
    iniciarPopover('btn-ayuda', 'panel-ayuda');
    $('check-pantalla').addEventListener('change', (e) => {
        try {
            if (e.target.checked && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
            else if (!e.target.checked && document.fullscreenElement) document.exitFullscreen();
        } catch (err) { /* nada */ }
    });
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => { fitCanvas(); colocarSello(); }); document.querySelectorAll('.barra-sup, .barra-sus').forEach(n => ro.observe(n)); }
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) $('check-pantalla').checked = false; setTimeout(() => { fitCanvas(); colocarSello(); }, 100); });
    document.querySelectorAll('.theme-opt').forEach(b => b.addEventListener('click', () => { try { localStorage.setItem('sim-ondas-tema', b.dataset.theme); } catch (e) { /* nada */ } }));
    const t = temaActual(), clave = { pizarra: 'dark', dia: 'light', marca: 'marca', contraste: 'contrast' }[t];
    document.querySelectorAll('.theme-opt').forEach(b => b.classList.toggle('active', b.dataset.theme === clave));
    // En los grupos de opciones, las flechas pasan a la opción vecina
    document.querySelectorAll('.carril[role="radiogroup"], .carril[role="tablist"]').forEach(grupo => {
        grupo.addEventListener('keydown', (e) => {
            const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
            if (!paso) return;
            const bs = [...grupo.querySelectorAll('.carril-btn')], i = bs.indexOf(document.activeElement);
            if (i < 0) return;
            e.preventDefault(); const b = bs[(i + paso + bs.length) % bs.length]; b.focus(); b.click();
        });
    });
    // Dirección con ajustes (fichas del alumnado): ver js/parametros.js. Los mismos de la versión anterior.
    const si = (v) => ['1', 'si', 'sí', 'true'].includes(v);
    aplicarParametrosUrl({
        tema:     (v) => { const k = { simulaciencia: 'marca', marca: 'marca', claro: 'light', oscuro: 'dark', contraste: 'contrast' }[v]; const b = k && document.querySelector(`.theme-opt[data-theme="${k}"]`); if (b) b.click(); },
        modo:     (v) => { if (['transversal', 'longitudinal', 'comparar'].includes(v)) cambiarModo(v); },
        onda:     (v) => { if (['continua', 'pulso'].includes(v)) cambiarOnda(v); },
        amplitud: urlParam.range('sl-a'),
        f:        urlParam.range('sl-f'),
        v:        urlParam.range('sl-v'),
        rotulos:  (v) => { S.rotulos = si(v); $('check-rotulos').checked = S.rotulos; },
        bach:     (v) => cambiarNivel(si(v)),
        dx:       urlParam.range('sl-dx'),
        retos:    (v) => { if (si(v)) abrirRetos(); },
        ...TIEMPO.ui.urlParam,   // ritmo (1, 0.5, 0,5, 0.25, normal, mitad…) y pausa
    });
    // Enlace para clase: los mismos parámetros que lee aplicarParametrosUrl
    iniciarEnlaceClase({ ruta: 'ondas', parametros: parametrosClase, nota: notaClase });
    ayudaTeclado('panel-ayuda', [i18n.t('Flechas con el foco en «Posición del punto P»: mover el punto P por la cuerda')]);
    // Lo que llega por la dirección no cuenta como «mando recién tocado»
    S.cambio = { tipo: null, t0: -1e9, dir: 0 }; S.movidoQ = false; S.vTocada = false; S.subiendoA = false;
    S.manuales.clear();
    S.baseE = { A: wave.A, f: wave.f };
}

// ═════════ ENLACE PARA CLASE (js/escena-comun.js, apartado 11) ═════════
function parametrosClase(p) {
    if (S.modo !== 'transversal') p.set('modo', S.modo);
    if (wave.kind !== 'continua') p.set('onda', wave.kind);
    if (S.bach) p.set('bach', '1');
    const num = (n) => String(+n.toFixed(2));
    if (Math.abs(wave.A - 0.2) > 1e-6) p.set('amplitud', num(wave.A));
    if (Math.abs(wave.f - 1) > 1e-6) p.set('f', num(wave.f));
    if (Math.abs(wave.v - 1.5) > 1e-6) p.set('v', num(wave.v));
    if (S.bach && Math.abs(S.dx - 0.75) > 1e-6) p.set('dx', num(S.dx));
    if (!S.rotulos) p.set('rotulos', '0');
}
function notaClase(partes) {
    const m = { transversal: 'la onda en la cuerda', longitudinal: 'la onda en el muelle', comparar: 'la cuerda y el muelle a la vez' }[S.modo];
    partes.push(i18n.t(m) + ' ' + i18n.t('con A = {A} m, f = {f} Hz y v = {v} m/s', { A: i18n.num(wave.A, 2), f: i18n.num(wave.f, 2), v: i18n.num(wave.v, 2) }));
}

// ═════════ SELLO simulaciencia.es ═════════
// En escritorio, en vertical en el margen izquierdo, junto a la escena (Juanra, 29-11-2026:
// «busca un espacio mejor… ¿has barajado ponerlo girado, en vertical?»). En móvil, abajo como siempre.
function colocarSello() {
    const a = document.querySelector('.sc-sello'), esc = $('escena');
    if (!a || !esc) return;
    const panel = a.offsetParent || esc.parentElement;
    const re = esc.getBoundingClientRect(), rp = panel.getBoundingClientRect();
    const libre = re.left - rp.left, alto = a.offsetHeight || 22, largo = a.offsetWidth || 130;
    if (!esMovil() && libre >= alto + 16) {
        a.classList.add('sc-vertical');
        const cx = libre - 10 - alto / 2;
        const cy = re.top - rp.top + (LAY ? (LAY.esc.h / CV_H) * re.height / 2 : re.height / 4);
        Object.assign(a.style, { left: (cx - largo / 2) + 'px', top: (cy - alto / 2) + 'px', right: 'auto', bottom: 'auto', transform: 'rotate(-90deg)' });
    } else {
        a.classList.remove('sc-vertical');
        ['left', 'top', 'right', 'bottom', 'transform'].forEach(k => { a.style[k] = ''; });
    }
}

// ── Móvil girado (escena-comun v1.6) ─────────────────────────────
// Lo principal, entero y grande; lo demás, en pestañas (rectángulos en unidades del lienzo de escritorio)
window.LETRA_APAISADO = true;
window.VISTAS_APAISADO = [   // la cuerda ocupa todo el ancho: los mandos y la explicación, aparte y legibles
    { nombre: 'Onda', x: 0, y: 0, w: 1330, h: 378, letra: false },
    { nombre: 'De cerca', x: 0, y: 0, w: 740, h: 378 },
    { nombre: 'Mandos', x: 0, y: 380, w: 441, h: 300 },
    { nombre: 'Explicación', x: 441, y: 380, w: 889, h: 300 },
];
