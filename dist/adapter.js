/* Browser to same-origin Worker only. Credentials remain on the server. */
window.TRIPGUARD_CONFIG = { endpoint: '/api/tripguard' };

const tripGuardPlanTitle = (index, total) => total === 1 ? '行程建议' : `行程 ${index + 1}`;

function readTripGuardReport(answer) {
  const lines = answer.trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const summary = lines[0];
  if (!summary || !/^(?:行程调整[：:]|规划器没有返回候选方案)/.test(summary)) return null;
  const status = /仍需核验/.test(summary) ? 'review' : /校验未通过|没有返回候选方案/.test(summary) ? 'fail' : /通过校验|校验通过/.test(summary) ? 'pass' : 'review';
  const plans = [];
  let plan;
  const notes = [];
  for (const line of lines.slice(1)) {
    const heading = line.match(/^方案\s+([^｜|]+)[｜|]\s*(校验通过|仍需核验)(?:[｜|]\s*([^｜|]+))?(?:[｜|]\s*(.+))?$/);
    if (heading) {
      const [,id,badge,score,rank] = heading;
      plan = {id:id.trim(),badge,score:score?.trim(),rank:rank?.trim(),rows:[],lines:[line]};
      plans.push(plan);
      continue;
    }
    if (line === '行程时间表：' || line === '行程时间表:') {
      if (!plan) {
        plan = {id:'review',title:'候选行程',badge:'待核验',rows:[],lines:[]};
        plans.push(plan);
      }
      plan.lines.push(line);
      continue;
    }
    if (!plan && /^-\s+取消\s+/.test(line)) {
      plan = {id:'review',title:'候选行程',badge:'待核验',rows:[],lines:[]};
      plans.push(plan);
    }
    if (!plan || !/^[-•*]\s+/.test(line)) {
      notes.push(line);
      continue;
    }
    plan.lines.push(line);
    const item = line.replace(/^[-•*]\s+/,'');
    const timed = item.match(/^((?:\d{1,2}:\d{2}|时间待定)(?:[–—-](?:\d{1,2}:\d{2}|时间待定))?)\s+(.+)$/);
    const time = timed?.[1] || '';
    const description = timed?.[2] || item;
    const type = /^建议从.*最晚/.test(description) ? 'deadline'
      : /^预计最早到达/.test(description) ? 'arrival'
      : /^可选[：:]/.test(description) ? 'optional'
      : /^取消\s/.test(description) ? 'cancel'
      : /→.*交通/.test(description) ? 'transfer' : 'activity';
    plan.rows.push({time,description,type});
  }
  return {
    summary: summary.replace(/\s*[（(]方案\s*[A-Z0-9]+[）)]$/i, ''), status, notes,
    plans: plans.length ? plans.map(({lines,...item},i)=>({...item,title:item.title || tripGuardPlanTitle(i,plans.length),answer:lines.join('\n')}))
      : [{id:'report',title:status==='fail'?'暂无可用方案':'规划报告',badge:'',rows:[],answer:''}]
  };
}

