const ASSETS = __TRIPGUARD_ASSETS__;

const MIME = {
  '/': 'text/html; charset=utf-8',
  '/index.html': 'text/html; charset=utf-8',
  '/styles.css': 'text/css; charset=utf-8',
  '/features.css': 'text/css; charset=utf-8',
  '/glass.css': 'text/css; charset=utf-8',
  '/adapter.js': 'text/javascript; charset=utf-8',
  '/app.js': 'text/javascript; charset=utf-8'
};

const json = (value, status = 200) => new Response(JSON.stringify(value), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
});

function clean(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

const coordinate = value => typeof value === 'string' && /^\d{1,3}\.\d{3,7},\d{1,2}\.\d{3,7}$/.test(value) &&
  Number(value.split(',')[0]) <= 135 && Number(value.split(',')[1]) <= 54;

async function amap(path, params, key, signal) {
  const url = new URL(`https://restapi.amap.com${path}`);
  for (const [name, value] of Object.entries({ ...params, key })) url.searchParams.set(name, value);
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('地图服务暂不可用');
  const data = await response.json();
  if (data.status !== '1') throw new Error(data.info === 'INVALID_USER_KEY' ? '高德密钥无效' : '地图服务暂不可用');
  return data;
}

async function mapPlan(request, env) {
  if (!env.AMAP_WEB_SERVICE_KEY) return json({ error: '地图服务尚未配置' }, 503);
  if (Number(request.headers.get('content-length')) > 5000) return json({ error: '地点过多' }, 413);
  let body;
  try { const raw = await request.text(); if (raw.length > 5000) return json({ error: '地点过多' }, 413); body = JSON.parse(raw); } catch { return json({ error: '请求格式不正确' }, 400); }
  const city = clean(body?.city, 50);
  const places = Array.isArray(body?.places) ? body.places : [];
  if (!city || !places.length || places.length > 12 || places.some(p => !clean(p, 100))) return json({ error: '请提供城市和 1 至 12 个地点' }, 400);
  const modes = body?.modes === undefined ? [] : body.modes;
  if (!Array.isArray(modes) || modes.length > places.length - 1 || modes.some(mode => mode !== null && !['walking', 'transit', 'driving'].includes(mode))) return json({ error: '交通方式不正确' }, 400);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const stops = await Promise.all(places.map(async place => {
      const name = clean(place, 100);
      try {
        const data = await amap('/v3/geocode/geo', { address: name, city, output: 'JSON' }, env.AMAP_WEB_SERVICE_KEY, controller.signal);
        const candidate = data.geocodes?.find(g => coordinate(g.location));
        return candidate ? { name, location: candidate.location, address: candidate.formatted_address || name, matched: true } : { name, matched: false };
      } catch { return { name, matched: false }; }
    }));
    const legs = await Promise.all(stops.slice(1).map(async (stop, index) => {
      const previous = stops[index];
      if (!previous.matched || !stop.matched) return { from: index, to: index + 1, matched: false, mode: modes[index] || null };
      const [lng1, lat1] = previous.location.split(',').map(Number);
      const [lng2, lat2] = stop.location.split(',').map(Number);
      const km = Math.hypot((lng2 - lng1) * 90, (lat2 - lat1) * 111);
      const mode = modes[index] || (km <= 1.2 ? 'walking' : 'transit');
      try {
        const data = await amap(mode === 'transit' ? '/v3/direction/transit/integrated' : `/v3/direction/${mode}`, { origin: previous.location, destination: stop.location, ...(mode === 'transit' ? { city } : { strategy: '0', extensions: 'base' }), output: 'JSON' }, env.AMAP_WEB_SERVICE_KEY, controller.signal);
        const route = mode === 'transit' ? data.route?.transits?.[0] : data.route?.paths?.[0];
        if (!route || !Number.isFinite(Number(route.distance)) || !Number.isFinite(Number(route.duration))) throw new Error('missing route');
        const transitSteps = (route.segments || []).flatMap(segment => [
          ...(segment.walking?.steps || []).map(step => step.polyline),
          ...(segment.bus?.buslines || []).slice(0, 1).map(line => line.polyline)
        ]);
        const polylines = (mode === 'transit' ? transitSteps : (route.steps || []).map(s => s.polyline)).filter(line => typeof line === 'string' && line.includes(';'));
        const lines = mode === 'transit' ? [...new Set((route.segments || []).flatMap(segment => (segment.bus?.buslines || []).slice(0, 1).map(line => line.name).filter(Boolean)))].slice(0, 3) : [];
        return { from: index, to: index + 1, matched: true, mode, distance: Number(route.distance), duration: Number(route.duration), polylines, lines };
      } catch { return { from: index, to: index + 1, matched: false, mode }; }
    }));
    return json({ provider: '高德地图', stops, legs });
  } catch { return json({ error: '地图查询超时，请稍后重试' }, 502); }
  finally { clearTimeout(timer); }
}

