const { pool } = require('../config/database');

const getDashboard = async (req, res) => {
  try {
    const { periodo = '30' } = req.query;

    const [[stats]] = await pool.query(`
      SELECT
        COUNT(DISTINCT a.id) AS total_atenciones,
        COUNT(DISTINCT CASE WHEN e.medicamento_id = 1 THEN a.id END) AS atenciones_med1,
        COUNT(DISTINCT CASE WHEN e.medicamento_id = 2 THEN a.id END) AS atenciones_med2,
        SUM(CASE WHEN e.medicamento_id = 1 THEN e.cantidad_dosis ELSE 0 END) AS dosis_med1,
        SUM(CASE WHEN e.medicamento_id = 2 THEN e.cantidad_dosis ELSE 0 END) AS dosis_med2,
        COUNT(DISTINCT a.paciente_id) AS pacientes_unicos
      FROM atenciones a
      LEFT JOIN entregas e ON e.atencion_id = a.id
      WHERE a.fecha_atencion >= DATE_SUB(NOW(), INTERVAL ? DAY)
    `, [parseInt(periodo)]);

    // Distribucion por categoria
    const [porCategoria] = await pool.query(`
      SELECT cp.nombre as categoria, cp.color_alerta, COUNT(a.id) as total
      FROM atenciones a
      LEFT JOIN categorias_presion cp ON a.categoria_id = cp.id
      WHERE a.fecha_atencion >= DATE_SUB(NOW(), INTERVAL ? DAY)
      GROUP BY a.categoria_id, cp.nombre, cp.color_alerta
      ORDER BY total DESC
    `, [parseInt(periodo)]);

    // Atenciones por dia (ultimos 14 dias)
    const [porDia] = await pool.query(`
      SELECT DATE(a.fecha_atencion) as fecha, COUNT(*) as total
      FROM atenciones a
      WHERE a.fecha_atencion >= DATE_SUB(NOW(), INTERVAL 14 DAY)
      GROUP BY DATE(a.fecha_atencion)
      ORDER BY fecha
    `);

    // Stock actual
    const [inventario] = await pool.query(`
      SELECT m.nombre, m.tipo_numero, i.stock_actual, i.stock_minimo
      FROM inventario i
      JOIN medicamentos m ON i.medicamento_id = m.id
    `);

    // Calcular porcentajes
    const total = stats.total_atenciones || 0;
    const pctMed1 = total > 0 ? ((stats.atenciones_med1 / total) * 100).toFixed(2) : '0.00';
    const pctMed2 = total > 0 ? ((stats.atenciones_med2 / total) * 100).toFixed(2) : '0.00';

    res.json({
      stats: {
        ...stats,
        pctMed1: parseFloat(pctMed1),
        pctMed2: parseFloat(pctMed2),
      },
      porCategoria,
      porDia,
      inventario,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Error generando dashboard' });
  }
};

const getInventario = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT m.id, m.tipo_numero, m.nombre, m.descripcion, m.concentracion, m.presentacion,
             i.stock_actual, i.stock_minimo, i.stock_maximo, i.ultimo_reabastecimiento
      FROM medicamentos m
      JOIN inventario i ON i.medicamento_id = m.id
      WHERE m.activo = 1
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Error obteniendo inventario' });
  }
};

const updateStock = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { medicamento_id, cantidad, tipo, motivo } = req.body;

    const [[inv]] = await conn.query('SELECT stock_actual FROM inventario WHERE medicamento_id = ? FOR UPDATE', [medicamento_id]);
    if (!inv) return res.status(404).json({ error: 'Medicamento no encontrado' });

    const stockAnterior = inv.stock_actual;
    let stockNuevo;
    if (tipo === 'entrada') stockNuevo = stockAnterior + parseInt(cantidad);
    else if (tipo === 'ajuste') stockNuevo = parseInt(cantidad);
    else stockNuevo = stockAnterior - parseInt(cantidad);

    if (stockNuevo < 0) return res.status(400).json({ error: 'Stock no puede ser negativo' });

    await conn.query('UPDATE inventario SET stock_actual = ?, ultimo_reabastecimiento = NOW(), actualizado_en = NOW() WHERE medicamento_id = ?', [stockNuevo, medicamento_id]);
    await conn.query(
      'INSERT INTO movimientos_inventario (medicamento_id, tipo, cantidad, stock_anterior, stock_nuevo, motivo, usuario_id) VALUES (?,?,?,?,?,?,?)',
      [medicamento_id, tipo, cantidad, stockAnterior, stockNuevo, motivo || 'Ajuste manual', req.user.id]
    );

    await conn.commit();
    res.json({ message: 'Stock actualizado', stockNuevo });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: 'Error actualizando stock' });
  } finally {
    conn.release();
  }
};

const getMovimientos = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT mi.*, m.nombre as medicamento, CONCAT(u.nombre,' ',u.apellido) as usuario
      FROM movimientos_inventario mi
      JOIN medicamentos m ON mi.medicamento_id = m.id
      LEFT JOIN usuarios u ON mi.usuario_id = u.id
      ORDER BY mi.creado_en DESC LIMIT 100
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Error' });
  }
};

module.exports = { getDashboard, getInventario, updateStock, getMovimientos };
