import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker from '../dist/server/index.js';

const env = {
  AGENTARTS_BEARER_TOKEN: 'test-token',
  AGENTARTS_INVOCATION_URL: 'https://example.invalid/invocations',
  AMAP_WEB_SERVICE_KEY: 'test-map-key'
};
let upstreamBody;
let staticMapUrl;
let staticMapBodyRead = false;
const directionUrls = [];
const longPolyline=Array.from({length:1200},(_,i)=>`${(120.148-i*0.00002).toFixed(6)},${(30.251-i*0.00001).toFixed(6)}`).join(';');
globalThis.fetch = async (_url, options) => {
  const url = String(_url);
  if (url.includes('/v3/geocode/geo')) {
    const address = new URL(url).searchParams.get('address');
    return Response.json({status:'1',geocodes:address === '未知位置' ? [] : [{location:address === '灵隐寺' ? '120.101234,30.242345' : address === '无公交' ? '120.111111,30.222222' : address === '长路线' ? '120.124765,30.239000' : '120.148765,30.251234',formatted_address:`杭州${address}`}]});
  }
  if (url.includes('/v3/direction/')) {
    directionUrls.push(new URL(url));
    if (new URL(url).searchParams.get('destination') === '120.124765,30.239000') return Response.json({status:'1',route:{transits:[{distance:'3000',duration:'1800',segments:[{walking:{steps:[{polyline:longPolyline}]}}]}]}});
    if (url.includes('/transit/integrated')) return Response.json({status:'1',route:{transits:new URL(url).searchParams.get('destination') === '120.111111,30.222222' ? [] : [{distance:'5200',duration:'2700',segments:[{walking:{steps:[{polyline:'120.148765,30.251234;120.140000,30.250000'}]},bus:{buslines:[{name:'地铁 1 号线',polyline:'120.140000,30.250000;120.101234,30.242345'}]}}]}]}});
    return Response.json({status:'1',route:{paths:[{distance:'5200',duration:'3600',steps:[{polyline:'120.148765,30.251234;120.101234,30.242345'}]}]}});
  }
  if (url.includes('/v3/staticmap')) {
    staticMapUrl = new URL(url);
    if (!staticMapUrl.searchParams.get('location') || staticMapUrl.searchParams.has('center')) {
      return Response.json({status:'0',info:'INVALID_PARAMS'}, {status:400});
    }
    staticMapBodyRead = false;
    return new Response(new ReadableStream({pull(controller) {
      staticMapBodyRead = true;
      controller.enqueue(new Uint8Array([137,80,78,71]));
      controller.close();
    }}),{headers:{'content-type':'image/png'}});
  }
  upstreamBody = JSON.parse(options.body);
  assert.equal(options.headers.Authorization, 'Bearer test-token');
  if (upstreamBody.inputs.query === 'content 流式测试') {
    return new Response([
      'data: {"event":"task_start","content":{"executionId":"bd6c63f8-aa84-4009-a872-2fe8c0436017"}}',
      'data: {"event":"message","content":{"text":"先核对车票。","node_id":"answer","index":0}}',
      'data: {"event":"message","data":{"text":"预留返程缓冲。","node_id":"answer","index":1}}',
      'data: {"event":"plugin","content":{"text":"内部工具信息"},"latency":{"plugin":123}}',
      'data: {"event":"message","content":{"text":"","node_id":"answer","is_finished":true}}',
      'data: {"event":"end"}'
    ].join('\n'), {headers:{'content-type':'text/event-stream; charset=utf-8'}});
  }
  if (upstreamBody.inputs.query === 'content 错误测试') {
    return new Response([
      'data: {"event":"task_start","content":{"executionId":"bd6c63f8-aa84-4009-a872-2fe8c0436017"}}',
      'data: {"event":"error","content":{"message":"The model service has not been enabled","error_code":"AgentArts.101804"}}',
      'data: {"event":"end"}'
    ].join('\n'), {headers:{'content-type':'text/event-stream; charset=utf-8'}});
  }
  if (upstreamBody.inputs.query.includes('模型未启用测试')) {
    return new Response([
      'data: {"event":"task_start","data":{"executionId":"bd6c63f8-aa84-4009-a872-2fe8c0436017"}}',
      'data: {"event":"workflow_start","data":{}}',
      'data: {"event":"error","data":{"message":"The model service you are trying to access has not been enabled. Enable the built-in model service and try again.","error_code":"AgentArts.101804"}}',
      'data: {"event":"end"}',
      ''
    ].join('\n'), {headers:{'content-type':'text/event-stream; charset=utf-8'}});
  }
  if (upstreamBody.inputs.query === '上海原文测试\n19:00返程') {
    return new Response([
      'data: {"event":"message","data":{"text":"控制器消息","node_id":"controller","index":0}}',
      'data: {"event":"message","data":{"text":"第一段。","node_id":"answer","index":0}}',
      'data: {"event":"message","data":{"text":"第二段。","node_id":"answer","index":1}}',
      'data: {"event":"message","data":{"node_id":"answer","text":"","is_finished":true}}',
      'data: {"event":"end"}',
      ''
    ].join('\n'), {headers:{'content-type':'text/event-stream; charset=utf-8'}});
  }
  return new Response([
    'data: {"event":"message","data":{"text":"中间消息"}}',
    'data: {"event":"workflow_end","data":{"answer":"同时考虑延误和降雨，建议调整活动顺序。"}}',
    ''
  ].join('\n'), { headers: { 'content-type': 'text/event-stream; charset=utf-8' } });
};

