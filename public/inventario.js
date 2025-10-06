// ===============================================
// GESTIÓN DE INVENTARIO - SISTEMA DE REDES
// ===============================================

// Variables globales
let currentUser = null;
let authToken = null;
let inventoryData = [];
let categories = [];
let providers = [];

// ===============================================
// INICIALIZACIÓN
// ===============================================

document.addEventListener('DOMContentLoaded', function() {
    checkAuthentication();
    loadInventory();
    loadCategories();
    loadProviders();
});

// ===============================================
// AUTENTICACIÓN
// ===============================================

/**
 * Verificar autenticación del usuario
 */
async function checkAuthentication() {
    const token = localStorage.getItem('authToken');
    if (!token) {
        window.location.href = '/login.html';
        return;
    }
    
    try {
        const response = await fetch('/api/auth/verify', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            currentUser = data.user;
            authToken = token;
        } else {
            localStorage.removeItem('authToken');
            window.location.href = '/login.html';
        }
    } catch (error) {
        console.error('Error verificando autenticación:', error);
        localStorage.removeItem('authToken');
        window.location.href = '/login.html';
    }
}

/**
 * Obtener headers de autenticación
 */
function getAuthHeaders() {
    return {
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
    };
}

// ===============================================
// CARGA DE DATOS
// ===============================================

/**
 * Cargar inventario completo
 */
async function loadInventory() {
    const contentDiv = document.getElementById('inventoryContent');
    if (!contentDiv) return;
    
    contentDiv.innerHTML = '<div class="loading"><div class="spinner"></div>Cargando inventario...</div>';
    
    try {
        const response = await fetch('/api/get-productos', {
            headers: getAuthHeaders()
        });
        const result = await response.json();
        
        if (result.success) {
            inventoryData = result.data;
            displayInventory(inventoryData);
            updateStats(inventoryData);
        } else {
            contentDiv.innerHTML = `<div class="error">Error al cargar inventario: ${result.message}</div>`;
        }
    } catch (error) {
        contentDiv.innerHTML = `<div class="error">Error de conexión: ${error.message}</div>`;
    }
}

/**
 * Cargar categorías
 */
async function loadCategories() {
    try {
        const response = await fetch('/api/get-categorias', {
            headers: getAuthHeaders()
        });
        const result = await response.json();
        
        if (result.success) {
            categories = result.data;
            updateCategorySelect();
        }
    } catch (error) {
        console.error('Error cargando categorías:', error);
    }
}

/**
 * Cargar proveedores
 */
async function loadProviders() {
    try {
        const response = await fetch('/api/get-proveedores', {
            headers: getAuthHeaders()
        });
        const result = await response.json();
        
        if (result.success) {
            providers = result.data;
            updateProviderSelect();
        }
    } catch (error) {
        console.error('Error cargando proveedores:', error);
    }
}

// ===============================================
// VISUALIZACIÓN DE DATOS
// ===============================================

/**
 * Mostrar inventario en tabla
 */
function displayInventory(products) {
    const contentDiv = document.getElementById('inventoryContent');
    if (!contentDiv) return;
    
    if (!products || products.length === 0) {
        contentDiv.innerHTML = `
            <div style="text-align: center; padding: 3rem; color: #6c757d;">
                <h3>No hay productos en el inventario</h3>
                <p>Haz clic en "Agregar Producto" para comenzar</p>
            </div>
        `;
        return;
    }
    
    let html = `
        <table class="inventory-table">
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Categoría</th>
                    <th>Precio</th>
                    <th>Stock</th>
                    <th>Stock Mín.</th>
                    <th>Proveedor</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    products.forEach(product => {
        const category = categories.find(c => c.id === product.categoria_id);
        const provider = providers.find(p => p.id === product.proveedor_id);
        const stockStatus = getStockStatus(product.stock, product.stock_minimo);
        
        html += `
            <tr>
                <td>${product.id}</td>
                <td>
                    <strong>${product.nombre}</strong>
                    ${product.descripcion ? `<br><small style="color: #6c757d;">${product.descripcion}</small>` : ''}
                </td>
                <td>${category ? category.nombre : 'Sin categoría'}</td>
                <td>$${parseFloat(product.precio || 0).toFixed(2)}</td>
                <td><strong>${product.stock || 0}</strong></td>
                <td>${product.stock_minimo || 0}</td>
                <td>${provider ? provider.nombre : 'Sin proveedor'}</td>
                <td>${stockStatus}</td>
                <td>
                    <div class="product-actions">
                        <button onclick="showStockModal(${product.id})" class="btn btn-primary btn-sm">
                            Actualizar Stock
                        </button>
                        <button onclick="editProduct(${product.id})" class="btn btn-warning btn-sm">
                            Editar
                        </button>
                        <button onclick="deleteProduct(${product.id})" class="btn btn-danger btn-sm">
                            Eliminar
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
    
    html += '</tbody></table>';
    contentDiv.innerHTML = html;
}

