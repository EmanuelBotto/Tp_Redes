/**
 * ===============================================
 * SCRIPT PRINCIPAL DEL FRONTEND
 * ===============================================
 * 
 * Maneja la autenticación, carga de datos y
 * interacción con la API del sistema de inventario.
 */

// ===============================================
// VARIABLES GLOBALES
// ===============================================
let currentUser = null;
let authToken = null;

// ===============================================
// INICIALIZACIÓN
// ===============================================

/**
 * Inicializar la aplicación al cargar la página
 */
window.addEventListener('load', function() {
    checkAuthentication();
    updateConnectionStatus();
    
    // Limpiar contenedores de resultados
    const resumenResult = document.getElementById('resumenResult');
    const connectionResult = document.getElementById('connectionResult');
    if (resumenResult) resumenResult.innerHTML = '';
    if (connectionResult) connectionResult.innerHTML = '';
});

// ===============================================
// AUTENTICACIÓN
// ===============================================

/**
 * Verificar si el usuario está autenticado
 * Redirige al login si no hay token válido
 */
async function checkAuthentication() {
    const token = localStorage.getItem('authToken');
    if (!token) {
        window.location.href = '/login';
        return;
    }
    
    try {
        const response = await fetch('/api/auth/verify', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const result = await response.json();
            currentUser = result.user;
            authToken = token;
            updateUIForAuthenticatedUser();
        } else {
            // Token inválido, limpiar y redirigir
            localStorage.removeItem('authToken');
            window.location.href = '/login';
        }
    } catch (error) {
        console.error('Error verificando autenticación:', error);
        localStorage.removeItem('authToken');
        window.location.href = '/login';
    }
}

/**
 * Actualizar la interfaz para usuario autenticado
 * Muestra información del usuario y botones de administración
 */
function updateUIForAuthenticatedUser() {
    const userDisplay = document.getElementById('userDisplay');
    const adminBtn = document.getElementById('adminBtn');
    const adminBtnBar = document.getElementById('adminBtnBar');
    
    if (userDisplay && currentUser) {
        userDisplay.textContent = `${currentUser.username} (${currentUser.role})`;
    }
    
    if (currentUser && currentUser.role === 'admin') {
        if (adminBtn) adminBtn.style.display = 'inline-flex';
        if (adminBtnBar) adminBtnBar.style.display = 'inline-flex';
    }
}

/**
 * Cerrar sesión del usuario
 */
function logout() {
    localStorage.removeItem('authToken');
    window.location.href = '/login';
}

/**
 * Navegar a la página de administración de usuarios
 */
function irAAdminUsuarios() {
    window.location.href = '/admin-usuarios';
}

/**
 * Navegar a la página de gestión de inventario
 */
function goToInventory() {
    window.location.href = '/inventario.html';
}

/**
 * Obtener headers de autenticación para las peticiones API
 * @returns {Object} Headers con token de autorización
 */
function getAuthHeaders() {
    return {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
    };
}

// ===============================================
// GESTIÓN DE INTERFAZ
// ===============================================

/**
 * Mostrar sección de exploración de datos
 */
function showTableSection() {
    clearAllResults();
    
    const dataSection = document.getElementById('dataSection');
    if (dataSection) {
        dataSection.style.display = 'block';
        dataSection.scrollIntoView({ behavior: 'smooth' });
        
        // Cargar las tablas disponibles automáticamente
        loadAvailableTables();
    }
}

/**
 * Ocultar sección de exploración de datos
 */
function hideTableSection() {
    const dataSection = document.getElementById('dataSection');
    if (dataSection) {
        dataSection.style.display = 'none';
    }
}

/**
 * Actualizar estado de conexión
 */
async function updateConnectionStatus() {
    const statusElement = document.getElementById('connectionStatus');
    const statusSidebar = document.getElementById('connectionStatusSidebar');
    
    try {
        const response = await fetch('/test-connection');
        const result = await response.json();
        
        if (result.success) {
            if (statusElement) {
                statusElement.textContent = 'Conectado';
                statusElement.className = 'status-indicator connected';
            }
            if (statusSidebar) {
                statusSidebar.textContent = 'Conectado';
                statusSidebar.className = 'text-success';
            }
        } else {
            if (statusElement) {
                statusElement.textContent = 'Desconectado';
                statusElement.className = 'status-indicator disconnected';
            }
            if (statusSidebar) {
                statusSidebar.textContent = 'Desconectado';
                statusSidebar.className = 'text-danger';
            }
        }
    } catch (error) {
        if (statusElement) {
            statusElement.textContent = 'Error de conexión';
            statusElement.className = 'status-indicator disconnected';
        }
        if (statusSidebar) {
            statusSidebar.textContent = 'Error de conexión';
            statusSidebar.className = 'text-danger';
        }
    }
}

// ===============================================
// PRUEBAS DE CONEXIÓN
// ===============================================

/**
 * Probar conexión a la base de datos
 */