const request = new Request('https://tripguard.example/api/tripguard', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: '高铁晚点 90 分钟，下午下雨',
    session_id: '1234567890abcdef1234567890abcdef',
    incident_types: ['delay', 'rain'],
    preferences: { pace: 'relaxed', likes: ['博物馆'], avoids: ['长距离步行'], musts: ['无障碍'] },
    trip: { title: '杭州之旅', city: '杭州', date: '2026-11-29', current_date: '2026-11-30', party: 2, days: [{ date: '2026-11-29', activities: [{ time: '10:30', name: '西湖漫步', place: '西湖' }] }, { date: '2026-11-30', activities: [{ time: '15:00', name: '运河散步', place: '京杭大运河' }] }] }
  })
});
const response = await worker.fetch(request, env);
assert.equal(response.status, 200);
assert.match((await response.json()).response_content, /同时考虑延误和降雨/);
assert.match(upstreamBody.inputs.query, /交通延误、天气变化/);
assert.match(upstreamBody.inputs.query, /西湖漫步/);
assert.match(upstreamBody.inputs.query, /运河散步/);
assert.match(upstreamBody.inputs.query, /轻松一点/);
assert.match(upstreamBody.inputs.query, /博物馆/);
assert.match(upstreamBody.inputs.query, /无障碍/);
const disabledModel = await worker.fetch(new Request('https://tripguard.example/api/tripguard', {
  method:'POST',body:JSON.stringify({query:'模型未启用测试',session_id:'1234567890abcdef1234567890abcdef',
    trip:{current_date:'2026-12-30',days:[{day_number:20,date:'2026-12-30',activities:[]}]}})
}),env);
assert.equal(disabledModel.status,503);
assert.match(upstreamBody.inputs.query,/第 20 天（2026-12-30）/);
assert.deepEqual(await disabledModel.json(),{
  error:'AgentArts 的内置模型服务尚未启用。请在 AgentArts 开通对应模型服务后重试。',
  code:'MODEL_SERVICE_DISABLED',provider_code:'AgentArts.101804',execution_id:'bd6c63f8-aa84-4009-a872-2fe8c0436017'
});
const noContext = await worker.fetch(new Request('https://tripguard.example/api/tripguard',{
  method:'POST',body:JSON.stringify({
    query:'上海原文测试\n19:00返程',include_context:false,trip:{city:'杭州'},session_id:'1234567890abcdef1234567890abcdef'
  })
}),env);
assert.equal(noContext.status,200);
assert.deepEqual(upstreamBody,{inputs:{query:'上海原文测试\n19:00返程'}});
assert.equal((await noContext.json()).response_content,'第一段。第二段。');
const sendUnwrapped = query => worker.fetch(new Request('https://tripguard.example/api/tripguard',{
  method:'POST',body:JSON.stringify({query,include_context:false,session_id:'1234567890abcdef1234567890abcdef'})
}),env);
const documentedReply = await sendUnwrapped('content 流式测试');
assert.equal(documentedReply.status,200);
assert.equal((await documentedReply.json()).response_content,'先核对车票。预留返程缓冲。');
const documentedFailure = await sendUnwrapped('content 错误测试');
assert.equal(documentedFailure.status,503);
assert.deepEqual(await documentedFailure.json(),{
  error:'AgentArts 的内置模型服务尚未启用。请在 AgentArts 开通对应模型服务后重试。',
  code:'MODEL_SERVICE_DISABLED',provider_code:'AgentArts.101804',execution_id:'bd6c63f8-aa84-4009-a872-2fe8c0436017'
});
const ideas = await worker.fetch(new Request('https://tripguard.example/api/tripguard', {
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'trip_ideas',query:'推荐杭州景点',city:'杭州',date:'2026-12-15',duration:3,sights:'西湖、灵隐寺',session_id:'1234567890abcdef1234567890abcdef'})
}),env);
assert.equal(ideas.status,200);
assert.match(upstreamBody.inputs.query,/旅行时长：3 天/);
assert.match(upstreamBody.inputs.query,/期待景点：西湖、灵隐寺/);
assert.doesNotMatch(upstreamBody.inputs.query,/突发情况/);
const badIdeas = await worker.fetch(new Request('https://tripguard.example/api/tripguard', {
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'trip_ideas',city:'杭州',date:'2026-12-15',duration:31,session_id:'1234567890abcdef1234567890abcdef'})
}),env);
assert.equal(badIdeas.status,400);

