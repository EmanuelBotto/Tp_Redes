/**
 * ===============================================
 * SERVIDOR PRINCIPAL - SISTEMA DE INVENTARIO
 * ===============================================
 * 
 * Sistema de gestión de inventario con:
 * - Autenticación JWT
 * - Medidas de seguridad avanzadas
 * - Conexión a SQL Server
 * - API REST protegida
 * 
 * Autor: Emanuel
 * Fecha: 2025
 */

// ===============================================
// IMPORTS Y DEPENDENCIAS
// ===============================================
const express = require('express');
const sql = require('mssql');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const session = require('express-session');
const MSSQLStore = require('connect-mssql-v2');

// Importar configuraciones de seguridad
const { 
    limitadorGeneral, 
    configuracionHelmet, 
    verificarToken, 
    sanitizarString, 
    validarNombreTabla,
} = require('./seguridad/configuracion-seguridad');

// Importar configuración HTTPS
const { crearServidorHTTPS } = require('./https-server');

// Importar rutas de autenticación
const rutasAutenticacion = require('./seguridad/rutas-autenticacion');

// ===============================================
// CONFIGURACIÓN INICIAL
// ===============================================
const app = express();
const PORT = process.env.PORT || 3000;

// ===============================================
// CONFIGURACIÓN DE BASE DE DATOS
// ===============================================
const dbConfig = {
    server: '192.168.0.100',
    port: 1433,
    database: "Redes",
    user: "ema",
    password: "RedesEma2025!",
    options: {
        encrypt: true,
        trustServerCertificate: true,
        enableArithAbort: true,
        requestTimeout: 30000,
        connectionTimeout: 30000
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

// Pool de conexiones global
let pool = null;

// ===============================================
// MIDDLEWARE DE SEGURIDAD
// ===============================================
app.use(configuracionHelmet);
app.use(limitadorGeneral);

// ===============================================
// CONFIGURACIÓN DE CORS
// ===============================================
app.use(cors({
    origin: process.env.NODE_ENV === 'production' ? ['https://tu-dominio.com'] : true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// ===============================================
// MIDDLEWARE DE PARSING
// ===============================================
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static('public'));

// ===============================================
// CONFIGURACIÓN DE SESIONES (MEMORIA TEMPORAL)
// ===============================================
// Usar sesiones en memoria temporalmente para evitar problemas con MSSQL
const sessionConfig = {
    secret: process.env.SESSION_SECRET || 'tu_sesion_secreta_2025',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // Cambiar a true solo en producción con HTTPS
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000 // 24 horas
    }
};

app.use(session(sessionConfig));

// ===============================================
// FUNCIONES AUXILIARES
// ===============================================

/**
 * Inicializar pool de conexiones
 */
async function inicializarPool() {
    try {
        if (!pool) {
            console.log('🔍 Inicializando pool de conexiones...');
            pool = await sql.connect(dbConfig);
            console.log('✅ Pool de conexiones inicializado');
        }
        return pool;
    } catch (error) {
        console.error('❌ Error inicializando pool:', error.message);
        throw error;
    }
}

/**
 * Obtener conexión del pool
 */
async function obtenerConexion() {
    try {
        if (!pool) {
            await inicializarPool();
        }
        return pool;
    } catch (error) {
        console.error('❌ Error obteniendo conexión:', error.message);
        throw error;
    }
}

/**
 * Prueba la conexión a SQL Server
 * @returns {Object} Resultado de la conexión
 */
async function testSQLServerConnection() {
    try {
        console.log('🔍 Conectando a SQL Server...');
        console.log(`   Servidor: ${dbConfig.server}:${dbConfig.port}`);
        console.log(`   Base de datos: ${dbConfig.database}`);
        console.log(`   Usuario: ${dbConfig.user}`);
        
        const connection = await obtenerConexion();
        console.log('✅ Conexión SQL Server exitosa');
        return { success: true, message: 'Conexión SQL Server exitosa', type: 'SQL Server' };
    } catch (error) {
        console.error('❌ Error de conexión SQL Server:', error.message);
        return { success: false, message: `Error: ${error.message}`, type: 'SQL Server' };
    }
}

// ===============================================
// RUTAS DE AUTENTICACIÓN (SIN PROTECCIÓN)
// ===============================================
app.use('/api/auth', rutasAutenticacion);

// ===============================================
// MIDDLEWARE DE PROTECCIÓN DE API
// ===============================================
// Aplicar verificación de token solo a rutas que NO sean de autenticación
app.use('/api', (req, res, next) => {
    // Si la ruta es de autenticación, saltar la verificación
    if (req.path.startsWith('/auth/')) {
        return next();
    }
    // Para todas las demás rutas API, verificar token
    return verificarToken(req, res, next);
});

// ===============================================
// RUTAS PÚBLICAS (PÁGINAS)
// ===============================================

// Página principal
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Página de login
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Página de administración de usuarios
app.get('/admin-usuarios', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin-usuarios.html'));
});

// Página de prueba de login
app.get('/test-login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'test-login.html'));
});

// ===============================================
// RUTAS DE INFORMACIÓN DE BASE DE DATOS
// ===============================================

// Probar conexión a SQL Server
app.get('/test-connection', async (req, res) => {
    const result = await testSQLServerConnection();
    res.json(result);
});

// Obtener información detallada de tablas
app.get('/get-tables-info', async (req, res) => {
    try {
        const connection = await obtenerConexion();
        const result = await connection.query(`
            SELECT 
                t.TABLE_NAME as table_name,
                c.COLUMN_NAME as column_name,
                c.DATA_TYPE as data_type,
                c.IS_NULLABLE as is_nullable,
                c.CHARACTER_MAXIMUM_LENGTH as max_length,
                c.COLUMN_DEFAULT as default_value
            FROM INFORMATION_SCHEMA.TABLES t
            LEFT JOIN INFORMATION_SCHEMA.COLUMNS c ON t.TABLE_NAME = c.TABLE_NAME
            WHERE t.TABLE_TYPE = 'BASE TABLE' 
            AND t.TABLE_NAME NOT LIKE 'sys%'
            ORDER BY t.TABLE_NAME, c.ORDINAL_POSITION
        `);
        res.json({ success: true, data: result.recordset });
    } catch (error) {
        console.error('Error en get-tables-info:', error);
        res.json({ success: false, message: error.message });
    }
});

// Obtener lista de tablas disponibles
app.get('/get-tables', async (req, res) => {
    try {
        const connection = await obtenerConexion();
        const result = await connection.query(`
            SELECT TABLE_NAME as table_name
            FROM INFORMATION_SCHEMA.TABLES
            WHERE TABLE_TYPE = 'BASE TABLE' 
            AND TABLE_NAME NOT LIKE 'sys%'
            ORDER BY TABLE_NAME
        `);
        res.json({ success: true, tables: result.recordset.map(row => row.table_name) });
    } catch (error) {
        console.error('Error en get-tables:', error);
        res.json({ success: false, message: error.message });
    }
});

// ===============================================
// RUTAS DE API PROTEGIDAS
// ===============================================

/**
 * Obtener datos de cualquier tabla (con validación de seguridad)
 * Ruta: GET /api/get-table/:tableName
 */
app.get('/api/get-table/:tableName', async (req, res) => {
    try {
        const { tableName } = req.params;
        
        // Sanitizar y validar nombre de tabla
        const nombreTablaSanitizado = sanitizarString(tableName);
        
        if (!validarNombreTabla(nombreTablaSanitizado)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Nombre de tabla no válido' 
            });
        }
        
        const connection = await obtenerConexion();
        
        // Verificar que la tabla existe
        const request = connection.request();
        request.input('tableName', sql.NVarChar, nombreTablaSanitizado);
        const verificacionTabla = await request.query(`
            SELECT COUNT(*) as count 
            FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_NAME = @tableName AND TABLE_TYPE = 'BASE TABLE'
        `);
        
        if (verificacionTabla.recordset[0].count === 0) {
            return res.json({ success: false, message: `La tabla '${nombreTablaSanitizado}' no existe` });
        }
        
        // Obtener datos de la tabla
        const dataRequest = connection.request();
        const resultado = await dataRequest.query(`SELECT * FROM [${nombreTablaSanitizado}]`);
        
        res.json({ 
            success: true, 
            data: resultado.recordset, 
            tableName: nombreTablaSanitizado 
        });
    } catch (error) {
        console.error('Error en get-table:', error);
        res.status(500).json({ success: false, message: 'Error interno del servidor' });
    }
});

