/**
 * ===============================================
 * CONFIGURACIÓN DE SEGURIDAD
 * ===============================================
 * 
 * Módulo centralizado para todas las configuraciones
 * y funciones de seguridad del sistema.
 * 
 * Incluye:
 * - Rate limiting
 * - Headers de seguridad (Helmet)
 * - Validación y sanitización de datos
 * - JWT authentication
 * - Protección contra SQL injection
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const { body, validationResult } = require('express-validator');
const https = require('https');
const fs = require('fs');

// ===============================================
// CONFIGURACIÓN PRINCIPAL
// ===============================================
const CONFIGURACION_SEGURIDAD = {
    JWT_SECRET: process.env.JWT_SECRET || 'tu_clave_secreta_muy_segura_2025',
    JWT_EXPIRES_IN: '24h',
    BCRYPT_ROUNDS: 12,
    SESSION_SECRET: process.env.SESSION_SECRET || 'tu_sesion_secreta_2025',
    MAX_LOGIN_ATTEMPTS: 5,
    LOCKOUT_TIME: 15 * 60 * 1000, // 15 minutos
    PASSWORD_MIN_LENGTH: 8
};

// ===============================================
// RATE LIMITING
// ===============================================

/**
 * Rate limiting para autenticación (más restrictivo)
 */
const limitadorAutenticacion = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 5, // máximo 5 intentos por IP
    message: {
        error: 'Demasiados intentos de login. Intenta de nuevo en 15 minutos.',
        retryAfter: 15 * 60
    },
    standardHeaders: true,
    legacyHeaders: false,
});

/**
 * Rate limiting general para todas las rutas
 */
const limitadorGeneral = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100, // máximo 100 requests por IP
    message: {
        error: 'Demasiadas solicitudes. Intenta de nuevo en 15 minutos.'
    }
});

// ===============================================
// CONFIGURACIÓN DE HELMET
// ===============================================

/**
 * Configuración de headers de seguridad
 * CSP deshabilitado en desarrollo para evitar problemas con scripts inline
 */
const configuracionHelmet = helmet({
    contentSecurityPolicy: process.env.NODE_ENV === 'production' ? {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: [
                "'self'", 
                "'unsafe-inline'",
                "'sha256-Ucioa3w+VX4WIe/wr9BKdNDIqN/BwX8LRRoSiGVUsTg='"
            ],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'"],
            fontSrc: ["'self'"],
            objectSrc: ["'none'"],
            mediaSrc: ["'self'"],
            frameSrc: ["'none'"],
        },
    } : false, // Deshabilitar CSP en desarrollo
    crossOriginEmbedderPolicy: false
});

// ===============================================
// VALIDACIÓN DE ENTRADAS
// ===============================================

/**
 * Validadores para login
 */
const validacionLogin = [
    body('username')
        .trim()
        .isLength({ min: 3, max: 50 })
        .withMessage('El nombre de usuario debe tener entre 3 y 50 caracteres')
        .matches(/^[a-zA-Z0-9_]+$/)
        .withMessage('El nombre de usuario solo puede contener letras, números y guiones bajos'),
    body('password')
        .isLength({ min: CONFIGURACION_SEGURIDAD.PASSWORD_MIN_LENGTH })
        .withMessage(`La contraseña debe tener al menos ${CONFIGURACION_SEGURIDAD.PASSWORD_MIN_LENGTH} caracteres`)
];

/**
 * Validadores para registro
 */
const validacionRegistro = [
    body('username')
        .trim()
        .isLength({ min: 3, max: 50 })
        .withMessage('El nombre de usuario debe tener entre 3 y 50 caracteres')
        .matches(/^[a-zA-Z0-9_]+$/)
        .withMessage('El nombre de usuario solo puede contener letras, números y guiones bajos'),
    body('password')
        .isLength({ min: CONFIGURACION_SEGURIDAD.PASSWORD_MIN_LENGTH })
        .withMessage(`La contraseña debe tener al menos ${CONFIGURACION_SEGURIDAD.PASSWORD_MIN_LENGTH} caracteres`)
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
        .withMessage('La contraseña debe contener al menos una letra minúscula, una mayúscula, un número y un carácter especial'),
    body('email')
        .isEmail()
        .withMessage('Debe proporcionar un email válido')
        .normalizeEmail()
];

