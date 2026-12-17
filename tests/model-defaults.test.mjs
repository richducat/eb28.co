import { test } from 'node:test';
import assert from 'node:assert/strict';

for (const [endpoint, body] of [
  ['cadetcatch-assistant', {action:'review-note',candidate:{cadetName:'Sample',sourceName:'Public gallery'}}],
  ['appbuilder-build', {prompt:'Create a one page timer for a reading club.'}],
]) {
  test(endpoint, async t => {
    for (const name of ['CADETCATCH_OPENAI_MODEL','APPBUILDER_MODEL','APPBUILDER_CRITIC_MODEL']) delete process.env[name];
    process.env.OPENAI_API_KEY = 'mock';
    const {default:handler} = await import('../api/'+endpoint+'.js');
    const requests = [];
    t.mock.method(globalThis, 'fetch', async (_, options) => {
      requests.push(JSON.parse(options.body));
      const content = JSON.stringify({assistantMessage:'Timer created',score:99,shouldRegenerate:false});
      return Response.json({output_text:'Possible match',choices:[{message:{content}}]});
    });
    const result = await handler({method:'POST',body},{
      setHeader(){}, status(code){assert.equal(code,200);return this}, json(payload){return payload}
    });
    assert.equal(result.model, 'gpt-6-luna');
    if (body.action) assert.equal(result.text, 'Possible match');
    else assert.equal(result.source, 'openai');
    assert.ok(requests.length >= (body.action ? 1 : 2));
    for (const request of requests) assert.equal(request.model, 'gpt-6-luna');
  });
}
