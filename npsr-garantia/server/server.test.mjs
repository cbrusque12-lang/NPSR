import { strict as assert } from 'node:assert';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';

let server, base, dir;
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'npsr-test-'));
  process.env.NPSR_DATA_FILE = join(dir, 'tickets.json');
  const { createApiServer } = await import('./server.mjs');
  server = createApiServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  await rm(dir, { recursive: true, force: true });
});

test('cria, persiste e consulta ticket com avaliação calculada pela API', async () => {
  const input = {
    catalogCode: 'CAT-1', serialNumber: 'SER-1', manufacturingDate: '2025-01-01',
    customerName: 'Cliente', companyName: '  Empresa Exemplo  ', phone: '11999999999', email: 'cliente@example.com',
    problem: 'Falha', tests: 'Teste', runtimeHours: 1, shipmentDate: '',
    isNew: 'yes', powerApplied: 'yes', canApplyPower: 'yes', hasAccess: 'yes', inService: 'yes',
    nonFunctional: 'yes', scenario: 'missing-parts',
    evaluation: { status: 'NPSR Pre-Authorized' },
  };
  const response = await fetch(`${base}/api/tickets`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
  assert.equal(response.status, 201);
  const ticket = await response.json();
  assert.equal(ticket.companyName, 'Empresa Exemplo');
  assert.equal(ticket.evaluation.status, 'NPSR Rejected');
  assert.equal(ticket.evaluation.reasonCode, 'NPSR Rejected Manufacturing Error - missing parts');
  assert.deepEqual(await (await fetch(`${base}/api/tickets/${ticket.id}`)).json(), ticket);
  assert.equal((await (await fetch(`${base}/api/tickets`)).json()).length, 1);
  assert.equal((await fetch(`${base}/api/tickets`, { method: 'POST', body: JSON.stringify({ ...input, email: 'inválido' }) })).status, 400);
  assert.equal((await fetch(`${base}/api/tickets`, { method: 'POST', body: JSON.stringify({ ...input, companyName: 'A'.repeat(121) }) })).status, 400);
  const { companyName, ...legacyInput } = input;
  const legacyResponse = await fetch(`${base}/api/tickets`, { method: 'POST', body: JSON.stringify(legacyInput) });
  assert.equal(legacyResponse.status, 201);
  assert.equal((await legacyResponse.json()).companyName, '');
  const maxResponse = await fetch(`${base}/api/tickets`, { method: 'POST', body: JSON.stringify({ ...input, runtimeHours: 13149 }) });
  assert.equal(maxResponse.status, 201);
  assert.equal((await maxResponse.json()).runtimeHours, 13149);
  assert.equal((await fetch(`${base}/api/tickets`, { method: 'POST', body: JSON.stringify({ ...input, runtimeHours: 13149.01 }) })).status, 400);
  assert.equal((await fetch(`${base}/api/tickets`, { method: 'POST', body: JSON.stringify({ ...input, runtimeHours: null }) })).status, 400);
  assert.equal((await fetch(`${base}/api/tickets`, { method: 'POST', body: JSON.stringify({ ...input, runtimeHours: undefined }) })).status, 400);
  const zeroResponse = await fetch(`${base}/api/tickets`, { method: 'POST', body: JSON.stringify({ ...input, runtimeHours: 0 }) });
  assert.equal(zeroResponse.status, 201);
  assert.equal((await zeroResponse.json()).runtimeHours, 0);
});
