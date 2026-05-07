const request = require('supertest');
const { app, seedDefaults } = require('../src/app');
const { sequelize } = require('../src/models');

beforeAll(async () => {
  await seedDefaults();
});

afterAll(async () => {
  await sequelize.close();
});

describe('api', () => {
  test('health check works', async () => {
    const res = await request(app).get('/healthz');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  test('idempotent user registration returns the same response', async () => {
    const headers = { 'Idempotency-Key': 'user-register-1' };
    const payload = { username: `vet_${Date.now()}`, password: 'secret', role: 'veterinarian' };
    const first = await request(app).post('/api/v1/users/register').set(headers).send(payload);
    const second = await request(app).post('/api/v1/users/register').set(headers).send(payload);
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(second.body.username).toBe(payload.username);
  });

  test('search endpoint returns seeded content', async () => {
    const res = await request(app).get('/api/v1/search').query({ q: '体检' });
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
  });

  test('parking snapshot generates alerts', async () => {
    const res = await request(app)
      .post('/api/v1/parking/snapshots')
      .set('Idempotency-Key', 'parking-1')
      .send({
        source: 'device',
        totalSpots: 10,
        occupiedSpots: 12,
        unlicensedVehicles: ['A12345'],
      });
    expect(res.status).toBe(201);
    expect(res.body.remainingSpots).toBe(0);
    expect(res.body.alerts.length).toBeGreaterThan(0);
  });
});
