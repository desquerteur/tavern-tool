import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deliver } from '../ops/poll-feedback.mjs';
test('ack only follows successful durable handoff', async () => {
  const ack = [];
  await assert.rejects(deliver([{id:'abc'}], async () => { throw Error('offline'); }, id => ack.push(id)));
  assert.deepEqual(ack, []);
});
test('retries use stable idempotency key and correct private routing', async () => {
  const calls = [], ack = [];
  const rpc = async (method, params) => calls.push({method,params});
  for (let i=0;i<2;i++) await deliver([{id:'abc',title:'Test',text:'private'}],rpc,id=>ack.push(id));
  assert.equal(calls[0].params.clientId, calls[1].params.clientId);
  assert.equal(calls[0].params.to, 'ag_3a54knh3');
  assert.equal(calls[0].params.conversationId, 'ch_247fvqm9');
  assert.deepEqual(ack,['abc','abc']);
});

test("item review gets a private, edition-specific task and close-out guidance", async () => {
  const calls = [];
  await deliver([{ id:"req1", type:"item", title:"Lantern", context:{edition:"5e-2014"}, text:"Notes" }],
    async (_, params) => calls.push(params), id => calls.push(id));
  assert.equal(calls[1], "req1");
  assert.match(calls[0].notes, /5e-2014/);
  assert.match(calls[0].notes, /open license/);
  assert.match(calls[0].doneWhen, /outcome/);
  assert.equal(calls[0].clientId, "tavern-feedback-req1");
});

test("large queues leave remaining reports pending for the next run", async () => {
  const ids = [];
  await deliver(Array.from({ length: 14 }, (_, id) => ({ id: String(id), type: "item" })),
    async () => {}, id => ids.push(id));
  assert.deepEqual(ids, Array.from({ length: 10 }, (_, n) => String(n)));
});