async function mapImage(request, env) {
  if (!env.AMAP_WEB_SERVICE_KEY) return json({ error: '地图服务尚未配置' }, 503);
  let body;
  try { const raw = await request.text(); if (raw.length > 50000) return json({ error: '地图数据过长' }, 413); body = JSON.parse(raw); } catch { return json({ error: '请求格式不正确' }, 400); }
  const overview = body?.overview === 'china';
  const stops = Array.isArray(body?.stops) ? body.stops.slice(0, overview ? 24 : 12).filter(coordinate) : [];
  if (!overview && !stops.length) return json({ error: '没有可展示的地点' }, 400);
  const focus = !overview && coordinate(body?.focus) && stops.includes(body.focus) ? body.focus : null;
  const viewport = focus ? [focus] : stops;
  const points = (overview ? ['104.500000,35.000000'] : viewport).map(point => point.split(',').map(Number));
  const lngs = points.map(p => p[0]);
  const lats = points.map(p => p[1]);
  const span = Math.max(Math.max(...lngs) - Math.min(...lngs), Math.max(...lats) - Math.min(...lats));
  const defaultZoom = overview ? 2 : focus ? 15 : span > 1 ? 6 : span > 0.5 ? 8 : span > 0.25 ? 9 : span > 0.12 ? 10 : span > 0.06 ? 11 : span > 0.03 ? 12 : 13;
  const defaultCenter = overview ? '104.500000,35.000000' : `${((Math.max(...lngs) + Math.min(...lngs)) / 2).toFixed(6)},${((Math.max(...lats) + Math.min(...lats)) / 2).toFixed(6)}`;
  if (!overview && (body?.center !== undefined || body?.zoom !== undefined) && (!coordinate(body.center) || !Number.isInteger(body.zoom) || body.zoom < 3 || body.zoom > 17)) return json({ error: '地图视野不正确' }, 400);
  const center = overview ? defaultCenter : body?.center || defaultCenter;
  const zoom = overview ? defaultZoom : body?.zoom || defaultZoom;
  const url = new URL('https://restapi.amap.com/v3/staticmap');
  url.searchParams.set('key', env.AMAP_WEB_SERVICE_KEY);
  url.searchParams.set('size', '640*420');
  url.searchParams.set('scale', '2');
  url.searchParams.set('location', center);
  url.searchParams.set('zoom', String(zoom));
  if (!overview && stops.length) url.searchParams.set('markers', (focus ? [focus] : stops).map((point, i) => `mid,0x0B7894,${i + 1}:${point}`).join('|'));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    const type = response.headers.get('content-type') || '';
    if (!response.ok || !type.startsWith('image/')) return json({ error: '地图图片暂不可用' }, 502);
    const image = await response.arrayBuffer();
    if (!image.byteLength || image.byteLength > 3_000_000) return json({ error: '地图图片暂不可用' }, 502);
    return new Response(image, { headers: { 'Content-Type': type, 'Cache-Control': 'private, max-age=300', 'X-Content-Type-Options': 'nosniff' } });
  } catch { return json({ error: '地图图片暂不可用' }, 502); }
  finally { clearTimeout(timer); }
}

