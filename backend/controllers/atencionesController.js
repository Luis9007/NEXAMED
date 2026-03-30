const { pool } = require('../config/database');
const { clasificarPresion } = require('../models/clasificacion');

const registrar = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { paciente_id, presion_sistolica, presion_diastolica, observaciones } = req.body;

    if (!paciente_id || presion_sistolica == null || presion_diastolica == null) {
      return res.status(400).json({ error: 'Paciente y presiones requeridas' });
    }

    // Verificar paciente
    const [paciente] = await conn.query('SELECT id FROM pacientes WHERE id = ? AND activo = 1', [paciente_id]);
    if (!paciente.length) return res.status(404).json({ error: 'Paciente no encontrado' });

    // Clasificar
    const clasif = clasificarPresion(presion_sistolica, presion_diastolica);

    // Obtener categoria_id
    let categoria_id = null;
    if (clasif.categoria !== 'No Clasificado') {
      const [cat] = await conn.query('SELECT id FROM categorias_presion WHERE nombre = ?', [clasif.categoria]);
      if (cat.length) categoria_id = cat[0].id;
    }

    // Registrar atencion
    const [atencion] = await conn.query(
      `INSERT INTO atenciones (paciente_id, usuario_id, presion_sistolica, presion_diastolica, categoria_id, observaciones)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [paciente_id, req.user.id, presion_sistolica, presion_diastolica, categoria_id, observaciones || null]
    );
    const atencionId = atencion.insertId;

    let entregaRealizada = false;
    let stockInsuficiente = false;

    if (clasif.tipoMedicamento && clasif.dosis > 0) {
      // Obtener medicamento y stock
      const [med] = await conn.query(
        `SELECT m.id, i.stock_actual FROM medicamentos m 
         JOIN inventario i ON i.medicamento_id = m.id 
         WHERE m.tipo_numero = ? FOR UPDATE`,
        [clasif.tipoMedicamento]
      );

      if (!med.length) {
        await conn.rollback();
        return res.status(400).json({ error: 'Medicamento no configurado' });
      }

      if (med[0].stock_actual < clasif.dosis) {
        stockInsuficiente = true;
        await conn.query('UPDATE atenciones SET estado = "pendiente", observaciones = CONCAT(IFNULL(observaciones,""), " | Stock insuficiente") WHERE id = ?', [atencionId]);
      } else {
        // Descontar stock
        const stockAnterior = med[0].stock_actual;
        const stockNuevo = stockAnterior - clasif.dosis;

        await conn.query('UPDATE inventario SET stock_actual = ?, actualizado_en = NOW() WHERE medicamento_id = ?', [stockNuevo, med[0].id]);

        await conn.query(
          `INSERT INTO movimientos_inventario (medicamento_id, tipo, cantidad, stock_anterior, stock_nuevo, motivo, usuario_id)
           VALUES (?, 'salida', ?, ?, ?, ?, ?)`,
          [med[0].id, clasif.dosis, stockAnterior, stockNuevo, `Entrega atencion #${atencionId}`, req.user.id]
        );

        await conn.query(
          'INSERT INTO entregas (atencion_id, medicamento_id, cantidad_dosis, entregado) VALUES (?, ?, ?, 1)',
          [atencionId, med[0].id, clasif.dosis]
        );
        entregaRealizada = true;
      }
    }

    await conn.commit();

    res.status(201).json({
      atencionId,
      clasificacion: clasif,
      entregaRealizada,
      stockInsuficiente,
      message: stockInsuficiente
        ? 'Atencion registrada pero sin stock suficiente'
        : entregaRealizada
        ? `Medicamento ${clasif.tipoMedicamento} entregado (${clasif.dosis} dosis)`
        : 'Atencion registrada, no requiere medicamento',
    });
  } catch (err) {
    await conn.rollback();
    console.error('Error registrando atencion:', err);
    res.status(500).json({ error: 'Error registrando atencion' });
  } finally {
    conn.release();
  }
};

const list = async (req, res) => {
  try {
    const { page = 1, limit = 20, categoria, fecha_desde, fecha_hasta } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let where = '1=1';
    const params = [];

    if (categoria) { where += ' AND cp.nombre = ?'; params.push(categoria); }
    if (fecha_desde) { where += ' AND a.fecha_atencion >= ?'; params.push(fecha_desde); }
    if (fecha_hasta) { where += ' AND a.fecha_atencion <= ?'; params.push(fecha_hasta + ' 23:59:59'); }

    const [rows] = await pool.query(
      `SELECT a.id, a.fecha_atencion, a.presion_sistolica, a.presion_diastolica, a.estado,
              CONCAT(p.nombres,' ',p.apellidos) as paciente, p.numero_documento,
              cp.nombre as categoria, cp.color_alerta,
              e.cantidad_dosis, m.nombre as medicamento, m.tipo_numero,
              CONCAT(u.nombre,' ',u.apellido) as usuario
       FROM atenciones a
       JOIN pacientes p ON a.paciente_id = p.id
       LEFT JOIN categorias_presion cp ON a.categoria_id = cp.id
       LEFT JOIN entregas e ON e.atencion_id = a.id
       LEFT JOIN medicamentos m ON e.medicamento_id = m.id
       LEFT JOIN usuarios u ON a.usuario_id = u.id
       WHERE ${where}
       ORDER BY a.fecha_atencion DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM atenciones a
       LEFT JOIN categorias_presion cp ON a.categoria_id = cp.id
       WHERE ${where}`,
      params
    );

    res.json({ data: rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error obteniendo atenciones' });
  }
};

const clasificarPreview = (req, res) => {
  const { sistolica, diastolica } = req.body;
  if (!sistolica || !diastolica)
    return res.status(400).json({ error: 'Valores requeridos' });
  const result = clasificarPresion(sistolica, diastolica);
  res.json(result);
};

module.exports = { registrar, list, clasificarPreview };
