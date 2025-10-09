# 👥 Administración de Usuarios

## Descripción
El sistema de administración de usuarios permite a los administradores gestionar todos los usuarios del sistema, incluyendo la creación, edición, eliminación y visualización de usuarios.

## Acceso
- **URL**: `http://localhost:3000/admin-usuarios`
- **Permisos**: Solo usuarios con rol `admin`
- **Autenticación**: Requiere token JWT válido

## Funcionalidades

### 📊 Dashboard de Estadísticas
- **Total de Usuarios**: Número total de usuarios registrados
- **Usuarios Activos**: Usuarios con estado activo
- **Administradores**: Número de usuarios con rol admin
- **Usuarios Bloqueados**: Usuarios con 5+ intentos de login fallidos

### 🔍 Búsqueda y Filtrado
- **Búsqueda por texto**: Filtrar por nombre de usuario, email o rol
- **Búsqueda en tiempo real**: Resultados instantáneos
- **Limpiar filtros**: Restaurar vista completa

### 👤 Gestión de Usuarios

#### Crear Usuario
- **Campos requeridos**:
  - Nombre de usuario (3-50 caracteres, solo letras, números y _)
  - Email (formato válido)
  - Contraseña (mínimo 8 caracteres con mayúscula, minúscula, número y símbolo)
  - Rol (usuario o administrador)

#### Editar Usuario
- **Campos editables**:
  - Nombre de usuario
  - Email
  - Contraseña (opcional, solo si se desea cambiar)
  - Rol
  - Estado (activo/inactivo)

#### Eliminar Usuario
- **Restricciones**:
  - No se puede eliminar el propio usuario
  - Solo administradores pueden eliminar usuarios
  - Confirmación requerida antes de eliminar

### 🔐 Seguridad

#### Validaciones
- **Nombres de usuario**: Únicos, solo caracteres alfanuméricos y guiones bajos
- **Emails**: Únicos, formato válido
- **Contraseñas**: Cumplen políticas de seguridad
- **Roles**: Solo 'user' o 'admin'

#### Protecciones
- **Autenticación JWT**: Todas las operaciones requieren token válido
- **Autorización**: Solo administradores pueden acceder
- **Sanitización**: Todas las entradas son sanitizadas
- **Rate Limiting**: Protección contra abuso

## API Endpoints

### GET `/api/auth/usuarios`
Obtiene la lista de todos los usuarios (solo admin).

**Headers**:
```
Authorization: Bearer <token>
```

**Respuesta**:
```json
{
  "success": true,
  "usuarios": [
    {
      "id": 1,
      "username": "admin",
      "email": "admin@sistema.com",
      "role": "admin",
      "created_at": "2025-01-27T10:00:00.000Z",
      "last_login": "2025-01-27T15:30:00.000Z",
      "is_active": true,
      "login_attempts": 0
    }
  ]
}
```

### POST `/api/auth/usuarios`
Crea un nuevo usuario (solo admin).

**Headers**:
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Body**:
```json
{
  "username": "nuevo_usuario",
  "email": "usuario@email.com",
  "password": "Password123!",
  "role": "user"
}
```

### PUT `/api/auth/usuarios/:id`
Actualiza un usuario existente (solo admin).

**Headers**:
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Body**:
```json
{
  "username": "usuario_actualizado",
  "email": "nuevo@email.com",
  "role": "admin",
  "is_active": true
}
```

### DELETE `/api/auth/usuarios/:id`
Elimina un usuario (solo admin).

**Headers**:
```
Authorization: Bearer <token>
```

## Interfaz de Usuario

### Tabla de Usuarios
- **Columnas**:
  - ID: Identificador único
  - Usuario: Nombre de usuario
  - Email: Dirección de correo
  - Rol: Badge con color según el rol
  - Estado: Badge activo/inactivo
  - Último Login: Fecha y hora del último acceso
  - Fecha Creación: Cuándo se creó la cuenta
  - Acciones: Botones para editar y eliminar

### Modal de Usuario
- **Formulario responsivo** con validación en tiempo real
- **Campos dinámicos** según si es creación o edición
- **Validación visual** de campos requeridos
- **Mensajes de error** claros y específicos

## Roles y Permisos

### Administrador (`admin`)
- ✅ Ver todos los usuarios
- ✅ Crear nuevos usuarios
- ✅ Editar cualquier usuario
- ✅ Eliminar usuarios (excepto propio)
- ✅ Cambiar roles de usuarios
- ✅ Activar/desactivar usuarios

### Usuario (`user`)
- ❌ No puede acceder a la administración
- ✅ Solo puede ver su propio perfil
- ✅ Solo puede editar su propia información

## Seguridad Implementada

### Autenticación
- **JWT Tokens**: Autenticación basada en tokens
- **Expiración**: Tokens expiran en 24 horas
- **Verificación**: Cada request verifica el token

### Autorización
- **Middleware de verificación**: Todas las rutas protegidas
- **Verificación de rol**: Solo admins pueden administrar usuarios
- **Protección de rutas**: Acceso denegado si no es admin

### Validación de Datos
- **Sanitización**: Limpieza de entradas maliciosas
- **Validación de tipos**: Verificación de tipos de datos
- **Validación de formato**: Emails, contraseñas, etc.
- **Prevención SQL Injection**: Consultas parametrizadas

### Rate Limiting
- **Límite general**: 100 requests por 15 minutos
- **Límite de autenticación**: 5 intentos por 15 minutos
- **Protección DDoS**: Prevención de ataques de denegación

## Uso

### Acceder a la Administración
1. Iniciar sesión como administrador
2. Hacer clic en "👥 Admin Usuarios" en el panel principal
3. O navegar directamente a `/admin-usuarios`

### Crear un Usuario
1. Hacer clic en "➕ Nuevo Usuario"
2. Completar el formulario
3. Hacer clic en "Guardar"

### Editar un Usuario
1. Hacer clic en el botón "✏️" en la fila del usuario
2. Modificar los campos deseados
3. Hacer clic en "Guardar"

### Eliminar un Usuario
1. Hacer clic en el botón "🗑️" en la fila del usuario
2. Confirmar la eliminación
3. El usuario será eliminado permanentemente

## Solución de Problemas

### Error: "Acceso denegado"
- Verificar que el usuario tenga rol `admin`
- Verificar que el token JWT sea válido
- Intentar cerrar sesión y volver a iniciar

### Error: "Usuario no encontrado"
- Verificar que el ID del usuario sea correcto
- Verificar que el usuario no haya sido eliminado
- Recargar la lista de usuarios

### Error: "Email ya existe"
- Verificar que el email no esté en uso
- Usar un email diferente
- Verificar la lista de usuarios existentes

## Monitoreo

### Logs de Seguridad
- Intentos de acceso no autorizados
- Creación/edición/eliminación de usuarios
- Cambios de roles
- Actividades sospechosas

### Métricas
- Número de usuarios por rol
- Usuarios activos vs inactivos
- Frecuencia de cambios de usuarios
- Intentos de acceso fallidos

## Mejores Prácticas

### Para Administradores
- Revisar regularmente la lista de usuarios
- Eliminar cuentas inactivas
- Monitorear intentos de acceso fallidos
- Mantener roles apropiados
- Usar contraseñas seguras

### Para el Sistema
- Realizar backups regulares de la base de datos
- Monitorear logs de seguridad
- Mantener el sistema actualizado
- Implementar auditorías regulares