window.TripGuardAdapter = {
  activitiesForTrip(plan, deadline) {
    const validTime = /^(?:[01]?\d|2[0-3]):[0-5]\d$/;
    const activities = [];
    const pendingNotes = [];
    for (const row of plan.rows || []) {
      if (row.type === 'cancel') continue;
      const [time, endTime] = row.time.split(/[–—-]/);
      if (row.type === 'activity' && validTime.test(time)) {
        activities.push({time:time.padStart(5,'0'),endTime:validTime.test(endTime)?endTime.padStart(5,'0'):'',name:row.description,place:row.description,kind:'other',note:pendingNotes.splice(0).join('\n')});
        continue;
      }
      if (row.type === 'deadline' && validTime.test(time)) {
        const place = row.description.match(/(?:出发(?:去|前往|到)|前往|到达)\s*([^，。；：、（）\n]+)/)?.[1]?.trim() || deadline?.place;
        if (place) {
          activities.push({time:time.padStart(5,'0'),name:`前往${place}`,place,kind:'transport',note:[...pendingNotes.splice(0),row.description].join('\n')});
          continue;
        }
      }
      pendingNotes.push([row.time,row.description].filter(Boolean).join(' '));
    }
    if (activities.length) {
      const last = activities.at(-1);
      last.note = [last.note,...pendingNotes].filter(Boolean).join('\n');
      return activities;
    }
    return (plan.activities || []).filter(a => a.name.trim() && validTime.test(a.time))
      .map(a => ({time:a.time.padStart(5,'0'),endTime:validTime.test(a.endTime)?a.endTime.padStart(5,'0'):'',name:a.name,place:a.place,kind:'other',note:''}));
  },

  detectIncidents(query, selected = []) {
    const valid = ['delay', 'rain', 'closure', 'custom'];
    const found = new Set(selected.filter(value => valid.includes(value)));
    if (/晚点|延误|误点|堵车|交通中断|交通管制|航班取消|车次取消|列车取消/.test(query)) found.add('delay');
    if (/下雨|有雨|阵雨|暴雨|雷雨|降雨|雨雪|降雪|下雪|大风|台风|高温|天气变化/.test(query)) found.add('rain');
    if (/闭馆|景点关闭|临时关闭|暂停开放|停业|无法入园|封闭/.test(query)) found.add('closure');
    if (!found.size) found.add('custom');
    return valid.filter(value => found.has(value));
  },

  async run({ query, trip, scenarios = [], pace = 'balanced', preferences = {}, signal, includeContext = true }) {
    const incidents = this.detectIncidents(query, scenarios);
    const sessionId = Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join('');
    const response = await fetch(window.TRIPGUARD_CONFIG.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        query, include_context: includeContext, incident_types: incidents, session_id: sessionId,
        trip: includeContext ? trip : undefined,
        preferences: includeContext ? {
          pace,
          likes: (preferences.likes || []).slice(0,20),
          avoids: (preferences.avoids || []).slice(0,20),
          musts: (preferences.musts || []).slice(0,20)
        } : undefined
      })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(payload.error || `接口请求失败（${response.status}）`);
      error.code = payload.code;
      error.providerCode = payload.provider_code;
      error.executionId = payload.execution_id;
      throw error;
    }
    return this.normalize(payload, incidents);
  },

  normalize(payload, incidents) {
    const data = payload?.data || payload;
    const raw = data?.response_content ?? data?.result ?? data?.answer ?? '';
    let parsed = raw;
    if (typeof raw === 'string') {
      const clean = raw.trim().replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/gi, '');
      try { parsed = JSON.parse(clean); } catch { parsed = raw; }
    }
    const options = parsed?.data?.candidate_plans || parsed?.candidate_plans || parsed?.plans || data?.candidate_plans;
    const plans = Array.isArray(options) ? options.filter(plan => plan && typeof plan === 'object') : [];
    if (plans.length) {
      return {
        source: 'api', incidents,
        summary: String(parsed?.summary || data?.summary || 'TripGuard 已整理出候选方案，请结合实际信息核对。'),
        plans: plans.map((plan,i) => ({
          id: String(plan.plan_id || plan.id || `plan-${i+1}`),
          title: String(plan.name || plan.title || plan.strategy || '').trim().replace(/^方案\s*[A-Z0-9]+$/i, '') || tripGuardPlanTitle(i,plans.length),
          subtitle: String(plan.reason || plan.description || ''),
          badge: String(plan.status || plan.badge || '待核对'),
          benefits: Array.isArray(plan.changes) ? plan.changes.map(x => typeof x === 'string' ? x : x.reason || x.action || '').filter(Boolean).slice(0,5) : [],
          activities: (Array.isArray(plan.activities) ? plan.activities : Array.isArray(plan.timeline) ? plan.timeline : []).filter(item => item && typeof item === 'object').map(item => ({
            time: String(item.start || item.time || ''),
            endTime: String(item.end || item.end_time || ''),
            name: String(item.name || item.activity || item.place || ''),
            place: String(item.place || item.location || '')
          })),
          warning: Array.isArray(plan.warnings) ? plan.warnings.join('；') : String(plan.warnings || '')
        }))
      };
    }
    const answer = typeof parsed === 'string' ? parsed.trim() : typeof parsed?.result === 'string' ? parsed.result.trim() : JSON.stringify(parsed,null,2);
    if (!answer) throw new Error('智能体暂未返回可展示的建议，请稍后重试');
    const report = readTripGuardReport(answer);
    if (report) return {source:'api',incidents,...report,rawReport:answer};
    return {
      source: 'api', incidents, summary: '以下是 TripGuard 智能体的完整回复。',
      plans: [{ id:'response', title:'智能体建议', subtitle:'', badge:'AgentArts 回复', benefits:[], activities:[], warning:'', answer }]
    };
  }
};
