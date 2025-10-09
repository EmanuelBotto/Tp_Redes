/**
 * ===============================================
 * RUTAS DE AUTENTICACIÓN
 * ===============================================
 * 
 * Módulo que maneja todas las rutas relacionadas con
 * autenticación y administración de usuarios.
 * 
 * Rutas incluidas:
 * - POST /api/auth/login - Iniciar sesión
 * - POST /api/auth/register - Registrar usuario
 * - GET /api/auth/verify - Verificar token
 * - GET /api/auth/profile - Obtener perfil
 * - GET /api/auth/usuarios - Listar usuarios (admin)
 * - POST /api/auth/usuarios - Crear usuario (admin)
 * - PUT /api/auth/usuarios/:id - Actualizar usuario (admin)
 * - DELETE /api/auth/usuarios/:id - Eliminar usuario (admin)
 */

const express = require('express');
const sql = require('mssql');
const { 
    validacionLogin, 
    validacionRegistro, 
    validarEntrada, 
    crearHashContraseña, 
    verificarContraseña, 
    generarToken,
    verificarToken,
    sanitizarString 
} = require('./configuracion-seguridad');

const router = express.Router();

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
// FUNCIONES AUXILIARES
// ===============================================

/**
 * Inicializar pool de conexiones
 */
async function inicializarPool() {
    try {
        if (!pool) {
            console.log('🔍 Inicializando pool de conexiones (auth)...');
            pool = await sql.connect(dbConfig);
            console.log('✅ Pool de conexiones (auth) inicializado');
        }
        return pool;
    } catch (error) {
        console.error('❌ Error inicializando pool (auth):', error.message);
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
        console.error('❌ Error obteniendo conexión (auth):', error.message);
        throw error;
    }
}

/**
 * Crear tabla de usuarios si no existe
 * Incluye usuario administrador por defecto
 */
async function crearTablaUsuarios() {
    try {
        const connection = await obtenerConexion();
        
        const createTableQuery = `
            IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='usuarios' AND xtype='U')
            CREATE TABLE usuarios (
                id INT IDENTITY(1,1) PRIMARY KEY,
                username NVARCHAR(50) UNIQUE NOT NULL,
                email NVARCHAR(100) UNIQUE NOT NULL,
                password_hash NVARCHAR(255) NOT NULL,
                role NVARCHAR(20) DEFAULT 'user',
                created_at DATETIME2 DEFAULT GETDATE(),
                last_login DATETIME2,
                is_active BIT DEFAULT 1,
                login_attempts INT DEFAULT 0,
                locked_until DATETIME2
            )
        `;
        
        await connection.query(createTableQuery);
        console.log('✅ Tabla de usuarios creada/verificada');
        
        // Crear usuario administrador por defecto si no existe
        const adminExists = await connection.query(`
            SELECT COUNT(*) as count FROM usuarios WHERE username = 'admin'
        `);
        
        if (adminExists.recordset[0].count === 0) {
            const adminPassword = await crearHashContraseña('Admin123!');
            await connection.query(`
                INSERT INTO usuarios (username, email, password_hash, role)
                VALUES ('admin', 'admin@sistema.com', '${adminPassword}', 'admin')
            `);
            console.log('✅ Usuario administrador creado (admin/Admin123!)');
        }
    } catch (error) {
        console.error('❌ Error creando tabla de usuarios:', error);
    }
}

// ===============================================
// RUTAS DE AUTENTICACIÓN
// ===============================================

/**
 * Registrar nuevo usuario
 * Ruta: POST /api/auth/register
 */
