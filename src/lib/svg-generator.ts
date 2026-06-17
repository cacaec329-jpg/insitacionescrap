/**
 * Genera SVG compatible con Cricut para cajas.
 * Las líneas continuas negras son para corte (cut).
 * Las líneas punteadas rojas son para doblez (score).
 */

export function generateRectangularBoxSVG(
  largo: number,
  ancho: number,
  alto: number,
  pestanas: number
): string {
  // Ajustar escala para visualización y corte (1mm = 3.7795 px)
  const scale = 3.7795;
  const L = largo * scale;
  const W = ancho * scale;
  const H = alto * scale;
  const T = pestanas * scale;
  const pad = 30;

  // Dimensiones del lienzo SVG
  const svgWidth = L + 2 * W + 2 * pad;
  const svgHeight = T + 2 * W + 2 * H + T + 2 * pad;

  // Coordenadas clave
  const xLeftFlap = pad;
  const xCenter = pad + W;
  const xRight = pad + W + L;
  const xRightFlap = pad + W + L + W;

  const yT1 = pad;
  const yLid = pad + T;
  const yBack = pad + T + W;
  const yBottom = pad + T + W + H;
  const yFront = pad + T + 2 * W + H;
  const yT2 = pad + T + 2 * W + 2 * H;
  const yEnd = pad + T + 2 * W + 2 * H + T;

  // Crear trazado de corte (exterior completo)
  // Dibujamos el contorno exterior de la caja desplegada
  const cutPath = `
    M ${xCenter},${yLid}
    L ${xCenter + L * 0.15},${yT1}
    L ${xRight - L * 0.15},${yT1}
    L ${xRight},${yLid}
    L ${xRight},${yBack}
    L ${xRightFlap},${yBack + H * 0.1}
    L ${xRightFlap},${yBottom - H * 0.1}
    L ${xRight},${yBottom}
    L ${xRight},${yFront}
    L ${xRight},${yT2}
    L ${xRight - L * 0.15},${yEnd}
    L ${xCenter + L * 0.15},${yEnd}
    L ${xCenter},${yT2}
    L ${xCenter},${yFront}
    L ${xCenter},${yBottom}
    L ${xLeftFlap},${yBottom - H * 0.1}
    L ${xLeftFlap},${yBack + H * 0.1}
    L ${xCenter},${yBack}
    Z
  `.trim().replace(/\s+/g, " ");

  // Crear líneas de doblez (score lines)
  const scoreLines = [
    // Dobleces horizontales
    { x1: xCenter, y1: yLid, x2: xRight, y2: yLid },
    { x1: xCenter, y1: yBack, x2: xRight, y2: yBack },
    { x1: xCenter, y1: yBottom, x2: xRight, y2: yBottom },
    { x1: xCenter, y1: yFront, x2: xRight, y2: yFront },
    { x1: xCenter, y1: yT2, x2: xRight, y2: yT2 },
    // Dobleces verticales (lados de las tapas laterales)
    { x1: xCenter, y1: yBack, x2: xCenter, y2: yBottom },
    { x1: xRight, y1: yBack, x2: xRight, y2: yBottom },
  ];

  const scorePaths = scoreLines
    .map((l) => `<line x1="${l.x1.toFixed(1)}" y1="${l.y1.toFixed(1)}" x2="${l.x2.toFixed(1)}" y2="${l.y2.toFixed(1)}" stroke="#ef4444" stroke-width="1.5" stroke-dasharray="4,4" />`)
    .join("\n    ");

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgWidth.toFixed(1)} ${svgHeight.toFixed(1)}" width="100%" height="100%">
  <g id="capa-corte">
    <!-- Línea de Corte Exterior -->
    <path d="${cutPath}" fill="none" stroke="#1e293b" stroke-width="2" />
  </g>
  <g id="capa-doblez">
    <!-- Líneas de Doblez / Score para Cricut -->
    ${scorePaths}
  </g>
