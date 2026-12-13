(() => {
  const KEY = 'tripguard-studio-v2';
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
  const id = () => globalThis.crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const iso = date => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const addDays = (date, count) => { const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() + count); return iso(d); };
  const readableDate = value => { const d = new Date(`${value}T12:00:00`); return Number.isNaN(d.getTime()) ? value : new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric',weekday:'short'}).format(d); };
  const shortDate = value => { const d = new Date(`${value}T12:00:00`); return Number.isNaN(d.getTime()) ? value : new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'long',day:'numeric'}).format(d); };
  const validKinds = new Set(['sight','food','transport','stay','other']);
  const kindNames = { sight:'景点', food:'餐饮', transport:'交通', stay:'住宿', other:'其他' };
  const kindIcons = { sight:'⌖', food:'♨', transport:'✈', stay:'⌂', other:'✦' };
  const incidentNames = { delay:'交通延误', rain:'天气变化', closure:'景点关闭', custom:'其他情况' };
  const preferenceNames = { likes:'喜好', avoids:'避雷', musts:'必须满足' };
  const today = iso(new Date());
  const destinations = {
    westlake:{title:'杭州西湖',region:'杭州 · 浙江',city:'杭州',image:'westlake',theme:'dark',lead:'从湖光山色出发，把一段杭州时光慢慢展开。',description:'沿湖步行、坐船或挑一处茶馆歇脚，都能看到不同的西湖。建议把湖滨、断桥和苏堤分开安排，给交通与天气留余地。',highlights:['断桥残雪','苏堤春晓','雷峰塔','西湖游船']},
    garden:{title:'西湖园林',region:'杭州 · 浙江',city:'杭州',image:'garden',theme:'dark',lead:'走进亭台与绿荫之间，发现杭州的安静一面。',description:'园林适合留出半天慢慢走。部分区域需要预约或单独购票，出发前请查看官方开放信息。',highlights:['郭庄','曲院风荷','花港观鱼','太子湾公园']},
    snow:{title:'东北雪景',region:'中国东北',city:'哈尔滨',image:'snow',theme:'light',lead:'在冬日的雪原和暖灯之间，收获另一种辽阔。',description:'雪季出行要留意气温、路况与日照时间。跨城市移动距离较长，建议先确定落脚城市，再安排景点。',highlights:['哈尔滨冰雪大世界','太阳岛雪博会','雪乡','亚布力']},
    palace:{title:'北京故宫',region:'北京',city:'北京',image:'palace',theme:'dark',lead:'沿着宫墙与中轴线，走进层层叠叠的历史。',description:'故宫通常需要提前通过官方渠道预约。建议按入园时段规划中轴线和专题展，预留步行与休息时间。',highlights:['午门','太和殿','乾清宫','御花园']},
    guilin:{title:'桂林山水',region:'桂林 · 广西',city:'桂林',image:'guilin',theme:'dark',lead:'在漓江的晨雾里，看群峰一层层展开。',description:'桂林与阳朔适合分段游览。游船、遇龙河和城中景点的出发位置不同，安排前请核对码头、时段与交通时间。',highlights:['漓江','遇龙河','象鼻山','兴坪古镇']},
    jiuzhaigou:{title:'九寨沟',region:'阿坝 · 四川',city:'九寨沟',image:'jiuzhaigou',theme:'dark',lead:'把湖水、彩林和远山，留给一整天慢慢看。',description:'景区面积较大，适合按官方观光车线路游览。高海拔与季节变化会影响体验，建议关注开放信息并预留转场时间。',highlights:['五花海','诺日朗瀑布','长海','树正群海']},
    shanghai:{title:'上海外滩',region:'上海',city:'上海',image:'shanghai',theme:'dark',lead:'从江边灯光出发，感受城市的经典与新意。',description:'外滩适合与南京东路、豫园或浦东观景点组合。晚间人流较多，跨江交通和返程时间值得提前安排。',highlights:['外滩万国建筑群','南京东路','豫园','陆家嘴']},
    dali:{title:'大理洱海',region:'大理 · 云南',city:'大理',image:'dali',theme:'light',lead:'沿着湖岸慢下来，让苍山和湖风陪你走一程。',description:'洱海环线较长，建议选择一段湖岸深入游览，减少往返。骑行或驾车前请核对当地通行规则与天气。',highlights:['洱海生态廊道','大理古城','喜洲古镇','双廊']}
  };
  const heroSlides = ['westlake','guilin','dali','shanghai'];
  const destinationGroups = {westlake:'landscape',garden:'culture',snow:'snow',palace:'culture',guilin:'landscape',jiuzhaigou:'landscape',shanghai:'city',dali:'landscape'};
  let destinationFilter = 'featured';
  let heroSlideIndex = 0;
  let heroTimer;
  const citySuggestions = {
    杭州:['西湖','灵隐寺','京杭大运河','西溪湿地','雷峰塔','河坊街'],
    北京:['故宫博物院','景山公园','天坛公园','颐和园','八达岭长城','什刹海'],
    哈尔滨:['冰雪大世界','中央大街','太阳岛雪博会','圣索菲亚教堂','亚布力'],
    长春:['伪满皇宫博物院','净月潭','长影旧址博物馆'],
    沈阳:['沈阳故宫','张学良旧居','北陵公园'],
    桂林:['漓江','遇龙河','象鼻山','兴坪古镇','龙脊梯田'],
    九寨沟:['五花海','诺日朗瀑布','长海','树正群海','珍珠滩瀑布'],
    上海:['外滩','南京东路','豫园','陆家嘴','武康路'],
    大理:['洱海生态廊道','大理古城','喜洲古镇','双廊','苍山']
  };
  let activeDestination = 'westlake';
  let suggestionTimer;
  let lastSuggestionKey = '';

  function starterTrip() {
    return { id:id(), title:'杭州 · 湖山漫游', city:'杭州', date:today, party:2, sample:true, days:[
      { id:id(), date:today, activities:[
        {id:id(),time:'09:00',name:'抵达杭州',place:'杭州东站',kind:'transport',note:'预留出站与交通接驳时间'},
        {id:id(),time:'10:30',name:'西湖漫步',place:'西湖景区',kind:'sight',note:'沿湖慢行，天气变化时可缩短'},
        {id:id(),time:'12:30',name:'杭帮菜午餐',place:'湖滨商圈',kind:'food',note:''},
        {id:id(),time:'15:00',name:'灵隐寺参观',place:'灵隐寺',kind:'sight',note:'提前核对营业与预约'}
      ]},
      { id:id(), date:addDays(today,1), activities:[
        {id:id(),time:'09:30',name:'运河边散步',place:'京杭大运河杭州段',kind:'sight',note:''},
        {id:id(),time:'12:00',name:'午餐与休息',place:'拱宸桥附近',kind:'food',note:''},
        {id:id(),time:'15:00',name:'城市文化体验',place:'杭州',kind:'sight',note:'具体场馆待核对'}
      ]}
    ]};
  }
  function initialState() {
    const trip = starterTrip();
    try {
      const old = JSON.parse(localStorage.getItem('tripguard-trip-v1') || 'null');
      if (old?.city && Array.isArray(old.activities) && old.activities.length) {
        trip.title = old.title || trip.title; trip.city = old.city; trip.date = old.date || today; trip.party = old.party || 1;
        trip.days = [{id:id(),date:trip.date,activities:old.activities.map(a => ({id:id(),time:a.time||'09:00',name:a.name||'行程活动',place:a.place||'',kind:'other',note:''}))}];
        trip.sample = false;
      }
    } catch {}
    return { trips:[trip], activeTripId:trip.id, preferences:{likes:[],avoids:[],musts:[]}, memories:[], footprints:[], checks:{}, pace:'balanced' };
  }
  function load() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (value && Array.isArray(value.trips) && value.trips.length && value.trips.every(t => Array.isArray(t.days))) {
        value.preferences ||= {likes:[],avoids:[],musts:[]}; value.memories ||= []; value.footprints = Array.isArray(value.footprints) ? value.footprints : []; value.checks ||= {}; value.pace ||= 'balanced';
        for (const key of Object.keys(preferenceNames)) if (!Array.isArray(value.preferences[key])) value.preferences[key] = [];
        if (!value.trips.some(t => t.id === value.activeTripId)) value.activeTripId = value.trips[0].id;
        return value;
      }
    } catch {}
    return initialState();
  }
  let state = load();
  let dayIndex = 0;
  let selectedLegIndex = null;
  let journalTripId = null;
  let footprintMapKey = '';
  let footprintMapUrl = '';
  let footprintMapVersion = 0;
  let selectedFootprintCity = null;
  let result = null;
  let activePlan = 0;
  let selectedIncidents = new Set();
  let editingTripId = null;
  let editingActivityId = null;
  let toastTimer;
  let plannerRequest;
  let plannerDeadline = null;
  const mapCache = new Map();
  const suggestedModes = {};
  const travelModes = { walking:'步行', transit:'公交地铁', driving:'驾车' };
  const trip = () => state.trips.find(t => t.id === state.activeTripId) || state.trips[0];
  const day = () => trip().days[dayIndex] || trip().days[0];
  const packingDefaults = [
    ['documents','证件与预订','身份证或护照'],['booking','证件与预订','住宿预订凭证'],
    ['clothes','行李物品','换洗衣物'],['charger','行李物品','手机充电器与数据线'],
    ['transport','出发准备','确认车次 / 航班时间'],['weather','出发准备','查看目的地天气'],
    ['opening','出发准备','核对营业与预约'],['party','出发准备','与同行人同步安排']
  ].map(([key,group,label])=>({key,group,label}));
  const packingGroups = [...new Set(packingDefaults.map(item=>item.group))];
  const checks = () => Array.isArray(state.checks[trip().id]) ? state.checks[trip().id] : [];
  const packingItems = () => [...packingDefaults,...(trip().packingExtras || [])];
  const packingDone = () => packingItems().filter(item=>checks().includes(item.key)).length;
  let packingView=packingGroups[0];
  function selectPackingView(value){
    packingView=value;
    $('checklist').dataset.packView=value;
    $('packViews').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.packView===value)));
    [...$('packGroups').children].forEach((set,i)=>set.toggleAttribute('data-current',packingGroups[i]===value));
  }
  $('packViews').addEventListener('click',e=>{
    const button=e.target.closest('[data-pack-view]');if(!button)return;
    selectPackingView(button.dataset.packView);
    if(packingGroups.includes(packingView))$('packForm').elements.group.value=packingView;
    $('packAdd').open=false;document.querySelector('.pack-items').scrollTop=0;
  });
  function renderPacking() {
    const t=trip(), items=packingItems(), checked=new Set(checks());
    const image=Object.values(destinations).find(d=>t.city.includes(d.city))?.image;
    const photoClass=image?' destination-image-'+image:'';
    $('packHero').className='pack-hero'+photoClass;
    $('packPhoto').className='pack-photo'+photoClass;
    $('packDates').textContent=t.city+' · '+t.date+(t.days.length>1?' 至 '+t.days.at(-1).date:'');
    $('packTitle').textContent=t.title;
    $('packMeta').textContent=t.days.length+' 天 · '+t.party+' 位同行者';
    const stops=[...new Set(t.days.flatMap(d=>d.activities.map(a=>a.place||a.name)).filter(Boolean))];
    $('packRoute').textContent=stops.slice(0,3).join(' → ')+(stops.length>3?' 等 '+stops.length+' 站':'');
    $('packSwitchLabel').hidden=state.trips.length<2;
    $('packSwitch').innerHTML=state.trips.map(other=>`<option value="${esc(other.id)}" ${other.id===t.id?'selected':''}>${esc(other.title)}</option>`).join('');
    $('packGroups').innerHTML=packingGroups.map(group=>`<fieldset><legend>${group}</legend>${items.filter(item=>item.group===group).map(item=>`<label class="pack-row"><input type="checkbox" data-pack-key="${esc(item.key)}" ${checked.has(item.key)?'checked':''}><span>${esc(item.label)}</span></label>`).join('')}</fieldset>`).join('');
    selectPackingView(packingView);
    updatePackingProgress();
  }
  function updatePackingProgress() {
    const total=packingItems().length, done=packingDone();
    $('packCount').textContent=`已准备 ${done} / ${total} 项`;
    $('overviewPackMeter').max=total||1; $('overviewPackMeter').value=done; $('packProgress').max=total; $('packProgress').value=done;
    $('overviewChecks').textContent=`${done} / ${total}`;
  }
  function packingText() {
    const items=packingItems(), checked=new Set(checks());
    return [trip().title+' · 出行清单',$('packDates').textContent,$('packCount').textContent,...packingGroups.flatMap(group=>['',group,...items.filter(i=>i.group===group).map(i=>(checked.has(i.key)?'☑ ':'☐ ')+i.label)])].join('\n');
  }
  function downloadPacking() {
    const blob=new Blob(['\uFEFF',packingText()],{type:'text/plain;charset=utf-8'});
    const url=URL.createObjectURL(blob), a=document.createElement('a');
    a.href=url; a.download='TripGuard-出行清单-'+trip().date+'.txt'; document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch { showToast('本机存储空间不足，请导出行程备份'); return false; }
  }
  function showToast(message) {
    const el = $('toast'); el.textContent = message; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3600);
  }
  function closeDialog(name) { $(name).close(); }
  function openDialog(name) { $(name).showModal(); }
  function mapCoordinates(value) {
    if (typeof value !== 'string') return null;
    const parts = value.split(',').map(Number);
    return parts.length === 2 && parts.every(Number.isFinite) && parts[0] >= 70 && parts[0] <= 135 && parts[1] >= 3 && parts[1] <= 54 ? parts : null;
  }
  function mapFrame(stops, focus) {
    const points = (focus ? [focus] : stops).map(mapCoordinates).filter(Boolean);
    const lngs = points.map(p => p[0]), lats = points.map(p => p[1]);
    const minLng = Math.min(...lngs), maxLng = Math.max(...lngs), minLat = Math.min(...lats), maxLat = Math.max(...lats);
    const span = Math.max(maxLng-minLng,maxLat-minLat);
    return { center:[(minLng+maxLng)/2,(minLat+maxLat)/2], zoom:focus ? 15 : span > 1 ? 6 : span > .5 ? 8 : span > .25 ? 9 : span > .12 ? 10 : span > .06 ? 11 : span > .03 ? 12 : 13 };
  }
  function mapPixel(point, frame) {
    const [x,y] = mapWorld(point,frame.zoom), [cx,cy] = mapWorld(frame.center,frame.zoom);
    return [Number((320+x-cx).toFixed(1)),Number((210+y-cy).toFixed(1))];
  }
  function mapWorld([lng,lat],zoom) {
    // 高德静态图使用 scale=2，屏幕上的地理位移也是普通 Web Mercator 的两倍。
    const radians=lat*Math.PI/180, scale=512*2**zoom;
    return [(lng+180)/360*scale,(1-Math.log(Math.tan(radians)+1/Math.cos(radians))/Math.PI)/2*scale];
  }
  function mapGeo([x,y],zoom) {
    const scale=512*2**zoom, n=Math.PI*(1-2*y/scale);
    return [Math.max(70,Math.min(135,x/scale*360-180)),Math.max(3,Math.min(54,180/Math.PI*Math.atan(Math.sinh(n))))];
  }
  function mapViewportPixel(visual,clientX,clientY) {
    const rect=visual.getBoundingClientRect(), scale=Math.max(rect.width/640,rect.height/420);
    return { x:(clientX-rect.left-(rect.width-640*scale)/2)/scale, y:(clientY-rect.top-(rect.height-420*scale)/2)/scale, scale };
  }
  function mapTrace(plan, focusIndex, frame) {
    const stops = plan.stops.filter(s=>s.matched).map(s=>s.location);
    if (!stops.length) return '';
    const focus = focusIndex === null ? null : plan.stops[focusIndex]?.location;
    frame ||= mapFrame(stops, focus);
    const paths = focus ? [] : plan.legs.filter(l=>l.matched).flatMap(leg=>{
      const sections=Array.isArray(leg.polylines) ? leg.polylines : leg.polyline ? [leg.polyline] : [];
      return sections.map(section=>{
        const points=section.split(';').map(mapCoordinates).filter(Boolean);
        return points.length>1 ? points.map((point,i)=>`${i?'L':'M'}${mapPixel(point,frame).join(' ')}`).join(' ') : '';
      }).filter(Boolean);
    });
    const markers = plan.stops.map((stop,i)=>{
      const point = mapCoordinates(stop.location);
      if (!point || (focus && i !== focusIndex)) return '';
      const [x,y] = mapPixel(point,frame);
      return `<g class="trace-marker"><circle cx="${x}" cy="${y}" r="14"></circle><text x="${x}" y="${y+4}" text-anchor="middle">${i+1}</text></g>`;
    }).join('');
    return `<svg class="map-trace" viewBox="0 0 640 420" preserveAspectRatio="xMidYMid slice" role="img" aria-label="已核对的行程轨迹">${paths.map(path=>`<path class="trace-halo" d="${path}"></path><path class="trace-line" d="${path}"></path>`).join('')}${markers}</svg>`;
  }
  async function loadMapImage(element, focusIndex = null, preserveViewport = false) {
    element._focusIndex = focusIndex;
    const plan = element._mapPlan;
    if (!plan) return;
    const stop = focusIndex === null ? null : plan.stops[focusIndex];
    if (stop && !stop.matched) {
      element.querySelector('.map-selected').textContent = `第 ${focusIndex + 1} 站 · ${stop.name} 尚未定位，请填写更具体的地点`;
      return;
    }
    const located = plan.stops.filter(item => item.matched);
    if (!located.length) return;
    const frame = preserveViewport && element._viewport ? element._viewport : mapFrame(located.map(s=>s.location),stop?.location);
    element._viewport = frame;
    element.querySelectorAll('[data-map-stop]').forEach(button => button.classList.toggle('active', Number(button.dataset.mapStop) === focusIndex));
    element.querySelector('[data-map-overview]').classList.toggle('active', focusIndex === null);
    element.querySelector('.map-selected').textContent = stop ? `第 ${focusIndex + 1} 站 · ${stop.name}` : '全程地点与已核对轨迹';
    const visual = element.querySelector('.map-visual');
    visual.classList.remove('has-base');
    visual.innerHTML = `<div class="map-pan-layer"><span class="map-fallback-label">高德地图底图加载中 · 已核对轨迹可查看</span>${mapTrace(plan,focusIndex,frame)}</div><div class="map-controls" aria-label="地图缩放"><button type="button" data-map-zoom="1" aria-label="放大地图" title="放大地图">＋</button><button type="button" data-map-zoom="-1" aria-label="缩小地图" title="缩小地图">−</button><button type="button" data-map-reset aria-label="重置地图视野" title="重置地图视野">⌖</button></div><span class="map-gesture-hint">拖动查看周边 · 滚轮缩放</span>`;
    const version = (element._mapImageVersion || 0) + 1;
    element._mapImageVersion = version;
    try {
      const response = await fetch('/api/map/image', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({stops:located.map(s=>s.location),focus:stop?.location,center:frame.center.map(n=>n.toFixed(6)).join(','),zoom:frame.zoom}) });
      if (!response.ok) throw new Error('地图图片暂不可用');
      const imageUrl = URL.createObjectURL(await response.blob());
      if (element._mapImageVersion !== version) { URL.revokeObjectURL(imageUrl); return; }
      const image = document.createElement('img');
      image.alt = stop ? `${stop.name}的位置地图` : `${element._mapCity}的行程地图`;
      image.onload = () => { if (element._mapImageVersion !== version) return URL.revokeObjectURL(imageUrl); if (element._mapImageUrl) URL.revokeObjectURL(element._mapImageUrl); element._mapImageUrl = imageUrl; visual.classList.add('has-base'); };
      image.onerror = () => { URL.revokeObjectURL(imageUrl); if (element._mapImageVersion !== version) return; image.remove(); visual.querySelector('.map-fallback-label').textContent = '底图暂不可用 · 高德路线轨迹仍可查看'; };
      visual.querySelector('.map-pan-layer').prepend(image);
      image.src = imageUrl;
    } catch (error) {
      if (element._mapImageVersion === version) visual.querySelector('.map-fallback-label').textContent = '底图暂不可用 · 高德路线轨迹仍可查看';
    }
  }
  function zoomMap(element,delta,clientX,clientY) {
    const visual=element.querySelector('.map-visual'), frame=element._viewport;
    if (!visual || !frame) return;
    const zoom=Math.max(3,Math.min(17,frame.zoom+delta));
    if (zoom===frame.zoom) return;
    const pixel=Number.isFinite(clientX) ? mapViewportPixel(visual,clientX,clientY) : {x:320,y:210};
    const centerWorld=mapWorld(frame.center,frame.zoom);
    const anchor=mapGeo([centerWorld[0]+pixel.x-320,centerWorld[1]+pixel.y-210],frame.zoom);
    const anchorWorld=mapWorld(anchor,zoom);
    element._viewport={center:mapGeo([anchorWorld[0]-pixel.x+320,anchorWorld[1]-pixel.y+210],zoom),zoom};
    clearTimeout(element._zoomTimer);
    element._zoomTimer=setTimeout(()=>loadMapImage(element,element._focusIndex,true),110);
  }
  function panMap(element,dx,dy,scale) {
    const frame=element._viewport;
    if (!frame) return;
    const center=mapWorld(frame.center,frame.zoom);
    element._viewport={...frame,center:mapGeo([center[0]-dx/scale,center[1]-dy/scale],frame.zoom)};
    loadMapImage(element,element._focusIndex,true);
  }
  function focusMapStop(element, index) {
    if (index >= 12) return showToast('地图目前展示前 12 站，可分天查看其他地点');
    if (element.id === 'itineraryMap') {
      showItineraryMap();
      const column = $('itineraryMapColumn');
      column.scrollTop += element.getBoundingClientRect().top - column.getBoundingClientRect().top;
    }
    if (!element._mapPlan) { element.dataset.pendingFocus = String(index); return; }
    loadMapImage(element, index);
    if (element.id !== 'itineraryMap') element.scrollIntoView({behavior:'smooth',block:'center'});
  }
  async function renderMap(element, places, city, title, routeOptions = {}) {
    const names = places.map(x => String(x || '').trim()).filter(Boolean).slice(0, 12);
    const ids = (routeOptions.ids || names).slice(0, names.length);
    const routeKeys = names.slice(1).map((_,i) => `${ids[i]}>${ids[i+1]}`);
    const savedModes = routeOptions.persistent ? (day().legModes || {}) : suggestedModes;
    const modes = routeKeys.map(k => savedModes[routeOptions.persistent ? k : `${title}|${k}`] || null);
    const cacheKey = JSON.stringify([city, names, modes]);
    const key = JSON.stringify([city, names, title, modes, routeKeys]);
    if (element.dataset.requestKey === key) {
      if (routeOptions.persistent) { renderTravelDesk(element._mapPlan); renderActivityTimeline(element._mapPlan); }
      return;
    }
    const placesKey=JSON.stringify([city,names]);
    const preserveViewport=element._mapPlacesKey===placesKey;
    element._mapPlacesKey=placesKey;
    const previousFocus = element._focusIndex;
    const previousScroll = element.querySelector('.map-stops')?.scrollLeft || 0;
    element.dataset.requestKey = key;
    element.dataset.pendingFocus = previousFocus === null || previousFocus === undefined || previousFocus >= names.length ? '' : String(previousFocus);
    element._routeContext = { keys:routeKeys, title, persistent:!!routeOptions.persistent };
    element._mapPlan = null;
    element._mapImageVersion = (element._mapImageVersion || 0) + 1;
    if (element._mapImageUrl) { URL.revokeObjectURL(element._mapImageUrl); element._mapImageUrl = null; }
    element._mapCity = city;
    element.innerHTML = `<div class="map-heading"><span class="eyebrow">${element.id === 'itineraryMap' ? '高德地图' : 'LIVE CITY MAP · 高德地图'}</span><h3>${esc(title)}</h3><p>${names.length ? '正在定位地点并核对路线…' : '添加地点后，这里会展示真实地图与路线。'}</p></div>`;
    if (!names.length) return;
    try {
      let plan = mapCache.get(cacheKey);
      if (!plan) {
        const response = await fetch('/api/map/plan', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({city,places:names,modes}) });
        try { plan = await response.json(); }
        catch { throw new Error('地图服务暂不可用，请稍后重试'); }
        if (!response.ok) throw new Error(plan.error || '地图暂不可用');
        if (mapCache.size > 20) mapCache.delete(mapCache.keys().next().value);
        mapCache.set(cacheKey, plan);
      }
      if (element.dataset.requestKey !== key) return;
      element._mapPlan = plan;
      if (routeOptions.persistent) { renderTravelDesk(plan); renderActivityTimeline(plan); }
      const located = plan.stops.filter(s => s.matched);
      const missing = plan.stops.length - located.length;
      const legs = plan.legs.filter(l => l.matched);
      const totalDistance = legs.reduce((n,l) => n + l.distance, 0);
      const totalMinutes = Math.round(legs.reduce((n,l) => n + l.duration, 0) / 60);
      element.innerHTML = `<div class="map-heading"><div><span class="eyebrow">${element.id === 'itineraryMap' ? '高德地图' : 'ROUTE AT A GLANCE · 高德地图'}</span><h3>${esc(title)}</h3><p>${located.length} 个地点已定位${missing ? ` · ${missing} 个待核对` : ''}${legs.length ? ` · 已核对路段 ${(totalDistance/1000).toFixed(1)} 公里 / 约 ${totalMinutes} 分钟` : ''}${places.length > 12 ? ' · 仅展示前 12 站' : ''}</p></div><button type="button" data-map-overview class="map-overview active">全程轨迹</button></div><div class="map-canvas"><div class="map-visual"><span>正在绘制地图…</span></div><div class="map-selected">全程地点与已核对轨迹</div></div><div class="map-stops">${plan.stops.map((stop,i) => `<button type="button" data-map-stop="${i}" class="map-stop ${stop.matched?'':'unmatched'}"><b>${i+1}</b><span><strong>${esc(stop.name)}</strong><small>${stop.matched ? esc(stop.address) : '未能定位 · 请编辑地点名称'}</small></span></button>${i<plan.legs.length ? `<div class="map-leg"><label for="map-mode-${element.id}-${i}">这一段</label><select id="map-mode-${element.id}-${i}" data-map-mode="${i}" aria-label="${esc(stop.name)}到${esc(plan.stops[i+1].name)}的交通方式"><option value="auto" ${!modes[i]?'selected':''}>智能推荐 · ${travelModes[plan.legs[i].mode] || '待核对'}</option>${Object.entries(travelModes).map(([value,label])=>`<option value="${value}" ${modes[i]===value?'selected':''}>${label}</option>`).join('')}</select><small>${plan.legs[i].matched ? `${(plan.legs[i].distance/1000).toFixed(1)} 公里 · 约 ${Math.max(1,Math.round(plan.legs[i].duration/60))} 分钟${plan.legs[i].lines?.length ? ` · ${esc(plan.legs[i].lines.join(' / '))}` : ''}` : '未查到此方式的路线，请切换方式或核对地点'}</small></div>` : ''}`).join('')}</div><p class="map-footnote">各段交通方式可单独选择；时间为路线估算，出发前请核对班次、路况与天气。</p>`;
      if (element.querySelector('.map-stops')) element.querySelector('.map-stops').scrollLeft = previousScroll;
      if (!located.length) { element.querySelector('.map-visual').innerHTML = '<span>暂无可绘制的地点，请填写更具体的地点名称。</span>'; return; }
      const pending = element.dataset.pendingFocus;
      loadMapImage(element, pending === '' ? null : Number(pending), preserveViewport);
    } catch(error) {
      if (element.dataset.requestKey !== key) return;
      element.dataset.requestKey = '';
      if (routeOptions.persistent) { renderTravelDesk(null, error.message || '路线暂不可用'); renderActivityTimeline(null, error.message || '路线暂不可用'); }
      const visual = element.querySelector('.map-visual');
      if (visual) visual.textContent = error.message || '地图暂不可用';
      else element.innerHTML = `<div class="map-heading"><span class="eyebrow">${element.id === 'itineraryMap' ? '高德地图' : 'LIVE CITY MAP · 高德地图'}</span><h3>${esc(title)}</h3><p>${esc(error.message || '地图暂不可用，请稍后重试')}</p></div>`;
    }
  }
  function tripMeta(t) { return `${t.city} · ${shortDate(t.date)}出发 · ${t.days.length} 天 · ${t.party} 人`; }
  function resetResult() {
    plannerRequest?.abort();
    plannerRequest = null;
    result = null;
    activePlan = 0;
    $('generateBtn').disabled = false;
    $('progressCard').classList.add('hidden');
    $('plannerFailure').classList.add('hidden');
    for (const key of Object.keys(suggestedModes)) delete suggestedModes[key];
    renderResults();
  }
  const plannerContext = () => JSON.stringify([trip().id, day().id, day().date, day().activities]);

  function renderOverview() {
    const t = trip();
    $('overviewTripTitle').textContent = t.title;
    $('overviewTripMeta').textContent = tripMeta(t);
    $('overviewTripStatus').hidden = !t.sample;
    $('overviewTripStatus').textContent = t.sample ? '示例' : '';
    updatePackingProgress();

    const now = new Date();
    const date = iso(now);
    const time = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    const nextDayIndex = t.days.findIndex(d => d.date >= date && d.activities.some(a => d.date > date || a.time >= time));
    const nextDay = t.days[nextDayIndex];
    const next = nextDay?.activities.find(a => nextDay.date > date || a.time >= time);
    const link = $('overviewOpenTrip');
    if (next) {
      $('overviewNextLabel').textContent = '下一站';
      $('overviewNextPlace').textContent = next.name;
      $('overviewNextTime').textContent = `${nextDay.date === date ? '今天' : readableDate(nextDay.date)} · ${next.time}`;
      link.dataset.dayIndex = nextDayIndex;
    } else {
      const past = t.days.at(-1)?.date < date;
      $('overviewNextLabel').textContent = past ? '行程日期已过' : '暂无后续安排';
      $('overviewNextPlace').textContent = '';
      $('overviewNextTime').textContent = '';
      delete link.dataset.dayIndex;
    }
  }
  function renderDestinations() {
    const entries = Object.entries(destinations).filter(([key]) => {
      if (destinationFilter === 'featured') return !heroSlides.includes(key);
      return destinationFilter === 'all' || destinationGroups[key] === destinationFilter;
    });
    $('destinationGrid').innerHTML = entries.map(([key,d]) => `<a class="destination-card destination-image-${d.image}" href="#destination" data-destination="${key}" aria-label="查看${esc(d.title)}详情"><span class="destination-card-shade"></span><span class="destination-card-copy"><small>${esc(d.region)}</small><strong>${esc(d.title)}</strong></span></a>`).join('');
    document.querySelectorAll('[data-destination-filter]').forEach(button => { const active=button.dataset.destinationFilter===destinationFilter; button.classList.toggle('active',active); button.setAttribute('aria-pressed',String(active)); });
    renderDestination();
  }
  function showHeroSlide(index) {
    heroSlideIndex = (index + heroSlides.length) % heroSlides.length;
    const key = heroSlides[heroSlideIndex];
    const destination = destinations[key];
    document.querySelectorAll('[data-hero-photo]').forEach(photo=>photo.classList.toggle('is-active',photo.dataset.heroPhoto===key));
    document.querySelectorAll('[data-hero-slide]').forEach(button=>{
      const active=Number(button.dataset.heroSlide)===heroSlideIndex;
      button.classList.toggle('is-active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    const link=document.querySelector('.hero-destination-link');
    link.dataset.destination = key;
    link.setAttribute('aria-label', `探索${destination.title}`);
    $('heroRegion').textContent = destination.region;
    $('heroLocationName').textContent = destination.title;
    $('homeHero').classList.toggle('has-light-photo', destination.theme === 'light');
  }
  function startHeroRotation() {
    clearInterval(heroTimer);
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    heroTimer=setInterval(()=>{
      const hero=$('homeHero');
      if(document.hidden || (location.hash && location.hash!=='#overview') || hero.contains(document.activeElement))return;
      showHeroSlide(heroSlideIndex+1);
    },6500);
  }
  function renderDestination() {
    const d = destinations[activeDestination];
    const hero = $('destinationHero');
    if(hero.dataset.place!==activeDestination){hero.dataset.place=activeDestination; initComparison();}
    hero.className = `destination-hero destination-image-${d.image} is-${d.theme}`;
    $('destinationRegion').textContent = d.region;
    $('destinationTitle').textContent = d.title;
    $('destinationLead').textContent = d.lead;
    $('destinationDescription').textContent = d.description;
    $('destinationHighlights').innerHTML = d.highlights.map(x => `<span>${esc(x)}</span>`).join('');
    $('destinationPlanHint').textContent = `目的地：${d.city}。新建行程时可直接勾选这些期待景点。`;
  }
  function renderProfile() {
    const visited = new Set(state.footprints.map(f => f.city));
    $('profileStats').innerHTML = `<div><strong>${state.trips.length}</strong><span>份行程</span></div><div><strong>${visited.size}</strong><span>座打卡城市</span></div><div><strong>${state.memories.length}</strong><span>篇旅行记录</span></div>`;
    $('profileTrips').innerHTML = state.trips.map(t => `<button type="button" class="profile-trip-card" data-profile-trip="${esc(t.id)}"><span>${t.id === trip().id ? '当前行程' : t.days.at(-1)?.date < today ? '历史行程' : '计划中'}</span><strong>${esc(t.title)}</strong><small>${esc(tripMeta(t))}</small><em>查看行程</em></button>`).join('');
  }
  function renderPlannerSide() {
    const t = trip();
    const picker = $('plannerDay');
    picker.replaceChildren(...t.days.map((d,i) => new Option(`第 ${i+1} 天 · ${readableDate(d.date)}`, String(i))));
    picker.value = String(dayIndex);
    $('sideTripTitle').textContent = t.title;
    $('sideTripMeta').textContent = tripMeta(t);
    $('sideTimeline').innerHTML = day().activities.slice(0,4).map(a => `<div class="side-stop"><time>${esc(a.time)}</time><strong>${esc(a.name)}</strong><small>${esc(a.place || t.city)}</small></div>`).join('') || '<p class="empty-state">当天还没有活动</p>';
    const pref = state.preferences;
    const parts = [...pref.likes.map(x => `喜欢${x}`),...pref.avoids.map(x => `避开${x}`),...pref.musts.map(x => `需要${x}`)];
    $('sidePrefs').textContent = parts.length ? parts.slice(0,5).join(' · ') : '设置喜好、避雷和必须满足的条件，让每次调整更贴合你。';
  }
  function renderTripLibrary() {
    const picker = $('tripLibrary');
    picker.replaceChildren(...state.trips.map(t => new Option(t.title, t.id)));
    picker.value = trip().id;
  }
  function setItineraryPane(pane) {
    $('itinerary').dataset.pane = pane;
    $('itineraryPanes').querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.pane === pane));
    });
  }
  function showItineraryMap() {
    const mapTab = $('itineraryPanes').querySelector('[data-pane="map"]');
    if (!mapTab.getClientRects().length || $('itinerary').dataset.pane === 'map') return;
    setItineraryPane('map');
    mapTab.focus({preventScroll:true});
  }
  function defaultLegIndex(activities) {
    if (selectedLegIndex !== null && selectedLegIndex >= 0 && selectedLegIndex < activities.length - 1) return selectedLegIndex;
    if (day().date > today) return 0;
    if (day().date < today) return Math.max(0, activities.length - 2);
    const now = new Date();
    const clock = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    const next = activities.findIndex(item => item.time >= clock);
    return Math.max(0, Math.min(activities.length - 2, next < 0 ? activities.length - 2 : next - 1));
  }
  function amapRouteLink(from, to, mode) {
    if (!mapCoordinates(from?.location) || !mapCoordinates(to?.location)) return '';
    const url = new URL('https://uri.amap.com/navigation');
    url.searchParams.set('from', `${from.location},${from.name}`);
    url.searchParams.set('to', `${to.location},${to.name}`);
    url.searchParams.set('mode', {walking:'walk',transit:'bus',driving:'car'}[mode] || 'walk');
    url.searchParams.set('src', 'TripGuard');
    url.searchParams.set('callnative', '1');
    return url.toString();
  }
  function renderActivityTimeline(plan = null, error = '') {
    const activities = day().activities;
    const selected = activities.length > 1 ? defaultLegIndex(activities) : -1;
    $('activityList').innerHTML = activities.map((a,i) => {
      const leg = plan?.legs?.[i];
      const route = leg?.matched
        ? `${travelModes[leg.mode] || '交通'} · 约 ${Math.max(1,Math.round(leg.duration/60))} 分钟 · ${(leg.distance/1000).toFixed(1)} 公里`
        : plan ? '路线待核对 · 可切换交通方式' : error ? '路线暂不可用 · 请稍后重试' : '正在查询交通路线…';
      const times = `<span class="activity-time"><time>${esc(a.time)}</time>${a.endTime ? `<small>至 <time>${esc(a.endTime)}</time></small>` : ''}</span>`;
      const activity = `<article class="activity-card">${times}<span class="activity-kind ${esc(a.kind)}" title="${esc(kindNames[a.kind] || '其他')}">${kindIcons[a.kind] || '✦'}</span><div class="activity-copy"><button type="button" class="activity-title" data-focus-activity="${i}" aria-label="在当前页面地图查看 ${esc(a.name)}" title="在本页地图查看 ${esc(a.place || a.name)}">${esc(a.name)}</button></div><div class="activity-tools"><button type="button" data-move-up="${esc(a.id)}" aria-label="上移 ${esc(a.name)}" title="上移" ${i===0?'disabled':''}>↑</button><button type="button" data-move-down="${esc(a.id)}" aria-label="下移 ${esc(a.name)}" title="下移" ${i===activities.length-1?'disabled':''}>↓</button><button type="button" data-edit-activity="${esc(a.id)}" aria-label="编辑 ${esc(a.name)}" title="编辑">✎</button><button type="button" data-delete-activity="${esc(a.id)}" aria-label="删除 ${esc(a.name)}" title="删除">×</button></div></article>`;
      const connector = i < activities.length-1 ? `<div class="timeline-leg"><button type="button" class="timeline-leg-button ${selected===i?'active':''}" data-select-leg="${i}" aria-pressed="${selected===i}" aria-label="查看第 ${i+1} 段，从 ${esc(a.name)} 到 ${esc(activities[i+1].name)} 的交通详情"><span class="timeline-leg-line" aria-hidden="true"></span><span>${esc(route)}</span><span class="timeline-leg-detail">查看路段</span></button></div>` : '';
      return activity + connector;
    }).join('') || '<div class="empty-state"><strong>这一天还没有地点</strong>添加第一站，把期待写进行程。</div>';
  }
  function renderTravelDesk(plan = null, error = '') {
    const activities = day().activities;
    const desk = $('travelDesk');
    desk.classList.toggle('is-unavailable',!!error);
    desk.hidden = activities.length < 2;
    if (desk.hidden) { desk.innerHTML = ''; return; }
    const index = defaultLegIndex(activities);
    const from = activities[index], to = activities[index + 1];
    const leg = plan?.legs?.[index];
    const routeKey = `${from.id}>${to.id}`;
    const chosenMode = day().legModes?.[routeKey] || 'auto';
    const routeMode = leg?.mode || (chosenMode === 'auto' ? null : chosenMode);
    const routeReady = !!leg?.matched && !!plan?.stops?.[index]?.matched && !!plan?.stops?.[index + 1]?.matched;
    const routeMinutes = routeReady ? Math.max(1, Math.ceil(Number(leg.duration) / 60)) : null;
    const arrival = /^\d{2}:\d{2}$/.test(to.time) ? Number(to.time.slice(0,2))*60 + Number(to.time.slice(3)) : null;
    const departure = routeMinutes === null || arrival === null ? null : arrival - routeMinutes - 10;
    const departText = !plan && !error ? '计算中' : departure === null ? '路线待核对' : departure < 0 ? '需提前一天出发' : `${String(Math.floor(departure/60)).padStart(2,'0')}:${String(departure%60).padStart(2,'0')}`;
    const prior = /^\d{2}:\d{2}$/.test(from.time) ? Number(from.time.slice(0,2))*60 + Number(from.time.slice(3)) : null;
    const conflict = departure !== null && prior !== null && departure < prior;
    const link = routeReady ? amapRouteLink(plan.stops[index], plan.stops[index+1], routeMode) : '';
    const legSummary = routeReady ? `约 ${routeMinutes} 分钟` : error || plan ? '待核对' : '查询中';
    const transitLines = routeReady && leg.lines?.length
      ? `<details class="travel-line-details"><summary>公交线路</summary><p>${esc(leg.lines.join(' / '))}</p></details>`
      : '';
    desk.innerHTML = `
      <div class="travel-desk-top">
        <div class="travel-desk-destination"><span class="travel-desk-label">第 ${index+1} / ${activities.length-1} 段</span>
          <h4>下一站：${esc(to.name)}</h4></div>
        <dl class="travel-desk-metrics" aria-label="所选路段时间">
          <div><dt title="包含 10 分钟余量">参考出发</dt><dd>${departText}</dd></div>
          <div><dt>预计用时</dt><dd>${legSummary}</dd></div>
        </dl>
        <p class="travel-desk-places">${esc(from.place || from.name)} <span aria-hidden="true">→</span> ${esc(to.place || to.name)}</p>
        <label class="travel-leg-picker">查看路段<select data-travel-leg aria-label="选择要查看的行程路段">${activities.slice(1).map((item,i)=>`<option value="${i}" ${i===index?'selected':''}>${i+1}. ${esc(activities[i].name)} → ${esc(item.name)}</option>`).join('')}</select></label>
      </div>
      <div class="travel-desk-actions">
        <label class="travel-mode-picker">交通方式<select data-travel-mode aria-label="${esc(from.name)}到${esc(to.name)}的交通方式"><option value="auto" ${chosenMode==='auto'?'selected':''}>自动推荐${leg?.mode ? ` · ${esc(travelModes[leg.mode])}` : ''}</option>${Object.entries(travelModes).map(([value,label])=>`<option value="${value}" ${chosenMode===value?'selected':''}>${label}</option>`).join('')}</select></label>
        <button type="button" class="travel-map-button" data-travel-focus="${index+1}">在本页地图查看</button>
        ${link ? `<a class="travel-nav-link" href="${esc(link)}" target="_blank" rel="noopener noreferrer">在高德核对并导航</a>` : '<span class="travel-nav-disabled">定位和路线核对后可打开高德</span>'}
      </div>
      ${transitLines}
      ${conflict ? '<p class="travel-desk-note">⚠ 参考出发时间早于上一站开始时间，请调整安排。</p>' : ''}`;
  }
  function renderItinerary() {
    const t = trip(), d = day();
    $('itineraryTitle').textContent = t.title;
    $('itineraryMeta').textContent = tripMeta(t) + (t.sample ? ' · 示例行程，可自由修改' : '') + (Array.isArray(t.sights) && t.sights.length ? ` · 期待：${t.sights.join('、')}` : '');
    const dayTabs = $('dayTabs');
    dayTabs.innerHTML = t.days.map((item,i) => `<button type="button" class="day-tab ${i === dayIndex ? 'active' : ''}" role="tab" aria-selected="${i === dayIndex}" data-day="${i}"><span>第 ${i+1} 天</span><small>${esc(readableDate(item.date))}</small></button>`).join('');
    const activeDay = dayTabs.querySelector('.active');
    const tabsBounds = dayTabs.getBoundingClientRect(), dayBounds = activeDay.getBoundingClientRect();
    if (dayBounds.right > tabsBounds.right) dayTabs.scrollLeft += dayBounds.right - tabsBounds.right;
    if (dayBounds.left < tabsBounds.left) dayTabs.scrollLeft += dayBounds.left - tabsBounds.left;
    $('dayTitle').textContent = '当天行程安排';
    $('daySummary').textContent = d.activities.length ? `${d.activities.length} 站 · ${d.activities[0].time}${d.activities.length>1 ? ` — ${d.activities.at(-1).time}` : ''}` : '当天暂无地点';
    if ($('activityList').dataset.day !== d.id) {
      $('activityList').dataset.day = d.id;
      $('activityList').scrollTop = 0;
      $('itineraryMapColumn').scrollTop = 0;
    }
    renderActivityTimeline();
    renderTravelDesk();
    renderMap($('itineraryMap'), d.activities.map(a => a.place || a.name), t.city, `第 ${dayIndex + 1} 天 · 地点与路线`, {ids:d.activities.map(a=>a.id),persistent:true});
    const photos = state.memories.filter(m => m.tripId === t.id && m.date === d.date && m.photo).slice(0, 4);
    $('showItineraryPhotos').hidden = !photos.length;
    $('itineraryPhotos').innerHTML = `<div class="journey-photo-grid">${photos.map(m => `<figure><img src="${esc(m.photo)}" alt="${esc(m.title)}"><figcaption>${esc(m.title)}</figcaption></figure>`).join('')}</div>`;

    $('removeDayBtn').disabled = t.days.length === 1;

  }
  function renderFootprintMap() {
    const map = $('footprintMap');
    const grouped = new Map();
    for (const footprint of state.footprints) {
      const point = mapCoordinates(footprint.location);
      if (!point) continue;
      if (grouped.has(footprint.city)) grouped.get(footprint.city).count++;
      else grouped.set(footprint.city,{city:footprint.city,point,count:1});
    }
    const pins = [...grouped.values()].map(item=>{
      const [x,y] = mapPixel(item.point,{center:[104.5,35],zoom:2});
      if (x<18||x>622||y<18||y>402) return '';
      return `<g class="footprint-pin ${selectedFootprintCity===item.city?'active':''}" data-footprint-city="${esc(item.city)}" role="button" tabindex="0" aria-label="查看 ${esc(item.city)} 的 ${item.count} 处足迹"><title>${esc(item.city)} · ${item.count} 处足迹</title><circle class="footprint-pin-halo" cx="${x}" cy="${y}" r="17"/><circle class="footprint-pin-core" cx="${x}" cy="${y}" r="12"/><text x="${x}" y="${y+4}" text-anchor="middle">${item.count>1?item.count:'✓'}</text></g>`;
    }).join('');
    const overlay=document.createElementNS('http://www.w3.org/2000/svg','svg');
    overlay.setAttribute('viewBox','0 0 640 420');overlay.setAttribute('preserveAspectRatio','xMidYMid meet');overlay.setAttribute('class','footprint-overlay');overlay.setAttribute('aria-label',`已打卡 ${grouped.size} 座城市`);
    overlay.innerHTML=pins;
    const key = JSON.stringify([...grouped.values()].map(item=>[item.city,item.point,item.count]));
    if (footprintMapKey === key && (map.querySelector('img') || map.dataset.loading === 'true')) return;
    footprintMapKey = key;
    const existingImage=map.querySelector('img');
    if(existingImage){map.replaceChildren(existingImage,overlay);return;}
    const version = ++footprintMapVersion;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const showMapError = () => {
      map.dataset.loading = 'false';
      map.innerHTML = '<div class="footprint-map-error"><strong>地图加载失败</strong><span>请检查网络后重试，足迹列表仍可查看。</span><button type="button" data-footprint-map-retry>重新加载地图</button></div>';
    };
    map.dataset.loading = 'true';
    map.textContent = '正在加载中国地图…';
    fetch('/api/map/image', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({overview:'china',stops:[]}),signal:controller.signal})
      .then(async response => { if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error('地图暂不可用'); return response.blob(); })
      .then(blob => {
        const url = URL.createObjectURL(blob);
        if (version !== footprintMapVersion) { URL.revokeObjectURL(url); return; }
        const image = document.createElement('img');
        image.alt = '高德中国地图底图';
        image.onload = () => { if (footprintMapUrl) URL.revokeObjectURL(footprintMapUrl); footprintMapUrl = url; };
        image.onerror = () => { URL.revokeObjectURL(url); if (version === footprintMapVersion) showMapError(); };
        image.src = url;
        map.replaceChildren(image,overlay);map.dataset.loading = 'false';
      })
      .catch(() => { if (version === footprintMapVersion) showMapError(); })
      .finally(() => clearTimeout(timeout));
  }
  function selectFootprintCity(city) {
    selectedFootprintCity=city;
    document.querySelectorAll('#footprintMap [data-footprint-city]').forEach(pin=>pin.classList.toggle('active',pin.dataset.footprintCity===city));
    const items=[...document.querySelectorAll('#footprintList [data-city]')];
    items.forEach(item=>item.classList.toggle('active',item.dataset.city===city));
    items.find(item=>item.dataset.city===city)?.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  function renderJournal() {
    if (journalTripId && !state.trips.some(t => t.id === journalTripId)) journalTripId = null;
    const footprints = [...state.footprints].sort((a,b) => b.date.localeCompare(a.date));
    if (selectedFootprintCity && !footprints.some(f=>f.city===selectedFootprintCity)) selectedFootprintCity=null;
    $('footprintCount').textContent = String(footprints.length);
    $('footprintCityCount').textContent = `${new Set(footprints.map(f => f.city)).size} 座城市`;
    $('footprintList').innerHTML = footprints.length ? footprints.map(f => `<div class="footprint-item ${selectedFootprintCity===f.city?'active':''}" data-city="${esc(f.city)}"><span class="footprint-number">✓</span><div><strong>${esc(f.city)}${f.place && f.place !== f.city ? ` · ${esc(f.place)}` : ''}</strong><small>${esc(readableDate(f.date))} · ${esc(f.address || '已定位')}</small></div><button type="button" data-delete-footprint="${esc(f.id)}" aria-label="删除 ${esc(f.city)} 的足迹">删除</button></div>`).join('') : '<div class="footprint-empty"><strong>地图还在等你的第一枚足迹。</strong><span>点击“添加足迹”，输入去过的城市与地点。</span></div>';
    const history = state.trips.filter(t => t.days.at(-1)?.date < today || state.memories.some(m => m.tripId === t.id) || footprints.some(f => f.tripId === t.id)).sort((a,b) => (b.days.at(-1)?.date || b.date).localeCompare(a.days.at(-1)?.date || a.date));
    $('historyTripGrid').innerHTML = history.length ? history.map(t => {
      const records = state.memories.filter(m => m.tripId === t.id).length;
      const marks = footprints.filter(f => f.tripId === t.id).length;
      return `<article class="history-trip-card ${journalTripId === t.id ? 'active' : ''}"><span class="history-trip-status">${marks ? '已留下足迹' : t.days.at(-1)?.date < today ? '日期已过' : '已有记录'}</span><strong>${esc(t.title)}</strong><span>${esc(t.city)} · ${esc(shortDate(t.date))} · ${t.days.length} 天</span><small>${records} 篇记录　${marks} 处足迹</small><div class="history-trip-actions"><button type="button" data-journal-trip="${esc(t.id)}">查看记录</button><button type="button" data-open-history-trip="${esc(t.id)}">打开行程</button></div></article>`;
    }).join('') : '<div class="history-empty">还没有历史行程。日期已过的行程、旅行记录或关联足迹会出现在这里。</div>';
    const selectedTrip = state.trips.find(t => t.id === journalTripId);
    $('memoryHeading').textContent = selectedTrip ? `${selectedTrip.title} · 旅行记录` : '全部旅行记录';
    $('showAllMemories').classList.toggle('hidden',!selectedTrip);
    const list = state.memories.filter(m => !journalTripId || m.tripId === journalTripId).sort((a,b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));
    $('memoryGrid').innerHTML = list.length ? list.map(m => {
      const owner = state.trips.find(t => t.id === m.tripId);
      return `<article class="memory-card"><div class="memory-cover">${m.photo ? `<img src="${esc(m.photo)}" alt="${esc(m.title)}">` : '✦'}</div><div class="memory-body"><small>${esc(readableDate(m.date))} · ${esc(owner?.city || '旅行记录')}</small><h3>${esc(m.title)}</h3><p>${esc(m.content)}</p><div class="memory-foot"><span>${esc(owner?.title || '当前浏览器')}</span><button type="button" data-delete-memory="${esc(m.id)}">删除</button></div></div></article>`;
    }).join('') : '<div class="memory-empty"><span>✧</span><strong>这里还没有记录。</strong><p>写下一段心情，或切换到其他历史行程查看。</p></div>';
    renderFootprintMap();
  }
  function renderPreferences() {
    for (const key of Object.keys(preferenceNames)) {
      $(key + 'List').innerHTML = state.preferences[key].map((value,i) => `<span>${esc(value)}<button type="button" data-remove-pref="${key}" data-index="${i}" aria-label="删除 ${esc(value)}">×</button></span>`).join('');
    }
  }
  function plannerPane(value){
    $('planner').dataset.pane=value;
    $('plannerPanes').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pane===value)));
  }
  $('plannerPanes').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled)plannerPane(b.dataset.pane);});
  $('prefPrivacy').addEventListener('click',()=>openDialog('prefPrivacyDialog'));
  function prefCategory(key){
    $('prefCategories').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===key)));
    document.querySelectorAll('.pref-form').forEach(f=>f.closest('.preference-card').toggleAttribute('data-current',key===f.dataset.pref));
  }
  $('prefCategories').addEventListener('click',e=>{const b=e.target.closest('button');if(b)prefCategory(b.dataset.category);});
  prefCategory('likes');
  function renderPace() {
    document.querySelectorAll('[data-pace]').forEach(b => { const active = b.dataset.pace === state.pace; b.classList.toggle('active',active); b.setAttribute('aria-pressed',String(active)); });
  }
  function renderIncidents() {
    document.querySelectorAll('[data-scenario]').forEach(b => { const active = selectedIncidents.has(b.dataset.scenario); b.classList.toggle('active',active); b.setAttribute('aria-pressed',String(active)); });
  }
  function renderReportTimeline(rows) {
    const labels = { arrival:'预计到达', activity:'安排', transfer:'交通与缓冲', optional:'可选活动', deadline:'返程提醒', cancel:'取消' };
    return `<ol class="report-timeline">${rows.map(row => {
      const latest = row.type === 'deadline' ? row.description.match(/最晚\s*(\d{1,2}:\d{2})/)?.[1] : '';
      return `<li class="report-row" data-kind="${esc(row.type)}">
        <div class="report-row-meta"><span>${labels[row.type]}</span>${row.time ? `<strong>${esc(row.time)}</strong>` : ''}</div>
        <div class="report-row-copy">${latest ? `<strong class="report-cutoff">最晚 ${esc(latest)} 出发</strong>` : ''}<p>${esc(row.description)}</p></div>
      </li>`;
    }).join('')}</ol>`;
  }
  function renderResults() {
    if (result && result.context !== plannerContext()) result = null;
    const hasOutput = plannerRequest || result || !$('plannerFailure').classList.contains('hidden');
    $('showAdvice').disabled = !hasOutput;
    if (!hasOutput && $('planner').dataset.pane === 'output') plannerPane('edit');
    if (!result) { $('results').classList.add('hidden'); $('planMap').dataset.requestKey=''; return; }
    $('results').classList.remove('hidden');
    $('results').dataset.status = result.status || '';
    $('resultSummary').textContent = result.summary;
    $('impactTags').innerHTML = (result.incidents || []).map(x => `<span>${esc(incidentNames[x] || x)}</span>`).join('');
    $('planTabs').innerHTML = result.plans.map((p,i) => `<button type="button" role="tab" aria-selected="${i===activePlan}" class="plan-tab ${i===activePlan?'active':''}" data-plan="${i}">${esc(p.title)}</button>`).join('');
    $('planTabs').hidden = result.plans.length < 2;
    const p = result.plans[activePlan];
    const reportNotes = $('plannerReportNotes');
    const notes = result.notes || [];
    reportNotes.classList.toggle('hidden', !notes.length);
    reportNotes.innerHTML = notes.length ? `<h3>待核验与补充信息</h3><ul>${notes.map(note=>`<li>${esc(note)}</li>`).join('')}</ul>` : '';
    const benefits = p.benefits?.length ? `<div class="plan-benefits">${p.benefits.map(x => `<span>✓ ${esc(x)}</span>`).join('')}</div>` : '';
    const activities = p.activities?.length ? `<ol class="plan-list">${p.activities.map(a => `<li><time>${esc(a.time)}</time><span class="plan-marker"></span><div><strong>${esc(a.name)}</strong><small>${esc(a.place)}</small></div></li>`).join('')}</ol>` : '';
    const recommended = p.rank === '推荐';
    const badge = [p.badge,p.score,recommended ? '' : p.rank].filter(Boolean).join(' · ');
    const reply = p.rows?.length ? renderReportTimeline(p.rows) : p.answer ? `<div class="agent-answer">${esc(p.answer)}</div>` : '';
    const canSave = result.status !== 'fail' && window.TripGuardAdapter.activitiesForTrip(p, result.deadline).length;
    $('planDetail').innerHTML = `
      <div class="plan-detail-head">
        <div>
          <div class="plan-title-row">
            <h3>${esc(p.title)}</h3>
            ${recommended ? '<span class="plan-recommended"><span aria-hidden="true">★</span>推荐</span>' : ''}
          </div>
          ${p.subtitle ? `<p>${esc(p.subtitle)}</p>` : ''}
        </div>
        <div class="plan-detail-actions">
          ${badge ? `<span class="plan-score">${esc(badge)}</span>` : ''}
          ${canSave ? '<button type="button" class="button button-primary" data-save-plan>加入我的行程</button>' : ''}
        </div>
      </div>
      ${benefits}${activities}${reply}${p.warning ? `<div class="plan-warning">ⓘ ${esc(p.warning)}</div>` : ''}`;
    const mapActivities = result.attached ? (p.activities || []).filter(a => a.place) : [];
    $('planMap').classList.toggle('hidden',!mapActivities.length);
    if (mapActivities.length) renderMap($('planMap'), mapActivities.map(a=>a.place), trip().city, `建议方案 · ${p.title}`);
    $('saveResultBtn').classList.toggle('hidden', !result.attached);
    $('chooseBtn').classList.toggle('hidden', !result.attached || !canAdoptPlan(p));
  }
  function renderAll() {
    if (dayIndex >= trip().days.length) dayIndex = 0;
    renderOverview(); if(document.body.dataset.view==='checklist')renderPacking(); renderDestinations(); renderProfile(); renderPlannerSide(); renderTripLibrary(); renderItinerary(); renderJournal(); renderPreferences(); renderPace(); renderIncidents(); renderResults();
  }

  function matchingCity(value) { return Object.keys(citySuggestions).find(city => value.includes(city)) || ''; }
  function renderTripSuggestions() {
    const form = $('tripForm');
    const city = matchingCity(form.elements.city.value.trim());
    const selected = form.elements.sights.value.split(/[、,，;；]/).map(x => x.trim()).filter(Boolean);
    $('tripLocalSuggestions').innerHTML = city ? citySuggestions[city].map(s => `<button type="button" class="suggestion-chip ${selected.includes(s) ? 'selected' : ''}" data-sight="${esc(s)}" aria-pressed="${selected.includes(s)}">${esc(s)}</button>`).join('') : '<span class="suggestion-empty">输入杭州、北京或哈尔滨等城市，查看当地景点推荐。</span>';
  }
  function scheduleTripAiSuggestion() {
    clearTimeout(suggestionTimer);
    renderTripSuggestions();
    const form = $('tripForm'), city = matchingCity(form.elements.city.value.trim());
    if (!city || !form.elements.date.value) return;
    const key = `${city}|${form.elements.date.value}|${form.elements.duration.value}|${form.elements.sights.value}`;
    if (key === lastSuggestionKey) return;
    suggestionTimer = setTimeout(() => requestTripAiSuggestion(true), 1100);
  }
  async function requestTripAiSuggestion(automatic=false) {
    const form = $('tripForm');
    const city = form.elements.city.value.trim(), date = form.elements.date.value, duration = Number(form.elements.duration.value), sights = form.elements.sights.value.trim();
    if (!city || !date || !Number.isInteger(duration) || duration < 1 || duration > 30) { if (!automatic) showToast('请先填写目的地、日期和旅行时长'); return; }
    const key = `${city}|${date}|${duration}|${sights}`;
    if (automatic && key === lastSuggestionKey) return;
    lastSuggestionKey = key;
    const box = $('tripAiResult'), button = $('tripAiSuggest');
    box.classList.remove('hidden'); box.textContent = 'TripGuard 智能体正在整理适合这次旅行的建议…'; button.disabled = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const sessionId = Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2,'0')).join('');
      const response = await fetch('/api/tripguard',{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({mode:'trip_ideas',query:`为${city}旅行推荐景点与安排`,city,date,duration,sights,session_id:sessionId})});
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || '智能体暂时无法响应');
      const raw = payload?.response_content ?? payload?.answer ?? payload?.result ?? payload?.data?.response_content;
      const answer = typeof raw === 'string' ? raw.trim() : JSON.stringify(raw || '');
      if (!answer) throw new Error('智能体没有返回建议');
      if (key === `${form.elements.city.value.trim()}|${form.elements.date.value}|${Number(form.elements.duration.value)}|${form.elements.sights.value.trim()}`) box.textContent = answer.slice(0,3500);
    } catch(error) {
      if (key === `${form.elements.city.value.trim()}|${form.elements.date.value}|${Number(form.elements.duration.value)}|${form.elements.sights.value.trim()}`) box.textContent = `${error?.name === 'AbortError' ? '智能体响应超时' : error?.message || '暂时无法连接智能体'}。上方的城市景点推荐仍可使用，也可以稍后重试。`;
    } finally { clearTimeout(timer); button.disabled = false; }
  }
  function openTripEditor(edit=false, presetCity='') {
    editingTripId = edit ? trip().id : null;
    $('tripDialogTitle').textContent = edit ? '编辑行程信息' : '新建行程';
    const form = $('tripForm'); form.reset();
    const t = edit ? trip() : {title:presetCity ? `${presetCity} · 我的旅程` : '',city:presetCity,date:today,party:1,sights:[],days:[{date:today}]};
    for (const name of ['title','city','date','party']) form.elements[name].value = t[name] ?? '';
    form.elements.duration.value = edit ? t.days.length : 3;
    form.elements.sights.value = Array.isArray(t.sights) ? t.sights.join('、') : '';
    lastSuggestionKey = '';
    $('tripAiResult').classList.add('hidden'); $('tripAiResult').textContent = '';
    renderTripSuggestions();
    openDialog('tripDialog');
    if (presetCity) scheduleTripAiSuggestion();
  }
  function saveTrip(event) {
    event.preventDefault();
    const form = event.currentTarget, title=form.elements.title.value.trim(), city=form.elements.city.value.trim(), date=form.elements.date.value, party=Number(form.elements.party.value), duration=Number(form.elements.duration.value);
    const sights = [...new Set(form.elements.sights.value.split(/[、,，;；]/).map(x=>x.trim()).filter(Boolean))].slice(0,20);
    if (!title || !city || !date || !Number.isInteger(party) || party<1 || party>30 || !Number.isInteger(duration) || duration<1 || duration>30) return showToast('请填写完整的行程信息');
    if (editingTripId) {
      const t = trip(), offset = Math.round((new Date(date+'T12:00:00') - new Date(t.date+'T12:00:00')) / 86400000);
      if (t.days.length > duration && t.days.slice(duration).some(d=>d.activities.length) && !confirm('缩短时长会删除超出日期的地点安排，确定继续吗？')) return;
      Object.assign(t,{title,city,date,party,sights,sample:false});
      if (offset) t.days.forEach(d => {d.date = addDays(d.date,offset);});
      while (t.days.length < duration) t.days.push({id:id(),date:addDays(date,t.days.length),activities:[]});
      if (t.days.length > duration) {
        t.days.length = duration;
      }
    } else {
      const t = {id:id(),title,city,date,party,sights,sample:false,days:Array.from({length:duration},(_,i)=>({id:id(),date:addDays(date,i),activities:[]}))};
      state.trips.unshift(t); state.activeTripId = t.id; dayIndex = 0; selectedLegIndex = null;
    }
    clearTimeout(suggestionTimer); persist(); resetResult(); renderAll(); closeDialog('tripDialog'); location.hash='#itinerary'; showToast('行程已保存');
  }
  function openActivityEditor(activityId=null) {
    editingActivityId = activityId;
    $('activityDialogTitle').textContent = activityId ? '编辑地点' : '添加地点';
    const form = $('activityForm'); form.reset();
    const a = activityId ? day().activities.find(x => x.id === activityId) : {time:'09:00',name:'',place:'',kind:'sight',note:''};
    if (!a) return;
    for (const name of ['time','endTime','name','place','kind','note']) form.elements[name].value = a[name] || '';
    openDialog('activityDialog');
  }
  function saveActivity(event) {
    event.preventDefault();
    const form=event.currentTarget;
    const a={id:editingActivityId||id(),time:form.elements.time.value,endTime:form.elements.endTime.value,name:form.elements.name.value.trim(),place:form.elements.place.value.trim(),kind:validKinds.has(form.elements.kind.value)?form.elements.kind.value:'other',note:form.elements.note.value.trim()};
    if (!a.time || !a.name) return showToast('请填写时间与活动名称');
    const list=day().activities, index=list.findIndex(x => x.id===editingActivityId);
    if (index>=0) list[index]=a; else list.push(a);
    list.sort((x,y) => x.time.localeCompare(y.time));
    trip().sample=false; persist(); renderAll(); closeDialog('activityDialog'); showToast('地点已保存');
  }
  function handleActivityClick(event) {
    const button=event.target.closest('button'); if (!button) return;
    if (button.dataset.selectLeg !== undefined) {
      selectedLegIndex=Number(button.dataset.selectLeg);
      renderActivityTimeline($('itineraryMap')._mapPlan);
      renderTravelDesk($('itineraryMap')._mapPlan);
      showItineraryMap();
      return;
    }
    if (button.dataset.focusActivity !== undefined) return focusMapStop($('itineraryMap'), Number(button.dataset.focusActivity));
    const list=day().activities;
    if (button.dataset.editActivity) return openActivityEditor(button.dataset.editActivity);
    if (button.dataset.deleteActivity) {
      const a=list.find(x=>x.id===button.dataset.deleteActivity);
      if (!a || !confirm(`删除「${a.name}」？`)) return;
      list.splice(list.indexOf(a),1); persist(); renderAll(); showToast('地点已删除'); return;
    }
    const moveId=button.dataset.moveUp||button.dataset.moveDown;
    if (moveId) {
      const index=list.findIndex(x=>x.id===moveId), target=index+(button.dataset.moveUp?-1:1);
      if (index<0||target<0||target>=list.length) return;
      [list[index],list[target]]=[list[target],list[index]];
      persist(); renderItinerary();
    }
  }
  function addDay() {
    const t=trip(), last=t.days[t.days.length-1];
    t.days.push({id:id(),date:addDays(last.date,1),activities:[]});
    dayIndex=t.days.length-1; selectedLegIndex=null; t.sample=false; persist(); renderAll(); showToast('已增加一天');
  }
  function removeDay() {
    if (trip().days.length <= 1) return showToast('行程至少需要保留一天');
    if (!confirm(`删除 ${readableDate(day().date)} 及当天的所有地点？`)) return;
    trip().days.splice(dayIndex,1);
    dayIndex=Math.min(dayIndex,trip().days.length-1);selectedLegIndex=null;
    persist();resetResult();renderAll();showToast('已删除当天行程');
  }
  function duplicateTrip() {
    const copy=JSON.parse(JSON.stringify(trip()));
    copy.id=id(); copy.title += ' · 副本'; copy.sample=false;
    copy.days.forEach(d=>{
      d.id=id();
      const oldIds=d.activities.map(a=>a.id);
      d.activities.forEach(a=>a.id=id());
      const modes={};
      for(let i=0;i<oldIds.length-1;i++) {
        const mode=d.legModes?.[`${oldIds[i]}>${oldIds[i+1]}`];
        if (travelModes[mode]) modes[`${d.activities[i].id}>${d.activities[i+1].id}`]=mode;
      }
      d.legModes=modes;
    });
    state.checks[copy.id]=[...checks()];state.trips.unshift(copy);state.activeTripId=copy.id;dayIndex=0;selectedLegIndex=null;persist();resetResult();renderAll();showToast('已复制行程');
  }
  function deleteTrip() {
    if (state.trips.length===1) return showToast('请先新建其他行程，再删除当前行程');
    if (!confirm(`删除「${trip().title}」及其旅行记录？此操作无法撤销。`)) return;
    const old=trip().id;state.trips=state.trips.filter(t=>t.id!==old);state.memories=state.memories.filter(m=>m.tripId!==old);state.footprints.forEach(f=>{if(f.tripId===old)f.tripId=null;});delete state.checks[old];state.activeTripId=state.trips[0].id;dayIndex=0;selectedLegIndex=null;persist();resetResult();renderAll();showToast('行程已删除');
  }
  function photoData(file) {
    return new Promise((resolve,reject)=>{
      if (!file) return resolve('');
      if (!file.type.startsWith('image/')) return reject(new Error('请选择图片文件'));
      if (file.size>12*1024*1024) return reject(new Error('照片过大，请选择 12MB 以下的图片'));
      const reader=new FileReader();
      reader.onload=()=>{
        const img=new Image();
        img.onload=()=>{
          const scale=Math.min(1,900/Math.max(img.width,img.height));
          const canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
          canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
          resolve(canvas.toDataURL('image/jpeg',.68));
        };
        img.onerror=()=>reject(new Error('无法读取这张图片'));
        img.src=reader.result;
      };
      reader.onerror=()=>reject(new Error('无法读取这张图片'));
      reader.readAsDataURL(file);
    });
  }
  async function saveMemory(event) {
    event.preventDefault();
    const form=event.currentTarget, button=form.querySelector('[type="submit"]');button.disabled=true;
    try {
      const photo=await photoData(form.elements.photo.files[0]);
      const owner=state.trips.find(t => t.id === form.elements.tripId.value);
      if (!owner) throw new Error('请选择所属行程');
      const memory={id:id(),tripId:owner.id,title:form.elements.title.value.trim(),date:form.elements.date.value,content:form.elements.content.value.trim(),photo,createdAt:new Date().toISOString()};
      if (!memory.title||!memory.content) throw new Error('请填写标题和记录内容');
      state.memories.unshift(memory);
      if (!persist()) {state.memories.shift();return;}
      renderAll();closeDialog('memoryDialog');form.reset();showToast('旅行记录已收藏');
    } catch(error) {showToast(error.message||'保存失败');} finally {button.disabled=false;}
  }
  function openMemoryEditor() {
    const form=$('memoryForm');form.reset();
    form.elements.tripId.innerHTML=state.trips.map(t=>`<option value="${esc(t.id)}">${esc(t.title)} · ${esc(t.city)}</option>`).join('');
    const owner=state.trips.find(t=>t.id===journalTripId) || trip();
    form.elements.tripId.value=owner.id;
    form.elements.date.value=owner.days.at(-1)?.date || owner.date;
    openDialog('memoryDialog');
  }
  function openFootprintEditor() {
    const form=$('footprintForm');form.reset();
    form.elements.tripId.innerHTML='<option value="">不关联行程</option>'+state.trips.map(t=>`<option value="${esc(t.id)}">${esc(t.title)} · ${esc(t.city)}</option>`).join('');
    const owner=state.trips.find(t=>t.id===journalTripId);
    form.elements.tripId.value=owner?.id||'';
    form.elements.city.value=owner?.city||'';
    form.elements.date.max=today;
    form.elements.date.value=owner?.days.at(-1)?.date > today ? today : owner?.days.at(-1)?.date || today;
    openDialog('footprintDialog');
  }
  async function saveFootprint(event) {
    event.preventDefault();
    const form=event.currentTarget, button=form.querySelector('[type="submit"]');
    const city=form.elements.city.value.trim(), place=form.elements.place.value.trim(), date=form.elements.date.value;
    if (!city || !date || date>today) return showToast('请填写已到访的城市与日期');
    if (state.footprints.some(f=>f.city===city && f.place===place && f.date===date)) return showToast('这一天的地点已经打卡');
    button.disabled=true;button.textContent='正在定位…';
    try {
      const response=await fetch('/api/map/plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({city,places:[place||city]})});
      const data=await response.json();
      if (!response.ok) throw new Error(data.error||'地点定位失败');
      const stop=data.stops?.[0];
      if (!stop?.matched || !mapCoordinates(stop.location)) throw new Error('没有找到这个地点，请填写更具体的城市或地址');
      const tripId=state.trips.some(t=>t.id===form.elements.tripId.value)?form.elements.tripId.value:null;
      const footprint={id:id(),city,place:place||city,date,tripId,location:stop.location,address:stop.address||place||city,createdAt:new Date().toISOString()};
      state.footprints.unshift(footprint);
      if (!persist()) {state.footprints.shift();return;}
      closeDialog('footprintDialog');form.reset();renderAll();showToast(`已在 ${footprint.address} 留下足迹`);
    } catch(error) {showToast(error.message||'打卡失败，请稍后再试');}
    finally {button.disabled=false;button.textContent='在地图上打卡';}
  }
  function saveResult() {
    if (!result?.attached || result.context !== plannerContext()) return;
    const p=result.plans[activePlan];
    const content=result.rawReport || [p.answer || '',p.subtitle,...(p.activities||[]).map(a=>`${a.time} ${a.name} · ${a.place}`),p.warning].filter(Boolean).join('\n');
    if (!content) return showToast('当前没有可保存的建议');
    state.memories.unshift({id:id(),tripId:trip().id,title:`智能建议 · ${p.title}`,date:day().date,content,photo:'',createdAt:new Date().toISOString()});
    if (!persist()) {state.memories.shift();return;}
    renderAll();showToast('建议已保存到旅行记录');
  }
  function copyResult() {
    if (!result || result.context !== plannerContext()) return;
    const p=result.plans[activePlan];
    const tripLabel = result.attached ? `${trip().title} · ${day().date}` : '';
    const text=result.rawReport || [`TripGuard｜${p.title}`,tripLabel,p.answer||'',p.subtitle,...(p.activities||[]).map(a=>`${a.time} ${a.name} · ${a.place}`),p.warning].filter(Boolean).join('\n');
    navigator.clipboard.writeText(text).then(()=>showToast('建议已复制'),()=>showToast('复制失败，请检查浏览器权限'));
  }
  function canAdoptPlan(plan) {
    return plan.activities?.length && plan.activities.every(a => a.name.trim() && /^(?:[01]?\d|2[0-3]):[0-5]\d$/.test(a.time));
  }
  function openPlanTrip() {
    if (!result || result.context !== plannerContext()) return;
    const plan = result.plans[activePlan];
    const form = $('planTripForm');
    const {city,date,party} = result.tripDetails;
    form.elements.city.value = city;
    form.elements.date.value = date;
    form.elements.party.value = party;
    $('planTripSummary').textContent = [plan.title, plan.badge].filter(Boolean).join(' · ');
    openDialog('planTripDialog');
  }
  function savePlanTrip(event) {
    event.preventDefault();
    if (!result || result.status === 'fail' || result.context !== plannerContext()) return;
    const form = event.currentTarget;
    const city = form.elements.city.value.trim();
    const date = form.elements.date.value;
    const party = Number(form.elements.party.value);
    if (!city || !date || !Number.isInteger(party) || party < 1 || party > 30) return showToast('请填写城市、日期和同行人数');
    const plan = result.plans[activePlan];
    const activities = window.TripGuardAdapter.activitiesForTrip(plan, result.deadline).map(item => ({...item,id:id()}));
    if (!activities.length) return showToast('当前方案没有可加入的时间安排');
    if (result.deadline) {
      const last = activities.at(-1);
      last.note = [last.note,`最迟到达：${result.deadline.time} 前到 ${result.deadline.place}`].filter(Boolean).join('\n');
    }
    const baseTitle = `${city} · ${shortDate(date)}`;
    const titles = new Set(state.trips.map(item => item.title));
    let title = baseTitle;
    for (let number = 2; titles.has(title); number++) title = `${baseTitle}（${number}）`;
    const saved = {id:id(),title,city,date,party,sample:false,days:[{id:id(),date,activities}]};
    const previousTrip = state.activeTripId;
    state.trips.unshift(saved);
    state.activeTripId = saved.id;
    if (!persist()) {
      state.trips.shift();
      state.activeTripId = previousTrip;
      return;
    }
    dayIndex = 0;
    selectedLegIndex = null;
    setItineraryPane('schedule');
    closeDialog('planTripDialog');
    resetResult();
    renderAll();
    location.hash = '#itinerary';
    showToast('已加入我的行程');
  }
  function planTripDetails(description, contextTrip, contextDay) {
    if (contextTrip) return {city:contextTrip.city,date:contextDay.date,party:contextTrip.party};
    const city = Object.keys(citySuggestions).find(name => description.includes(name)) || '';
    const dateMatch = description.match(/\b(20\d{2})\s*[年./-]\s*(\d{1,2})\s*[月./-]\s*(\d{1,2})(?!\d)/);
    const date = dateMatch ? [dateMatch[1],dateMatch[2].padStart(2,'0'),dateMatch[3].padStart(2,'0')].join('-') : '';
    const count = description.match(/(\d{1,2}|[一二两三四五六七八九十])\s*(?:个\s*)?(?:人|位|名)/)?.[1];
    const counts = {一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10};
    const party = counts[count] || Number(count);
    return {city,date,party:party >= 1 && party <= 30 ? party : 1};
  }
  function adoptPlan() {
    if (!result?.attached || result.context !== plannerContext()) return;
    const p=result.plans[activePlan];
    if (!canAdoptPlan(p)) return;
    if (!confirm(`将「${p.title}」的 ${p.activities.length} 项安排写入 ${readableDate(day().date)}？当前这一天的活动会被替换。`)) return;
    day().activities=p.activities.map(a=>({id:id(),time:a.time.padStart(5,'0'),name:a.name,place:a.place||'',kind:'other',note:'根据智能体建议添加，请核对实际信息'}));
    day().legModes={};
    const title=`建议方案 · ${p.title}`;
    for(let i=0;i<p.activities.length-1;i++) {
      const from=p.activities[i].place||p.activities[i].name, to=p.activities[i+1].place||p.activities[i+1].name;
      const mode=suggestedModes[`${title}|${from}>${to}`];
      if (travelModes[mode]) day().legModes[`${day().activities[i].id}>${day().activities[i+1].id}`]=mode;
    }
    selectedLegIndex=null;trip().sample=false;persist();renderAll();location.hash='#itinerary';showToast('方案已写入行程，可继续编辑');
  }
  function updatePlannerDeadline(deadline) {
    plannerDeadline = deadline;
    const summary = $('plannerDeadlineSummary');
    summary.hidden = !deadline;
    summary.textContent = deadline ? `${deadline.time} 前到 ${deadline.place}` : '';
    $('plannerAddDeadline').textContent = deadline ? '编辑最迟到达' : '＋ 添加最迟到达';
    resetResult();
  }
  async function generate() {
    const description=$('situationInput').value.trim();
    if (!description) {plannerPane('edit');showToast('请先填写当天行程与变化');$('situationInput').focus();return;}
    if (plannerRequest) return;
    resetResult();
    const request = new AbortController();
    const context = plannerContext();
    const includeContext = $('plannerIncludeContext').checked;
    const t = trip(), d = day();
    const activeDay = {
      date: d.date,
      day_number: dayIndex+1,
      activities: d.activities.slice(0,25).map(({time,name,place,note}) => ({
        time, name: name.slice(0,100), place: place?.slice(0,100), note: note?.slice(0,120)
      }))
    };
    const contextLines = [description];
    if (plannerDeadline) contextLines.push(`不可更改的约束：必须在 ${plannerDeadline.time} 前到达${plannerDeadline.place}。`);
    if (!includeContext && selectedIncidents.size) contextLines.push(`变化类型：${[...selectedIncidents].map(key=>incidentNames[key]).join('、')}，具体情况以上述描述为准。`);
    if (!includeContext && state.pace === 'relaxed') contextLines.push('调整偏好：减少赶路和不必要的换乘。');
    const query = contextLines.join('\n');
    plannerRequest = request;
    $('generateBtn').disabled = true;
    $('progressCard').classList.remove('hidden');
    $('progressDetail').textContent = includeContext ? `正在提交 ${readableDate(d.date)} 的行程和变化。` : '正在提交输入的描述。';
    $('showAdvice').disabled=false;plannerPane('output');
    if(document.body.dataset.view==='planner')$('showAdvice').focus({preventScroll:true});
    const timer=setTimeout(()=>{
      if (plannerRequest === request) $('progressDetail').textContent='智能体尚未返回。可以继续等待，或停止等待后重试。';
    },15000);
    try {
      const advice = await window.TripGuardAdapter.run({
        query, trip:{title:t.title,city:t.city,date:t.date,party:t.party,days:[activeDay],current_date:d.date},
        scenarios:[...selectedIncidents], pace:state.pace, preferences:state.preferences, signal:request.signal, includeContext
      });
      if (plannerRequest !== request || context !== plannerContext()) return;
      result = {...advice,context,attached:includeContext,deadline:plannerDeadline,tripDetails:planTripDetails(description,includeContext?t:null,d)};
      $('results').scrollTop = 0;
    } catch(error) {
      if (plannerRequest !== request || context !== plannerContext()) return;
      $('plannerFailureTitle').textContent = error.code === 'MODEL_SERVICE_DISABLED' ? 'AgentArts 发布调用失败' : '生成建议失败';
      const message = error instanceof TypeError ? '暂时无法连接服务，请检查网络后重试。' : error.message;
      $('plannerFailureDetail').textContent = message || '暂时无法生成建议，请稍后重试。';
      const refs = [error.providerCode, error.executionId ? `执行 ID ${error.executionId}` : ''].filter(Boolean);
      $('plannerExecution').textContent = refs.join(' · ');
      $('plannerExecution').hidden = !refs.length;
      $('plannerFailure').classList.remove('hidden');
    } finally {
      clearTimeout(timer);
      if (plannerRequest === request) {
        plannerRequest = null;
        $('generateBtn').disabled = false;
        $('progressCard').classList.add('hidden');
        renderResults();
      }
    }
  }
  const shareFont = '"Microsoft YaHei","PingFang SC",sans-serif';
  let shareImages = [], sharePageIndex = 0, shareRenderId = 0;
  function wrapShareText(ctx, value, width, font) {
    ctx.font = font;
    const lines = []; let line = '';
    for (const char of String(value || '')) {
      if (line && ctx.measureText(line + char).width > width) { lines.push(line); line = char; }
      else line += char;
    }
    if (line || !lines.length) lines.push(line);
    return lines;
  }
  function sharePageLayout(t, ctx) {
    const titleLines = wrapShareText(ctx,t.title,1040,`700 52px ${shareFont}`);
    const top = 238 + titleLines.length * 62;
    const pages = []; let rows = [], y = top;
    const finish = () => { if(rows.length)pages.push({rows,height:Math.max(730,Math.min(8000,y+105))}); rows=[]; y=top; };
    for (const [dayNumber,d] of t.days.entries()) {
      const activities = d.activities.length ? d.activities : [{time:'—',name:'留白的一天',place:'自由探索'}];
      const items = activities.map(a=>{
        const names=wrapShareText(ctx,a.name || '行程活动',790,`700 30px ${shareFont}`);
        const places=wrapShareText(ctx,a.place || t.city,790,`400 23px ${shareFont}`);
        return {a,names,places,height:Math.max(118,27+names.length*38+places.length*30+20)};
      });
      const addDay = continued => { rows.push({type:'day',y,index:dayNumber,date:d.date,continued}); y+=86; };
      if(y+86+items[0].height+14>7850)finish();
      addDay(false);
      for(const item of items){
        if(y+item.height+14>7850){finish();addDay(true);}
        rows.push({type:'activity',y,...item}); y+=item.height+14;
      }
      y+=22;
    }
    finish();
    return {pages,titleLines,top};
  }
  function roundShareRect(ctx,x,y,w,h,r,fill,stroke) {
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}
  }
  function drawSharePage(t, layout, page, pageNumber) {
    const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=page.height;
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('此浏览器无法生成行程图片');
    ctx.fillStyle='#f1f7f8';ctx.fillRect(0,0,1200,canvas.height);
    const sky=ctx.createLinearGradient(0,0,1200,layout.top);
    sky.addColorStop(0,'#102b40');sky.addColorStop(.62,'#174e60');sky.addColorStop(1,'#1c7884');
    ctx.fillStyle=sky;ctx.fillRect(0,0,1200,layout.top-30);
    ctx.fillStyle='#8ee7ec';ctx.font=`700 22px ${shareFont}`;ctx.fillText('✦  TRIPGUARD  /  JOURNEY',72,70);
    ctx.fillStyle='#ffffff';ctx.font=`700 52px ${shareFont}`;
    layout.titleLines.forEach((line,i)=>ctx.fillText(line,72,137+i*62));
    ctx.font=`400 25px ${shareFont}`;ctx.fillStyle='#d7eff0';
    ctx.fillText(`${t.city}  ·  ${shortDate(t.date)}出发  ·  ${t.days.length} 天`,72,153+layout.titleLines.length*62);
    ctx.fillStyle='#77d8df';ctx.fillRect(72,layout.top-66,1056,3);
    for(const row of page.rows){
      if(row.type==='day'){
        roundShareRect(ctx,72,row.y+10,126,48,12,'#dff4f5');
        ctx.fillStyle='#087a91';ctx.font=`700 22px ${shareFont}`;ctx.fillText(`DAY ${String(row.index+1).padStart(2,'0')}`,90,row.y+42);
        ctx.fillStyle='#173e50';ctx.font=`700 28px ${shareFont}`;
        ctx.fillText(`${readableDate(row.date)}${row.continued?' · 续':''}`,222,row.y+43);
      } else {
        roundShareRect(ctx,72,row.y,1056,row.height,17,'#ffffff','#dce9ed');
        ctx.fillStyle='#0a8da3';ctx.font=`700 26px ${shareFont}`;ctx.fillText(row.a.time || '—',100,row.y+51);
        if (row.a.endTime) {
          ctx.font=`400 22px ${shareFont}`;
          ctx.fillText(`至 ${row.a.endTime}`,100,row.y+80);
        }
        ctx.fillStyle='#1aa9b9';ctx.beginPath();ctx.arc(259,row.y+46,8,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#193b4b';ctx.font=`700 30px ${shareFont}`;
        row.names.forEach((line,i)=>ctx.fillText(line,292,row.y+50+i*38));
        ctx.fillStyle='#64808d';ctx.font=`400 23px ${shareFont}`;
        const placeY=row.y+50+row.names.length*38;
        row.places.forEach((line,i)=>ctx.fillText(line,292,placeY+i*30));
      }
    }
    ctx.fillStyle='#72909d';ctx.font=`400 21px ${shareFont}`;
    ctx.fillText('TripGuard · 出发前请核对班次、天气与开放信息',72,canvas.height-48);
    ctx.textAlign='right';ctx.fillText(`${pageNumber+1} / ${layout.pages.length}`,1128,canvas.height-48);ctx.textAlign='left';
    return canvas;
  }
  async function makeShareImages(t) {
    const probe=document.createElement('canvas').getContext('2d');
    if(!probe)throw new Error('此浏览器无法生成行程图片');
    const layout=sharePageLayout(t,probe), images=[];
    for(const [i,page] of layout.pages.entries()){
      const canvas=drawSharePage(t,layout,page,i);
      const blob=await new Promise((resolve,reject)=>canvas.toBlob(result=>result?resolve(result):reject(new Error('图片生成失败')),'image/png'));
      images.push({blob,url:URL.createObjectURL(blob),name:`TripGuard-${t.city.replace(/[\\/:*?"<>|]/g,'-')}-${t.date}-${String(i+1).padStart(2,'0')}.png`});
    }
    return images;
  }
  function releaseShareImages(){shareImages.forEach(image=>URL.revokeObjectURL(image.url));shareImages=[];}
  function updateSharePreview(){
    const image=shareImages[sharePageIndex], count=shareImages.length;
    $('sharePreviewImage').src=image.url;$('sharePreviewImage').classList.remove('hidden');$('sharePreviewStatus').classList.add('hidden');
    $('sharePageCount').textContent=`共 ${count} 张`;
    $('sharePageControls').classList.toggle('hidden',count===1);
    $('sharePageLabel').textContent=`第 ${sharePageIndex+1} / ${count} 张`;
    $('sharePrevPage').disabled=sharePageIndex===0;$('shareNextPage').disabled=sharePageIndex===count-1;
    $('downloadImageBtn').textContent=count===1?'下载图片 · PNG':`下载第 ${sharePageIndex+1} 张 · PNG`;
    $('copyImageBtn').disabled=count>1 || !navigator.clipboard?.write || !window.ClipboardItem;
    $('shareDialogNote').textContent=count>1?'内容已分成多张图片；可逐张下载，或使用系统分享一次发送全部图片。':'在支持系统分享的设备上可直接发送；也可以复制图片，粘贴到聊天窗口。';
  }
  async function makePackingImages() {
    const t=trip(), checked=new Set(checks()), items=packingItems(), pages=[], perPage=12;
    const all=packingGroups.flatMap(group=>items.filter(item=>item.group===group));
    try {
      for(let i=0;i<all.length;i+=perPage){
        const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
        if(!ctx)throw new Error('浏览器无法生成清单图片');
        const rows=[], width=920; let y=192, prev='';
        for(const item of all.slice(i,i+perPage)){
          if(item.group!==prev){rows.push({y:y+28,text:item.group,group:true});y+=57;prev=item.group;}
          const lines=wrapShareText(ctx,item.label,width-132,`26px ${shareFont}`);
          rows.push({y:y+29,lines,done:checked.has(item.key)});y+=Math.max(48,lines.length*34+12);
        }
        canvas.width=width;canvas.height=y+64;
        ctx.fillStyle='#123c49';ctx.fillRect(0,0,width,canvas.height);
        ctx.fillStyle='#ace7e7';ctx.font=`700 21px ${shareFont}`;ctx.fillText('TRIPGUARD  /  出行清单',44,52);
        ctx.fillStyle='#fff';ctx.font=`700 38px ${shareFont}`;ctx.fillText(t.title,44,109,width-88);
        ctx.fillStyle='#d5eeee';ctx.font=`23px ${shareFont}`;ctx.fillText($('packDates').textContent+'  ·  '+$('packCount').textContent,44,159,width-88);
        for(const row of rows){
          if(row.group){ctx.fillStyle='#aee9e6';ctx.font=`bold 29px ${shareFont}`;ctx.fillText(row.text,44,row.y);continue;}
          ctx.strokeStyle='#c2e6e6';ctx.lineWidth=2;ctx.strokeRect(46,row.y-20,20,20);
          if(row.done){ctx.beginPath();ctx.moveTo(49,row.y-10);ctx.lineTo(55,row.y-4);ctx.lineTo(64,row.y-17);ctx.stroke();}
          ctx.fillStyle=row.done?'#bad8d8':'#ffffff';ctx.font=`26px ${shareFont}`;row.lines.forEach((line,j)=>ctx.fillText(line,84,row.y+34*j));
        }
        ctx.fillStyle='#c2dcdc';ctx.font=`19px ${shareFont}`;ctx.fillText(`${pages.length+1} / ${Math.ceil(all.length/perPage)}`,44,y+36);
        const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('清单图片生成失败')),'image/png'));
        pages.push({blob,url:URL.createObjectURL(blob),name:`TripGuard-出行清单-${t.date}-${pages.length+1}.png`});
      }
      return pages;
    }catch(error){pages.forEach(p=>URL.revokeObjectURL(p.url));throw error;}
  }
  function openShareDialog(mode){
    const packing=mode==='packing', subject=packing?'清单':'行程', dialog=$('shareDialog');
    dialog.dataset.subject=subject;
    $('shareDialogTitle').textContent='分享'+subject;
    dialog.querySelector('.share-dialog-intro').textContent=packing?'图片包含分类事项和当前勾选状态。':'图片仅展示行程标题、日期、时间与地点，适合发给朋友；可编辑的行程文件会包含关联记录与足迹。';
    dialog.querySelector('.share-preview-top strong').textContent=subject+'图片预览';
    $('sharePreviewImage').alt=subject+'图片预览';
    $('exportFileBtn').textContent=packing?'下载清单 · TXT':'下载行程文件 · JSON';
    const renderId=++shareRenderId;releaseShareImages();sharePageIndex=0;
    $('sharePreviewImage').classList.add('hidden');$('sharePreviewImage').removeAttribute('src');
    $('sharePreviewStatus').classList.remove('hidden');$('sharePreviewStatus').textContent='正在生成'+subject+'图片…';
    $('sharePageCount').textContent='正在生成…';$('sharePageControls').classList.add('hidden');
    ['downloadImageBtn','copyImageBtn','nativeShareBtn'].forEach(name=>$(name).disabled=true);
    openDialog('shareDialog');
    setTimeout(async()=>{
      try{
        const images=packing?await makePackingImages():await makeShareImages(trip());
        if(renderId!==shareRenderId){images.forEach(image=>URL.revokeObjectURL(image.url));return;}
        shareImages=images;updateSharePreview();$('downloadImageBtn').disabled=false;$('nativeShareBtn').disabled=false;
      }catch(error){if(renderId===shareRenderId){$('sharePreviewStatus').textContent=error.message||'图片生成失败，请下载行程文件';$('sharePageCount').textContent='生成失败';}}
    },0);
  }
  function downloadShareImage(){
    const image=shareImages[sharePageIndex];if(!image)return;
    const link=document.createElement('a');link.href=image.url;link.download=image.name;document.body.append(link);link.click();link.remove();
    showToast(shareImages.length>1?`第 ${sharePageIndex+1} 张图片已下载，可切换下载其他页`:'图片已下载');
  }
  async function copyShareImage(){
    const image=shareImages[sharePageIndex];if(!image)return;
    try{await navigator.clipboard.write([new ClipboardItem({'image/png':image.blob})]);showToast('图片已复制，可粘贴给朋友');}
    catch{showToast('复制失败，请下载图片后发送');}
  }
  async function shareTripImage(){
    if(!shareImages.length)return;
    const files=shareImages.map(image=>new File([image.blob],image.name,{type:'image/png'}));
    try{
      if(navigator.share && (!navigator.canShare || navigator.canShare({files}))){await navigator.share({title:trip().title,files});return;}
      if(files.length===1 && navigator.clipboard?.write && window.ClipboardItem){await copyShareImage();return;}
      showToast('此设备无法直接分享多张图片，请逐张下载后发送');
    }catch(error){if(error?.name!=='AbortError')showToast('系统分享未完成，可下载图片后发送');}
  }
  function exportTrip() {
    const t=trip();
    const data={format:'TripGuard',version:3,exportedAt:new Date().toISOString(),packingChecked:checks(),trip:t,memories:state.memories.filter(m=>m.tripId===t.id),footprints:state.footprints.filter(f=>f.tripId===t.id)};
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=`TripGuard-${t.city.replace(/[\\/:*?"<>|]/g,'-')}-${t.date}.json`;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    showToast('行程、旅行记录与关联足迹已导出');
  }
  function normalizeImportedTrip(raw) {
    if (!raw||typeof raw!=='object'||!Array.isArray(raw.days)||!raw.days.length||raw.days.length>30) throw new Error('文件中没有有效行程');
    const date=/^\d{4}-\d{2}-\d{2}$/.test(raw.date)?raw.date:today;
    const t={id:id(),title:String(raw.title||'导入的行程').slice(0,60),city:String(raw.city||'目的地').slice(0,50),date,party:Math.min(30,Math.max(1,Number(raw.party)||1)),sample:false,days:raw.days.map((d,i)=>({
      id:id(),date:/^\d{4}-\d{2}-\d{2}$/.test(d.date)?d.date:addDays(date,i),
      activities:(Array.isArray(d.activities)?d.activities:[]).slice(0,80).map(a=>({id:id(),time:String(a.time||'09:00').slice(0,20),endTime:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(a.endTime)?a.endTime:'',name:String(a.name||'行程活动').slice(0,80),place:String(a.place||'').slice(0,100),kind:validKinds.has(a.kind)?a.kind:'other',note:String(a.note||'').slice(0,500)}))
    }))};
    const keys=new Set(packingDefaults.map(i=>i.key));
    t.packingExtras=(Array.isArray(raw.packingExtras)?raw.packingExtras:[]).filter(i=>{
      if(!i||!packingGroups.includes(i.group)||typeof i.label!=='string'||!i.label.trim()||typeof i.key!=='string'||keys.has(i.key))return false;
      keys.add(i.key);return true;
    }).map(i=>({key:i.key,group:i.group,label:i.label.trim().slice(0,80)}));
    t.days.forEach((newDay,i)=>{
      const oldDay=raw.days[i];
      newDay.legModes={};
      for(let j=0;j<newDay.activities.length-1;j++) {
        const from=oldDay.activities?.[j]?.id, to=oldDay.activities?.[j+1]?.id;
        const mode=oldDay.legModes?.[`${from}>${to}`];
        if (travelModes[mode]) newDay.legModes[`${newDay.activities[j].id}>${newDay.activities[j+1].id}`]=mode;
      }
    });
    return t;
  }
  async function importTrip(event) {
    event.preventDefault();
    const form=event.currentTarget, file=form.elements.file.files[0], pasted=form.elements.pasted.value.trim();
    try {
      if (file) {
        if (file.size>5*1024*1024) throw new Error('文件过大，请选择 5MB 以下的 JSON');
        const data=JSON.parse(await file.text()), t=normalizeImportedTrip(data.trip||data);
        const previousMemoryCount=state.memories.length, previousFootprintCount=state.footprints.length;
        state.trips.unshift(t);state.activeTripId=t.id;dayIndex=0;selectedLegIndex=null;
        if(Array.isArray(data.packingChecked))state.checks[t.id]=packingItems().filter(i=>data.packingChecked.includes(i.key)).map(i=>i.key);
        if (Array.isArray(data.memories)) {
          state.memories.unshift(...data.memories.slice(0,80).map(m=>({id:id(),tripId:t.id,title:String(m.title||'旅行记录').slice(0,60),date:/^\d{4}-\d{2}-\d{2}$/.test(m.date)?m.date:t.date,content:String(m.content||'').slice(0,3000),photo:typeof m.photo==='string'&&m.photo.startsWith('data:image/')?m.photo:'',createdAt:new Date().toISOString()})));
        }
        if (Array.isArray(data.footprints)) {
          state.footprints.unshift(...data.footprints.slice(0,80).filter(f=>mapCoordinates(f.location)&&/^\d{4}-\d{2}-\d{2}$/.test(f.date)).map(f=>({id:id(),tripId:t.id,city:String(f.city||t.city).slice(0,50),place:String(f.place||'').slice(0,100),date:f.date,location:f.location,address:String(f.address||f.place||f.city||t.city).slice(0,140),createdAt:new Date().toISOString()})));
        }
        if (!persist()) {state.trips.shift();state.memories.splice(0,state.memories.length-previousMemoryCount);state.footprints.splice(0,state.footprints.length-previousFootprintCount);state.activeTripId=state.trips[0]?.id;return;}
      } else if (pasted) {
        const lines=pasted.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).slice(0,80);
        const activities=lines.map(line=>{const p=line.split('|').map(x=>x.trim());return {id:id(),time:/^\d{1,2}:\d{2}$/.test(p[0])?p[0]:'09:00',name:(p[1]||p[0]||'行程活动').slice(0,80),place:(p[2]||'').slice(0,100),kind:'other',note:''};});
        day().activities.push(...activities);trip().sample=false;persist();
      } else throw new Error('请选择文件或粘贴行程');
      form.reset();closeDialog('importDialog');resetResult();renderAll();showToast('行程已导入');
    } catch(error) {showToast(error.message||'导入失败');}
  }
  function renderNav() {
    const hash=(location.hash||'#overview').slice(1);
    const view=hash==='prepare' ? 'checklist' : ['checklist','overview','destination','profile','planner','itinerary','journal','preferences'].includes(hash) ? hash : 'overview';
    const nav=view==='journal'||view==='preferences' ? 'profile' : view==='destination' ? 'overview' : view;
    const names={checklist:'出行清单',overview:'总览',destination:'目的地',profile:'个人主页',planner:'智能应变',itinerary:'我的行程',journal:'个人主页 / 旅行记录',preferences:'个人主页 / 旅行偏好'};
    document.querySelectorAll('.main > section').forEach(section=>{section.hidden=section.id!==view;});
    document.querySelectorAll('[data-nav]').forEach(a=>{const active=a.dataset.nav===nav;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    document.querySelectorAll('.mobile-nav a').forEach(a=>{const active=a.getAttribute('href')===`#${nav}`;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    document.querySelectorAll('[data-profile-tab]').forEach(a=>{const active=a.dataset.profileTab===view;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    $('crumbTitle').textContent=names[view];
    document.body.dataset.view=view;
    if(view==='checklist') renderPacking();
    if(view==='journal') renderFootprintMap();
    if(view==='itinerary') renderItinerary();
    if(view==='planner' && result) renderResults();
    if(view==='overview') renderOverview();
    requestAnimationFrame(()=>{window.scrollTo({top:0,behavior:'instant'});});
  }

  function filterCommands() {
    const query = $('commandInput').value.trim().toLocaleLowerCase();
    const options = [...$('commandList').querySelectorAll('button')];
    options.forEach(button => { button.hidden = !button.textContent.toLocaleLowerCase().includes(query); });
    $('commandEmpty').hidden = options.some(button => !button.hidden);
  }
  function showCommandDialog() {
    if ($('commandDialog').open) return;
    if (document.querySelector('dialog[open]')) return;
    $('commandInput').value = '';
    filterCommands();
    openDialog('commandDialog');
    $('commandInput').focus();
  }
  function runCommand(button) {
    if (!button || button.hidden) return;
    closeDialog('commandDialog');
    if (button.dataset.commandHref) location.hash = button.dataset.commandHref;
    if (button.dataset.commandAction === 'new-trip') openTripEditor();
    if (button.dataset.commandAction === 'import-trip') openDialog('importDialog');
  }

  function comparison(open) {
    const hero=$('destinationHero'), place=$('comparePlace'), range=$('compareRange');
    hero.toggleAttribute('data-compare',open);
    for(const el of [place,range,$('comparePhoto'),$('compareLine'),hero.querySelector('.compare-captions')])el.hidden=!open;
    $('compareToggle').setAttribute('aria-expanded',String(open));
    $('compareToggle').textContent=open?'结束对比':'对比风景';
    const d=destinations[place.value];
    $('compareLeft').textContent=destinations[activeDestination].title;
    $('compareRight').textContent=d.title;
    $('comparePhoto').className='destination-image-'+d.image;
    hero.style.setProperty('--compare',range.value+'%');
    range.setAttribute('aria-valuetext',destinations[activeDestination].title+'占 '+range.value+'%');
  }
  function initComparison() {
    const place=$('comparePlace');
    place.replaceChildren(...Object.entries(destinations).filter(([k])=>k!==activeDestination).map(([k,d])=>new Option(d.title,k)));
    place.value=activeDestination==='guilin'?'westlake':'guilin';
    $('compareRange').value=50;
    comparison(false);
  }
  $('compareToggle').addEventListener('click',()=>comparison(!$('destinationHero').hasAttribute('data-compare')));
  $('comparePlace').addEventListener('change',()=>comparison(true));
  $('compareRange').addEventListener('input',()=>comparison(true));
  const range=$('compareRange');
  function scrubPhoto(e){
    const rect=range.getBoundingClientRect();
    range.value=Math.round(100*(e.clientX-rect.left)/rect.width);
    comparison(true);
  }
  const photoSurface=$('destinationHero');
  let photoPointer=null;
  photoSurface.addEventListener('pointerdown',e=>{
    if(!photoSurface.hasAttribute('data-compare')||e.target.closest('.compare-tools')||!e.isPrimary||e.button!==0)return;
    e.preventDefault();range.focus({preventScroll:true});photoPointer=e.pointerId;photoSurface.setPointerCapture(e.pointerId);scrubPhoto(e);
  });
  window.addEventListener('pointermove',e=>{if(photoPointer===e.pointerId)scrubPhoto(e);});
  window.addEventListener('pointerup',e=>{if(photoPointer===e.pointerId){scrubPhoto(e);photoPointer=null;}});
  window.addEventListener('pointercancel',()=>{photoPointer=null;});

  const grip=$('layoutGrip'), workspace=grip.parentElement, splitKey='tripguard-itinerary-split';
  const changeSplit=(value,save=false)=>{
    const n=Math.max(40,Math.min(63,Math.round(value)));
    workspace.style.setProperty('--schedule-fr',n+'fr');
    workspace.style.setProperty('--map-fr',(100-n)+'fr');
    grip.setAttribute('aria-valuenow',n);grip.setAttribute('aria-valuetext','行程占 '+n+'%');
    if(save)try{localStorage.setItem(splitKey,String(n));}catch{}
  };
  let split=54;try{const v=Number(localStorage.getItem(splitKey));if(v>=40 && v<=63)split=v;}catch{}
  changeSplit(split);
  let dragging=null;
  grip.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    const s=workspace.querySelector('.itinerary-schedule').getBoundingClientRect(),m=workspace.querySelector('.itinerary-map-column').getBoundingClientRect();
    dragging={id:e.pointerId,x:e.clientX,ratio:s.width/(s.width+m.width),width:s.width+m.width};
    grip.setPointerCapture(e.pointerId);grip.dataset.dragging='';grip.focus();
  });
  window.addEventListener('pointermove',e=>{
    if(dragging?.id===e.pointerId)changeSplit(100*(dragging.ratio+(e.clientX-dragging.x)/dragging.width));
  });
  function finishSplit(){
    if(!dragging)return;
    dragging=null;delete grip.dataset.dragging;changeSplit(+grip.getAttribute('aria-valuenow'),true);
  }
  grip.addEventListener('lostpointercapture',finishSplit);
  window.addEventListener('pointerup',e=>{if(e.pointerId===dragging?.id)finishSplit();});
  window.addEventListener('pointercancel',finishSplit);
  grip.addEventListener('dblclick',()=>changeSplit(54,true));
  grip.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();changeSplit(e.key==='Home'?54:e.key==='End'?63:+grip.getAttribute('aria-valuenow')+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?5:1),true);
  });

  const sidebarPreference='tripguard-sidebar-collapsed';
  function setSidebar(collapsed) {
    document.body.classList.toggle('rail-collapsed',collapsed);
    const toggle=$('sidebarToggle'),label=collapsed?'展开侧边栏':'收起侧边栏';
    toggle.setAttribute('aria-expanded',String(!collapsed));toggle.setAttribute('aria-label',label);toggle.title=label;
  }
  let savedRail=false;
  try {savedRail=localStorage.getItem(sidebarPreference)==='1';} catch {}
  setSidebar(savedRail);
  $('sidebarToggle').addEventListener('click',()=>{
    const next=!document.body.classList.contains('rail-collapsed');
    setSidebar(next);
    try {localStorage.setItem(sidebarPreference,next?'1':'0');} catch {}
  });
  renderAll();renderNav();
  $('commandTrigger').addEventListener('click',showCommandDialog);
  $('commandInput').addEventListener('input',filterCommands);
  $('commandList').addEventListener('click',event => runCommand(event.target.closest('button')));
  $('commandDialog').addEventListener('keydown',event => {
    const options = [...$('commandList').querySelectorAll('button:not([hidden])')];
    if (event.key === 'Enter' && event.target === $('commandInput')) { event.preventDefault(); runCommand(options[0]); }
    if (!['ArrowDown','ArrowUp'].includes(event.key) || !options.length) return;
    event.preventDefault();
    const index = options.indexOf(document.activeElement);
    options[index < 0 ? (event.key === 'ArrowDown' ? 0 : options.length-1) : (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length].focus();
  });
  document.addEventListener('keydown',event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); showCommandDialog(); }
  });
  document.addEventListener('pointermove',event => {
    const card = event.target.closest('.trip-tile,.stat-card,.profile-trip-card,.activity-card');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--spot-x',`${event.clientX-rect.left}px`);
    card.style.setProperty('--spot-y',`${event.clientY-rect.top}px`);
  },{passive:true});
  document.querySelectorAll('[data-hero-slide]').forEach(button=>button.addEventListener('click',()=>{showHeroSlide(Number(button.dataset.heroSlide));startHeroRotation();}));
  $('overviewOpenTrip').addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const targetDay = event.currentTarget.dataset.dayIndex;
    if (targetDay !== undefined) {
      dayIndex = Number(targetDay);
      selectedLegIndex = null;
    }
    setItineraryPane('schedule');
  });
  $('destinationFilters').addEventListener('click',event=>{const button=event.target.closest('[data-destination-filter]');if(!button)return;destinationFilter=button.dataset.destinationFilter;renderDestinations();});
  startHeroRotation();
  window.addEventListener('hashchange',renderNav);
  $('quickNewTrip').addEventListener('click',()=>openTripEditor());
  $('newTripBtn').addEventListener('click',()=>openTripEditor());
  $('profileNewTrip').addEventListener('click',()=>openTripEditor());
  $('destinationNewTrip').addEventListener('click',()=>{const d=destinations[activeDestination];openTripEditor(false,d.city);$('tripForm').elements.sights.value=d.highlights.slice(0,2).join('、');renderTripSuggestions();scheduleTripAiSuggestion();});
  document.addEventListener('click',event=>{
    const link=event.target.closest('[data-destination]');
    if(!link||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    activeDestination=link.dataset.destination;
    if(!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches){renderDestination();return;}
    event.preventDefault();
    const source=link.matches('.hero-destination-link')?$('homeHero'):link,hero=$('destinationHero');
    source.style.viewTransitionName='trip-photo';
    const transition=document.startViewTransition(()=>{
      source.style.viewTransitionName='';hero.style.viewTransitionName='trip-photo';
      renderDestination();history.pushState(null,'','#destination');renderNav();
      $('destinationTitle').tabIndex=-1;$('destinationTitle').focus({preventScroll:true});
    });
    transition.finished.finally(()=>{source.style.viewTransitionName='';hero.style.viewTransitionName='';});
  });
  $('profileTrips').addEventListener('click',event=>{const button=event.target.closest('[data-profile-trip]');if(!button)return;state.activeTripId=button.dataset.profileTrip;dayIndex=0;selectedLegIndex=null;persist();renderAll();location.hash='#itinerary';});
  $('tripForm').elements.city.addEventListener('input',scheduleTripAiSuggestion);
  $('tripForm').elements.date.addEventListener('change',scheduleTripAiSuggestion);
  $('tripForm').elements.duration.addEventListener('input',scheduleTripAiSuggestion);
  $('tripForm').elements.sights.addEventListener('input',scheduleTripAiSuggestion);
  $('tripAiSuggest').addEventListener('click',()=>{clearTimeout(suggestionTimer);requestTripAiSuggestion();});
  $('tripLocalSuggestions').addEventListener('click',event=>{const chip=event.target.closest('[data-sight]');if(!chip)return;const field=$('tripForm').elements.sights;const values=field.value.split(/[、,，;；]/).map(x=>x.trim()).filter(Boolean);const sight=chip.dataset.sight;field.value=(values.includes(sight)?values.filter(x=>x!==sight):[...values,sight]).join('、');renderTripSuggestions();scheduleTripAiSuggestion();});
  $('manageTripBtn').addEventListener('click', () => openDialog('manageTripDialog'));
  $('showItineraryPhotos').addEventListener('click', () => openDialog('itineraryPhotosDialog'));
  $('editTripBtn').addEventListener('click', () => {
    closeDialog('manageTripDialog');
    openTripEditor(true);
  });
  $('duplicateTripBtn').addEventListener('click', () => {
    closeDialog('manageTripDialog');
    duplicateTrip();
  });
  $('deleteTripBtn').addEventListener('click', () => {
    closeDialog('manageTripDialog');
    deleteTrip();
  });
  $('tripForm').addEventListener('submit',saveTrip);
  $('activityForm').addEventListener('submit',saveActivity);
  $('memoryForm').addEventListener('submit',saveMemory);
  $('footprintForm').addEventListener('submit',saveFootprint);
  $('importForm').addEventListener('submit',importTrip);
  $('addActivityBtn').addEventListener('click',()=>openActivityEditor());
  $('addDayBtn').addEventListener('click',addDay);
  $('removeDayBtn').addEventListener('click',removeDay);
  $('addMemoryBtn').addEventListener('click',openMemoryEditor);
  $('addFootprintBtn').addEventListener('click',openFootprintEditor);
  $('memoryForm').elements.tripId.addEventListener('change',event=>{
    const owner=state.trips.find(t=>t.id===event.target.value);
    if (owner) $('memoryForm').elements.date.value=owner.days.at(-1)?.date||owner.date;
  });
  $('footprintForm').elements.tripId.addEventListener('change',event=>{
    const owner=state.trips.find(t=>t.id===event.target.value);
    if(!owner)return;
    $('footprintForm').elements.city.value=owner.city;
    const date=owner.days.at(-1)?.date||owner.date;
    $('footprintForm').elements.date.value=date>today?today:date;
  });
  $('historyTripGrid').addEventListener('click',event=>{
    const open=event.target.closest('[data-open-history-trip]');
    if(open){state.activeTripId=open.dataset.openHistoryTrip;dayIndex=0;selectedLegIndex=null;persist();renderAll();location.hash='#itinerary';return;}
    const button=event.target.closest('[data-journal-trip]');if(!button)return;
    journalTripId=button.dataset.journalTrip;renderJournal();
    document.querySelector('.journal-memories').scrollIntoView({behavior:'smooth',block:'start'});
  });
  $('showAllMemories').addEventListener('click',()=>{journalTripId=null;renderJournal();});
  $('footprintList').addEventListener('click',event=>{
    const button=event.target.closest('[data-delete-footprint]');if(!button)return;
    const footprint=state.footprints.find(f=>f.id===button.dataset.deleteFootprint);
    if(!footprint||!confirm(`删除「${footprint.city}${footprint.place!==footprint.city?` · ${footprint.place}`:''}」的足迹？`))return;
    state.footprints=state.footprints.filter(f=>f.id!==footprint.id);persist();renderJournal();showToast('足迹已删除');
  });
  $('footprintMap').addEventListener('click',event=>{
    if (event.target.closest('[data-footprint-map-retry]')) { footprintMapKey = ''; renderFootprintMap(); return; }
    const pin=event.target.closest('[data-footprint-city]');
    if(pin)selectFootprintCity(pin.dataset.footprintCity);
  });
  $('footprintMap').addEventListener('keydown',event=>{
    if(event.key!=='Enter'&&event.key!==' ')return;
    const pin=event.target.closest('[data-footprint-city]');
    if(pin){event.preventDefault();selectFootprintCity(pin.dataset.footprintCity);}
  });
  $('importBtn').addEventListener('click',()=>openDialog('importDialog'));
  $('shareBtn').addEventListener('click',openShareDialog);
  $('exportFileBtn').addEventListener('click',()=> $('shareDialog').dataset.subject==='清单'?downloadPacking():exportTrip());
  $('downloadImageBtn').addEventListener('click',downloadShareImage);
  $('copyImageBtn').addEventListener('click',copyShareImage);
  $('nativeShareBtn').addEventListener('click',shareTripImage);
  $('sharePrevPage').addEventListener('click',()=>{if(sharePageIndex>0){sharePageIndex--;updateSharePreview();}});
  $('shareNextPage').addEventListener('click',()=>{if(sharePageIndex<shareImages.length-1){sharePageIndex++;updateSharePreview();}});
  $('shareDialog').addEventListener('close',()=>{shareRenderId++;releaseShareImages();});
  $('generateBtn').addEventListener('click',generate);
  $('retryAdvice').addEventListener('click',generate);
  $('cancelAdvice').addEventListener('click', () => {
    resetResult();
    plannerPane('edit');
    $('generateBtn').focus({preventScroll:true});
  });
  $('backToSituation').addEventListener('click', () => {
    plannerPane('edit');
    $('situationInput').focus({preventScroll:true});
  });
  $('plannerIncludeContext').addEventListener('change', event => {
    $('plannerDay').disabled = !event.currentTarget.checked;
    $('plannerDayField').hidden = !event.currentTarget.checked;
    $('planner').dataset.saved = String(event.currentTarget.checked);
    $('plannerContextTab').textContent = event.currentTarget.checked ? '行程参考' : '填写提示';
    resetResult();
  });
  $('plannerExample').addEventListener('click', () => {
    const input = $('situationInput');
    if (input.value.trim() && !confirm('用上海示例替换当前描述？')) return;
    const date = addDays(iso(new Date()),2);
    input.value = `我和同学两个人计划 ${shortDate(date)}在上海玩一天。原定 09:00 到上海虹桥站，10:00–11:30 逛外滩，13:00–15:00 逛豫园，16:00–17:00 逛南京路。现在去程火车晚点两小时，预计 11:00 到站。19:00 返程火车已订好，不能改签，必须在 18:30 前回到上海虹桥站。`;
    $('plannerIncludeContext').checked = false;
    $('plannerIncludeContext').dispatchEvent(new Event('change'));
    selectedIncidents = new Set(['delay']);
    renderIncidents();
    updatePlannerDeadline(null);
    input.focus({preventScroll:true});
  });
  $('plannerAddDeadline').addEventListener('click', () => {
    const form = $('plannerDeadlineForm');
    form.elements.place.value = plannerDeadline?.place || '';
    form.elements.time.value = plannerDeadline?.time || '';
    $('plannerRemoveDeadline').hidden = !plannerDeadline;
    openDialog('plannerDeadlineDialog');
  });
  $('plannerDeadlineForm').addEventListener('submit', event => {
    event.preventDefault();
    const {place,time} = event.currentTarget.elements;
    if (!place.value.trim()) {place.focus();return;}
    updatePlannerDeadline({place:place.value.trim(),time:time.value});
    closeDialog('plannerDeadlineDialog');
  });
  $('plannerRemoveDeadline').addEventListener('click', () => {
    updatePlannerDeadline(null);
    closeDialog('plannerDeadlineDialog');
  });
  $('plannerDay').addEventListener('change', event => {
    dayIndex = Number(event.currentTarget.value);
    selectedLegIndex = null;
    resetResult();
    renderAll();
  });
  $('situationInput').addEventListener('keydown',e=>{if ((e.ctrlKey||e.metaKey)&&e.key==='Enter') generate();});
  $('copyBtn').addEventListener('click',copyResult);
  $('saveResultBtn').addEventListener('click',saveResult);
  $('chooseBtn').addEventListener('click',adoptPlan);
  $('planDetail').addEventListener('click', event => {
    if (event.target.closest('[data-save-plan]')) openPlanTrip();
  });
  $('planTripForm').addEventListener('submit',savePlanTrip);
  $('tripLibrary').addEventListener('change', event => {
    state.activeTripId = event.currentTarget.value;
    dayIndex = 0;
    selectedLegIndex = null;
    setItineraryPane('schedule');
    persist();
    resetResult();
    renderAll();
  });
  $('itineraryPanes').addEventListener('click', event => {
    const button = event.target.closest('button[data-pane]');
    if (!button) return;
    if (button.dataset.pane === 'map') $('itineraryMapColumn').scrollTop = 0;
    setItineraryPane(button.dataset.pane);
  });
  $('dayTabs').addEventListener('click',e=>{const b=e.target.closest('[data-day]');if (!b)return;dayIndex=Number(b.dataset.day);selectedLegIndex=null;resetResult();renderAll();});
  $('activityList').addEventListener('click',handleActivityClick);
  $('travelDesk').addEventListener('change',event=>{
    const select=event.target.closest('select');
    if (!select) return;
    if (select.dataset.travelLeg !== undefined) {
      selectedLegIndex=Number(select.value);
      renderTravelDesk($('itineraryMap')._mapPlan);
      return;
    }
    if (select.dataset.travelMode !== undefined) {
      const index=defaultLegIndex(day().activities), activities=day().activities;
      const routeKey=`${activities[index].id}>${activities[index+1].id}`;
      day().legModes ||= {};
      if (select.value==='auto') delete day().legModes[routeKey];
      else day().legModes[routeKey]=select.value;
      persist();renderItinerary();
    }
  });
  $('travelDesk').addEventListener('click',event=>{
    const button=event.target.closest('[data-travel-focus]');
    if (button) focusMapStop($('itineraryMap'),Number(button.dataset.travelFocus));
  });
  for (const mapId of ['itineraryMap','planMap']) $(mapId).addEventListener('click',event=>{
    const zoom=event.target.closest('[data-map-zoom]');
    if (zoom) return zoomMap($(mapId),Number(zoom.dataset.mapZoom));
    if (event.target.closest('[data-map-reset]')) return loadMapImage($(mapId),$(mapId)._focusIndex);
    const stop=event.target.closest('[data-map-stop]');
    if (stop) return focusMapStop($(mapId),Number(stop.dataset.mapStop));
    if (event.target.closest('[data-map-overview]')) loadMapImage($(mapId));
  });
  for (const mapId of ['itineraryMap','planMap']) {
    const map=$(mapId);
    map.addEventListener('wheel',event=>{
      if (!event.target.closest('.map-visual') || !map._viewport) return;
      event.preventDefault();
      zoomMap(map,event.deltaY<0?1:-1,event.clientX,event.clientY);
    },{passive:false});
    map.addEventListener('dblclick',event=>{
      if (!event.target.closest('.map-visual') || event.target.closest('button')) return;
      event.preventDefault();zoomMap(map,1,event.clientX,event.clientY);
    });
    map.addEventListener('pointerdown',event=>{
      const visual=event.target.closest('.map-visual');
      if (!visual || event.target.closest('button') || event.button!==0 || !map._viewport) return;
      event.preventDefault();
      const {scale}=mapViewportPixel(visual,event.clientX,event.clientY);
      map._drag={id:event.pointerId,x:event.clientX,y:event.clientY,scale,visual};
      visual.setPointerCapture(event.pointerId);
      visual.classList.add('is-dragging');
    });
    map.addEventListener('pointermove',event=>{
      const drag=map._drag;
      if (!drag || drag.id!==event.pointerId) return;
      const layer=drag.visual.querySelector('.map-pan-layer');
      if (layer) layer.style.transform=`translate(${event.clientX-drag.x}px,${event.clientY-drag.y}px)`;
    });
    const finishDrag=(event,cancel=false)=>{
      const drag=map._drag;
      if (!drag || drag.id!==event.pointerId) return;
      map._drag=null;
      drag.visual.classList.remove('is-dragging');
      if (drag.visual.hasPointerCapture(event.pointerId)) drag.visual.releasePointerCapture(event.pointerId);
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
      if (!cancel && Math.hypot(dx,dy)>2) panMap(map,dx,dy,drag.scale);
      else {const layer=drag.visual.querySelector('.map-pan-layer');if(layer) layer.style.transform='';}
    };
    map.addEventListener('pointerup',event=>finishDrag(event));
    map.addEventListener('pointercancel',event=>finishDrag(event,true));
  }
  for (const mapId of ['itineraryMap','planMap']) $(mapId).addEventListener('change',event=>{
    const select=event.target.closest('[data-map-mode]');
    if (!select) return;
    const context=$(mapId)._routeContext, routeKey=context?.keys[Number(select.dataset.mapMode)];
    if (!routeKey) return;
    const mode=select.value;
    if (context.persistent) {
      day().legModes ||= {};
      if (mode==='auto') delete day().legModes[routeKey];
      else day().legModes[routeKey]=mode;
      persist();renderItinerary();
    } else {
      const key=`${context.title}|${routeKey}`;
      if (mode==='auto') delete suggestedModes[key];
      else suggestedModes[key]=mode;
      renderResults();
    }
  });
  $('memoryGrid').addEventListener('click',e=>{const b=e.target.closest('[data-delete-memory]');if(!b)return;if(!confirm('删除这段旅行记录？'))return;state.memories=state.memories.filter(m=>m.id!==b.dataset.deleteMemory);persist();renderAll();showToast('记录已删除');});
  $('scenarioChips').addEventListener('click', event => {
    const button = event.target.closest('[data-scenario]');
    if (!button) return;
    const scenario = button.dataset.scenario;
    if (selectedIncidents.has(scenario)) selectedIncidents.delete(scenario);
    else selectedIncidents.add(scenario);
    renderIncidents();
  });
  $('paceGroup').addEventListener('click',e=>{const b=e.target.closest('[data-pace]');if(!b)return;state.pace=b.dataset.pace;persist();renderPace();});
  $('planTabs').addEventListener('click',e=>{const b=e.target.closest('[data-plan]');if(!b)return;activePlan=Number(b.dataset.plan);renderResults();});
  $('packGroups').addEventListener('change',event=>{
    const box=event.target.closest('[data-pack-key]'); if(!box)return;
    const selected=new Set(checks()); if(box.checked)selected.add(box.dataset.packKey);else selected.delete(box.dataset.packKey);
    state.checks[trip().id]=[...selected];persist(); updatePackingProgress();
  });
  $('packSwitch').addEventListener('change',event=>{
    state.activeTripId=event.target.value; dayIndex=0;selectedLegIndex=null;persist();resetResult();renderAll();renderPacking();
    $('packForm').reset();$('packAdd').open=false;
  });
  $('packForm').addEventListener('submit',event=>{
    event.preventDefault(); const form=event.currentTarget,label=form.elements.namedItem('item').value.trim(),group=form.elements.group.value;
    if(!label){form.elements.namedItem('item').focus();return;}
    if(packingItems().some(i=>i.group===group&&i.label===label)){showToast('这一分类中已有相同事项');return;}
    (trip().packingExtras ||= []).push({key:id(),group,label});persist();selectPackingView(group);renderPacking();form.reset();form.elements.group.value=group;$('packAdd').open=false;showToast('已添加事项');
  });
  $('packDownload').addEventListener('click',downloadPacking);
  $('packShare').addEventListener('click',()=>openShareDialog('packing'));
  document.querySelectorAll('.pref-form').forEach(form=>form.addEventListener('submit',e=>{e.preventDefault();const key=form.dataset.pref,value=form.querySelector('input').value.trim();if(!value)return;if(!state.preferences[key].includes(value))state.preferences[key].push(value);form.reset();persist();renderPreferences();renderPlannerSide();showToast('偏好已保存');}));
  $('preferences').addEventListener('click',e=>{const b=e.target.closest('[data-remove-pref]');if(!b)return;state.preferences[b.dataset.removePref].splice(Number(b.dataset.index),1);persist();renderPreferences();renderPlannerSide();});
  $('clearPrefsBtn').addEventListener('click',()=>{if(!confirm('清空所有旅行偏好？'))return;state.preferences={likes:[],avoids:[],musts:[]};persist();renderPreferences();renderPlannerSide();showToast('偏好已清空');});
  document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeDialog(b.dataset.close)));
})();
