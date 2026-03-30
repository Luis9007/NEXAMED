# 🏥 NEXAMED — Nexo entre Paciente y Medicamento

Sistema web profesional para la gestión y entrega de medicamentos en IPS para pacientes con enfermedades no transmisibles (hipotensión e hipertensión arterial).

---

## 📋 Descripción

NEXAMED automatiza la clasificación de pacientes según sus valores de presión arterial sistólica y diastólica, asignando medicamentos y controlando el inventario en tiempo real. Diseñado para uso en entornos reales de salud colombianos.

---

## ⚙️ Stack Tecnológico

| Capa       | Tecnología                        |
|------------|-----------------------------------|
| Backend    | Node.js + Express.js              |
| Base Datos | MySQL 8+                          |
| Frontend   | HTML5 + CSS3 + Vanilla JS + Chart.js |
| Auth       | JWT (JSON Web Tokens)             |
| Seguridad  | Helmet, CORS, Rate Limiting       |
| Deploy     | Railway (recomendado)             |

---

## 🗂️ Estructura del Proyecto

```
nexamed/
├── backend/
│   ├── config/
│   │   └── database.js          # Pool de conexiones MySQL
│   ├── controllers/
│   │   ├── authController.js    # Login, logout, perfil
│   │   ├── pacientesController.js
│   │   ├── atencionesController.js
│   │   └── dashboardController.js
│   ├── middlewares/
│   │   └── auth.js              # JWT + roles
│   ├── models/
│   │   └── clasificacion.js     # Lógica médica (clasificación presión)
│   ├── routes/
│   │   ├── auth.js
│   │   ├── pacientes.js
│   │   ├── atenciones.js
│   │   └── dashboard.js
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── frontend/
│   └── index.html               # SPA completa (sin build requerido)
├── database/
│   └── schema.sql               # Schema MySQL completo
└── README.md
```

---

## 🩺 Lógica de Clasificación Médica

| Sistólica     | Diastólica    | Categoría      | Medicamento | Dosis |
|---------------|---------------|----------------|-------------|-------|
| < 69          | < 48          | Hipotensión    | Med. 2      | 6     |
| [69 - 98)     | [48 - 66)     | Óptima         | Ninguno     | 0     |
| [98 - 143)    | [66 - 92)     | Común          | Ninguno     | 0     |
| [143 - 177)   | [92 - 124)    | Pre HTA        | Med. 1      | 6     |
| [177 - 198)   | [124 - 142)   | HTA G1         | Med. 1      | 10    |
| [198 - 246)   | [142 - 169)   | HTA G2         | Med. 1      | 18    |
| ≥ 246         | ≥ 169         | HTA G3         | Med. 1      | 35    |
| ≥ 162         | < 86          | HTA Sistólica  | Med. 1      | 17    |

---

## 🚀 Instalación Local

### Prerrequisitos
- Node.js v18+
- MySQL 8+
- npm o yarn

### 1. Configurar Base de Datos

```bash
mysql -u root -p < database/schema.sql
```

### 2. Configurar Backend

```bash
cd backend
cp .env.example .env
# Editar .env con tus datos MySQL
npm install
npm run dev
```

El servidor queda en: `http://localhost:4000`

### 3. Abrir Frontend

Simplemente abre `frontend/index.html` en tu navegador.

Para producción, sirve los archivos con cualquier servidor estático:
```bash
# Con Python
cd frontend && python3 -m http.server 5173

# Con Node http-server
npx http-server frontend -p 5173
```

### 4. Credenciales Demo

```
Email:     admin@nexamed.co
Password:  Admin123!
```

---

## 🚂 Deploy en Railway

### Paso 1: Crear cuenta en Railway
Ir a [railway.app](https://railway.app) y crear cuenta.

### Paso 2: Agregar MySQL
1. En tu proyecto Railway → "New Service" → "Database" → "MySQL"
2. Railway provee automáticamente las variables `MYSQLHOST`, `MYSQLPORT`, etc.

### Paso 3: Deploy del Backend

```bash
# Desde la raíz del backend
railway up
```

O conecta tu repositorio GitHub desde el dashboard de Railway.

### Paso 4: Variables de Entorno en Railway

```env
NODE_ENV=production
JWT_SECRET=tu_secreto_super_seguro_aqui
CORS_ORIGIN=https://tu-frontend.railway.app
PORT=4000
```

### Paso 5: Deploy del Frontend

Agrega un segundo servicio en Railway apuntando a `/frontend` con:
```
# railway.toml (en /frontend)
[build]
builder = "STATIC"
publishDirectory = "."
```

---

## 🔌 API Endpoints

### Autenticación
```
POST /api/auth/login          # Login
GET  /api/auth/me             # Perfil actual
PUT  /api/auth/change-password
```

### Pacientes
```
GET    /api/pacientes         # Listar (paginado, búsqueda)
GET    /api/pacientes/:id     # Detalle
GET    /api/pacientes/:id/historial
POST   /api/pacientes         # Crear
PUT    /api/pacientes/:id     # Actualizar
DELETE /api/pacientes/:id     # Eliminar (soft delete)
```

### Atenciones
```
POST /api/atenciones/clasificar   # Preview sin guardar
POST /api/atenciones              # Registrar atención
GET  /api/atenciones              # Historial filtrado
```

### Dashboard
```
GET /api/dashboard/stats          # Estadísticas (?periodo=30)
GET /api/dashboard/inventario     # Stock actual
GET /api/dashboard/movimientos    # Movimientos recientes
PUT /api/dashboard/inventario/stock  # Ajustar stock
```

---

## 🔐 Roles y Permisos

| Rol           | Permisos                                        |
|---------------|-------------------------------------------------|
| administrador | Acceso total, ajuste de stock, gestión usuarios |
| enfermero     | Atenciones, pacientes, ver inventario           |
| operador      | Solo lectura de atenciones y pacientes          |

---

## 📊 Funcionalidades

- ✅ Dashboard con métricas en tiempo real
- ✅ Clasificación automática de presión arterial
- ✅ Control de inventario con alertas de stock bajo
- ✅ Historial completo de atenciones
- ✅ CRUD completo de pacientes
- ✅ Sistema de roles y autenticación JWT
- ✅ Gráficos dinámicos (Chart.js)
- ✅ Diseño responsive y profesional
- ✅ Modo demo funcional sin backend

---

## 🧪 Modo Demo

El frontend funciona en **modo demo** sin necesidad de backend. Todos los datos son simulados localmente para facilitar pruebas y presentaciones.

Para conectar al backend real, modifica la constante `API_URL` en `frontend/index.html`:
```javascript
const API_URL = 'https://tu-backend.railway.app/api';
```

---

## 📄 Licencia

Proyecto educativo — Ministerio de Salud Colombia / IPS Demo.

---

**NEXAMED v1.0** · Construido con ❤️ para el sistema de salud colombiano
