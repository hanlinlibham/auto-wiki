// Static layouts: no network calls, physics loop, or graph dependency.
function wikiGraph(makeCard, select, kind) {
  const canvas = document.getElementById('canvas');
  const world = document.getElementById('world');
  const wires = document.getElementById('edges');
  const cards = document.getElementById('nodes');
  const scale = document.getElementById('scale');
  const map = document.getElementById('map');
  const empty = document.getElementById('empty');
  let items = [], links = [], anchor, selected, layout, positions;
  let w, h, zoom = 1, x = 0, y = 0;
  const points = new Map(), buttons = new Map(), adj = new Map();
  const edgeGroups = [];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const svg = tag => document.createElementNS('http://www.w3.org/2000/svg', tag);

  // Breadth-first ranks. Within a branch keep sources in chronological order.
  // A reverse pass groups siblings by the next column to prevent crossed links.
  function layers() {
    const order = new Map(items.map((n, i) => [n.id, i]));
    const seen = new Set([anchor]);
    const ranks = [[anchor]];
    for (let i = 0; i < ranks.length; i++) {
      const next = [];
      for (const id of ranks[i]) {
        for (const other of adj.get(id)) {
          if (!seen.has(other)) { seen.add(other); next.push(other); }
        }
      }
      if (next.length) ranks.push(next.sort((a,b) => order.get(a) - order.get(b)));
    }
    for (let r=ranks.length-2; r>0; r--) {
      const index=new Map(ranks[r+1].map((id,i)=>[id,i]));
      const rank=new Map();
      for (const id of ranks[r]) {
        const peers=[...adj.get(id)].filter(k=>index.has(k));
        rank.set(id, peers.length ? peers.reduce((sum,k)=>sum+index.get(k),0)/peers.length : Infinity);
      }
      ranks[r].sort((a,b)=>rank.get(a)-rank.get(b));
    }
    const loose = items.filter(n => !seen.has(n.id)).map(n => n.id);
    if (ranks.length === 1) loose.unshift(...ranks.pop());
    // A long list of citations reads better split around its common parent.
    if (ranks.length === 2 && ranks[1].length > 4 && canvas.clientWidth > 600) {
      const refs=ranks.pop();
      ranks.unshift(refs.splice(0,Math.ceil(refs.length/2)));
      ranks.push(refs);
    }
    // Two columns keep titles readable on phones. Stack peer nodes on one side.
    if (canvas.clientWidth <= 600 && ranks.length > 2) {
      const columns = [[], []];
      ranks.forEach((ids, i) => columns[i % 2].push(...ids));
      ranks.splice(0, ranks.length, ...columns);
    }
    const dx = w + (canvas.clientWidth <= 600 ? 62 : canvas.clientWidth < 830 ? 80 : 119);
    const dy = h + 39;
    const tallest = Math.max(1, ...ranks.map(r => r.length));
    ranks.forEach((ids, col) => {
      const center = (ids.length - 1) / 2;
      let prev = -Infinity;
      ids.forEach((id, i) => {
        let cy = (i - center) * dy;
        if (col >= 2 && ids.length < tallest) {
          const back = [...adj.get(id)].map(k => points.get(k)).filter(p => p && p.x === (col - 1) * dx);
          if (back.length) cy = back.reduce((sum,p) => sum + p.y, 0) / back.length;
          cy = clamp(cy, prev + dy, ((tallest - 1) / 2 - (ids.length - 1 - i)) * dy);
        }
        points.set(id, {x:col * dx, y:cy});
        prev = cy;
      });
    });
    const cols = canvas.clientWidth <= 600 ? 2 : Math.ceil(Math.sqrt(loose.length));
    loose.forEach((id,i) => points.set(id, {
      x:(i % cols) * (w + 28), y: (ranks.length ? (tallest + 1) / 2 : 0) * dy + Math.floor(i / cols) * (h + 23)
    }));
  }

  function arrange() {
    points.clear();
    if (layout === 'circle') {
      const others = items.filter(n => n.id !== anchor);
      const count = others.length;
      points.set(anchor, {x:0, y:0});
      others.forEach((n,i) => {
        const angle = 2 * Math.PI * i / count;
        points.set(n.id, {x:Math.cos(angle)*Math.max(w+80, count*(w+25)/6),
                          y:Math.sin(angle)*Math.max(h+88, count*(h+32)/6)});
      });
    } else if (layout === 'calibrated') {
      // The spectral encoder may leave several ontology levels empty.
      // Collapse unused levels and keep the spectral order within each row.
      const rows = new Map();
      for (const n of items) {
        const p=positions[n.id];
        const level=Number.isFinite(p?.layer) ? p.layer : Number.isFinite(p?.y) ? p.y : Infinity;
        if (!rows.has(level)) rows.set(level,[]);
        rows.get(level).push(n.id);
      }
      [...rows.keys()].sort((a,b)=>a-b).forEach((key,row)=>{
        const ids=rows.get(key);
        ids.sort((a,b)=>(positions[a]?.x||0)-(positions[b]?.x||0));
        ids.forEach((id,col)=>points.set(id,{x:(col-(ids.length-1)/2)*(w+92),y:row*(h+110)}));
      });
    } else layers();
    for (const id of points.keys()) moveCard(id);
    reconnect();
    fit();
  }

  function moveCard(id) {
    const p = points.get(id);
    const card = buttons.get(id);
    card.style.left = (p.x-w/2) + 'px';
    card.style.top = (p.y-h/2) + 'px';
  }

  // Allocate ports once per node, not once per incident edge.
  const ports = new Map();
  function reconnect() {
    ports.clear();
    for (const [id,p] of points) {
      const sides = [[],[],[],[]];
      for (const peer of adj.get(id)) {
        const q=points.get(peer), dx=q.x-p.x, dy=q.y-p.y;
        const v=Math.abs(dx)<w+12 && Math.abs(dy)>h;
        sides[v ? (dy<0 ? 2 : 3) : (dx<0 ? 0 : 1)].push(peer);
      }
      const locations=new Map();
      sides.forEach((ids,side)=>{
        const vertical=side>=2, axis=vertical?'x':'y', dir=side%2===0?-1:1;
        ids.sort((a,b)=>points.get(a)[axis]-points.get(b)[axis]);
        ids.forEach((peer,i)=>{
          const t=ids.length>1 ? (i/(ids.length-1)-.5)*.62 : 0;
          locations.set(peer,vertical ? [p.x+t*w,p.y+dir*h/2] : [p.x+dir*w/2,p.y+t*h]);
        });
      });
      ports.set(id,locations);
    }
    for (const edge of edgeGroups) connect(edge);
  }

  // Keep ports on the card boundary. The arrow follows the cubic's tangent,
  // so the direction remains legible when the user rearranges the nodes.
  function connect(edge) {
    const {a, b, line, arrow, start, end} = edge;
    const p = points.get(a.id), q = points.get(b.id);
    const dx = q.x-p.x, dy = q.y-p.y;
    const vertical = Math.abs(dx) < w+12 && Math.abs(dy) > h;
    const sign = (vertical ? dy : dx) >= 0 ? 1 : -1;
    const [x0,y0] = ports.get(a.id).get(b.id), [x3,y3] = ports.get(b.id).get(a.id);
    const distance = Math.max(28, Math.abs(vertical ? y3-y0 : x3-x0)*.54)*sign;
    const x1 = x0+(vertical ? 0 : distance), x2 = x3-(vertical ? 0 : distance);
    const y1 = y0+(vertical ? distance : 0), y2 = y3-(vertical ? distance : 0);
    line.setAttribute('d', 'M'+x0+' '+y0+' C'+[x1,y1,x2,y2,x3,y3].join(' '));
    const angle = Math.atan2(y3+y2-y1-y0,x3+x2-x1-x0)*180/Math.PI;
    arrow.setAttribute('transform','translate('+((x0+x3)/2)+','+((y0+y3)/2)+') rotate('+angle+')');
    start.setAttribute('cx',x0); start.setAttribute('cy',y0);
    end.setAttribute('cx',x3); end.setAttribute('cy',y3);
  }

  function edgeGroup(a,b,label) {
    const group = svg('g');
    group.dataset.kind = kind(a);
    const make = (tag,cls) => {
      const el = svg(tag);
      el.setAttribute('class',cls);
      group.append(el);
      return el;
    };
    const line = make('path','cable'), arrow = make('path','arrow');
    arrow.setAttribute('d','M-4 -4 L1 0 L-4 4');
    const start = make('circle','port'), end = make('circle','port');
    for (const c of [start,end]) c.setAttribute('r',3.5);
    const title = svg('title');
    title.textContent = a.label+' → '+b.label+' · '+label;
    group.append(title);
    wires.append(group);
    edgeGroups.push({group,a,b,line,arrow,start,end});
  }

  function highlight(hover) {
    for (const [id,btn] of buttons) {
      btn.classList.toggle('faded',!!hover && id !== hover && !adj.get(hover).has(id));
      btn.setAttribute('aria-pressed',String(id === selected));
    }
    for (const e of edgeGroups) {
      const active = hover || selected;
      const related = active === e.a.id || active === e.b.id;
      e.group.classList.toggle('strong',related);
      e.group.classList.toggle('faded',!!hover && !related);
    }
  }

  function applyView() {
    world.style.transform = 'translate('+x+'px,'+y+'px) scale('+zoom+')';
    scale.textContent = Math.round(zoom*100)+'%';
  }
  function fit() {
    if (!points.size || !canvas.clientWidth) return;
    const xs = Array.from(points.values(),p => p.x), ys = Array.from(points.values(),p => p.y);
    const xmin = Math.min(...xs), xmax = Math.max(...xs), ymin = Math.min(...ys), ymax = Math.max(...ys);
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const top = map.querySelector('.mapHead').getBoundingClientRect().bottom-canvas.getBoundingClientRect().top;
    const bottom = canvas.getBoundingClientRect().bottom-map.querySelector('.mapFoot').getBoundingClientRect().top;
    const pad = width <= 600 ? 26 : width < 830 ? 40 : 72;
    zoom = Math.min(1.14,(width-pad)/(xmax-xmin+w),Math.max(130,height-top-bottom-46)/(ymax-ymin+h));
    x = Math.round((width-(xmax+xmin)*zoom)/2);
    y = Math.round((height+top-bottom-(ymax+ymin)*zoom)/2);
    applyView();
  }
  function zoomAt(value, cx=canvas.clientWidth/2, cy=canvas.clientHeight/2) {
    value = clamp(value, .06, 2.8);
    x = cx-(cx-x)*value/zoom; y = cy-(cy-y)*value/zoom;
    zoom = value;
    applyView();
  }

  function draw(nodes, edges, root, mode, coords, active) {
    items=nodes; links=edges; anchor=root; layout=mode; positions=coords; selected=active;
    buttons.clear(); adj.clear(); edgeGroups.length=0;
    cards.replaceChildren(); wires.replaceChildren(); points.clear();
    empty.hidden = !!items.length;
    if (!items.length) return;
    const byId = new Map(items.map(n=>[n.id,n]));
    for (const n of items) {
      adj.set(n.id,new Set());
      const btn = makeCard(n);
      btn.onpointerenter = () => { if (!gesture) highlight(n.id); };
      btn.onpointerleave = () => { if (!gesture) highlight(null); };
      btn.onclick = e => { if (!dragged || !e.detail) select(n.id); };
      buttons.set(n.id,btn);
      cards.append(btn);
    }
    const drawn = new Set();
    for (const edge of links) {
      const a = byId.get(edge.from), b = byId.get(edge.to);
      if (!a || !b || a === b) continue;
      adj.get(a.id).add(b.id); adj.get(b.id).add(a.id);
      const pair = JSON.stringify([a.id,b.id]);
      if (!drawn.has(pair)) edgeGroup(a,b,edge.label);
      drawn.add(pair);
    }
    resize();
    highlight(null);
  }
  function resize() {
    if (!items.length || !canvas.clientWidth) return;
    w = canvas.clientWidth <= 600 ? 183 : canvas.clientWidth < 830 ? 195 : 224;
    h = 106;
    for (const el of buttons.values()) {
      el.style.width=w+'px'; el.style.height=h+'px';
    }
    arrange();
  }

  let gesture=null, dragged=false;
  const pointers = new Map();
  const distance = () => {
    const [p,q] = [...pointers.values()];
    return Math.hypot(p.clientX-q.clientX,p.clientY-q.clientY);
  };
  canvas.onpointerdown = e => {
    if (e.button !== 0) return;
    pointers.set(e.pointerId,e);
    const card = e.target.closest('.node');
    (card || canvas).setPointerCapture(e.pointerId);
    const point = card && points.get(card.dataset.id);
    gesture = {sx:e.clientX,sy:e.clientY,x,y,card,point,px:point?.x,py:point?.y};
    dragged = pointers.size > 1;
    if (dragged) gesture.pinch = distance();
  };
  canvas.onpointermove = e => {
    if (!gesture || !pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId,e);
    if (pointers.size > 1) {
      const d = distance();
      if (gesture.pinch > 0) zoomAt(zoom*d/gesture.pinch);
      gesture.pinch=d;
      return;
    }
    const dx=e.clientX-gesture.sx, dy=e.clientY-gesture.sy;
    if (!dragged && Math.hypot(dx,dy)<4) return;
    dragged=true;
    canvas.classList.add('grabbing');
    if (gesture.point) {
      gesture.point.x=gesture.px+dx/zoom; gesture.point.y=gesture.py+dy/zoom;
      moveCard(gesture.card.dataset.id);
      reconnect();
    } else {
      x=gesture.x+dx; y=gesture.y+dy; applyView();
    }
  };
  canvas.onpointerup = canvas.onpointercancel = e => {
    pointers.delete(e.pointerId);
    if (!gesture) return;
    gesture=null;canvas.classList.remove('grabbing');
    highlight(null);
  };
  canvas.addEventListener('wheel',e=>{
    if (!items.length) return;
    e.preventDefault();
    const rect=canvas.getBoundingClientRect();
    zoomAt(zoom*Math.exp(-e.deltaY*.002),e.clientX-rect.left,e.clientY-rect.top);
  },{passive:false});
  document.getElementById('in').onclick = () => zoomAt(zoom*1.2);
  document.getElementById('out').onclick = () => zoomAt(zoom/1.2);
  document.getElementById('scale').onclick = () => zoomAt(1);
  document.getElementById('fit').onclick = resize;
  new ResizeObserver(resize).observe(canvas);
  return {
    draw,
    mark(id) { selected=id; highlight(null); },
    has: id=>buttons.has(id)
  };
}
