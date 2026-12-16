'use strict';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => {
  const n=document.createElement(tag);
  if (cls) n.className=cls;
  if (text != null) n.textContent=text;
  return n;
};
const icons = {
  network:'M12 8V5m0 11v3m-4-7H5m11 0h3 M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M14 3a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M14 21a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M5 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M23 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  db:'M21 5c0 4.6-18 4.6-18 0s18-4.6 18 0v14c0 4.6-18 4.6-18 0V5M3 12c0 4.6 18 4.6 18 0',
  check:'M12 2 3.5 5v6Q4 18 12 22q8-4 8.5-11V5L12 2ZM8.5 12l2.4 2.4 4.9-5.2',
  search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0M16 16l5 5',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
  layout:'M2 9h6v6H2zM16 3h6v6h-6zM16 15h6v6h-6zM8 12h4m4-6h-4v12h4',
  down:'m6 9 6 6 6-6',right:'m9 6 6 6-6 6',
  expand:'M8 4H4v4m12-4h4v4m0 8v4h-4m-8 0H4v-4',
  collapse:'M4 8h4V4m8 0v4h4m0 8h-4v4m-8 0v-4H4',
  minus:'M5 12h14',plus:'M5 12h14M12 5v14',
  fit:'M9 3H5q-2 0-2 2v4m12-6h4q2 0 2 2v4m0 6v4q0 2-2 2h-4m-6 0H5q-2 0-2-2v-4M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  panel:'M4 4h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1V5q0-1 1-1M15 4v16',
  x:'M6 6l12 12M6 18 18 6',
  source:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h5',
  analysis:'M4 4.5q0-1.5 1.5-1.5h13Q20 3 20 4.5v15q0 1.5-1.5 1.5h-13Q4 21 4 19.5ZM8 7h8M8 16v-3m4 3v-6m4 6v-4',
  event:'M4 5h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1V6q0-1 1-1M3 10h18M8 3v4m8-4v4M8 15h2v2H8z',
  indicator:'M3 4v16h18M6 15l5-6 4 3 6-7m-5 0h5v5',
  concept:'M9 18h6m-5 3h4M8 15c0-2-3-3-3-7a7 7 0 1 1 14 0c0 4-3 5-3 7',
  institution:'M2 8l10-6 10 6H2ZM5 11v7m5-7v7m4-7v7m5-7v7M3 21h18',
  external:'M12 4H5Q3 4 3 6v13q0 2 2 2h13q2 0 2-2v-7M14 3h7v7M21 3 10 14',
  circle:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
};
function icon(name) {
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path=document.createElementNS(s.namespaceURI,'path');
  s.setAttribute('viewBox','0 0 24 24');
  s.setAttribute('class','icon');
  s.setAttribute('aria-hidden','true');
  path.setAttribute('d',icons[name]||icons.book);
  s.append(path);
  return s;
}
document.querySelectorAll('[data-icon]').forEach(i=>i.replaceWith(icon(i.dataset.icon)));

const types={analysis:'分析',indicator:'指标',event:'事件',source:'来源',institution:'机构',
  instrument:'工具',concept:'概念','mental-model':'心智模型',entity:'实体',missing:'未建页',unknown:'其他'};
const confidence={high:'高',medium:'中',low:'低',contested:'有分歧'};
const relations={derived_from:'依据',references:'引用',part_of:'属于',contradicts:'反驳',
  supports:'支持',influenced_by:'受影响于',applies_to:'适用于',implements:'实现',contrasted_with:'对照',managed_by:'由其管理'};
const known = (dict,key) => Object.prototype.hasOwnProperty.call(dict,key) ? dict[key] : null;
const kind = n => known(types,n.subtype) ? n.subtype : known(types,n.type) ? n.type : 'unknown';
const dateOf = n => n.source_date || n.event_date || '';
const dateText = s => String(s||'').replaceAll('-','.');
const caption = n => n.event_date ? n.label.replace(/^\d{4}-\d\d-\d\d[-\s·]+/,'') : n.label;
function glyph(n) {
  const wrap=el('span','nodeIcon');
  wrap.append(icon(kind(n)));
  return wrap;
}
function badge(n) {
  const b=el('span','badge');
  b.dataset.kind=kind(n);
  b.append(icon(kind(n)),types[kind(n)]);
  return b;
}
function action(cls,text,fn) {
  const btn=el('button',cls,text);
  btn.onclick=fn;
  return btn;
}
function card(n) {
  const btn=el('button','node');
  btn.dataset.id=n.id; btn.dataset.kind=kind(n); btn.title=n.label;
  const meta=el('span','nodeMeta');
  meta.append(glyph(n),types[kind(n)]);
  if (dateOf(n)) meta.append(el('time',null,dateText(dateOf(n))));
  const text=el('span','nodeText');
  const parts=caption(n).split('：');
  if (n.type==='source' && parts.length>1 && parts[0].length<12) {
    text.append(parts.shift(),el('span','extra',parts.join('：')));
  } else text.textContent=caption(n);
  btn.append(meta,text);
  return btn;
}
function item(n,sub,fn) {
  const b=action('item','',fn);
  b.dataset.kind=kind(n);
  const t=el('span','rowText');
  t.append(el('b',null,caption(n)),el('small',null,sub));
  b.append(glyph(n),t,icon('right'));
  return b;
}
const mobile=matchMedia('(max-width:1020px)');

