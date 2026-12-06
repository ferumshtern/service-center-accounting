// Спринт S3: характеризаційні тести фасаду вебсторінки.
// Очікування взято із запитів, які index.html надсилав до рефакторингу (метод, адреса, заголовок, тіло JSON).
// Запуск: node --test tests/web/api.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('../../src/ServiceCenter.Api/wwwroot/js/api.js');

// Замінник fetch: запам'ятовує запит сторінки й повертає підготовлену відповідь.
function fakeFetch(status = 200, body = []) {
    const requests = [];
    globalThis.fetch = async (url, options) => {
        requests.push({ url, ...options });
        return { ok: status >= 200 && status < 300, status, json: async () => body };
    };
    return requests;
}

test('createOrder надсилає POST /api/orders з JSON і повертає створене замовлення', async () => {
    const requests = fakeFetch(201, { id: 5, orderNumber: 'SC-0005' });
    const order = {
        clientFullName: 'Петренко Іван Васильович', clientPhone: '+380501234567',
        deviceBrand: 'Apple', deviceModel: 'iPhone 15 Pro', serialNumber: 'SN-1',
        issueDescription: 'Розбитий дисплей', engineerId: 1
    };

    const { ok, data } = await api.createOrder(order);

    assert.equal(requests[0].method, 'POST');
    assert.equal(requests[0].url, '/api/orders');
    assert.equal(requests[0].headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(requests[0].body), order);
    assert.equal(ok, true);
    assert.equal(data.orderNumber, 'SC-0005');
});

test('getOrders додає до адреси лише задані фільтри', async () => {
    const requests = fakeFetch();

    await api.getOrders({ status: 'Accepted', orderNumber: 'SC-0001' });
    await api.getOrders({ phone: '501234567' });
    await api.getOrders({ status: '', orderNumber: '', phone: '' });

    assert.deepEqual(requests.map(r => r.url), [
        '/api/orders?status=Accepted&orderNumber=SC-0001',
        '/api/orders?phone=501234567',
        '/api/orders?'
    ]);
    assert.equal(requests[2].method, 'GET');
    assert.equal(requests[2].body, undefined);
});

test('changeStatus надсилає PATCH з новим статусом', async () => {
    const requests = fakeFetch();

    await api.changeStatus(7, 'InProgress');

    assert.equal(requests[0].method, 'PATCH');
    assert.equal(requests[0].url, '/api/orders/7/status');
    assert.deepEqual(JSON.parse(requests[0].body), { newStatus: 'InProgress' });
});

test('addRepairItem при відмові сервера повертає ok = false і код помилки', async () => {
    const requests = fakeFetch(400, { code: 'invalid_item_values', message: 'Некоректні дані позиції' });
    const item = { diagnosticNotes: '', name: 'Некоректна позиція', quantity: 1, unitPrice: -500 };

    const { ok, data } = await api.addRepairItem(7, item);

    assert.equal(requests[0].method, 'POST');
    assert.equal(requests[0].url, '/api/orders/7/items');
    assert.deepEqual(JSON.parse(requests[0].body), item);
    assert.equal(ok, false);
    assert.equal(data.code, 'invalid_item_values');
});

test('createWarrantyClaim при відмові повертає відповідь без винятку', async () => {
    const requests = fakeFetch(409, { code: 'warranty_claim_exists', message: 'Гарантійне звернення вже оформлено' });

    const { ok, data } = await api.createWarrantyClaim(16, 'Ще раз');

    assert.equal(requests[0].method, 'POST');
    assert.equal(requests[0].url, '/api/orders/16/warranty-claims');
    assert.deepEqual(JSON.parse(requests[0].body), { issueDescription: 'Ще раз' });
    assert.equal(ok, false);
    assert.equal(data.code, 'warranty_claim_exists');
});

test('getEngineers, getOrder і getDeviceHistory надсилають GET без тіла', async () => {
    const requests = fakeFetch();

    await api.getEngineers();
    await api.getOrder(7);
    await api.getDeviceHistory('SN 1/2');

    assert.deepEqual(requests.map(r => `${r.method} ${r.url}`), [
        'GET /api/engineers',
        'GET /api/orders/7',
        'GET /api/devices/SN%201%2F2/orders'
    ]);
    assert.ok(requests.every(r => r.body === undefined));
});

// Спринт S3: зведення для керівника.
test('getSummary надсилає GET /api/orders/summary і повертає зведення', async () => {
    const summary = { totalOrders: 3, byStatus: { Accepted: 1, InProgress: 0, Ready: 0, Issued: 2 }, issuedRevenue: 9700 };
    const requests = fakeFetch(200, summary);

    const { ok, data } = await api.getSummary();

    assert.equal(requests[0].method, 'GET');
    assert.equal(requests[0].url, '/api/orders/summary');
    assert.equal(requests[0].body, undefined);
    assert.equal(ok, true);
    assert.deepEqual(data, summary);
});
