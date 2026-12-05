// Спринт S3: фасад HTTP API для вебсторінки (шаблон Фасад)
const api = (() => {
    async function send(method, path, payload) {
        const options = { method };
        if (payload !== undefined) {
            options.headers = { 'Content-Type': 'application/json' };
            options.body = JSON.stringify(payload);
        }
        const res = await fetch(path, options);
        return { ok: res.ok, data: await res.json() };
    }

    function getOrders({ status, orderNumber, phone } = {}) {
        const params = new URLSearchParams();
        if (status) params.append('status', status);
        if (orderNumber) params.append('orderNumber', orderNumber);
        if (phone) params.append('phone', phone);
        return send('GET', `/api/orders?${params.toString()}`);
    }

    return {
        getEngineers: () => send('GET', '/api/engineers'),
        getOrders,
        getOrder: (orderId) => send('GET', `/api/orders/${orderId}`),
        createOrder: (order) => send('POST', '/api/orders', order),
        addRepairItem: (orderId, item) => send('POST', `/api/orders/${orderId}/items`, item),
        changeStatus: (orderId, newStatus) => send('PATCH', `/api/orders/${orderId}/status`, { newStatus }),
        getDeviceHistory: (serialNumber) => send('GET', `/api/devices/${encodeURIComponent(serialNumber)}/orders`),
        createWarrantyClaim: (orderId, issueDescription) =>
            send('POST', `/api/orders/${orderId}/warranty-claims`, { issueDescription }),
        // Спринт S3: зведення для керівника.
        getSummary: () => send('GET', '/api/orders/summary')
    };
})();

if (typeof module !== 'undefined') module.exports = api;