/**
 * Obtener estado del stock
 */
function getStockStatus(stock, minStock) {
    if (stock === 0) {
        return '<span style="color: #dc3545; font-weight: bold;">Agotado</span>';
    } else if (stock <= minStock) {
        return '<span style="color: #ffc107; font-weight: bold;">Bajo Stock</span>';
    } else {
        return '<span style="color: #28a745; font-weight: bold;">Disponible</span>';
    }
}

/**
 * Actualizar estadísticas
 */
function updateStats(products) {
    const totalProducts = products.length;
    const totalStock = products.reduce((sum, p) => sum + (parseInt(p.stock) || 0), 0);
    const totalValue = products.reduce((sum, p) => sum + ((parseFloat(p.precio) || 0) * (parseInt(p.stock) || 0)), 0);
    const lowStock = products.filter(p => (parseInt(p.stock) || 0) <= (parseInt(p.stock_minimo) || 0)).length;
    
    document.getElementById('totalProducts').textContent = totalProducts;
    document.getElementById('totalStock').textContent = totalStock;
    document.getElementById('totalValue').textContent = `$${totalValue.toFixed(2)}`;
    document.getElementById('lowStock').textContent = lowStock;
}

// ===============================================
// GESTIÓN DE MODALES
// ===============================================

/**
 * Mostrar modal para agregar producto
 */
function showAddProductModal() {
    document.getElementById('modalTitle').textContent = 'Agregar Producto';
    document.getElementById('productForm').reset();
    document.getElementById('productModal').style.display = 'block';
}

/**
 * Cerrar modal de producto
 */
function closeModal() {
    document.getElementById('productModal').style.display = 'none';
}

/**
 * Mostrar modal para actualizar stock
 */
function showStockModal(productId) {
    const product = inventoryData.find(p => p.id === productId);
    if (!product) return;
    
    document.getElementById('stockProductId').value = productId;
    document.getElementById('stockProductName').value = product.nombre;
    document.getElementById('stockCurrent').value = product.stock || 0;
    document.getElementById('stockChange').value = '';
    document.getElementById('stockReason').value = 'entrada';
    
    document.getElementById('stockModal').style.display = 'block';
}

/**
 * Cerrar modal de stock
 */
function closeStockModal() {
    document.getElementById('stockModal').style.display = 'none';
}

// ===============================================
// ACTUALIZACIÓN DE SELECTS
// ===============================================

/**
 * Actualizar select de categorías
 */
function updateCategorySelect() {
    const select = document.getElementById('productCategory');
    if (!select) return;
    
    select.innerHTML = '<option value="">Seleccionar categoría...</option>';
    categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category.id;
        option.textContent = category.nombre;
        select.appendChild(option);
    });
}

/**
 * Actualizar select de proveedores
 */
function updateProviderSelect() {
    const select = document.getElementById('productProvider');
    if (!select) return;
    
    select.innerHTML = '<option value="">Seleccionar proveedor...</option>';
    providers.forEach(provider => {
        const option = document.createElement('option');
        option.value = provider.id;
        option.textContent = provider.nombre;
        select.appendChild(option);
    });
}

// ===============================================
// GESTIÓN DE PRODUCTOS
// ===============================================

/**
 * Enviar formulario de producto
 */