</svg>
  `.trim();
}

export function generateGiftBoxSVG(
  largo: number,
  ancho: number,
  alto: number,
  pestanas: number
): string {
  const scale = 3.7795;
  const L = largo * scale;
  const W = ancho * scale;
  const H = alto * scale;
  const T = pestanas * scale;
  const pad = 30;

  // Una caja de regalo clásica con 4 caras laterales y solapas superiores/inferiores autoarmables.
  // Caras: Pestaña (T) + Cara1 (L) + Cara2 (W) + Cara3 (L) + Cara4 (W)
  const totalX = T + L + W + L + W;
  const hTop = W * 0.6; // Solapas superiores
  const hBot = W * 0.5; // Solapas inferiores
  const totalY = hTop + H + hBot;

  const svgWidth = totalX + 2 * pad;
  const svgHeight = totalY + 2 * pad;

  // Puntos X
  const x0 = pad;
  const x1 = pad + T;
  const x2 = pad + T + L;
  const x3 = pad + T + L + W;
  const x4 = pad + T + L + W + L;
  const x5 = pad + T + L + W + L + W;

  // Puntos Y
  const y0 = pad;
  const y1 = pad + hTop;
  const y2 = pad + hTop + H;
  const y3 = pad + hTop + H + hBot;

  // Contorno exterior
  const cutPath = `
    M ${x1},${y1}
    L ${x1 + L*0.1},${y0} L ${x2 - L*0.1},${y0} L ${x2},${y1}
    L ${x2 + W*0.1},${y0} L ${x3 - W*0.1},${y0} L ${x3},${y1}
    L ${x3 + L*0.1},${y0} L ${x4 - L*0.1},${y0} L ${x4},${y1}
    L ${x4 + W*0.1},${y0} L ${x5 - W*0.1},${y0} L ${x5},${y1}
    L ${x5},${y2}
    L ${x5 - W*0.15},${y3} L ${x4 + W*0.15},${y3} L ${x4},${y2}
    L ${x4 - L*0.15},${y3} L ${x3 + L*0.15},${y3} L ${x3},${y2}
    L ${x3 - W*0.15},${y3} L ${x2 + W*0.15},${y3} L ${x2},${y2}
    L ${x2 - L*0.15},${y3} L ${x1 + L*0.15},${y3} L ${x1},${y2}
    L ${x0},${y2 - H*0.1}
    L ${x0},${y1 + H*0.1}
    Z
  `.trim().replace(/\s+/g, " ");

  // Líneas de doblez
  const scoreLines = [
    // Dobleces verticales entre caras
    { x1: x1, y1: y1, x2: x1, y2: y2 },
    { x1: x2, y1: y1, x2: x2, y2: y2 },
    { x1: x3, y1: y1, x2: x3, y2: y2 },
    { x1: x4, y1: y1, x2: x4, y2: y2 },
    // Dobleces horizontales de solapas
    { x1: x1, y1: y1, x2: x5, y2: y1 },
    { x1: x1, y1: y2, x2: x5, y2: y2 },
  ];

  const scorePaths = scoreLines
    .map((l) => `<line x1="${l.x1.toFixed(1)}" y1="${l.y1.toFixed(1)}" x2="${l.x2.toFixed(1)}" y2="${l.y2.toFixed(1)}" stroke="#ef4444" stroke-width="1.5" stroke-dasharray="4,4" />`)
    .join("\n    ");

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgWidth.toFixed(1)} ${svgHeight.toFixed(1)}" width="100%" height="100%">
  <g id="capa-corte">
    <!-- Línea de Corte Exterior -->
    <path d="${cutPath}" fill="none" stroke="#1e293b" stroke-width="2" />
  </g>
  <g id="capa-doblez">
    <!-- Líneas de Doblez / Score para Cricut -->
    ${scorePaths}
  </g>
</svg>
  `.trim();
}
