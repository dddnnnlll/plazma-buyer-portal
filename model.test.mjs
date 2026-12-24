import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { projectItems, stages, summarize } from './model.mjs';

const order = JSON.parse(await readFile(new URL('./materials/order.json', import.meta.url), 'utf8'));

test('nine quoted lines add up to the supplied total', () => {
  assert.deepEqual(summarize(order.items), {
    count: 10, matched: 9, pending: 1, totalKopecks: 13_178_600,
  });
  for (const item of order.items.filter(item => item.status === 'matched')) {
    assert.equal(item.lineTotalKopecks, item.unitPriceKopecks * item.quantity);
  }
  assert.equal(order.items.find(item => item.status === 'pending').lineTotalKopecks, null);
});

test('first stage leaves prices hidden without modifying the source', () => {
  assert.deepEqual(summarize(projectItems(order.items, stages[0])), {
    count: 10, matched: 0, pending: 10, totalKopecks: 0,
  });
  assert.equal(order.items[0].status, 'matched');
});

test('the invoice is gated by stage and the supplied asset is PDF', async () => {
  assert.deepEqual(stages.map(stage => stage.invoice), [false, false, true, true]);
  assert.equal(order.paymentStatus, 'unpaid');
  const file = await readFile(new URL('./materials/' + order.invoice.filename, import.meta.url));
  assert.equal(file.subarray(0, 5).toString(), '%PDF-');
});