router.post('/register', validacionRegistro, validarEntrada, async (req, res) => {
    try {
        const { username, email, password } = req.body;
        
        // Sanitizar entradas
        const sanitizedUsername = sanitizarString(username);
        const sanitizedEmail = sanitizarString(email);
        
        const connection = await obtenerConexion();
        
        // Verificar si el usuario ya existe
        const existingUser = await connection.query(`
            SELECT id FROM usuarios 
            WHERE username = '${sanitizedUsername}' OR email = '${sanitizedEmail}'
        `);
        
        if (existingUser.recordset.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'El nombre de usuario o email ya existe'
            });
        }
        
        // Crear hash de la contraseña
        const passwordHash = await crearHashContraseña(password);
        
        // Insertar nuevo usuario
        await connection.query(`
            INSERT INTO usuarios (username, email, password_hash)
            VALUES ('${sanitizedUsername}', '${sanitizedEmail}', '${passwordHash}')
        `);
        
        res.status(201).json({
            success: true,
            message: 'Usuario registrado exitosamente'
        });
        
    } catch (error) {
        console.error('Error en registro:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * Iniciar sesión
 * Ruta: POST /api/auth/login
 */
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        // Validación básica
        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: 'Usuario y contraseña son requeridos'
            });
        }
        
        if (username.length < 3 || username.length > 50) {
            return res.status(400).json({
                success: false,
                message: 'El nombre de usuario debe tener entre 3 y 50 caracteres'
            });
        }
        
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'La contraseña debe tener al menos 8 caracteres'
            });
        }
        
        // Sanitizar entrada
        const sanitizedUsername = sanitizarString(username);
        
        const connection = await obtenerConexion();
        
        // Buscar usuario
        const userResult = await connection.query(`
            SELECT id, username, email, password_hash, role, is_active, 
                   login_attempts, locked_until
            FROM usuarios 
            WHERE username = '${sanitizedUsername}'
        `);
        
        if (userResult.recordset.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Credenciales inválidas'
            });
        }
        
        const user = userResult.recordset[0];
        
        // Verificar si la cuenta está bloqueada
        if (user.locked_until && new Date() < new Date(user.locked_until)) {
            return res.status(423).json({
                success: false,
                message: 'Cuenta bloqueada temporalmente. Intenta más tarde.'
            });
        }
        
        // Verificar si la cuenta está activa
        if (!user.is_active) {
            return res.status(403).json({
                success: false,
                message: 'Cuenta desactivada'
            });
        }
        
        // Verificar contraseña
        const isValidPassword = await verificarContraseña(password, user.password_hash);
        
        if (!isValidPassword) {
            // Incrementar intentos de login fallidos
            const newAttempts = user.login_attempts + 1;
            const lockUntil = newAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
            
            await connection.query(`
                UPDATE usuarios 
                SET login_attempts = ${newAttempts}, locked_until = ${lockUntil ? `'${lockUntil.toISOString()}'` : 'NULL'}
                WHERE id = ${user.id}
            `);
            
            return res.status(401).json({
                success: false,
                message: 'Credenciales inválidas'
            });
        }
        
        // Login exitoso - resetear intentos fallidos
        await connection.query(`
            UPDATE usuarios 
            SET login_attempts = 0, locked_until = NULL, last_login = GETDATE()
            WHERE id = ${user.id}
        `);
        
        // Generar token JWT
        const token = generarToken(user);
        
        res.json({
            success: true,
            message: 'Login exitoso',
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role
            }
        });
        
    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * Verificar token JWT
 * Ruta: GET /api/auth/verify
 */
router.get('/verify', verificarToken, (req, res) => {
    res.json({
        success: true,
        message: 'Token válido',
        user: req.user
    });
});

/**
 * Obtener perfil de usuario
 * Ruta: GET /api/auth/profile
 */
