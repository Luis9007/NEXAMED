-- ============================================================
-- NEXAMED - Sistema de Entrega de Medicamentos
-- Base de Datos MySQL - Schema Completo
-- ============================================================

CREATE DATABASE IF NOT EXISTS nexamed CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE nexamed;

-- ============================================================
-- TABLA: roles
-- ============================================================
CREATE TABLE roles (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nombre VARCHAR(50) NOT NULL UNIQUE,
  descripcion TEXT,
  permisos JSON,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO roles (nombre, descripcion, permisos) VALUES
('administrador', 'Acceso total al sistema', '["all"]'),
('enfermero', 'Atencion de pacientes y entregas', '["pacientes","entregas","inventario_read"]'),
('operador', 'Registro basico de pacientes', '["pacientes_read","entregas_read"]');

-- ============================================================
-- TABLA: usuarios
-- ============================================================
CREATE TABLE usuarios (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nombre VARCHAR(100) NOT NULL,
  apellido VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  rol_id INT NOT NULL DEFAULT 3,
  activo BOOLEAN DEFAULT TRUE,
  ultimo_acceso TIMESTAMP NULL,
  token_reset VARCHAR(255) NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (rol_id) REFERENCES roles(id)
);

-- Usuario admin por defecto (password: Admin123!)
INSERT INTO usuarios (nombre, apellido, email, password_hash, rol_id) VALUES
('Administrador', 'Sistema', 'admin@nexamed.co', '$2b$10$6Fa5VpW0C7A2rmsmVswv8.BbuI.WtD4SFuHTHr51naeBJFaPbv5KK', 1);

-- ============================================================
-- TABLA: categorias_presion
-- ============================================================
CREATE TABLE categorias_presion (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nombre VARCHAR(50) NOT NULL UNIQUE,
  descripcion TEXT,
  sistolica_min DECIMAL(5,1),
  sistolica_max DECIMAL(5,1),
  diastolica_min DECIMAL(5,1),
  diastolica_max DECIMAL(5,1),
  condicion_especial VARCHAR(100) NULL COMMENT 'Para casos como HTASS',
  tipo_medicamento TINYINT NULL COMMENT '1, 2 o NULL',
  dosis INT DEFAULT 0,
  color_alerta VARCHAR(7) DEFAULT '#6B7280',
  orden_prioridad INT DEFAULT 99,
  activo BOOLEAN DEFAULT TRUE
);

INSERT INTO categorias_presion (nombre, descripcion, sistolica_min, sistolica_max, diastolica_min, diastolica_max, condicion_especial, tipo_medicamento, dosis, color_alerta, orden_prioridad) VALUES
('Hipotension',     'Presion arterial muy baja',                NULL,  69,   NULL,  48,   NULL,          2, 6,  '#3B82F6', 1),
('Optima',          'Presion arterial optima',                  69,    98,   48,    66,   NULL,          NULL, 0, '#10B981', 2),
('Comun',           'Presion arterial normal alta',             98,    143,  66,    92,   NULL,          NULL, 0, '#10B981', 3),
('Pre HTA',         'Prehipertension',                          143,   177,  92,    124,  NULL,          1, 6,  '#F59E0B', 4),
('HTA G1',          'Hipertension grado 1',                     177,   198,  124,   142,  NULL,          1, 10, '#F97316', 5),
('HTA G2',          'Hipertension grado 2',                     198,   246,  142,   169,  NULL,          1, 18, '#EF4444', 6),
('HTA G3',          'Hipertension grado 3 - Critica',           246,   NULL, 169,   NULL, NULL,          1, 35, '#991B1B', 7),
('HTA Sistolica',   'Hipertension arterial sistolica aislada',  162,   NULL, NULL,  86,   'HTASS',       1, 17, '#DC2626', 8);

-- ============================================================
-- TABLA: medicamentos
-- ============================================================
CREATE TABLE medicamentos (
  id INT PRIMARY KEY AUTO_INCREMENT,
  tipo_numero TINYINT NOT NULL UNIQUE COMMENT '1 o 2',
  nombre VARCHAR(150) NOT NULL,
  nombre_generico VARCHAR(150),
  descripcion TEXT,
  presentacion VARCHAR(100),
  laboratorio VARCHAR(100),
  concentracion VARCHAR(50),
  unidad_medida VARCHAR(30) DEFAULT 'dosis',
  activo BOOLEAN DEFAULT TRUE,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO medicamentos (tipo_numero, nombre, nombre_generico, descripcion, presentacion, concentracion) VALUES
(1, 'Antihipertensivo A', 'Losartan 50mg', 'Medicamento para tratamiento de hipertension arterial', 'Tabletas x 30', '50mg'),
(2, 'Antihipotenso B',   'Fludrocortisona 0.1mg', 'Medicamento para tratamiento de hipotension', 'Tabletas x 20', '0.1mg');

-- ============================================================
-- TABLA: inventario
-- ============================================================
CREATE TABLE inventario (
  id INT PRIMARY KEY AUTO_INCREMENT,
  medicamento_id INT NOT NULL,
  stock_actual INT NOT NULL DEFAULT 0,
  stock_minimo INT DEFAULT 50,
  stock_maximo INT DEFAULT 10000,
  ultimo_reabastecimiento TIMESTAMP NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (medicamento_id) REFERENCES medicamentos(id),
  INDEX idx_medicamento (medicamento_id)
);

INSERT INTO inventario (medicamento_id, stock_actual, stock_minimo) VALUES (1, 500, 50), (2, 300, 50);

-- ============================================================
-- TABLA: movimientos_inventario
-- ============================================================
CREATE TABLE movimientos_inventario (
  id INT PRIMARY KEY AUTO_INCREMENT,
  medicamento_id INT NOT NULL,
  tipo ENUM('entrada','salida','ajuste') NOT NULL,
  cantidad INT NOT NULL,
  stock_anterior INT NOT NULL,
  stock_nuevo INT NOT NULL,
  motivo VARCHAR(200),
  usuario_id INT,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (medicamento_id) REFERENCES medicamentos(id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  INDEX idx_medicamento_fecha (medicamento_id, creado_en)
);

-- ============================================================
-- TABLA: pacientes
-- ============================================================
CREATE TABLE pacientes (
  id INT PRIMARY KEY AUTO_INCREMENT,
  numero_documento VARCHAR(20) NOT NULL UNIQUE,
  tipo_documento ENUM('CC','TI','CE','PA','RC') DEFAULT 'CC',
  nombres VARCHAR(100) NOT NULL,
  apellidos VARCHAR(100) NOT NULL,
  fecha_nacimiento DATE,
  sexo ENUM('M','F','O') NULL,
  telefono VARCHAR(20),
  email VARCHAR(150),
  direccion TEXT,
  eps VARCHAR(100),
  activo BOOLEAN DEFAULT TRUE,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_documento (numero_documento),
  INDEX idx_apellidos (apellidos)
);

-- ============================================================
-- TABLA: atenciones
-- ============================================================
CREATE TABLE atenciones (
  id INT PRIMARY KEY AUTO_INCREMENT,
  paciente_id INT NOT NULL,
  usuario_id INT NOT NULL,
  fecha_atencion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  presion_sistolica DECIMAL(5,1) NOT NULL,
  presion_diastolica DECIMAL(5,1) NOT NULL,
  categoria_id INT NULL,
  observaciones TEXT,
  estado ENUM('completada','cancelada','pendiente') DEFAULT 'completada',
  FOREIGN KEY (paciente_id) REFERENCES pacientes(id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  FOREIGN KEY (categoria_id) REFERENCES categorias_presion(id),
  INDEX idx_paciente (paciente_id),
  INDEX idx_fecha (fecha_atencion),
  INDEX idx_categoria (categoria_id)
);

-- ============================================================
-- TABLA: entregas
-- ============================================================
CREATE TABLE entregas (
  id INT PRIMARY KEY AUTO_INCREMENT,
  atencion_id INT NOT NULL,
  medicamento_id INT NOT NULL,
  cantidad_dosis INT NOT NULL,
  entregado BOOLEAN DEFAULT TRUE,
  motivo_no_entrega VARCHAR(200) NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (atencion_id) REFERENCES atenciones(id),
  FOREIGN KEY (medicamento_id) REFERENCES medicamentos(id),
  INDEX idx_atencion (atencion_id),
  INDEX idx_medicamento_fecha (medicamento_id, creado_en)
);

-- ============================================================
-- TABLA: sesiones
-- ============================================================
CREATE TABLE sesiones (
  id INT PRIMARY KEY AUTO_INCREMENT,
  usuario_id INT NOT NULL,
  token VARCHAR(500) NOT NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  expira_en TIMESTAMP NOT NULL,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  INDEX idx_token (token(100)),
  INDEX idx_usuario (usuario_id)
);

-- ============================================================
-- VISTA: resumen_atenciones
-- ============================================================
CREATE VIEW v_resumen_atenciones AS
SELECT
  a.id,
  a.fecha_atencion,
  CONCAT(p.nombres, ' ', p.apellidos) AS paciente,
  p.numero_documento,
  a.presion_sistolica,
  a.presion_diastolica,
  cp.nombre AS categoria,
  cp.color_alerta,
  e.cantidad_dosis,
  m.nombre AS medicamento,
  m.tipo_numero
FROM atenciones a
JOIN pacientes p ON a.paciente_id = p.id
LEFT JOIN categorias_presion cp ON a.categoria_id = cp.id
LEFT JOIN entregas e ON e.atencion_id = a.id
LEFT JOIN medicamentos m ON e.medicamento_id = m.id;

-- ============================================================
-- VISTA: estadisticas_dashboard
-- ============================================================
CREATE VIEW v_estadisticas_dashboard AS
SELECT
  COUNT(DISTINCT a.id) AS total_atenciones,
  COUNT(DISTINCT CASE WHEN e.medicamento_id = 1 THEN a.id END) AS atenciones_med1,
  COUNT(DISTINCT CASE WHEN e.medicamento_id = 2 THEN a.id END) AS atenciones_med2,
  SUM(CASE WHEN e.medicamento_id = 1 THEN e.cantidad_dosis ELSE 0 END) AS total_dosis_med1,
  SUM(CASE WHEN e.medicamento_id = 2 THEN e.cantidad_dosis ELSE 0 END) AS total_dosis_med2
FROM atenciones a
LEFT JOIN entregas e ON e.atencion_id = a.id;