/**
 * Middleware para validar entradas
 */
const validarEntrada = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Datos de entrada inválidos',
            errors: errors.array()
        });
    }
    next();
};

// ===============================================
// SANITIZACIÓN Y VALIDACIÓN
// ===============================================

/**
 * Sanitizar strings para prevenir SQL injection
 * @param {string} str - String a sanitizar
 * @returns {string} String sanitizado
 */
const sanitizarString = (str) => {
    if (typeof str !== 'string') return str;
    return str
        .replace(/[<>]/g, '') // Remover < y >
        .replace(/['"]/g, '') // Remover comillas
        .replace(/[;]/g, '') // Remover punto y coma
        .replace(/--/g, '') // Remover comentarios SQL
        .replace(/\/\*/g, '') // Remover comentarios de bloque
        .replace(/\*\//g, '') // Remover fin de comentarios de bloque
        .trim();
};

/**
 * Validar nombres de tabla permitidos
 * @param {string} tableName - Nombre de la tabla
 * @returns {boolean} True si es válida
 */
const validarNombreTabla = (tableName) => {
    const tablasPermitidas = [
        'categoria', 'producto', 'proveedor', 
        'entrada_inventario', 'salida_inventario'
    ];
    return tablasPermitidas.includes(tableName.toLowerCase());
};

// ===============================================
// FUNCIONES DE AUTENTICACIÓN
// ===============================================

/**
 * Crear hash de contraseña
 * @param {string} password - Contraseña en texto plano
 * @returns {Promise<string>} Hash de la contraseña
 */
const crearHashContraseña = async (password) => {
    return await bcrypt.hash(password, CONFIGURACION_SEGURIDAD.BCRYPT_ROUNDS);
};

/**
 * Verificar contraseña
 * @param {string} password - Contraseña en texto plano
 * @param {string} hash - Hash almacenado
 * @returns {Promise<boolean>} True si coincide
 */
const verificarContraseña = async (password, hash) => {
    return await bcrypt.compare(password, hash);
};

/**
 * Generar token JWT
 * @param {Object} user - Objeto usuario
 * @returns {string} Token JWT
 */
const generarToken = (user) => {
    return jwt.sign(
        { 
            id: user.id, 
            username: user.username,
            role: user.role || 'user'
        },
        CONFIGURACION_SEGURIDAD.JWT_SECRET,
        { expiresIn: CONFIGURACION_SEGURIDAD.JWT_EXPIRES_IN }
    );
};

/**
 * Middleware para verificar JWT
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 * @param {Function} next - Next middleware
 */
const verificarToken = (req, res, next) => {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Token de acceso requerido'
        });
    }

    try {
        const decoded = jwt.verify(token, CONFIGURACION_SEGURIDAD.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        res.status(401).json({
            success: false,
            message: 'Token inválido o expirado'
        });
    }
};

// ===============================================
// CONFIGURACIÓN SSL
// ===============================================

/**
 * Crear certificados SSL autofirmados (solo para desarrollo)
 * @returns {Object|null} Opciones SSL o null si no están disponibles
 */
const crearCertificadosSSL = () => {
    const keyPath = './ssl/private-key.pem';
    const certPath = './ssl/certificate.pem';
    
    if (!fs.existsSync('./ssl')) {
        fs.mkdirSync('./ssl');
    }
    
    if (!fs.existsSync(keyPath) || !fs.existsSync(certPath)) {
        console.log('⚠️  Generando certificados SSL autofirmados para desarrollo...');
        return null;
    }
    
    return {
        key: fs.readFileSync(keyPath),
        cert: fs.readFileSync(certPath)
    };
};

// ===============================================
// EXPORTS
// ===============================================
module.exports = {
    CONFIGURACION_SEGURIDAD,
    limitadorAutenticacion,
    limitadorGeneral,
    configuracionHelmet,
    validacionLogin,
    validacionRegistro,
    validarEntrada,
    sanitizarString,
    validarNombreTabla,
    crearHashContraseña,
    verificarContraseña,
    generarToken,
    verificarToken,
    crearCertificadosSSL
};