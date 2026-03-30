const { pool } = require('../config/database');

const list = async (req, res) => {
  try {
    const { search = '', page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const like = `%${search}%`;
    const [rows] = await pool.query(
      `SELECT id, numero_documento, tipo_documento, nombres, apellidos, 
              fecha_nacimiento, sexo, telefono, email, eps, activo, creado_en
       FROM pacientes
       WHERE activo = 1 AND (nombres LIKE ? OR apellidos LIKE ? OR numero_documento LIKE ?)
       ORDER BY apellidos, nombres
       LIMIT ? OFFSET ?`,
      [like, like, like, parseInt(limit), offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM pacientes WHERE activo = 1 AND (nombres LIKE ? OR apellidos LIKE ? OR numero_documento LIKE ?)`,
      [like, like, like]
    );
    res.json({ data: rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    res.status(500).json({ error: 'Error obteniendo pacientes' });
  }
};

const getById = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM pacientes WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Paciente no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Error' });
  }
};

const create = async (req, res) => {
  try {
    const { numero_documento, tipo_documento, nombres, apellidos, fecha_nacimiento, sexo, telefono, email, direccion, eps } = req.body;
    if (!numero_documento || !nombres || !apellidos)
      return res.status(400).json({ error: 'Documento, nombres y apellidos son requeridos' });

    const [exists] = await pool.query('SELECT id FROM pacientes WHERE numero_documento = ?', [numero_documento]);
    if (exists.length) return res.status(409).json({ error: 'Ya existe un paciente con ese documento' });

    const [result] = await pool.query(
      `INSERT INTO pacientes (numero_documento, tipo_documento, nombres, apellidos, fecha_nacimiento, sexo, telefono, email, direccion, eps)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [numero_documento, tipo_documento || 'CC', nombres.trim(), apellidos.trim(), fecha_nacimiento || null, sexo || null, telefono || null, email || null, direccion || null, eps || null]
    );
    const [newPaciente] = await pool.query('SELECT * FROM pacientes WHERE id = ?', [result.insertId]);
    res.status(201).json(newPaciente[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error creando paciente' });
  }
};

const update = async (req, res) => {
  try {
    const { nombres, apellidos, fecha_nacimiento, sexo, telefono, email, direccion, eps } = req.body;
    await pool.query(
      `UPDATE pacientes SET nombres=?, apellidos=?, fecha_nacimiento=?, sexo=?, telefono=?, email=?, direccion=?, eps=?, actualizado_en=NOW()
       WHERE id = ?`,
      [nombres, apellidos, fecha_nacimiento || null, sexo || null, telefono || null, email || null, direccion || null, eps || null, req.params.id]
    );
    res.json({ message: 'Paciente actualizado' });
  } catch (err) {
    res.status(500).json({ error: 'Error actualizando' });
  }
};

const remove = async (req, res) => {
  try {
    await pool.query('UPDATE pacientes SET activo = 0 WHERE id = ?', [req.params.id]);
    res.json({ message: 'Paciente eliminado' });
  } catch (err) {
    res.status(500).json({ error: 'Error eliminando' });
  }
};

const getHistory = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.id, a.fecha_atencion, a.presion_sistolica, a.presion_diastolica,
              cp.nombre as categoria, cp.color_alerta,
              e.cantidad_dosis, m.nombre as medicamento, m.tipo_numero,
              CONCAT(u.nombre,' ',u.apellido) as atendido_por
       FROM atenciones a
       LEFT JOIN categorias_presion cp ON a.categoria_id = cp.id
       LEFT JOIN entregas e ON e.atencion_id = a.id
       LEFT JOIN medicamentos m ON e.medicamento_id = m.id
       LEFT JOIN usuarios u ON a.usuario_id = u.id
       WHERE a.paciente_id = ?
       ORDER BY a.fecha_atencion DESC
       LIMIT 50`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Error obteniendo historial' });
  }
};

module.exports = { list, getById, create, update, remove, getHistory };