function start(data) {
  // A direct download link to a file:// sibling may navigate instead of saving.
  const download=document.querySelector('.export');
  download.onclick=()=>{
    const blob=new Blob([JSON.stringify(data)], {type:'application/json;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    download.href=url;
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
  const nodes=new Map(data.nodes.map(n=>[n.id,n]));
  const adj=new Map();
  for (const edge of data.edges) {
    for (const id of new Set([edge.from,edge.to])) {
      if (!nodes.has(id)) nodes.set(id,{id,label:id,type:'missing'});
      if (!adj.has(id)) adj.set(id,[]);
      adj.get(id).push(edge);
    }
  }
  const degree = n => adj.get(n.id)?.length || 0;
  const ordered = [...nodes.values()].sort((a,b)=>dateOf(a).localeCompare(dateOf(b))||a.label.localeCompare(b.label,'zh'));
  const root = data.nodes.slice().sort((a,b)=>degree(b)-degree(a) || Number(b.type==='analysis')-Number(a.type==='analysis'))[0];
  const groups=new Map();
  for (const type of Object.keys(types)) {
    const size=ordered.filter(n=>kind(n)===type).length;
    if (size) groups.set(type,size);
  }
  const title=data.description && data.description.length<=18 ? data.description : data.hub || data.name;
  document.title=title+' · Auto-Wiki';
  $('title').textContent=title;
  $('title').title=data.description || title;
  const issues=data.coverage_gaps.length+data.contested_pages.length;
  $('issueCount').textContent=issues;
  $('issueCount').hidden=!issues;
  const blocked=new Set();
  const large=nodes.size>12 || (!!root && degree(root)>8);
  const limit=9;
  let view='map', active=root?.id, origin=active, neighborhood=large;
  let directOnly=false;
  // Wide calibrated rows can shrink titles to a few pixels. In that case open
  // the connected view first, keeping the stored layout available in the menu.
  const levels=new Map();
  for (const n of ordered) {
    const pos=data.positions?.[n.id];
    if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) continue;
    const level=pos.layer??pos.y;
    levels.set(level,1+(levels.get(level)||0));
  }
  let mode=levels.size && !large && Math.max(...levels.values())<=3 ? 'calibrated' : 'layers';
  const graph=wikiGraph(card,id=>choose(id),kind);
  const layouts={layers:['分层布局','layout'],circle:['环形布局','circle']};
  if (levels.size) layouts.calibrated=['校准布局','network'];

  function renderMap() {
    let shown=ordered.filter(n=>!blocked.has(kind(n)));
    if (neighborhood) {
      // Bound the initial view, not the index: every page remains searchable.
      const near=new Set([origin]);
      for (const id of near) {
        if (near.size>=limit || (directOnly && id!==origin)) break;
        for (const e of adj.get(id)||[]) {
          const peer=e.from===id ? e.to : e.from;
          if (!blocked.has(kind(nodes.get(peer)))) near.add(peer);
          if (near.size>=limit) break;
        }
      }
      if (near.size===1 && !directOnly) {
        for (const n of shown.slice(0,limit-1)) near.add(n.id);
      }
      shown=shown.filter(n=>near.has(n.id));
    }
    const ids=new Set(shown.map(n=>n.id));
    const edges=data.edges.filter(e=>ids.has(e.from)&&ids.has(e.to));
    const pivot=ids.has(origin) ? origin : shown.slice().sort((a,b)=>degree(b)-degree(a))[0]?.id;
    const counts=$('counts');
    counts.replaceChildren();
    const describe=[shown.length+' 个节点',edges.length+' 条关系',shown.filter(n=>n.type==='source').length+' 份来源'];
    for (const label of describe) counts.append(el('span',null,label));
    if (neighborhood) counts.append(action('', '查看全图 · '+nodes.size,()=>{ neighborhood=false;directOnly=false; origin=root?.id; blocked.clear(); renderMap(); }));
    else if (large) counts.append(action('', '聚焦邻居',()=>{neighborhood=true; directOnly=false;origin=active||root.id; renderMap();}));
    if (blocked.size) counts.append(action('','重置筛选',()=>{blocked.clear();renderMap();}));
    $('legend').replaceChildren();
    for (const [type,size] of groups) {
      const b=action('', '',()=>{
        if (blocked.has(type)) blocked.delete(type);
        else blocked.add(type);
        if (nodes.has(active) && blocked.has(kind(nodes.get(active)))) hideDetail();
        renderMap();
      });
      b.dataset.kind=type;
      b.setAttribute('aria-pressed',String(!blocked.has(type)));
      b.title=(blocked.has(type)?'显示':'隐藏')+types[type];
      b.append(el('span','dot'),types[type],el('small',null,size));
      $('legend').append(b);
    }
    if (!shown.length) {
      $('empty').textContent=nodes.size?'没有符合筛选条件的节点':'这个领域还没有页面';
      if (nodes.size) $('empty').append(action('','显示全部',()=>{blocked.clear();neighborhood=false;renderMap();}));
    }
    graph.draw(shown,edges,pivot,mode,data.positions,active);
  }

  function menu() {
    const [label,symbol]=layouts[mode];
    $('layout').replaceChildren(icon(symbol),el('span',null,label),icon('down'));
    $('layout').title=label;
    $('layout').setAttribute('aria-label','选择布局：'+label);
    $('layouts').replaceChildren();
    for (const [key,[text,img]] of Object.entries(layouts)) {
      const btn=action('','',()=>{mode=key;closeMenus();menu();renderMap();});
      btn.append(icon(img),text);
      btn.setAttribute('aria-pressed',String(mode===key));
      $('layouts').append(btn);
    }
  }
  function closeMenus() {
    $('layouts').hidden=true;
    $('layout').setAttribute('aria-expanded','false');
    $('results').hidden=true;
  }
  $('layout').onclick=()=>{
    const opening=$('layouts').hidden;
    closeMenus();
    $('layouts').hidden=!opening;
    $('layout').setAttribute('aria-expanded',String(opening));
  };
  function expand(on) {
    $('map').classList.toggle('expanded',on);
    const label=on?'退出大图':'展开画布';
    $('expand').title=label;
    $('expand').setAttribute('aria-label',label);
    $('expand').replaceChildren(icon(on?'collapse':'expand'));
  }
  $('expand').onclick=()=>expand(!$('map').classList.contains('expanded'));

  function showDetail(id) {
    const n=nodes.get(id);
    if (!n) return;
    $('inspector').hidden=false;
    const panel=$('detail');
    panel.replaceChildren();
    panel.scrollTop=0;
    const meta=el('div','meta');
    meta.append(badge(n));
    if (dateOf(n)) meta.append((n.source_date?'发布于 ':'发生于 ')+dateText(dateOf(n)));
    panel.append(meta,el('h2',null,caption(n)));
    if (n.excerpt) panel.append(el('p','excerpt',n.excerpt));
    const info=el('dl','facts');
    function fact(label,value) {
      const line=el('div');
      const dd=el('dd',null,value);
      if (label==='可信度' && n.confidence==='high') dd.prepend(icon('check'));
      line.append(el('dt',null,label),dd);
      info.append(line);
    }
    if (n.confidence) fact('可信度',known(confidence,n.confidence)||'未标注');
    if (n.updated) fact('更新日期',dateText(n.updated));
    if (info.childElementCount) panel.append(info);
    const controls=el('div','buttonRow');
    function link(label,href) {
      const a=el('a','surface',label);
      a.href=href; a.target='_blank'; a.rel='noopener noreferrer';
      a.append(icon('external'));
      controls.append(a);
    }
    if (/^https?:\/\//i.test(n.source_url)) link('原始来源',n.source_url);
    if (n.path) link('打开笔记','./'+n.path.split('/').map(encodeURIComponent).join('/'));
    const focus=action('surface','',()=>{
      origin=id;blocked.clear();directOnly=view==='map';neighborhood=directOnly||large;mode='layers';menu();
      if (mobile.matches) $('inspector').hidden=true;
      changeView('map');
    });
    focus.append(icon('fit'),view==='map'?'聚焦节点':'在图中查看');
    controls.append(focus);
    panel.append(controls);
    function section(name,size) {
      const label=el('h3','sectionLabel',name);
      label.append(el('span',null,size));
      panel.append(label);
    }
    const values=data.data_rows.filter(r=>r.slug===id||r.source===id);
    if (values.length) {
      section('观测数据',values.length);
      for (const r of values) {
        const entry=el('div','measure');
        entry.append(el('span',null,r.period+' · '+r.field), el('b',null,amount(r)));
        const s=nodes.get(r.source);
        const sub=el('small');
        if (s && s.id!==id) sub.append(action('',(s.source_date ? dateText(s.source_date)+' 发布 · ' : '')+s.label,()=>choose(s.id)));
        else sub.textContent=r.page;
        entry.append(sub);
        panel.append(entry);
      }
    }
    const others=(adj.get(id)||[]).map(e=>({e,peer:nodes.get(id===e.from?e.to:e.from)}));
    others.sort((a,b)=>dateOf(a.peer).localeCompare(dateOf(b.peer)));
    section('关联页面',new Set(others.map(o=>o.peer.id)).size);
    for (const {e,peer} of others) {
      const outgoing=id===e.from;
      const rel=known(relations,e.label)||e.label||'关联';
      const way=e.label==='derived_from' ? (outgoing?'引用来源':'被引用') : (outgoing?'→ ':'← ')+rel;
      const sub=[way,dateText(dateOf(peer))||types[kind(peer)]].join('   ·   ');
      const row=item(peer,sub,()=>choose(peer.id));
      row.title=nodes.get(e.from).label+' → '+nodes.get(e.to).label+' ('+e.label+')';
      panel.append(row);
    }
    if (!others.length) panel.append(el('p','muted','暂无已登记的关系'));
  }
  function amount(r) {
    return (typeof r.value==='number'?r.value.toLocaleString('zh-CN',{maximumSignificantDigits:15}):r.value)+' '+(r.unit||'');
  }
  function hideDetail() {
    active=null;
    $('inspector').hidden=true;
    graph.mark(null);
    $('listing').querySelectorAll('tr.active').forEach(t=>t.classList.remove('active'));
  }
  $('close').onclick=hideDetail;
  function choose(id, jump=false) {
    if (!nodes.has(id)) return;
    active=id;
    if ($('map').classList.contains('expanded')) expand(false);
    showDetail(id);
    if (jump) {
      if (large) {neighborhood=true; directOnly=false;}
      blocked.clear();origin=id;
      if (!large && !neighborhood) origin=root?.id;
      changeView('map');
    } else if (view==='map') {
      if (!graph.has(id)) {
        blocked.delete(kind(nodes.get(id)));
        origin=id;
        renderMap();
      } else graph.mark(id);
    } else {
      $('listing').querySelectorAll('tr').forEach(t=>t.classList.toggle('active',t.dataset.id===id));
    }
  }
  function ref(id,label) {
    if (!nodes.has(id)) return String(label||id);
    const n=nodes.get(id);
    return action('',label||n.label,()=>choose(id));
  }
  function listing() {
    const parent=$('listing');
    parent.replaceChildren();
    const head=el('div','rowHead');
    const heading={pages:'页面索引',rows:'观测数据',checks:'检查报告'};
    head.append(el('h1',null,heading[view]));
    parent.append(head);
    const content=el('div');
    parent.append(content);
    function table(headers,rows,empty) {
      if (!rows.length) {content.append(el('p','hint',empty));return;}
      const wrap=el('div','tableWrap');
      const table=el('table');
      const thead=table.createTHead().insertRow();
      for(const name of headers) thead.append(el('th',null,name));
      const body=table.createTBody();
      for(const [id,...cells] of rows) {
        const tr=body.insertRow();
        tr.dataset.id=id;
        cells.forEach(v=>tr.insertCell().append(v??'—'));
      }
      wrap.append(table);content.append(wrap);
    }
    if (view==='pages') {
      const pick=el('select');pick.setAttribute('aria-label','按页面类型筛选');
      pick.add(new Option('全部类型 · '+data.nodes.length,''));
      for (const [k,count] of groups) if(k!=='missing') pick.add(new Option(types[k]+' · '+count,k));
      head.append(pick);
      pick.onchange=()=>{
        content.replaceChildren();
        const list=data.nodes.filter(n=>!pick.value||kind(n)===pick.value)
          .sort((a,b)=>b.updated.localeCompare(a.updated));
        table(['页面','类型','关系数','可信度','更新日期'],list.map(n=>[
          n.id,ref(n.id),badge(n),degree(n),known(confidence,n.confidence)||'—',el('time',null,n.updated)
        ]),'暂无页面');
      };
      pick.onchange();
    } else if(view==='rows') {
      head.append(el('span','muted',data.data_rows.length+' 条记录'));
      const rows=data.data_rows.map(r=>[r.slug,ref(r.slug,r.page),r.field,el('time',null,r.period),
        el('b','nowrap',amount(r)),ref(r.source),el('time',null,nodes.get(r.source)?.source_date||'—'),
        known(confidence,r.confidence)||'—']);
      table(['指标','字段','统计期','数值','来源','发布日期','可信度'],rows,'还没有观测数据');
    } else {
      content.append(el('h2',null,'存在分歧 · '+data.contested_pages.length));
      const byPath=new Map(data.nodes.map(n=>[n.path,n]));
      table(['页面','路径'],data.contested_pages.map(p=>[byPath.get(p).id,ref(byPath.get(p).id),p]),'未标记分歧');
      content.append(el('h2',null,'引用检查 · '+data.coverage_gaps.length));
      table(['页面','检查项','说明'],data.coverage_gaps.map(g=>[
        g.slug,ref(g.slug),g.issue==='missing'?'缺失页面':'无入链',g.detail
      ]),'未发现缺失页面或无入链页面');
    }
  }
  function changeView(tab) {
    view=tab;
    for (const b of document.querySelectorAll('[data-tab]')) {
      if (b.dataset.tab===tab) b.setAttribute('aria-current','page');
      else b.removeAttribute('aria-current');
    }
    $('map').hidden=view!=='map';
    $('listing').hidden=view==='map';
    closeMenus();
    if (view==='map') renderMap();
    else {hideDetail();listing();}
  }
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>changeView(b.dataset.tab));
  const search=$('search');
  function find() {
    closeMenus();
    const q=search.value.trim().toLowerCase();
    const matches=ordered.filter(n=>[n.label,n.id,dateOf(n),types[kind(n)]].join(' ').toLowerCase().includes(q));
    const results=$('results');
    results.replaceChildren();
    for (const n of matches.slice(0,40)) results.append(item(n,types[kind(n)]+' · '+n.id,()=>{
      search.value='';search.blur();closeMenus();choose(n.id,true);
    }));
    if (!matches.length) results.append(el('p','hint','未找到匹配的节点'));
    if (matches.length>40) results.append(el('p','hint','仅列出前 40 个，请缩小搜索范围'));
    results.hidden=false;
  }
  search.oninput=search.onfocus=find;
  search.onkeydown=e=>{
    if (e.key==='Enter') $('results').querySelector('button')?.click();
    if (e.key==='ArrowDown') {e.preventDefault();$('results').querySelector('button')?.focus();}
  };
  document.addEventListener('pointerdown',e=>{
    if (!e.target.closest('#searchBox,.select')) closeMenus();
  });
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape') {
      if (!$('results').hidden || !$('layouts').hidden) {closeMenus();search.blur();}
      else if ($('map').classList.contains('expanded')) expand(false);
      else hideDetail();
    }
    if (e.key==='/' && e.target!==search && !e.metaKey && !e.ctrlKey) {
      e.preventDefault(); search.focus(); search.select();
    }
  });
  mobile.onchange=()=>{if (mobile.matches) $('inspector').hidden=true;};
  menu();
  if (active && !mobile.matches) showDetail(active);
  renderMap();
}

async function loadReport() {
  if (location.protocol!=='file:') {
    const response=await fetch('./_report/data.json',{cache:'no-store'});
    if (!response.ok) throw new Error('HTTP '+response.status);
    return response.json();
  }
  // Classic scripts can load siblings from file:// without relaxing browser security.
  return new Promise((resolve,reject)=>{
    const tag=el('script');
    tag.src='./_report/data.local.js';
    tag.onload=()=>resolve(window.autoWikiData);
    tag.onerror=reject;
    document.head.append(tag);
  });
}
loadReport().then(start).catch(error=>{
  $('empty').hidden=false;
  $('empty').textContent='无法打开图谱。请保留 _report.html 同级的 _report 目录，或重新生成报告。';
  console.error(error);
});