// ===============================================
// RUTAS ESPECÍFICAS DEL SISTEMA DE INVENTARIO
// ===============================================

/**
 * Obtener categorías con conteo de productos
 * Ruta: GET /api/get-categorias
 */
app.get('/api/get-categorias', async (req, res) => {
    try {
        const connection = await obtenerConexion();
        const result = await connection.query(`
            SELECT c.*, COUNT(p.id) as total_productos
            FROM categoria c
            LEFT JOIN producto p ON c.id = p.categoria_id
            GROUP BY c.id, c.nombre
            ORDER BY c.nombre
        `);
        res.json({ success: true, data: result.recordset });
    } catch (error) {
        console.error('Error en get-categorias:', error);
        res.status(500).json({ success: false, message: 'Error interno del servidor' });
    }
});

/**
 * Obtener productos con información de categoría y proveedor
 * Ruta: GET /api/get-productos
 */
app.get('/api/get-productos', async (req, res) => {
    try {
        const connection = await obtenerConexion();
        const result = await connection.query(`
            SELECT p.*, c.nombre as categoria_nombre, pr.nombre as proveedor_nombre
            FROM producto p
            LEFT JOIN categoria c ON p.categoria_id = c.id
            LEFT JOIN proveedor pr ON p.proveedor_id = pr.id
            ORDER BY p.nombre
        `);
        res.json({ success: true, data: result.recordset });
    } catch (error) {
        console.error('Error en get-productos:', error);
        res.status(500).json({ success: false, message: 'Error interno del servidor' });
    }
});

