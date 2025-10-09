# 🚀 INSTRUCCIONES COMPLETAS - SISTEMA DE INVENTARIO

## **PASO 1: Exportar Certificado desde IIS**

### **1.1 Abrir IIS Manager**
- Presiona `Windows + R`
- Escribe `inetmgr` y presiona Enter
- Se abrirá el Administrador de Internet Information Services (IIS)

### **1.2 Exportar Certificado**
1. En el panel izquierdo, selecciona tu servidor (SRV-DC01)
2. Haz doble clic en **"Certificados de servidor"**
3. Encuentra el certificado **"tp_redes_admin_inventario"**
4. Haz clic derecho sobre el certificado
5. Selecciona **"Exportar..."**
6. En el diálogo de exportación:
   - **Archivo:** `C:\Users\emanu\Desktop\TP REDES\ssl-certificates-valid\certificate.pfx`
   - **Contraseña:** **DEJAR VACÍO** (no poner contraseña)
   - **Exportar clave privada:** ✅ Marcar
7. Haz clic en **"Aceptar"**

## **PASO 2: Verificar Archivos del Sistema**

### **2.1 Estructura de Archivos**
Asegúrate de tener estos archivos:
```
C:\Users\emanu\Desktop\TP REDES\
├── server.js                    ✅ Servidor principal
├── package.json                 ✅ Dependencias
├── public\
│   ├── index.html              ✅ Panel principal
│   ├── login.html              ✅ Página de login
│   ├── inventario.html         ✅ Gestión de inventario
│   ├── admin-usuarios.html     ✅ Administración de usuarios
│   ├── script.js               ✅ JavaScript del cliente
│   └── styles.css              ✅ Estilos CSS
├── ssl-certificates-valid\
│   └── certificate.pfx         ⚠️  Exportar desde IIS
└── ssl-package-tp_redes_admin_inventario\
    ├── install-certificate.bat ✅ Script de instalación
    └── README.md               ✅ Documentación
```

## **PASO 3: Iniciar el Sistema**

### **3.1 Iniciar Servidor**
```bash
# En PowerShell, navegar al directorio
cd "C:\Users\emanu\Desktop\TP REDES"

# Instalar dependencias (si es necesario)
npm install

# Iniciar servidor
npm start
```

### **3.2 Verificar Funcionamiento**
- **HTTP:** http://localhost:3000
- **HTTPS:** https://localhost:3443 (después de exportar certificado)

## **PASO 4: Configurar Base de Datos**

### **4.1 Verificar Conexión SQL Server**
El servidor ya está configurado para:
- **Servidor:** 192.168.0.100
- **Puerto:** 1433
- **Base de datos:** Redes
- **Usuario:** ema
- **Encriptación:** Habilitada

### **4.2 Crear Tablas (si es necesario)**
El sistema creará automáticamente las tablas necesarias.

## **PASO 5: Usar el Sistema**

### **5.1 Acceder al Sistema**
1. Abre tu navegador
2. Ve a: `http://localhost:3000` o `https://localhost:3443`
3. Inicia sesión con:
   - **Usuario:** admin
   - **Contraseña:** Admin123!

### **5.2 Funcionalidades Disponibles**
- ✅ **Ver Resumen** - Estadísticas del inventario
- ✅ **Gestión de Inventario** - CRUD completo de productos
- ✅ **Explorar Datos** - Ver tablas de la base de datos
- ✅ **Probar Conexión** - Verificar estado de SQL Server
- ✅ **Admin Usuarios** - Gestionar usuarios del sistema

## **PASO 6: Gestión de Inventario**

### **6.1 Acceder a Inventario**
1. En el panel principal, haz clic en **"Gestión de Inventario"**
2. Se abrirá la página de gestión completa

### **6.2 Operaciones Disponibles**
- **Ver inventario actual** - Tabla con todos los productos
- **Agregar nuevos productos** - Formulario completo
- **Actualizar cantidad** - Modal de actualización de stock
- **Eliminar productos** - Eliminación segura
- **Exportar datos** - Descargar CSV

## **PASO 7: Solución de Problemas**

### **7.1 Error de Certificado**
Si aparece error de certificado:
1. Exporta el certificado desde IIS (PASO 1)
2. Asegúrate de que esté en `ssl-certificates-valid\certificate.pfx`
3. Reinicia el servidor

### **7.2 Error de Conexión SQL Server**
Si no puede conectar a SQL Server:
1. Verifica que el servidor 192.168.0.100 esté disponible
2. Verifica que SQL Server esté ejecutándose
3. Verifica que el puerto 1433 esté abierto

### **7.3 Error de Puerto en Uso**
Si el puerto 3000 o 3443 está ocupado:
```bash
# Verificar procesos
netstat -ano | findstr :3000
netstat -ano | findstr :3443

# Terminar proceso (reemplazar PID)
taskkill /PID [número_del_proceso] /F
```

## **PASO 8: Configuración para Producción**

### **8.1 Configurar Firewall**
- Abrir puerto 3000 (HTTP)
- Abrir puerto 3443 (HTTPS)
- Abrir puerto 1433 (SQL Server)

### **8.2 Configurar IIS (Opcional)**
- Crear sitio web en IIS
- Configurar binding para HTTPS
- Usar el certificado exportado

## **🎯 RESUMEN DE URLs**

- **Panel Principal:** http://localhost:3000
- **HTTPS (con certificado):** https://localhost:3443
- **Gestión de Inventario:** http://localhost:3000/inventario.html
- **Admin Usuarios:** http://localhost:3000/admin-usuarios.html
- **Login:** http://localhost:3000/login.html

## **📞 CREDENCIALES DE PRUEBA**

- **Usuario:** admin
- **Contraseña:** Admin123!

---

**¡Sistema listo para usar!** 🚀
