/**
 * ===============================================
 * SERVIDOR HTTPS - SISTEMA DE INVENTARIO
 * ===============================================
 * 
 * Servidor HTTPS para el sistema de gestión de inventario
 * con certificados SSL autofirmados para desarrollo.
 * 
 * Autor: Emanuel
 * Fecha: 2025
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

// ===============================================
// CONFIGURACIÓN SSL
// ===============================================

/**
 * Crear certificados SSL autofirmados para desarrollo
 */
function crearCertificadosSSL() {
    const sslDir = './ssl';
    const keyPath = path.join(sslDir, 'private-key.pem');
    const certPath = path.join(sslDir, 'certificate.pem');
    
    // Crear directorio ssl si no existe
    if (!fs.existsSync(sslDir)) {
        fs.mkdirSync(sslDir, { recursive: true });
    }
    
    // Verificar si los certificados ya existen
    if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
        console.log('✅ Certificados SSL encontrados');
        return {
            key: fs.readFileSync(keyPath),
            cert: fs.readFileSync(certPath)
        };
    }
    
    console.log('⚠️  Generando certificados SSL autofirmados...');
    console.log('   Esto puede tomar unos segundos...');
    
    // Generar certificados usando OpenSSL
    const { execSync } = require('child_process');
    
    try {
        // Generar clave privada
        execSync(`openssl genrsa -out "${keyPath}" 2048`, { stdio: 'pipe' });
        
        // Generar certificado autofirmado
        execSync(`openssl req -new -x509 -key "${keyPath}" -out "${certPath}" -days 365 -subj "/C=AR/ST=BA/L=BA/O=Desarrollo/OU=IT/CN=localhost"`, { stdio: 'pipe' });
        
        console.log('✅ Certificados SSL generados exitosamente');
        return {
            key: fs.readFileSync(keyPath),
            cert: fs.readFileSync(certPath)
        };
    } catch (error) {
        console.error('❌ Error generando certificados SSL:', error.message);
        console.log('💡 Asegúrate de tener OpenSSL instalado en tu sistema');
        return null;
    }
}

// ===============================================
// CONFIGURACIÓN DEL SERVIDOR HTTPS
// ===============================================

/**
 * Crear servidor HTTPS
 * @param {Object} app - Aplicación Express
 * @param {number} port - Puerto del servidor
 * @returns {Object} Servidor HTTPS
 */
function crearServidorHTTPS(app, port = 3443) {
    const sslOptions = crearCertificadosSSL();
    
    if (!sslOptions) {
        console.error('❌ No se pudieron crear los certificados SSL');
        return null;
    }
    
    const server = https.createServer(sslOptions, app);
    
    server.listen(port, () => {
        console.log('\n' + '='.repeat(50));
        console.log('🔒 SERVIDOR HTTPS INICIADO CORRECTAMENTE');
        console.log('='.repeat(50));
        console.log(`📊 Panel principal: https://localhost:${port}`);
        console.log(`🔐 Certificados: Autofirmados (desarrollo)`);
        console.log(`⚠️  Advertencia: El navegador mostrará una advertencia de seguridad`);
        console.log(`   Haz clic en "Avanzado" y "Continuar a localhost"`);
        console.log('='.repeat(50) + '\n');
    });
    
    // Manejo de errores del servidor HTTPS
    server.on('error', (error) => {
        if (error.code === 'EADDRINUSE') {
            console.error(`❌ Puerto ${port} ya está en uso`);
        } else {
            console.error('❌ Error del servidor HTTPS:', error);
        }
    });
    
    return server;
}

module.exports = {
    crearServidorHTTPS,
    crearCertificadosSSL
};

