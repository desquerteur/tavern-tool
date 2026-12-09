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