async function testConnection() {
    clearAllResults();
    
    const resultDiv = document.getElementById('connectionResult');
    if (!resultDiv) return;
    
    resultDiv.innerHTML = '<div class="loading"><div class="spinner"></div>Probando conexión...</div>';
    
    try {
        const response = await fetch('/test-connection');
        const result = await response.json();
        const statusIcon = result.success ? '✓' : '✗';
        const statusClass = result.success ? 'success' : 'error';
        
        resultDiv.innerHTML = `
            <div class="result ${statusClass}">
                <h4>Estado de Conexión a Base de Datos</h4>
                <p><strong>${statusIcon} ${result.message}</strong></p>
                <p><small>Tipo: ${result.type}</small></p>
                <p><small>Servidor: 192.168.44.100:1433 | Base de datos: Redes</small></p>
            </div>
        `;
        
        // Actualizar estado en la interfaz
        updateConnectionStatus();
    } catch (error) {
        resultDiv.innerHTML = '<div class="result error"><h4>Error de Conexión</h4><p>✗ Error: ' + error.message + '</p></div>';
    }
}

/**
 * Cargar información detallada de las tablas
 */
async function loadTablesInfo() {
    clearAllResults();
    
    const resultDiv = document.getElementById('connectionResult');
    if (!resultDiv) return;
    
    resultDiv.innerHTML = '<div class="loading"><div class="spinner"></div>Cargando estructura de tablas...</div>';
    
    try {
        const response = await fetch('/get-tables-info');
        const result = await response.json();
        
        if (result.success) {
            let html = '<div class="result success"><h4>Estructura de Tablas de la Base de Datos</h4>';
            
            // Agrupar por tabla
            const tables = {};
            result.data.forEach(row => {
                if (!tables[row.table_name]) {
                    tables[row.table_name] = [];
                }
                tables[row.table_name].push(row);
            });
            
            Object.keys(tables).forEach(tableName => {
                html += `<h5 style="margin-top: 1.5rem; color: #2c3e50;">${tableName}</h5>`;
                html += '<table class="data-table"><thead><tr><th>Columna</th><th>Tipo de Dato</th><th>Nulable</th><th>Longitud Máxima</th></tr></thead><tbody>';
                tables[tableName].forEach(column => {
                    html += `<tr>
                        <td><strong>${column.column_name}</strong></td>
                        <td>${column.data_type}</td>
                        <td>${column.is_nullable === 'YES' ? 'Sí' : 'No'}</td>
                        <td>${column.max_length || '-'}</td>
                    </tr>`;
                });
                html += '</tbody></table>';
            });
            
            html += '</div>';
            resultDiv.innerHTML = html;
        } else {
            resultDiv.innerHTML = '<div class="result error">✗ Error: ' + result.message + '</div>';
        }
    } catch (error) {
        resultDiv.innerHTML = '<div class="result error">✗ Error: ' + error.message + '</div>';
    }
}

// ===============================================
// CARGA DE DATOS
// ===============================================

/**
 * Limpiar todos los contenedores de resultados
 */
function clearAllResults() {
    const resumenResult = document.getElementById('resumenResult');
    const connectionResult = document.getElementById('connectionResult');
    const dataSection = document.getElementById('dataSection');
    
    if (resumenResult) resumenResult.innerHTML = '';
    if (connectionResult) connectionResult.innerHTML = '';
    if (dataSection) dataSection.style.display = 'none';
}

/**
 * Cargar resumen del sistema de inventario
 */
async function loadResumen() {
    clearAllResults();
    
    const resultDiv = document.getElementById('resumenResult');
    if (!resultDiv) return;
    
    resultDiv.innerHTML = '<div class="loading"><div class="spinner"></div>Cargando resumen del inventario...</div>';
    
    try {
        const [categoriasRes, productosRes, proveedoresRes, entradasRes, salidasRes] = await Promise.all([
            fetch('/api/get-categorias', { headers: getAuthHeaders() }).then(r => r.json()),
            fetch('/api/get-productos', { headers: getAuthHeaders() }).then(r => r.json()),
            fetch('/api/get-proveedores', { headers: getAuthHeaders() }).then(r => r.json()),
            fetch('/api/get-entradas', { headers: getAuthHeaders() }).then(r => r.json()),
            fetch('/api/get-salidas', { headers: getAuthHeaders() }).then(r => r.json())
        ]);
        
        let html = '<div class="result success"><h4>Resumen del Sistema de Inventario</h4>';
        html += '<div class="status-grid" style="margin-top: 1rem;">';
        
        html += `<div class="status-item"><strong>Categorías</strong><br><span style="font-size: 1.5rem; color: #007bff; font-weight: bold;">${categoriasRes.success ? categoriasRes.data.length : 0}</span></div>`;
        html += `<div class="status-item"><strong>Productos</strong><br><span style="font-size: 1.5rem; color: #28a745; font-weight: bold;">${productosRes.success ? productosRes.data.length : 0}</span></div>`;
        html += `<div class="status-item"><strong>Proveedores</strong><br><span style="font-size: 1.5rem; color: #ffc107; font-weight: bold;">${proveedoresRes.success ? proveedoresRes.data.length : 0}</span></div>`;
        html += `<div class="status-item"><strong>Entradas</strong><br><span style="font-size: 1.5rem; color: #17a2b8; font-weight: bold;">${entradasRes.success ? entradasRes.data.length : 0}</span></div>`;
        html += `<div class="status-item"><strong>Salidas</strong><br><span style="font-size: 1.5rem; color: #dc3545; font-weight: bold;">${salidasRes.success ? salidasRes.data.length : 0}</span></div>`;
        
        if (productosRes.success && productosRes.data.length > 0) {
            const totalStock = productosRes.data.reduce((sum, p) => sum + (p.stock || 0), 0);
            const valorTotal = productosRes.data.reduce((sum, p) => sum + ((p.precio || 0) * (p.stock || 0)), 0);
            html += `<div class="status-item"><strong>Stock Total</strong><br><span style="font-size: 1.5rem; color: #6c757d; font-weight: bold;">${totalStock}</span><br><small>unidades</small></div>`;
            html += `<div class="status-item"><strong>Valor Total</strong><br><span style="font-size: 1.5rem; color: #6c757d; font-weight: bold;">$${valorTotal.toFixed(2)}</span></div>`;
        }
        
        html += '</div>';
        html += '<div style="margin-top: 1rem; padding: 1rem; background: #e9ecef; border-radius: 4px; font-size: 0.9rem;">';
        html += '<strong>Última actualización:</strong> ' + new Date().toLocaleString();
        html += '</div></div>';
        resultDiv.innerHTML = html;
    } catch (error) {
        resultDiv.innerHTML = '<div class="result error"><h4>Error al Cargar Resumen</h4><p>✗ Error: ' + error.message + '</p></div>';
    }
}

