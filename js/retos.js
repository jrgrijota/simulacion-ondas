// RETOS de la escena de Ondas. Lo común está en js/retos-comun.js (crearRetos).
// Aquí solo van los retos; las condiciones que los cumplen están en js/escena.js (comprobarRetos).
// Sin álbum: los cinco retos bastan (lo aprobó Juanra con la propuesta).
const RETOS_ESCENA = crearRetos({
    clave: 'simulaciencia-ondas-retos',
    retos: [
        { id: 'lambda', txt: 'Consigue una onda de λ = 0,50 m.' },
        { id: 'energia', txt: 'Cuadruplica la energía sin tocar la frecuencia.', pista: 'Empieza con una amplitud pequeña.' },
        { id: 'rapida', txt: 'Haz que la onda llegue al final de la regla en menos de 2 s.' },
        { id: 'pulso', txt: 'Envía un pulso y deja que pase por P.' },
        { id: 'oposicion', txt: '(Bachillerato) Pon P y Q en oposición de fase en el muelle.' },
    ],
});
