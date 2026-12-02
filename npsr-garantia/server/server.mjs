import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateNpsr, scenarios } from '../src/app/core/npsr.ts';

const root = dirname(fileURLToPath(import.meta.url));
const file = process.env.NPSR_DATA_FILE || join(root, 'data', 'tickets.json');
let writeQueue = Promise.resolve();

async function loadTickets() {
  try {
    const data = JSON.parse(await readFile(file, 'utf8'));
    if (!Array.isArray(data)) throw new Error('Arquivo de tickets inválido.');
    return data;
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

function validDate(value, optional = false) {
  if (optional && value === '') return true;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value &&
    value <= new Date().toISOString().slice(0, 10);
}

function validate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const fields = ['catalogCode', 'serialNumber', 'customerName', 'phone', 'email', 'problem', 'tests'];
  const limits = { catalogCode: 120, serialNumber: 120, customerName: 120, phone: 30, email: 254, problem: 5000, tests: 5000 };
  if (fields.some(field => typeof body[field] !== 'string' || !body[field].trim() || body[field].trim().length > limits[field])) return null;
  if (body.companyName !== undefined && (typeof body.companyName !== 'string' || body.companyName.length > 120)) return null;
  const input = Object.fromEntries(fields.map(field => [field, body[field].trim()]));
  if (!/^[+0-9()\s.-]{8,30}$/.test(input.phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) return null;
  if (!validDate(body.manufacturingDate) || !validDate(body.shipmentDate, true)) return null;
  if (body.runtimeHours !== null && (typeof body.runtimeHours !== 'number' || !Number.isFinite(body.runtimeHours) || body.runtimeHours < 0 || body.runtimeHours > 1000000)) return null;
  const answerFields = ['isNew', 'powerApplied', 'canApplyPower', 'hasAccess', 'inService', 'nonFunctional'];
  if (answerFields.some(field => !['yes', 'no', 'unknown'].includes(body[field]))) return null;
  if (!scenarios.some(scenario => scenario.value === body.scenario)) return null;
  return { ...input, companyName: body.companyName?.trim() ?? '', manufacturingDate: body.manufacturingDate, shipmentDate: body.shipmentDate,
    runtimeHours: body.runtimeHours, ...Object.fromEntries(answerFields.map(field => [field, body[field]])), scenario: body.scenario };
}

function send(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  response.end(JSON.stringify(data));
}

async function readBody(request) {
  let text = '';
  for await (const chunk of request) {
    text += chunk;
    if (text.length > 30000) throw new Error('Corpo da requisição excede o limite.');
  }
  return JSON.parse(text);
}

export function createApiServer() {
  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      if (request.method === 'GET' && url.pathname === '/api/tickets') return send(response, 200, await loadTickets());
      const match = /^\/api\/tickets\/([a-f0-9-]+)$/.exec(url.pathname);
      if (request.method === 'GET' && match) {
        const ticket = (await loadTickets()).find(item => item.id === match[1]);
        return ticket ? send(response, 200, ticket) : send(response, 404, { error: 'Ticket não encontrado.' });
      }
      if (request.method === 'POST' && url.pathname === '/api/tickets') {
        let body;
        try { body = await readBody(request); } catch { return send(response, 400, { error: 'JSON inválido ou muito grande.' }); }
        const input = validate(body);
        if (!input) return send(response, 400, { error: 'Dados do ticket inválidos.' });
        const ticket = { ...input, id: randomUUID(), createdAt: new Date().toISOString(), evaluation: evaluateNpsr(input) };
        const save = writeQueue.then(async () => {
          const tickets = await loadTickets();
          tickets.unshift(ticket);
          await mkdir(dirname(file), { recursive: true });
          const temporary = `${file}.${randomUUID()}.tmp`;
          await writeFile(temporary, JSON.stringify(tickets, null, 2), 'utf8');
          await rename(temporary, file);
        });
        writeQueue = save.catch(error => { console.error('Erro ao salvar ticket:', error); });
        await save;
        return send(response, 201, ticket);
      }
      return send(response, 404, { error: 'Rota não encontrada.' });
    } catch (error) {
      console.error('Erro na API:', error);
      return send(response, 500, { error: 'Erro interno ao processar a solicitação.' });
    }
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  createApiServer().listen(3000, '127.0.0.1', () => console.log('API disponível em http://127.0.0.1:3000'));
}