/**
 * Cargar lista de tablas disponibles
 */
async function loadAvailableTables() {
    try {
        const response = await fetch('/get-tables');
        const result = await response.json();
        
        if (result.success) {
            const buttonContainer = document.getElementById('tableButtons');
            if (buttonContainer) {
            buttonContainer.innerHTML = '';
            
                if (result.tables && result.tables.length > 0) {
                    // Filtrar la tabla de usuarios
                    const filteredTables = result.tables.filter(tableName => tableName !== 'usuarios');
                    
                    if (filteredTables.length > 0) {
                        filteredTables.forEach(tableName => {
                            const button = document.createElement('button');
                            button.className = 'btn btn-outline';
                            button.textContent = tableName;
                            button.onclick = () => loadTableData(tableName);
                            buttonContainer.appendChild(button);
                        });
                    } else {
                        buttonContainer.innerHTML = '<span class="text-muted">No hay tablas disponibles para explorar</span>';
                    }
                } else {
                    buttonContainer.innerHTML = '<span class="text-muted">No hay tablas disponibles</span>';
                }
            }
        } else {
            console.error('Error obteniendo tablas:', result.message);
            const buttonContainer = document.getElementById('tableButtons');
            if (buttonContainer) {
                buttonContainer.innerHTML = '<span class="text-danger">Error cargando tablas</span>';
            }
        }
    } catch (error) {
        console.error('Error cargando tablas:', error);
        const buttonContainer = document.getElementById('tableButtons');
        if (buttonContainer) {
            buttonContainer.innerHTML = '<span class="text-danger">Error de conexión</span>';
        }
    }
}

/**
 * Cargar datos de una tabla específica
 * @param {string} tableName - Nombre de la tabla
 */
async function loadTableData(tableName) {
    const tableDiv = document.getElementById('dataTable');
    if (!tableDiv) return;
    
    tableDiv.innerHTML = '<div class="loading"><div class="spinner"></div>Cargando datos de la tabla...</div>';
    
    try {
        const response = await fetch(`/api/get-table/${tableName}`, { 
            headers: getAuthHeaders() 
        });
        const result = await response.json();
        
        if (result.success) {
            if (result.data.length === 0) {
                tableDiv.innerHTML = `<div class="result error">No hay datos en la tabla '${tableName}'.</div>`;
            } else {
                let html = `<h4 style="margin-bottom: 1rem; color: #2c3e50;">Datos de la tabla: ${tableName}</h4>`;
                html += '<table class="data-table"><thead><tr>';
                
                // Crear encabezados dinámicamente
                const firstRow = result.data[0];
                Object.keys(firstRow).forEach(key => {
                    html += `<th>${key}</th>`;
                });
                html += '</tr></thead><tbody>';
                
                // Crear filas de datos
                result.data.forEach(row => {
                    html += '<tr>';
                    Object.values(row).forEach(value => {
                        let displayValue = value;
                        if (value instanceof Date) {
                            displayValue = new Date(value).toLocaleDateString();
                        } else if (value === null) {
                            displayValue = '-';
                        }
                        html += `<td>${displayValue}</td>`;
                    });
                    html += '</tr>';
                });
                
                html += '</tbody></table>';
                tableDiv.innerHTML = html;
            }
        } else {
            tableDiv.innerHTML = '<div class="result error">✗ Error: ' + result.message + '</div>';
        }
    } catch (error) {
        tableDiv.innerHTML = '<div class="result error">✗ Error: ' + error.message + '</div>';
    }
}