/**
 * Obtener proveedores
 * Ruta: GET /api/get-proveedores
 */
app.get('/api/get-proveedores', async (req, res) => {
    try {
        const connection = await obtenerConexion();
        const result = await connection.query('SELECT * FROM proveedor ORDER BY nombre');
        res.json({ success: true, data: result.recordset });
    } catch (error) {
        console.error('Error en get-proveedores:', error);
        res.status(500).json({ success: false, message: 'Error interno del servidor' });
    }
});

/**
 * Obtener entradas de inventario
 * Ruta: GET /api/get-entradas
 */
app.get('/api/get-entradas', async (req, res) => {
    try {
        const connection = await obtenerConexion();
        const result = await connection.query(`
            SELECT e.*, p.nombre as producto_nombre
            FROM entrada_inventario e
            LEFT JOIN producto p ON e.producto_id = p.id
            ORDER BY e.fecha DESC
        `);
        res.json({ success: true, data: result.recordset });
    } catch (error) {
        console.error('Error en get-entradas:', error);
        res.status(500).json({ success: false, message: 'Error interno del servidor' });
    }
});

/**
 * Obtener salidas de inventario
 * Ruta: GET /api/get-salidas
 */
app.get('/api/get-salidas', async (req, res) => {
    try {
        const connection = await obtenerConexion();
        const result = await connection.query(`
            SELECT s.*, p.nombre as producto_nombre
            FROM salida_inventario s
            LEFT JOIN producto p ON s.producto_id = p.id
            ORDER BY s.fecha DESC
        `);
        res.json({ success: true, data: result.recordset });
    } catch (error) {
        console.error('Error en get-salidas:', error);
        res.status(500).json({ success: false, message: 'Error interno del servidor' });
    }
});

// ===============================================
// GESTIÓN DE PRODUCTOS
// ===============================================

/**
 * Crear nuevo producto
 * Ruta: POST /api/productos
 */
app.post('/api/productos', verificarToken, async (req, res) => {
    try {
        const { nombre, descripcion, categoria_id, precio, stock, stock_minimo, proveedor_id } = req.body;
        
        // Validar datos requeridos
        if (!nombre || !categoria_id || !precio || stock === undefined) {
            return res.status(400).json({ 
                success: false, 
                message: 'Faltan datos requeridos' 
            });
        }
        
        const connection = await obtenerConexion();
        const request = connection.request();
        
        request.input('nombre', sql.NVarChar, nombre);
        request.input('descripcion', sql.NVarChar, descripcion || '');
        request.input('categoria_id', sql.Int, categoria_id);
        request.input('precio', sql.Decimal(10, 2), precio);
        request.input('stock', sql.Int, stock);
        request.input('stock_minimo', sql.Int, stock_minimo || 0);
        request.input('proveedor_id', sql.Int, proveedor_id || null);
        
        const resultado = await request.query(`
            INSERT INTO producto (nombre, descripcion, categoria_id, precio, stock, stock_minimo, proveedor_id)
            VALUES (@nombre, @descripcion, @categoria_id, @precio, @stock, @stock_minimo, @proveedor_id);
            SELECT SCOPE_IDENTITY() as id;
        `);
        
        res.json({ 
            success: true, 
            message: 'Producto creado exitosamente',
            data: { id: resultado.recordset[0].id }
        });
        
    } catch (error) {
        console.error('Error creando producto:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error al crear producto' 
        });
    }
});

/**
 * Actualizar stock de producto
 * Ruta: POST /api/productos/stock
 */