function composeQuery(body) {
  if (body.mode === 'trip_ideas') {
    const city = clean(body.city, 50);
    const duration = Math.max(1, Math.min(30, Number(body.duration) || 1));
    return [
      '你是 TripGuard 旅行规划助手。请根据用户期待给出适合新建行程的目的地建议，用简体中文回答。',
      `目的地：${city}；出发日期：${clean(body.date, 20)}；旅行时长：${duration} 天；期待景点：${clean(body.sights, 240) || '尚未填写'}。`,
      '先推荐 4 至 6 个与目的地匹配的具体景点，并简述特色；再给出按天分配的初步建议，兼顾交通距离、休息与日期季节。',
      '不要虚构实时开放、预约、票价或天气信息；需要核对的信息请明确提醒。不要把不同城市的景点混入同城行程。'
    ].join('\n');
  }
  const query = clean(body.query, 4000);
  if (body.include_context === false) return query;
  const trip = body.trip && typeof body.trip === 'object' ? body.trip : {};
  const days = Array.isArray(trip.days) ? trip.days.slice(0, 14) : [];
  const activities = Array.isArray(trip.activities) ? trip.activities.slice(0, 30) : [];
  const labels = { delay: '交通延误', rain: '天气变化', closure: '景点关闭', custom: '其他情况' };
  const incidents = Array.isArray(body.incident_types)
    ? [...new Set(body.incident_types.filter(x => labels[x]))]
    : [];
  const lines = [
    '请作为 TripGuard 出行助手，结合突发情况给出调整建议。若用户明确给出了城市、日期、地点或时间约束，以用户描述为准。下方行程和偏好仅用于补充。',
    `用户描述：${query}`,
    `行程：${clean(trip.title, 80) || '未命名行程'}；城市：${clean(trip.city, 50) || '未提供'}；日期：${clean(trip.date, 20) || '未提供'}；同行人数：${Number.isInteger(trip.party) ? trip.party : '未提供'}。`,
    `当前正在调整的日期：${clean(trip.current_date, 20) || clean(trip.date, 20)}。`,
    '原定活动：',
    ...(days.length ? days.flatMap((day, dayIndex) => [
      `第 ${Number.isInteger(day?.day_number) && day.day_number > 0 ? day.day_number : dayIndex + 1} 天（${clean(day?.date, 20)}）：`,
      ...(Array.isArray(day?.activities) ? day.activities.slice(0, 25) : []).map((a, i) => `${i + 1}. ${clean(a?.time, 20)} ${clean(a?.name, 100)}，地点：${clean(a?.place, 100)}；备注：${clean(a?.note, 120)}`)
    ]) : activities.map((a, i) => `${i + 1}. ${clean(a?.time, 20)} ${clean(a?.name, 100)}，地点：${clean(a?.place, 100)}`)),
    `已选择的变化：${incidents.map(x => labels[x]).join('、') || '以用户描述为准'}。`,
    `调整偏好：${body.preferences?.pace === 'relaxed' ? '轻松一点，减少赶路' : '尽量保留原定重要体验'}。`,
    `旅行喜好：${Array.isArray(body.preferences?.likes) ? body.preferences.likes.slice(0, 20).map(x => clean(x, 40)).join('、') : '未设置'}。`,
    `尽量避开：${Array.isArray(body.preferences?.avoids) ? body.preferences.avoids.slice(0, 20).map(x => clean(x, 40)).join('、') : '未设置'}。`,
    `必须满足：${Array.isArray(body.preferences?.musts) ? body.preferences.musts.slice(0, 20).map(x => clean(x, 40)).join('、') : '未设置'}。`,
    '请同时考虑上述变化，调整用户描述对应的一天。最迟抵达、不可改签车票和不可更改预约需作为硬约束。只有用户明确要求换地点时才推荐替代地点。'
  ];
  return lines.join('\n');
}

function parseAgentArts(raw, contentType) {
  if (contentType.includes('text/event-stream')) {
    let finalAnswer = '';
    let lastMessage = '';
    let completedMessage = '';
    let executionId;
    let lastStream;
    const streams = new Map();
    for (const line of raw.split(/\r?\n/)) {
      if (!line.startsWith('data:')) continue;
      let event;
      try { event = JSON.parse(line.slice(5).trim()); } catch { continue; }
      const content = event?.content;
      // AgentArts documents content; its gateway also emits the same fields under data.
      const data = {
        ...(content && typeof content === 'object' ? content : {}),
        ...(event?.data && typeof event.data === 'object' ? event.data : {})
      };
      const message = data.text ?? data.answer ?? (typeof content === 'string' ? content : '');
      if (event?.event === 'task_start' && /^[a-f0-9-]{32,36}$/i.test(data?.executionId || '')) {
        executionId = data.executionId;
      }
      if (event?.event === 'error') {
        const diagnostic = [data.message, data.error_msg, data.error_reason, message].filter(value => typeof value === 'string').join(' ');
        const modelDisabled = /model service.{0,100}not been enabled|enable the built-in model service|模型服务.{0,25}(?:未启用|未开通)/i.test(diagnostic);
        const providerCode = /^AgentArts\.\d+$/.test(data?.error_code || '') ? data.error_code : undefined;
        return { failure: modelDisabled ? {
          error: 'AgentArts 的内置模型服务尚未启用。请在 AgentArts 开通对应模型服务后重试。',
          code: 'MODEL_SERVICE_DISABLED', provider_code: providerCode, execution_id: executionId
        } : {
          error: 'AgentArts 工作流执行失败。请稍后重试，若持续出现，请检查子工作流执行日志。',
          code: 'WORKFLOW_FAILED', provider_code: providerCode, execution_id: executionId
        } };
      }
      if (event?.event === 'workflow_end') {
        const answer = data.answer ?? message;
        if (typeof answer === 'string' && answer.trim()) finalAnswer = answer;
      }
      if (event?.event !== 'message') continue;
      const key = data.message_id || data.node_id || 'message';
      if (data.is_finished) {
        const summary = typeof data.summary === 'string' ? data.summary.trim() : '';
        if (summary) completedMessage = summary;
        else if (typeof message === 'string' && message.trim()) completedMessage = message;
        else if (streams.has(key)) completedMessage = [...streams.get(key)].sort((a,b)=>a[0]-b[0]).map(([,text])=>text).join('');
        streams.delete(key);
      } else if (typeof message === 'string' && message.length) {
        if (Number.isInteger(data.index) && data.index >= 0) {
          if (!streams.has(key)) streams.set(key, new Map());
          streams.get(key).set(data.index, message);
          lastStream = key;
        } else if (message.trim()) lastMessage = message;
      }
    }
    const parts = streams.get(lastStream);
    const streamed = parts ? [...parts].sort((a,b)=>a[0]-b[0]).map(([,text])=>text).join('') : '';
    return { response_content: (finalAnswer || completedMessage || streamed || lastMessage).trim() };
  }
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : { response_content: String(parsed) };
  } catch {
    return { response_content: raw.trim() };
  }
}