router.get('/profile', verificarToken, async (req, res) => {
    try {
        const connection = await obtenerConexion();
        
        const userResult = await connection.query(`
            SELECT id, username, email, role, created_at, last_login
            FROM usuarios 
            WHERE id = ${req.user.id}
        `);
        
        if (userResult.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }
        
        res.json({
            success: true,
            user: userResult.recordset[0]
        });
        
    } catch (error) {
        console.error('Error obteniendo perfil:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

// ===============================================
// RUTAS DE ADMINISTRACIÓN DE USUARIOS (SOLO ADMIN)
// ===============================================

/**
 * Obtener todos los usuarios
 * Ruta: GET /api/auth/usuarios
 * Requiere: Rol de administrador
 */
router.get('/usuarios', verificarToken, async (req, res) => {
    try {
        // Verificar que el usuario sea administrador
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Acceso denegado. Solo administradores pueden ver la lista de usuarios.'
            });
        }

        const connection = await obtenerConexion();
        
        const result = await connection.query(`
            SELECT id, username, email, role, created_at, last_login, is_active, login_attempts
            FROM usuarios 
            ORDER BY created_at DESC
        `);
        
        res.json({
            success: true,
            usuarios: result.recordset
        });
        
    } catch (error) {
        console.error('Error obteniendo usuarios:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * Crear nuevo usuario
 * Ruta: POST /api/auth/usuarios
 * Requiere: Rol de administrador
 */
router.post('/usuarios', verificarToken, validacionRegistro, validarEntrada, async (req, res) => {
    try {
        // Verificar que el usuario sea administrador
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Acceso denegado. Solo administradores pueden crear usuarios.'
            });
        }

        const { username, email, password, role = 'user' } = req.body;
        
        // Sanitizar entradas
        const sanitizedUsername = sanitizarString(username);
        const sanitizedEmail = sanitizarString(email);
        
        const connection = await obtenerConexion();
        
        // Verificar si el usuario ya existe
        const existingUser = await connection.query(`
            SELECT id FROM usuarios 
            WHERE username = '${sanitizedUsername}' OR email = '${sanitizedEmail}'
        `);
        
        if (existingUser.recordset.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'El nombre de usuario o email ya existe'
            });
        }
        
        // Crear hash de la contraseña
        const passwordHash = await crearHashContraseña(password);
        
        // Insertar nuevo usuario
        await connection.query(`
            INSERT INTO usuarios (username, email, password_hash, role)
            VALUES ('${sanitizedUsername}', '${sanitizedEmail}', '${passwordHash}', '${role}')
        `);
        
        res.status(201).json({
            success: true,
            message: 'Usuario creado exitosamente'
        });
        
    } catch (error) {
        console.error('Error creando usuario:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * Actualizar usuario existente
 * Ruta: PUT /api/auth/usuarios/:id
 * Requiere: Rol de administrador
 */
router.put('/usuarios/:id', verificarToken, async (req, res) => {
    try {
        // Verificar que el usuario sea administrador
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Acceso denegado. Solo administradores pueden actualizar usuarios.'
            });
        }

        const { id } = req.params;
        const { username, email, role, is_active } = req.body;
        
        const connection = await obtenerConexion();
        
        // Verificar que el usuario existe
        const userExists = await connection.query(`
            SELECT id FROM usuarios WHERE id = ${id}
        `);
        
        if (userExists.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }
        
        // Actualizar usuario
        const updateFields = [];
        if (username) updateFields.push(`username = '${sanitizarString(username)}'`);
        if (email) updateFields.push(`email = '${sanitizarString(email)}'`);
        if (role) updateFields.push(`role = '${sanitizarString(role)}'`);
        if (typeof is_active === 'boolean') updateFields.push(`is_active = ${is_active ? 1 : 0}`);
        
        if (updateFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No hay campos para actualizar'
            });
        }
        
        await connection.query(`
            UPDATE usuarios 
            SET ${updateFields.join(', ')}
            WHERE id = ${id}
        `);
        
        res.json({
            success: true,
            message: 'Usuario actualizado exitosamente'
        });
        
    } catch (error) {
        console.error('Error actualizando usuario:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

/**
 * Eliminar usuario
 * Ruta: DELETE /api/auth/usuarios/:id
 * Requiere: Rol de administrador
 */
router.delete('/usuarios/:id', verificarToken, async (req, res) => {
    try {
        // Verificar que el usuario sea administrador
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Acceso denegado. Solo administradores pueden eliminar usuarios.'
            });
        }

        const { id } = req.params;
        
        // No permitir eliminar el propio usuario
        if (parseInt(id) === req.user.id) {
            return res.status(400).json({
                success: false,
                message: 'No puedes eliminar tu propia cuenta'
            });
        }
        
        const connection = await obtenerConexion();
        
        // Verificar que el usuario existe
        const userExists = await connection.query(`
            SELECT id FROM usuarios WHERE id = ${id}
        `);
        
        if (userExists.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }
        
        // Eliminar usuario
        await connection.query(`
            DELETE FROM usuarios WHERE id = ${id}
        `);
        
        res.json({
            success: true,
            message: 'Usuario eliminado exitosamente'
        });
        
    } catch (error) {
        console.error('Error eliminando usuario:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor'
        });
    }
});

// ===============================================
// INICIALIZACIÓN
// ===============================================

// Crear tabla de usuarios al cargar el módulo
crearTablaUsuarios();

module.exports = router;