document.getElementById('productForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const formData = new FormData(this);
    const productData = Object.fromEntries(formData.entries());
    
    // Convertir campos numéricos
    productData.precio = parseFloat(productData.precio);
    productData.stock = parseInt(productData.stock);
    productData.stock_minimo = parseInt(productData.stock_minimo);
    productData.categoria_id = parseInt(productData.categoria_id);
    if (productData.proveedor_id) {
        productData.proveedor_id = parseInt(productData.proveedor_id);
    }
    
    try {
        const response = await fetch('/api/productos', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(productData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showMessage('Producto agregado exitosamente', 'success');
            closeModal();
            loadInventory();
        } else {
            showMessage(`Error: ${result.message}`, 'error');
        }
    } catch (error) {
        showMessage(`Error de conexión: ${error.message}`, 'error');
    }
});

/**
 * Enviar formulario de stock
 */
document.getElementById('stockForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const formData = new FormData(this);
    const stockData = {
        producto_id: parseInt(formData.get('producto_id')),
        cambio: parseInt(formData.get('cambio')),
        motivo: formData.get('motivo')
    };
    
    try {
        const response = await fetch('/api/productos/stock', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(stockData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showMessage('Stock actualizado exitosamente', 'success');
            closeStockModal();
            loadInventory();
        } else {
            showMessage(`Error: ${result.message}`, 'error');
        }
    } catch (error) {
        showMessage(`Error de conexión: ${error.message}`, 'error');
    }
});

/**
 * Editar producto
 */
function editProduct(productId) {
    const product = inventoryData.find(p => p.id === productId);
    if (!product) return;
    
    document.getElementById('modalTitle').textContent = 'Editar Producto';
    document.getElementById('productName').value = product.nombre;
    document.getElementById('productDescription').value = product.descripcion || '';
    document.getElementById('productCategory').value = product.categoria_id || '';
    document.getElementById('productPrice').value = product.precio || '';
    document.getElementById('productStock').value = product.stock || '';
    document.getElementById('productMinStock').value = product.stock_minimo || '';
    document.getElementById('productProvider').value = product.proveedor_id || '';
    
    document.getElementById('productModal').style.display = 'block';
}

/**
 * Eliminar producto
 */
async function deleteProduct(productId) {
    if (!confirm('¿Estás seguro de que quieres eliminar este producto?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/productos/${productId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        const result = await response.json();
        
        if (result.success) {
            showMessage('Producto eliminado exitosamente', 'success');
            loadInventory();
        } else {
            showMessage(`Error: ${result.message}`, 'error');
        }
    } catch (error) {
        showMessage(`Error de conexión: ${error.message}`, 'error');
    }
}

// ===============================================
// FUNCIONES AUXILIARES
// ===============================================

/**
 * Mostrar mensaje
 */
function showMessage(message, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = type;
    messageDiv.textContent = message;
    
    const container = document.querySelector('.inventory-container');
    container.insertBefore(messageDiv, container.firstChild);
    
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}

/**
 * Exportar inventario
 */
function exportInventory() {
    if (!inventoryData || inventoryData.length === 0) {
        showMessage('No hay datos para exportar', 'error');
        return;
    }
    
    const csvContent = generateCSV(inventoryData);
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventario_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
}

/**
 * Generar CSV
 */
function generateCSV(data) {
    const headers = ['ID', 'Nombre', 'Descripción', 'Categoría', 'Precio', 'Stock', 'Stock Mínimo', 'Proveedor'];
    const rows = data.map(product => {
        const category = categories.find(c => c.id === product.categoria_id);
        const provider = providers.find(p => p.id === product.proveedor_id);
        
        return [
            product.id,
            `"${product.nombre}"`,
            `"${product.descripcion || ''}"`,
            `"${category ? category.nombre : ''}"`,
            product.precio || 0,
            product.stock || 0,
            product.stock_minimo || 0,
            `"${provider ? provider.nombre : ''}"`
        ].join(',');
    });
    
    return [headers.join(','), ...rows].join('\n');
}

/**
 * Volver al panel principal
 */
function goBack() {
    window.location.href = '/index.html';
}

// Cerrar modales al hacer clic fuera
window.onclick = function(event) {
    const productModal = document.getElementById('productModal');
    const stockModal = document.getElementById('stockModal');
    
    if (event.target === productModal) {
        closeModal();
    }
    if (event.target === stockModal) {
        closeStockModal();
    }
}