async function invoke(request, env) {
  if (!env.AGENTARTS_BEARER_TOKEN || !env.AGENTARTS_INVOCATION_URL) return json({ error: '智能体接口尚未配置' }, 503);
  if (Number(request.headers.get('content-length')) > 64000) return json({ error: '行程内容过长' }, 413);
  let body;
  try {
    const raw = await request.text();
    if (raw.length > 64000) return json({ error: '行程内容过长' }, 413);
    body = JSON.parse(raw);
  } catch { return json({ error: '请求格式不正确' }, 400); }
  if (body?.mode === 'trip_ideas') {
    if (!clean(body.city, 50) || !/^\d{4}-\d{2}-\d{2}$/.test(body.date || '') || !Number.isInteger(Number(body.duration)) || Number(body.duration) < 1 || Number(body.duration) > 30) return json({ error: '请填写目的地、日期和 1 至 30 天的旅行时长' }, 400);
  } else if (!clean(body?.query, 4000)) return json({ error: '请先描述遇到的情况' }, 400);
  if (!/^[a-f0-9]{32}$/.test(body.session_id || '')) return json({ error: '会话信息无效，请刷新页面重试' }, 400);
  const controller = new AbortController();
  const abort = () => controller.abort();
  request.signal.addEventListener('abort', abort, { once:true });
  if (request.signal.aborted) abort();
  const timer = setTimeout(() => controller.abort(), 120000);
  try {
    const upstream = await fetch(env.AGENTARTS_INVOCATION_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.AGENTARTS_BEARER_TOKEN}`,
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream, application/json',
        'x-hw-agentarts-session-id': body.session_id
      },
      body: JSON.stringify({ inputs: { query: composeQuery(body) } }),
      signal: controller.signal
    });
    if (!upstream.ok) return json({ error: `智能体暂时无法响应（${upstream.status}）` }, 502);
    const responseText = await upstream.text();
    if (responseText.length > 1000000) return json({ error: '智能体回复过长，请缩短行程后重试' }, 502);
    const output = parseAgentArts(responseText, upstream.headers.get('content-type') || '');
    if (output.failure) return json(output.failure, output.failure.code === 'MODEL_SERVICE_DISABLED' ? 503 : 502);
    const data = output.data && typeof output.data === 'object' ? output.data : output;
    if (!data.response_content && !data.answer && !data.result && !data.candidate_plans) {
      return json({ error: '智能体没有返回可展示的内容，请稍后重试' }, 502);
    }
    return json(output);
  } catch (error) {
    return json({ error: error?.name === 'AbortError' ? '智能体响应超时，请稍后重试' : '暂时无法连接智能体，请稍后重试' }, 502);
  } finally {
    clearTimeout(timer);
    request.signal.removeEventListener('abort', abort);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/tripguard') {
      if (request.method !== 'POST') return json({ error: '仅支持 POST 请求' }, 405);
      return invoke(request, env);
    }
    if (url.pathname === '/api/map/plan' || url.pathname === '/api/map/image') {
      if (request.method !== 'POST') return json({ error: '仅支持 POST 请求' }, 405);
      return url.pathname === '/api/map/plan' ? mapPlan(request, env) : mapImage(request, env);
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method Not Allowed', { status: 405 });
    const path = url.pathname === '/' ? '/index.html' : url.pathname;
    if (!Object.prototype.hasOwnProperty.call(ASSETS, path)) return new Response('Not Found', { status: 404 });
    return new Response(request.method === 'HEAD' ? null : ASSETS[path], {
      headers: { 'Content-Type': MIME[path], 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' }
    });
  }
};
