# 🏢 Sistema de Gestión de Inventario con Seguridad Avanzada

Sistema web completo de gestión de inventario desarrollado en Node.js con Express, incluyendo autenticación JWT, HTTPS, validación de datos y administración de usuarios. Diseñado para conectar con SQL Server y gestionar productos, categorías, proveedores y movimientos de inventario.

## 🚀 Características Principales

### 📦 Gestión de Inventario
- ✅ **Productos**: Gestión completa de productos con categorías y proveedores
- ✅ **Categorías**: Organización de productos por categorías
- ✅ **Proveedores**: Gestión de proveedores y sus productos
- ✅ **Movimientos**: Entradas y salidas de inventario
- ✅ **Reportes**: Resúmenes y estadísticas del inventario

### 🔐 Seguridad Avanzada
- ✅ **Autenticación JWT**: Sistema de login seguro con tokens
- ✅ **Autorización por roles**: Administradores y usuarios con permisos diferentes
- ✅ **HTTPS**: Comunicación cifrada entre cliente y servidor
- ✅ **Validación de datos**: Sanitización y validación de todas las entradas
- ✅ **Rate Limiting**: Protección contra ataques de fuerza bruta
- ✅ **Headers de seguridad**: Protección contra XSS, CSRF y otros ataques

### 👥 Administración de Usuarios
- ✅ **Panel de administración**: Gestión completa de usuarios
- ✅ **Roles y permisos**: Sistema de roles (admin/user)
- ✅ **Gestión de sesiones**: Control de sesiones activas
- ✅ **Bloqueo de cuentas**: Protección contra intentos de intrusión

## 🚀 Instalación y Configuración

### 1. Instalar dependencias

```bash
# Instalar dependencias
npm install
```

### 2. Configurar la base de datos SQL Server

El sistema está configurado para conectar con SQL Server. Edita la configuración en `server.js`:

```javascript
const dbConfig = {
    server: '192.168.0.100',        // IP del servidor SQL Server
    port: 1433,                     // Puerto de SQL Server
    database: "Redes",              // Nombre de la base de datos
    user: "ema",                    // Usuario de la base de datos
    password: "RedesEma2025!",      // Contraseña de la base de datos
    options: {
        encrypt: false,             // Para desarrollo local
        trustServerCertificate: true,
        enableArithAbort: true
    }
};
```

### 3. Iniciar el servidor

```bash
# Iniciar en modo desarrollo
npm start

# O usar directamente
node server.js
```

## 📋 Estructura del Proyecto

```
tp-redes/
├── public/                          # Archivos del frontend
│   ├── index.html                   # Página principal
│   ├── login.html                   # Página de login
│   ├── test-login.html              # Página de prueba de login
│   ├── admin-usuarios.html          # Panel de administración
│   ├── inventario.html              # Gestión de inventario
│   ├── script.js                    # JavaScript del frontend
│   ├── inventario.js                # JavaScript del inventario
│   └── styles.css                   # Estilos CSS
├── seguridad/                       # Módulos de seguridad
│   ├── configuracion-seguridad.js   # Configuraciones de seguridad
│   └── rutas-autenticacion.js       # Rutas de autenticación
├── ssl/                            # Certificados SSL (generados automáticamente)
├── server.js                       # Servidor principal
├── https-server.js                 # Configuración HTTPS
├── package.json                    # Dependencias y scripts
├── env.example                     # Variables de entorno
└── README.md                       # Este archivo
```

## 🔧 Uso del Sistema

### Acceso al Sistema

1. **Abrir el navegador** y navegar a: `http://localhost:3000`
2. **Sistema redirigirá automáticamente** a la página de login
3. **Credenciales por defecto**:
   - Usuario: `admin`
   - Contraseña: `Admin123!`

### Funcionalidades Disponibles

#### 🔐 Autenticación
- **Login seguro** con validación de credenciales
- **Tokens JWT** para sesiones seguras
- **Logout** con limpieza de tokens
- **Verificación automática** de sesiones

#### 📊 Panel Principal
- **Estado de conexión** a la base de datos
- **Resumen del sistema** con estadísticas
- **Visualización de tablas** de datos
- **Información de seguridad** del sistema

#### 👥 Administración de Usuarios (Solo Admin)
- **Listar usuarios** del sistema
- **Crear nuevos usuarios** con roles
- **Editar información** de usuarios existentes
- **Activar/desactivar** cuentas de usuario
- **Eliminar usuarios** (excepto el propio)

#### 🗄️ Gestión de Datos
- **Visualizar tablas** de la base de datos
- **Datos de inventario** (productos, categorías, proveedores)
- **Movimientos de inventario** (entradas y salidas)
- **Estructura de tablas** con metadatos

## 🛡️ Medidas de Seguridad Implementadas

### Autenticación y Autorización
- **JWT (JSON Web Tokens)** para autenticación
- **Roles de usuario** (admin/user) con permisos diferenciados
- **Sesiones seguras** con expiración automática
- **Bloqueo de cuentas** tras múltiples intentos fallidos

### Protección de Datos
- **Sanitización de entradas** para prevenir inyección SQL
- **Validación de datos** en frontend y backend
- **Consultas parametrizadas** para base de datos
- **Headers de seguridad** (Helmet.js)

### Rate Limiting
- **Límite de intentos de login** (5 por 15 minutos)
- **Límite general de requests** (100 por 15 minutos)
- **Protección contra ataques** de fuerza bruta

### HTTPS y Comunicación Segura
- **Certificados SSL** autofirmados para desarrollo
- **Configuración HTTPS** lista para producción
- **CORS configurado** para seguridad

## 📊 API Endpoints

### Autenticación
- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/register` - Registrar usuario
- `GET /api/auth/verify` - Verificar token
- `GET /api/auth/profile` - Obtener perfil

### Administración de Usuarios (Admin)
- `GET /api/auth/usuarios` - Listar usuarios
- `POST /api/auth/usuarios` - Crear usuario
- `PUT /api/auth/usuarios/:id` - Actualizar usuario
- `DELETE /api/auth/usuarios/:id` - Eliminar usuario

### Datos del Sistema
- `GET /api/get-categorias` - Obtener categorías
- `GET /api/get-productos` - Obtener productos
- `GET /api/get-proveedores` - Obtener proveedores
- `GET /api/get-entradas` - Obtener entradas
- `GET /api/get-salidas` - Obtener salidas
- `GET /api/get-table/:tableName` - Obtener datos de tabla

### Información del Sistema
- `GET /test-connection` - Probar conexión DB
- `GET /get-tables` - Listar tablas
- `GET /get-tables-info` - Información detallada de tablas

## 🚨 Solución de Problemas

### Error de Conexión a Base de Datos
1. Verificar que SQL Server esté ejecutándose
2. Confirmar credenciales en `server.js`
3. Verificar conectividad de red
4. Revisar configuración de firewall

### Error de Autenticación
1. Verificar que el usuario existe en la base de datos
2. Confirmar que la contraseña es correcta
3. Revisar logs del servidor para errores
4. Verificar configuración JWT

## 🔗 Enlaces Útiles

- **Panel Principal**: http://localhost:3000
- **Login**: http://localhost:3000/login
- **Test Login**: http://localhost:3000/test-login
- **Admin Usuarios**: http://localhost:3000/admin-usuarios
- **Gestión de Inventario**: http://localhost:3000/inventario.html
- **HTTPS (si configurado)**: https://localhost:3443

## 👨‍💻 Autor

**Emanuel** - Sistema de Gestión de Inventario con Seguridad Avanzada

---

*Sistema desarrollado con Node.js, Express, SQL Server y medidas de seguridad avanzadas.*