app.post('/api/productos/stock', verificarToken, async (req, res) => {
    try {
        const { producto_id, cambio, motivo } = req.body;
        
        if (!producto_id || cambio === undefined || !motivo) {
            return res.status(400).json({ 
                success: false, 
                message: 'Faltan datos requeridos' 
            });
        }
        
        const connection = await obtenerConexion();
        const request = connection.request();
        
        request.input('producto_id', sql.Int, producto_id);
        request.input('cambio', sql.Int, cambio);
        
        // Obtener stock actual
        const stockResult = await request.query(`
            SELECT stock FROM producto WHERE id = @producto_id
        `);
        
        if (stockResult.recordset.length === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Producto no encontrado' 
            });
        }
        
        const stockActual = stockResult.recordset[0].stock;
        const nuevoStock = stockActual + cambio;
        
        if (nuevoStock < 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'El stock no puede ser negativo' 
            });
        }
        
        // Actualizar stock
        request.input('nuevo_stock', sql.Int, nuevoStock);
        await request.query(`
            UPDATE producto SET stock = @nuevo_stock WHERE id = @producto_id
        `);
        
        // Registrar movimiento
        const movimientoRequest = connection.request();
        movimientoRequest.input('producto_id', sql.Int, producto_id);
        movimientoRequest.input('tipo', sql.NVarChar, cambio > 0 ? 'entrada' : 'salida');
        movimientoRequest.input('cantidad', sql.Int, Math.abs(cambio));
        movimientoRequest.input('motivo', sql.NVarChar, motivo);
        movimientoRequest.input('fecha', sql.DateTime, new Date());
        
        await movimientoRequest.query(`
            INSERT INTO movimiento_inventario (producto_id, tipo, cantidad, motivo, fecha)
            VALUES (@producto_id, @tipo, @cantidad, @motivo, @fecha)
        `);
        
        res.json({ 
            success: true, 
            message: 'Stock actualizado exitosamente',
            data: { nuevo_stock: nuevoStock }
        });
        
    } catch (error) {
        console.error('Error actualizando stock:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error al actualizar stock' 
        });
    }
});

/**
 * Eliminar producto
 * Ruta: DELETE /api/productos/:id
 */
app.delete('/api/productos/:id', verificarToken, async (req, res) => {
    try {
        const { id } = req.params;
        
        const connection = await obtenerConexion();
        const request = connection.request();
        request.input('id', sql.Int, id);
        
        // Verificar que el producto existe
        const checkResult = await request.query(`
            SELECT id FROM producto WHERE id = @id
        `);
        
        if (checkResult.recordset.length === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Producto no encontrado' 
            });
        }
        
        // Eliminar producto
        await request.query(`
            DELETE FROM producto WHERE id = @id
        `);
        
        res.json({ 
            success: true, 
            message: 'Producto eliminado exitosamente' 
        });
        
    } catch (error) {
        console.error('Error eliminando producto:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error al eliminar producto' 
        });
    }
});

// ===============================================
// MANEJO DE ERRORES GLOBAL
// ===============================================

// Middleware para manejo de errores no capturados
process.on('uncaughtException', (error) => {
    console.error('❌ Error no capturado:', error);
    // No cerrar el proceso, solo logear el error
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Promesa rechazada no manejada:', reason);
    // No cerrar el proceso, solo logear el error
});

// Middleware de manejo de errores de Express
app.use((error, req, res, next) => {
    console.error('❌ Error de Express:', error);
    res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
    });
});

// ===============================================
// INICIALIZACIÓN DEL SERVIDOR
// ===============================================

// Función para inicializar el servidor
async function iniciarServidor() {
    try {
        // Inicializar pool de conexiones
        await inicializarPool();
        
        // Verificar si se debe usar HTTPS
        const usarHTTPS = process.env.USE_HTTPS === 'true' || process.argv.includes('--https');
        
        if (usarHTTPS) {
            // Iniciar servidor HTTPS
            const httpsPort = process.env.HTTPS_PORT || 3443;
            const httpsServer = crearServidorHTTPS(app, httpsPort);
            
            if (!httpsServer) {
                console.error('❌ No se pudo crear el servidor HTTPS');
                process.exit(1);
            }
        } else {
            // Iniciar servidor HTTP
            app.listen(PORT, () => {
                console.log('\n' + '='.repeat(50));
                console.log('🚀 SERVIDOR HTTP INICIADO CORRECTAMENTE');
                console.log('='.repeat(50));
                console.log(`📊 Panel principal: http://localhost:${PORT}`);
                console.log(`🔧 SQL Server: ${dbConfig.server}:${dbConfig.port}`);
                console.log(`🗄️ Base de datos: ${dbConfig.database}`);
                console.log(`🔐 Autenticación: JWT habilitada`);
                console.log(`🛡️ Seguridad: Rate limiting, Helmet, Validación`);
                console.log(`🔗 Pool de conexiones: Configurado`);
                console.log('='.repeat(50) + '\n');
            });
        }
        
    } catch (error) {
        console.error('❌ Error iniciando servidor:', error);
        process.exit(1);
    }
}

// Iniciar servidor
iniciarServidor();