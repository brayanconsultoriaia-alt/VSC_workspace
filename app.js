// --- CAPA 1: CAPA DE DATOS (IndexedDB Storage) ---
class StorageService {
    constructor() {
        this.dbName = 'GSA_LocalStoreDB';
        this.dbVersion = 1;
        this.db = null;
    }

    init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);
            request.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('registros')) {
                    db.createObjectStore('registros', { keyPath: 'id', autoIncrement: true });
                }
            };
            request.onsuccess = (e) => { this.db = e.target.result; resolve(true); };
            request.onerror = (e) => reject(`Error en base de datos: ${e.target.error}`);
        });
    }

    async getAll(storeName) {
        return new Promise((resolve) => {
            const tx = this.db.transaction(storeName, 'readonly');
            const store = tx.objectStore(storeName);
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
        });
    }

    async save(storeName, data) {
        return new Promise((resolve) => {
            const tx = this.db.transaction(storeName, 'readwrite');
            const store = tx.objectStore(storeName);
            const request = store.put(data);
            request.onsuccess = () => resolve(request.result);
        });
    }

    async clearStore(storeName) {
        return new Promise((resolve) => {
            const tx = this.db.transaction(storeName, 'readwrite');
            const store = tx.objectStore(storeName);
            const request = store.clear();
            request.onsuccess = () => resolve(true);
        });
    }
}

// --- CAPA 2 y 3: NEGOCIO Y ESTADO ---
class AppEngine {
    constructor() {
        this.storage = new StorageService();
    }

    async start() {
        try {
            await this.storage.init();
            document.getElementById('db-status').textContent = 'Conectado a IndexedDB';
            document.getElementById('db-status').parentElement.firstElementChild.className = 'inline-block w-2.5 h-2.5 bg-emerald-500 rounded-full';
            await this.renderTable();
            this.initEvents();
        } catch (err) {
            document.getElementById('db-status').textContent = 'Error de Conexión';
            document.getElementById('db-status').parentElement.firstElementChild.className = 'inline-block w-2.5 h-2.5 bg-rose-500 rounded-full';
            console.error(err);
        }
    }

    async renderTable() {
        const registros = await this.storage.getAll('registros');
        const tbody = document.getElementById('data-table-body');
        
        if (registros.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-gray-400 italic">No hay datos registrados actualmente en el almacenamiento local.</td></tr>`;
            return;
        }

        tbody.innerHTML = registros.map(r => `
            <tr class="hover:bg-gray-50 transition-colors">
                <td class="py-3 px-4 text-xs text-gray-500">${new Date(r.fecha).toLocaleDateString()}</td>
                <td class="py-3 px-4 font-bold text-slate-700">${r.nombre}</td>
                <td class="py-3 px-4"><span class="px-2 py-0.5 text-xs rounded-sm bg-blue-50 text-blue-700 border border-blue-100 uppercase">${r.categoria}</span></td>
                <td class="py-3 px-4 text-gray-600 max-w-xs truncate">${r.detalles}</td>
                <td class="py-3 px-4 text-right text-gray-400 italic">Persistido</td>
            </tr>
        `).join('');
    }

    initEvents() {
        // Evento del Formulario
        document.getElementById('main-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const nuevoRegistro = {
                nombre: document.getElementById('itemName').value,
                categoria: document.getElementById('itemCategory').value,
                detalles: document.getElementById('itemDetails').value,
                fecha: new Date().toISOString()
            };

            await this.storage.save('registros', nuevoRegistro);
            document.getElementById('main-form').reset();
            await this.renderTable();
        });

        // Evento de Limpieza
        document.getElementById('btn-clear').addEventListener('click', async () => {
            if (confirm('¿Seguro que deseas vaciar la base de datos local?')) {
                await this.storage.clearStore('registros');
                await this.renderTable();
            }
        });
    }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    const app = new AppEngine();
    app.start();
});