const page = await worker.fetch(new Request('https://tripguard.example/'), env);
assert.equal(page.status, 200);
const pageHtml = await page.text();
assert.match(pageHtml, /AgentArts 已接入/);
assert.match(pageHtml, /\/app\.js\?v=[a-f0-9]{10}/);
assert.match(pageHtml, /\/glass\.css\?v=[a-f0-9]{10}/);
const glassStyle = await worker.fetch(new Request('https://tripguard.example/glass.css'), env);
assert.equal(glassStyle.status, 200);
assert.match(await glassStyle.text(), /itinerary-workspace/);
assert.doesNotMatch(pageHtml, /QUICK START/);
assert.match(pageHtml, /我的中国足迹/);
assert.match(pageHtml, /historyTripGrid/);
assert.match(pageHtml, /href="#profile" aria-label="进入个人主页"/);
assert.match(pageHtml, /id="destinationGrid"/);
assert.match(pageHtml, /id="destination"[^>]*hidden/);
assert.match(pageHtml, /id="profile"[^>]*hidden/);
assert.match(pageHtml, /data-nav="profile"/);
assert.doesNotMatch(pageHtml, /data-nav="journal"|data-nav="preferences"/);
assert.match(pageHtml, /data-profile-tab="journal"/);
assert.match(pageHtml, /name="duration"/);
assert.match(pageHtml, /id="tripLocalSuggestions"/);
const css = await worker.fetch(new Request('https://tripguard.example/styles.css'), env);
assert.match(await css.text(), /data:image\/webp;base64,/);
const featureCss = await worker.fetch(new Request('https://tripguard.example/features.css'),env);
assert.match(featureCss.headers.get('content-type'),/^text\/css/);
const featureText = await featureCss.text();
assert.match(featureText,/destination-image-snow/);
assert.match(featureText,/\.main>section\[hidden\]/);
assert.equal((featureText.match(/data:image\/webp;base64,/g)||[]).length,8);
const invalid = await worker.fetch(new Request('https://tripguard.example/api/tripguard', {
  method: 'POST',
  body: JSON.stringify({ query: '你好', session_id: 'bad' })
}), env);
assert.equal(invalid.status, 400);
const map = await worker.fetch(new Request('https://tripguard.example/api/map/plan', {
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({city:'杭州',places:['西湖景区','灵隐寺','未知位置']})
}), env);
assert.equal(map.status,200);
const mapData = await map.json();
assert.equal(mapData.stops.filter(x=>x.matched).length,2);
assert.equal(mapData.legs[0].distance,5200);
assert.equal(mapData.legs[0].mode,'transit');
assert.equal(mapData.legs[0].duration,2700);
assert.deepEqual(mapData.legs[0].lines,['地铁 1 号线']);
assert.equal(mapData.legs[0].polylines.length,2);
assert.match(mapData.legs[0].polylines[1],/120\.140000,30\.250000;120\.101234,30\.242345/);
assert.equal(directionUrls.at(-1).searchParams.get('city'),'杭州');
assert.equal(mapData.legs[1].matched,false);
assert.doesNotMatch(JSON.stringify(mapData),/test-map-key/);
for (const mode of ['walking','driving','transit']) {
  const chosen=await worker.fetch(new Request('https://tripguard.example/api/map/plan', {
    method:'POST',body:JSON.stringify({city:'杭州',places:['西湖景区','灵隐寺'],modes:[mode]})
  }),env);
  assert.equal(chosen.status,200);
  assert.equal((await chosen.json()).legs[0].mode,mode);
  assert.match(directionUrls.at(-1).pathname,new RegExp(mode === 'transit' ? 'transit/integrated' : mode));
}
const noRoute=await worker.fetch(new Request('https://tripguard.example/api/map/plan', {
  method:'POST',body:JSON.stringify({city:'杭州',places:['西湖景区','无公交'],modes:['transit']})
}),env);
assert.deepEqual((await noRoute.json()).legs[0],{from:0,to:1,matched:false,mode:'transit'});
const longRoute=await worker.fetch(new Request('https://tripguard.example/api/map/plan', {
  method:'POST',body:JSON.stringify({city:'杭州',places:['西湖景区','长路线'],modes:['transit']})
}),env);
assert.equal((await longRoute.json()).legs[0].polylines[0],longPolyline);
const image = await worker.fetch(new Request('https://tripguard.example/api/map/image', {
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({stops:mapData.stops.filter(x=>x.matched).map(x=>x.location)})
}), env);
assert.equal(image.status,200);
assert.equal(staticMapBodyRead,true);
assert.equal((await image.arrayBuffer()).byteLength,4);
assert.match(image.headers.get('content-type'),/image\/png/);
assert.equal(staticMapUrl.searchParams.has('paths'),false);
assert.equal(staticMapUrl.searchParams.get('location'),'120.125000,30.246789');
assert.equal(staticMapUrl.searchParams.get('zoom'),'12');
const chinaMap = await worker.fetch(new Request('https://tripguard.example/api/map/image', {
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({overview:'china',stops:['120.148765,30.251234','120.101234,30.242345']})
}),env);
assert.equal(chinaMap.status,200);
assert.equal(staticMapUrl.searchParams.get('location'),'104.500000,35.000000');
assert.equal(staticMapUrl.searchParams.get('zoom'),'2');
assert.equal(staticMapUrl.searchParams.has('markers'),false);
const emptyChinaMap = await worker.fetch(new Request('https://tripguard.example/api/map/image', {
  method:'POST',body:JSON.stringify({overview:'china',stops:[]})
}),env);
assert.equal(emptyChinaMap.status,200);
assert.equal(staticMapUrl.searchParams.get('location'),'104.500000,35.000000');
assert.equal(staticMapUrl.searchParams.has('markers'),false);
const focusImage = await worker.fetch(new Request('https://tripguard.example/api/map/image', {
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({stops:mapData.stops.filter(x=>x.matched).map(x=>x.location),focus:'120.101234,30.242345'})
}), env);
assert.equal(focusImage.status,200);
assert.equal(staticMapUrl.searchParams.get('location'),'120.101234,30.242345');
assert.equal(staticMapUrl.searchParams.get('zoom'),'15');
const movedImage = await worker.fetch(new Request('https://tripguard.example/api/map/image', {
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({stops:mapData.stops.filter(x=>x.matched).map(x=>x.location),center:'120.130000,30.240000',zoom:15})
}),env);
assert.equal(movedImage.status,200);
assert.equal(staticMapUrl.searchParams.get('location'),'120.130000,30.240000');
assert.equal(staticMapUrl.searchParams.get('zoom'),'15');
const invalidViewport = await worker.fetch(new Request('https://tripguard.example/api/map/image', {
  method:'POST',body:JSON.stringify({stops:[mapData.stops[0].location],center:'120.130000,30.240000',zoom:99})
}),env);
assert.equal(invalidViewport.status,400);
const appSource = await readFile(new URL('../dist/app.js', import.meta.url),'utf8');
assert.match(appSource,/data-focus-activity/);
assert.match(appSource,/mapTrace\(plan,focusIndex,frame\)/);
assert.match(appSource,/pointerdown/);
assert.match(appSource,/data-map-zoom/);
assert.match(appSource,/https:\/\/uri\.amap\.com\/navigation/);
assert.match(appSource,/data-travel-mode/);
assert.match(appSource,/data-travel-leg/);
assert.match(appSource,/data-travel-focus/);
const invalidMap = await worker.fetch(new Request('https://tripguard.example/api/map/plan', {
  method:'POST',body:JSON.stringify({city:'杭州',places:Array(13).fill('西湖')})
}), env);
assert.equal(invalidMap.status,400);
const invalidMode=await worker.fetch(new Request('https://tripguard.example/api/map/plan', {
  method:'POST',body:JSON.stringify({city:'杭州',places:['西湖','灵隐寺'],modes:['cycling']})
}),env);
assert.equal(invalidMode.status,400);
console.log('TripGuard Worker checks passed');
