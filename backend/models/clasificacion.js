/**
 * MEDISYS - Logica de Clasificacion de Presion Arterial
 * Basado en las tablas del reto medico
 */

/**
 * Clasifica la presion arterial y retorna categoria + medicamento
 * @param {number} sistolica - Presion sistolica
 * @param {number} diastolica - Presion diastolica
 * @returns {{ categoria: string, tipoMedicamento: number|null, dosis: number, colorAlerta: string }}
 */
const clasificarPresion = (sistolica, diastolica) => {
  const s = parseFloat(sistolica);
  const d = parseFloat(diastolica);

  // Hipotension: s < 69 AND d < 48
  if (s < 69 && d < 48) {
    return { categoria: 'Hipotension', tipoMedicamento: 2, dosis: 6, colorAlerta: '#3B82F6' };
  }

  // HTASS (especial): s >= 162 AND d < 86
  if (s >= 162 && d < 86) {
    return { categoria: 'HTA Sistolica', tipoMedicamento: 1, dosis: 17, colorAlerta: '#DC2626' };
  }

  // HTA G3: s >= 246 AND d >= 169
  if (s >= 246 && d >= 169) {
    return { categoria: 'HTA G3', tipoMedicamento: 1, dosis: 35, colorAlerta: '#991B1B' };
  }

  // HTA G2: s in [198-246) AND d in [142-169)
  if (s >= 198 && s < 246 && d >= 142 && d < 169) {
    return { categoria: 'HTA G2', tipoMedicamento: 1, dosis: 18, colorAlerta: '#EF4444' };
  }

  // HTA G1: s in [177-198) AND d in [124-142)
  if (s >= 177 && s < 198 && d >= 124 && d < 142) {
    return { categoria: 'HTA G1', tipoMedicamento: 1, dosis: 10, colorAlerta: '#F97316' };
  }

  // Pre HTA: s in [143-177) AND d in [92-124)
  if (s >= 143 && s < 177 && d >= 92 && d < 124) {
    return { categoria: 'Pre HTA', tipoMedicamento: 1, dosis: 6, colorAlerta: '#F59E0B' };
  }

  // Comun: s in [98-143) AND d in [66-92)
  if (s >= 98 && s < 143 && d >= 66 && d < 92) {
    return { categoria: 'Comun', tipoMedicamento: null, dosis: 0, colorAlerta: '#10B981' };
  }

  // Optima: s in [69-98) AND d in [48-66)
  if (s >= 69 && s < 98 && d >= 48 && d < 66) {
    return { categoria: 'Optima', tipoMedicamento: null, dosis: 0, colorAlerta: '#10B981' };
  }

  // No clasificado
  return { categoria: 'No Clasificado', tipoMedicamento: null, dosis: 0, colorAlerta: '#6B7280' };
};

/**
 * Procesa multiples pacientes y calcula estadisticas
 * @param {Array} pacientes - Lista de { sistolica, diastolica }
 * @param {number} stockMed1 - Stock inicial medicamento 1
 * @param {number} stockMed2 - Stock inicial medicamento 2
 */
const procesarLote = (pacientes, stockMed1, stockMed2) => {
  let stock1 = parseInt(stockMed1);
  let stock2 = parseInt(stockMed2);
  const resultados = [];
  let totalAtendidos = 0;
  let conMed1 = 0;
  let conMed2 = 0;
  let stockAgotado = false;

  for (const p of pacientes) {
    if (stockAgotado) break;

    const clasificacion = clasificarPresion(p.sistolica, p.diastolica);
    let entregado = false;
    let motivoNoEntrega = null;

    if (clasificacion.tipoMedicamento === 1) {
      if (stock1 >= clasificacion.dosis) {
        stock1 -= clasificacion.dosis;
        entregado = true;
        conMed1++;
      } else {
        motivoNoEntrega = 'Stock insuficiente de medicamento 1';
        stockAgotado = true;
      }
    } else if (clasificacion.tipoMedicamento === 2) {
      if (stock2 >= clasificacion.dosis) {
        stock2 -= clasificacion.dosis;
        entregado = true;
        conMed2++;
      } else {
        motivoNoEntrega = 'Stock insuficiente de medicamento 2';
        stockAgotado = true;
      }
    }

    if (!stockAgotado || clasificacion.tipoMedicamento === null) {
      totalAtendidos++;
      resultados.push({
        ...p,
        ...clasificacion,
        entregado,
        motivoNoEntrega,
        stockMed1Restante: stock1,
        stockMed2Restante: stock2,
      });
    }
  }

  const pctMed1 = totalAtendidos > 0 ? ((conMed1 / totalAtendidos) * 100).toFixed(2) : '0.00';
  const pctMed2 = totalAtendidos > 0 ? ((conMed2 / totalAtendidos) * 100).toFixed(2) : '0.00';

  return {
    totalAtendidos,
    conMed1,
    conMed2,
    pctMed1: `${pctMed1}%`,
    pctMed2: `${pctMed2}%`,
    stockFinalMed1: stock1,
    stockFinalMed2: stock2,
    resultados,
  };
};

module.exports = { clasificarPresion, procesarLote };
