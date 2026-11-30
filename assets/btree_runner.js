/**
 * CS2001 DBMS - Interactive B-Tree & B+ Tree Simulator
 * Matching SQL Runner, FD Runner & Buffer Pool Simulator Design System
 *
 * Design:
 * - Declarative `.btree` code blocks rendered above the visualization
 * - Toolbar: Simulator badge, B+ / B-Tree toggle, Order selector, Edit/Revert & Run
 * - Quick Key Sequence bar: clickable key pills + inline quick-insert input
 * - Theme-aware SVG tree renderer (CSS variables for Light & Dark mode)
 * - Pedagogical explanation card + Step controls (Start, Prev, Play/Pause, Next, End) + KPIs
 */

(function () {
  'use strict';

  if (window.__btreeRunnerLoaded) return;
  window.__btreeRunnerLoaded = true;

  let instanceCounter = 0;

  // Crisp Lucide-style SVG Icons (zero emojis)
  const ICONS = {
    tree: `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="4" rx="1"></rect><rect x="2" y="17" width="6" height="4" rx="1"></rect><rect x="16" y="17" width="6" height="4" rx="1"></rect><path d="M12 7v5"></path><path d="M5 17v-3a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"></path></svg>`,
    play: `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="6 3 20 12 6 21 6 3"></polygon></svg>`,
    pause: `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>`,
    stepBack: `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>`,
    stepForward: `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>`,
    first: `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="11 19 4 12 11 5"></polyline><polyline points="19 19 12 12 19 5"></polyline></svg>`,
    last: `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="13 19 20 12 13 5"></polyline><polyline points="5 19 12 12 5 5"></polyline></svg>`,
    edit: `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>`,
    revert: `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path></svg>`,
    plus: `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`,
    check: `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`,
    alert: `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`,
    info: `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`
  };

  function getQuartoOffset() {
    const offsetMeta = document.querySelector('meta[name="quarto:offset"]');
    return offsetMeta ? offsetMeta.getAttribute('content') : '../../';
  }

  function ensureCSSLoaded() {
    if (document.querySelector('link[href*="btree_runner.css"]')) return;
    const offset = getQuartoOffset();
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = offset + 'assets/btree_runner.css';
    document.head.appendChild(link);
  }

  function getAceTheme() {
    const isDark = document.body.classList.contains('quarto-dark') ||
      document.documentElement.getAttribute('data-bs-theme') === 'dark' ||
      localStorage.getItem('quarto-color-scheme') === 'dark';
    const lightTheme = localStorage.getItem('playgroundLightTheme') || 'ace/theme/textmate';
    const darkTheme = localStorage.getItem('playgroundDarkTheme') || 'ace/theme/tomorrow_night';
    return isDark ? darkTheme : lightTheme;
  }

  let aceLoadedPromise = null;
  function loadAce(timeoutMs = 2500) {
    if (window.ace) return Promise.resolve(window.ace);
    if (aceLoadedPromise) return aceLoadedPromise;
    aceLoadedPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        aceLoadedPromise = null;
        reject(new Error('Ace CDN timeout'));
      }, timeoutMs);
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/ace/1.32.7/ace.js';
      s.onload = () => {
        clearTimeout(timer);
        resolve(window.ace);
      };
      s.onerror = (e) => {
        clearTimeout(timer);
        aceLoadedPromise = null;
        reject(e);
      };
      document.head.appendChild(s);
    });
    return aceLoadedPromise;
  }

  function normalizeType(raw, fallback = 'bplus') {
    if (!raw) return fallback;
    const cleaned = String(raw).toLowerCase().replace(/[^a-z+]/g, '');
    if (cleaned.includes('+') || cleaned.includes('plus')) return 'bplus';
    if (cleaned === 'b' || cleaned === 'btree') return 'b';
    return fallback;
  }

  function parseNumberList(str) {
    return str
      .split(/[,;\s]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .map(Number)
      .filter(n => Number.isFinite(n));
  }

  function parseBTreeInput(text, defaultType = 'bplus', defaultOrder = 4) {
    const lines = text.split('\n').map(l => l.trim());
    let type = normalizeType(defaultType, 'bplus');
    let order = Math.max(3, Math.min(7, parseInt(defaultOrder, 10) || 4));
    let keys = [];

    for (const line of lines) {
      if (!line || line.startsWith('#') || line.startsWith('//') || line.startsWith('--')) continue;

      const typeMatch = line.match(/^(?:tree|type|mode)\s*[:=]\s*(.+)$/i);
      if (typeMatch) {
        type = normalizeType(typeMatch[1], type);
        continue;
      }

      const orderMatch = line.match(/^(?:order|degree|n)\s*[:=]\s*(\d+)$/i);
      if (orderMatch) {
        order = Math.max(3, Math.min(7, parseInt(orderMatch[1], 10)));
        continue;
      }

      const keysMatch = line.match(/^(?:keys?|insert|values?|sequence)\s*[:=]\s*(.+)$/i);
      if (keysMatch) {
        keys = parseNumberList(keysMatch[1]);
        continue;
      }

      if (keys.length === 0) {
        const candidate = parseNumberList(line);
        if (candidate.length > 0) keys = candidate;
      }
    }

    if (keys.length === 0) {
      keys = type === 'bplus'
        ? [1, 4, 7, 10, 17, 21, 31, 25, 19, 20]
        : [20, 50, 40, 80, 90, 10, 30, 70, 60];
    }

    return { type, order, keys };
  }

  function formatConfigText(cfg) {
    const treeLabel = cfg.type === 'bplus' ? 'B+' : 'B';
    return `Tree: ${treeLabel}\nOrder: ${cfg.order}\nKeys: ${cfg.keys.join(', ')}`;
  }

  // ---- B / B+ Tree Core Simulation Engine ----
  function newNode(leaf) {
    return {
      keys: [],
      ch: [],
      leaf: leaf,
      id: 'n_' + Math.random().toString(36).slice(2, 9)
    };
  }

  function cloneTree(n) {
    return n
      ? { keys: n.keys.slice(), ch: n.ch.map(cloneTree), leaf: n.leaf, id: n.id }
      : null;
  }

  function countNodes(n) {
    if (!n) return 0;
    return 1 + n.ch.reduce((acc, c) => acc + countNodes(c), 0);
  }

  function treeHeight(n) {
    if (!n) return 0;
    let h = 0;
    let cur = n;
    while (cur && !cur.leaf && cur.ch.length > 0) {
      h++;
      cur = cur.ch[0];
    }
    return h;
  }

  function buildTreeSimulation(keys, order, type) {
    const bplus = type === 'bplus';
    const maxK = order - 1;
    let root = null;
    const frames = [];
    const keyFirstFrame = [];
    let splitCount = 0;

    function pushFrame(key, keyIdx, kind, title, msg, hl = [], warn = [], splitNodes = []) {
      frames.push({
        stepIndex: frames.length,
        tree: cloneTree(root),
        key,
        keyIdx,
        kind,
        title,
        msg,
        hl,
        warn,
        splitNodes,
        height: treeHeight(root),
        nodeCount: countNodes(root),
        splitCount
      });
    }

    for (let kIdx = 0; kIdx < keys.length; kIdx++) {
      const key = keys[kIdx];
      keyFirstFrame[kIdx] = frames.length;

      if (!root) {
        root = newNode(true);
        root.keys.push(key);
        pushFrame(
          key,
          kIdx,
          'insert',
          `Insert ${key} → Initialize Root`,
          `The tree is empty, so key <code>${key}</code> becomes the initial leaf root <code>[${key}]</code>.`,
          [root.id]
        );
        continue;
      }

      const path = [];
      let n = root;
      let dupFound = false;

      while (!n.leaf) {
        if (!bplus && n.keys.includes(key)) {
          dupFound = true;
          pushFrame(
            key,
            kIdx,
            'duplicate',
            `Insert ${key} → Already Exists`,
            `Key <code>${key}</code> is already stored in internal node <code>[${n.keys.join(', ')}]</code>. Duplicate skipped.`,
            [n.id]
          );
          break;
        }
        let i = 0;
        while (i < n.keys.length && key >= n.keys[i]) i++;
        path.push([n, i]);
        n = n.ch[i];
      }

      if (dupFound) continue;

      if (n.keys.includes(key)) {
        pushFrame(
          key,
          kIdx,
          'duplicate',
          `Insert ${key} → Already Exists`,
          `Key <code>${key}</code> is already present in leaf <code>[${n.keys.join(', ')}]</code>. Duplicate skipped.`,
          [n.id]
        );
        continue;
      }

      let pos = 0;
      while (pos < n.keys.length && n.keys[pos] < key) pos++;
      n.keys.splice(pos, 0, key);

      if (n.keys.length <= maxK) {
        pushFrame(
          key,
          kIdx,
          'insert',
          `Insert ${key} → Fits in Leaf`,
          `Inserted <code>${key}</code> in sorted order into leaf <code>[${n.keys.join(', ')}]</code> (${n.keys.length}/${maxK} keys). No split needed.`,
          [n.id]
        );
        continue;
      }

      // Overflow in leaf
      pushFrame(
        key,
        kIdx,
        'overflow',
        `Insert ${key} → Leaf Overflow (${n.keys.length} > ${maxK} keys)`,
        `Adding <code>${key}</code> gives leaf <code>[${n.keys.join(', ')}]</code> <strong>${n.keys.length} keys</strong>, exceeding the maximum of <code>${maxK}</code> for order <code>${order}</code>. It must split.`,
        [],
        [n.id]
      );

      while (n.keys.length > maxK) {
        splitCount++;
        let up;
        const right = newNode(n.leaf);
        let how = '';

        if (n.leaf && bplus) {
          const m = Math.floor(n.keys.length / 2);
          right.keys = n.keys.slice(m);
          n.keys = n.keys.slice(0, m);
          up = right.keys[0];
          how = `Leaf splits into <code>[${n.keys.join(', ')}]</code> and <code>[${right.keys.join(', ')}]</code>; smallest right key <code>${up}</code> is <strong>copied up</strong>`;
        } else {
          const m = bplus ? Math.floor(n.keys.length / 2) : Math.floor((n.keys.length - 1) / 2);
          up = n.keys[m];
          right.keys = n.keys.slice(m + 1);
          right.ch = n.ch.slice(m + 1);
          n.keys = n.keys.slice(0, m);
          n.ch = n.ch.slice(0, m + 1);
          how = `${n.leaf ? 'Leaf' : 'Internal node'} splits into <code>[${n.keys.join(', ')}]</code> and <code>[${right.keys.join(', ')}]</code>; middle key <code>${up}</code> <strong>moves up</strong>`;
        }

        if (path.length === 0) {
          const r = newNode(false);
          r.keys = [up];
          r.ch = [n, right];
          root = r;
          pushFrame(
            key,
            kIdx,
            'split',
            `Split Root → Tree Grows to Height ${treeHeight(root)}`,
            `${how} to form a new root <code>[${up}]</code>. The tree height increases by 1.`,
            [],
            [],
            [n.id, right.id, r.id]
          );
          break;
        }

        const [p, idx] = path.pop();
        p.keys.splice(idx, 0, up);
        p.ch.splice(idx + 1, 0, right);

        if (p.keys.length <= maxK) {
          pushFrame(
            key,
            kIdx,
            'split',
            `Split Complete → Promote ${up} to Parent`,
            `${how} into parent <code>[${p.keys.join(', ')}]</code> (${p.keys.length}/${maxK} keys).`,
            [],
            [],
            [n.id, right.id, p.id]
          );
          break;
        }

        pushFrame(
          key,
          kIdx,
          'overflow',
          `Cascade Overflow → Parent Has ${p.keys.length} Keys`,
          `${how}. Parent <code>[${p.keys.join(', ')}]</code> now exceeds the maximum of <code>${maxK}</code> keys and must split too.`,
          [],
          [p.id],
          [n.id, right.id]
        );
        n = p;
      }
    }

    return {
      keys,
      order,
      type,
      frames,
      keyFirstFrame
    };
  }

  // ---- SVG Tree Layout & Renderer ----
  function computeMaxKeyLen(n) {
    if (!n) return 2;
    let best = 2;
    for (const k of n.keys) {
      best = Math.max(best, String(k).length);
    }
    for (const c of n.ch) {
      best = Math.max(best, computeMaxKeyLen(c));
    }
    return best;
  }

  function renderTreeSVG(svgEl, frame, bplus, uid) {
    if (!frame || !frame.tree) {
      svgEl.innerHTML = '';
      svgEl.setAttribute('width', '200');
      svgEl.setAttribute('height', '80');
      return;
    }

    const maxChars = computeMaxKeyLen(frame.tree);
    const KW = Math.max(38, maxChars * 9 + 18);
    const PW = 9;
    const NH = 32;
    const VGAP = 58;
    const HGAP = 22;
    const PAD_X = 18;
    const PAD_TOP = 24;
    const PAD_BOTTOM = 16;

    const nodeWidth = (n) => Math.max(1, n.keys.length) * (KW + PW) + PW;

    let cursorX = PAD_X;
    const levels = [];

    (function place(n, depth) {
      n._d = depth;
      (levels[depth] = levels[depth] || []).push(n);
      if (n.leaf || n.ch.length === 0) {
        n._x = cursorX;
        cursorX += nodeWidth(n) + HGAP;
        return;
      }
      n.ch.forEach(c => place(c, depth + 1));
      const first = n.ch[0];
      const last = n.ch[n.ch.length - 1];
      n._x = (first._x + last._x + nodeWidth(last)) / 2 - nodeWidth(n) / 2;
    })(frame.tree, 0);

    const totalW = Math.max(cursorX - HGAP + PAD_X, 240);
    const totalH = PAD_TOP + levels.length * NH + Math.max(0, levels.length - 1) * VGAP + PAD_BOTTOM;

    svgEl.setAttribute('viewBox', `0 0 ${totalW} ${totalH}`);
    svgEl.setAttribute('width', totalW);
    svgEl.setAttribute('height', totalH);

    const arrId = `bt-arr-${uid}`;
    const leafArrId = `bt-larr-${uid}`;
    const yPos = (n) => PAD_TOP + n._d * (NH + VGAP);

    let out = `
      <defs>
        <marker id="${arrId}" markerWidth="8" markerHeight="8" refX="6.5" refY="4" orient="auto">
          <path d="M0,1 L7,4 L0,7 z" class="bt-arrow-head"></path>
        </marker>
        <marker id="${leafArrId}" markerWidth="8" markerHeight="8" refX="6.5" refY="4" orient="auto">
          <path d="M0,1 L7,4 L0,7 z" class="bt-leaf-arrow-head"></path>
        </marker>
      </defs>
    `;

    // 1. Parent -> Child Edges
    (function drawEdges(n) {
      n.ch.forEach((c, i) => {
        const px = n._x + i * (KW + PW) + PW / 2;
        const py = yPos(n) + NH;
        const cx = c._x + nodeWidth(c) / 2;
        const cy = yPos(c) - 2;
        out += `<line x1="${px}" y1="${py}" x2="${cx}" y2="${cy}" class="bt-edge" marker-end="url(#${arrId})"></line>`;
        drawEdges(c);
      });
    })(frame.tree);

    // 2. B+ Tree Leaf-to-Leaf Sequential Links
    if (bplus && levels.length > 0) {
      const leaves = levels[levels.length - 1];
      for (let i = 0; i + 1 < leaves.length; i++) {
        const a = leaves[i];
        const b = leaves[i + 1];
        const x1 = a._x + nodeWidth(a);
        const x2 = b._x - 2;
        const ym = yPos(a) + NH / 2;
        out += `<line x1="${x1}" y1="${ym}" x2="${x2}" y2="${ym}" class="bt-leaf-link" marker-end="url(#${leafArrId})"></line>`;
      }
    }

    // 3. Nodes
    (function drawNodes(n) {
      const isWarn = frame.warn.includes(n.id);
      const isSplit = frame.splitNodes.includes(n.id);
      const isHl = frame.hl.includes(n.id);
      const stateClass = isWarn ? ' is-warn' : (isSplit ? ' is-split' : (isHl ? ' is-hl' : ''));

      const w = nodeWidth(n);
      const y = yPos(n);

      // Optional badge above overflowing node
      if (isWarn) {
        const tagW = 58;
        const tagX = n._x + w / 2 - tagW / 2;
        const tagY = y - 18;
        out += `<rect x="${tagX}" y="${tagY}" width="${tagW}" height="14" rx="7" class="bt-tag-bg"></rect>`;
        out += `<text x="${n._x + w / 2}" y="${tagY + 10}" text-anchor="middle" class="bt-tag-text">OVERFLOW</text>`;
      }

      // Solid node background
      out += `<rect x="${n._x}" y="${y}" width="${w}" height="${NH}" rx="5" class="bt-node-rect${stateClass}" style="stroke:none"></rect>`;

      // Pointer slot separators (inset 1px vertically; subtle vertical dividers on inner edges)
      for (let i = 0; i <= n.keys.length; i++) {
        const sx = n._x + i * (KW + PW) + (i === 0 ? 1 : 0);
        const sw = PW - (i === 0 || i === n.keys.length ? 1 : 0);
        const rx = (i === 0 || i === n.keys.length) ? 4 : 0;
        out += `<rect x="${sx}" y="${y + 1}" width="${sw}" height="${NH - 2}" rx="${rx}" class="bt-ptr-slot${stateClass}"></rect>`;
      }

      // Crisp outer node border on top
      out += `<rect x="${n._x}" y="${y}" width="${w}" height="${NH}" rx="5" class="bt-node-rect${stateClass}" style="fill:none"></rect>`;

      // Key text labels
      n.keys.forEach((k, i) => {
        const tx = n._x + PW + i * (KW + PW) + KW / 2;
        const ty = y + NH / 2 + 5;
        out += `<text x="${tx}" y="${ty}" text-anchor="middle" class="bt-key-text${stateClass}">${k}</text>`;
      });

      n.ch.forEach(drawNodes);
    })(frame.tree);

    svgEl.innerHTML = out;
  }

  function extractCleanCode(codeEl) {
    const clone = codeEl.cloneNode(true);
    clone.querySelectorAll('.ln, .line-numbers, .c-copy, .copy-button, a, button, .code-annotation, .code-copy-button').forEach(e => e.remove());
    return (clone.innerText || clone.textContent || '').trim();
  }

  // ---- Setup Individual Interactive Block ----
  function setupBTreeBlock(scaffold, codeEl) {
    if (scaffold.dataset.btreeRunnerInit) return;
    scaffold.dataset.btreeRunnerInit = 'true';

    const uid = ++instanceCounter;
    const initialCode = extractCleanCode(codeEl);

    const sourceDiv = scaffold.classList.contains('sourceCode')
      ? scaffold
      : (scaffold.querySelector('.sourceCode') || scaffold);
    const attrType = sourceDiv.getAttribute('type') || sourceDiv.dataset.type ||
      scaffold.getAttribute('type') || scaffold.dataset.type ||
      codeEl.getAttribute('type') || 'bplus';
    const attrOrder = sourceDiv.getAttribute('order') || sourceDiv.dataset.order ||
      scaffold.getAttribute('order') || scaffold.dataset.order ||
      codeEl.getAttribute('order') || 4;

    let config = parseBTreeInput(initialCode, attrType, parseInt(attrOrder, 10));
    let sim = buildTreeSimulation(config.keys, config.order, config.type);
    let currentFrameIdx = 0;
    let playTimer = null;

    // 1. Wrapper
    const wrapper = document.createElement('div');
    wrapper.className = 'btree-runner-wrapper';
    scaffold.parentNode.insertBefore(wrapper, scaffold);

    // 2. Toolbar
    const toolbar = document.createElement('div');
    toolbar.className = 'btree-runner-toolbar';

    const leftDiv = document.createElement('div');
    leftDiv.className = 'btree-runner-left';

    const mainBadge = document.createElement('span');
    mainBadge.className = 'btree-badge btree-badge-primary';
    mainBadge.innerHTML = `<span class="btree-icon">${ICONS.tree}</span> <span class="btree-title-text"></span>`;

    // Tree Type Segmented Toggle (B+ Tree vs B-Tree)
    const typeTabs = document.createElement('div');
    typeTabs.className = 'btree-segmented-tabs';
    [
      { val: 'bplus', label: 'B+ Tree' },
      { val: 'b', label: 'B-Tree' }
    ].forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btree-tab-pill ${opt.val === config.type ? 'active' : ''}`;
      btn.dataset.type = opt.val;
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        if (config.type === opt.val) return;
        stopPlayback();
        config.type = opt.val;
        syncToolbarState();
        recomputeSimulation(0);
      });
      typeTabs.appendChild(btn);
    });

    // Order Selector Segmented Pills
    const orderGroup = document.createElement('div');
    orderGroup.className = 'btree-order-group';
    orderGroup.innerHTML = `<span>Order:</span>`;
    const orderTabs = document.createElement('div');
    orderTabs.className = 'btree-segmented-tabs';
    [3, 4, 5, 6].forEach(ord => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btree-tab-pill ${ord === config.order ? 'active' : ''}`;
      btn.dataset.order = String(ord);
      btn.textContent = String(ord);
      btn.addEventListener('click', () => {
        if (config.order === ord) return;
        stopPlayback();
        config.order = ord;
        syncToolbarState();
        recomputeSimulation(0);
      });
      orderTabs.appendChild(btn);
    });
    orderGroup.appendChild(orderTabs);

    const maxKeysBadge = document.createElement('span');
    maxKeysBadge.className = 'btree-badge';
    maxKeysBadge.innerHTML = `<span>Max Keys:</span> <b class="btree-maxk-val">${config.order - 1}</b>`;

    leftDiv.appendChild(mainBadge);
    leftDiv.appendChild(typeTabs);
    leftDiv.appendChild(orderGroup);
    leftDiv.appendChild(maxKeysBadge);

    // Right Controls: Edit (toggles to Revert) & Run
    const rightDiv = document.createElement('div');
    rightDiv.className = 'btree-runner-right';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btree-btn';
    editBtn.title = 'Edit keys and parameters inline';
    editBtn.innerHTML = `${ICONS.edit} <span>Edit</span>`;

    const runBtn = document.createElement('button');
    runBtn.type = 'button';
    runBtn.className = 'btree-btn btree-btn-primary';
    runBtn.title = 'Run simulation from step 1 (Ctrl+Enter)';
    runBtn.innerHTML = `${ICONS.play} <span>Run</span>`;

    rightDiv.appendChild(editBtn);
    rightDiv.appendChild(runBtn);

    toolbar.appendChild(leftDiv);
    toolbar.appendChild(rightDiv);
    wrapper.appendChild(toolbar);

    // 3. Code Area (shows declarative config; swaps to Ace Editor on Edit)
    const codeArea = document.createElement('div');
    codeArea.className = 'btree-runner-code-area';
    codeArea.appendChild(scaffold);

    const aceContainer = document.createElement('div');
    aceContainer.className = 'btree-runner-ace-container';
    aceContainer.style.display = 'none';
    codeArea.appendChild(aceContainer);

    const textarea = document.createElement('textarea');
    textarea.className = 'btree-runner-textarea';
    textarea.value = initialCode;
    textarea.style.display = 'none';
    textarea.spellcheck = false;
    codeArea.appendChild(textarea);

    wrapper.appendChild(codeArea);

    // 4. Quick Key Sequence Bar + Quick Add Input
    const quickBar = document.createElement('div');
    quickBar.className = 'btree-quick-bar';

    const keyPillsContainer = document.createElement('div');
    keyPillsContainer.className = 'btree-key-pills';

    const quickAddForm = document.createElement('div');
    quickAddForm.className = 'btree-quick-add';
    quickAddForm.innerHTML = `
      <input type="text" class="btree-quick-input" placeholder="+ add key(s)" aria-label="Insert keys">
      <button type="button" class="btree-btn btree-quick-insert-btn" title="Append key(s) to sequence">
        ${ICONS.plus} <span>Insert</span>
      </button>
    `;

    quickBar.appendChild(keyPillsContainer);
    quickBar.appendChild(quickAddForm);
    wrapper.appendChild(quickBar);

    const quickInput = quickAddForm.querySelector('.btree-quick-input');
    const quickInsertBtn = quickAddForm.querySelector('.btree-quick-insert-btn');

    // 5. Simulation Visualization Body
    const bodyContainer = document.createElement('div');
    bodyContainer.className = 'btree-body';

    const canvasContainer = document.createElement('div');
    canvasContainer.className = 'btree-canvas-container';
    const svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgEl.setAttribute('class', 'btree-svg');
    canvasContainer.appendChild(svgEl);

    const legendStrip = document.createElement('div');
    legendStrip.className = 'btree-legend';

    const explanationCard = document.createElement('div');
    explanationCard.className = 'btree-explanation-card';

    const controlsBar = document.createElement('div');
    controlsBar.className = 'btree-controls-bar';

    bodyContainer.appendChild(canvasContainer);
    bodyContainer.appendChild(legendStrip);
    bodyContainer.appendChild(explanationCard);
    bodyContainer.appendChild(controlsBar);
    wrapper.appendChild(bodyContainer);

    // ---- Ace Editor Integration ----
    let aceInstance = null;
    let isEditing = false;

    async function initAceEditor() {
      if (aceInstance) {
        aceInstance.setTheme(getAceTheme());
        return aceInstance;
      }
      const ace = await loadAce();
      aceInstance = ace.edit(aceContainer);
      aceInstance.session.setMode('ace/mode/text');
      aceInstance.setTheme(getAceTheme());
      aceInstance.setFontSize(13);
      aceInstance.setShowPrintMargin(false);
      aceInstance.session.setUseWrapMode(true);
      aceInstance.setValue(formatConfigText(config), -1);

      aceInstance.commands.addCommand({
        name: 'runSimulation',
        bindKey: { win: 'Ctrl-Enter', mac: 'Command-Enter' },
        exec: () => runBtn.click()
      });

      const observer = new MutationObserver(() => {
        aceInstance.setTheme(getAceTheme());
      });
      observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });

      return aceInstance;
    }

    function syncCodeDisplay() {
      const formatted = formatConfigText(config);
      if (aceInstance) aceInstance.setValue(formatted, -1);
      textarea.value = formatted;
    }

    function syncToolbarState() {
      mainBadge.querySelector('.btree-title-text').textContent =
        config.type === 'bplus' ? 'B+ Tree Simulator' : 'B-Tree Simulator';

      typeTabs.querySelectorAll('.btree-tab-pill').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.type === config.type);
      });

      orderTabs.querySelectorAll('.btree-tab-pill').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.order, 10) === config.order);
      });

      maxKeysBadge.querySelector('.btree-maxk-val').textContent = String(config.order - 1);
    }

    // ---- Playback Control ----
    function stopPlayback() {
      if (playTimer) {
        clearInterval(playTimer);
        playTimer = null;
      }
    }

    function startPlayback() {
      if (sim.frames.length <= 1) return;
      if (currentFrameIdx >= sim.frames.length - 1) {
        currentFrameIdx = 0;
        renderStep();
      }
      stopPlayback();
      playTimer = setInterval(() => {
        if (currentFrameIdx < sim.frames.length - 1) {
          currentFrameIdx++;
          renderStep();
        } else {
          stopPlayback();
          renderControls(sim.frames[currentFrameIdx]);
        }
      }, 1100);
      renderControls(sim.frames[currentFrameIdx]);
    }

    // ---- Quick Insert ----
    function handleQuickInsert() {
      const added = parseNumberList(quickInput.value);
      if (added.length === 0) return;
      stopPlayback();
      const firstNewKeyIdx = config.keys.length;
      config.keys = config.keys.concat(added);
      quickInput.value = '';
      syncCodeDisplay();
      sim = buildTreeSimulation(config.keys, config.order, config.type);
      currentFrameIdx = sim.keyFirstFrame[firstNewKeyIdx] ?? sim.frames.length - 1;
      renderStep();
    }

    quickInsertBtn.addEventListener('click', handleQuickInsert);
    quickInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleQuickInsert();
      }
    });

    // ---- Edit / Revert & Run Buttons ----
    editBtn.addEventListener('click', async () => {
      stopPlayback();
      isEditing = !isEditing;
      if (isEditing) {
        const height = Math.max(92, scaffold.offsetHeight);
        scaffold.style.display = 'none';
        const currentText = formatConfigText(config);

        try {
          aceContainer.style.display = 'block';
          aceContainer.style.height = height + 'px';
          const editor = await initAceEditor();
          editor.setValue(currentText, -1);
          editor.resize();
          editor.focus();
        } catch (e) {
          aceContainer.style.display = 'none';
          textarea.value = currentText;
          textarea.style.display = 'block';
          textarea.style.height = height + 'px';
          textarea.focus();
        }

        editBtn.innerHTML = `${ICONS.revert} <span>Revert</span>`;
        editBtn.title = 'Revert to original values';
      } else {
        // Revert to original
        aceContainer.style.display = 'none';
        textarea.style.display = 'none';
        scaffold.style.display = '';
        editBtn.innerHTML = `${ICONS.edit} <span>Edit</span>`;
        editBtn.title = 'Edit keys and parameters inline';

        config = parseBTreeInput(initialCode, attrType, parseInt(attrOrder, 10));
        syncCodeDisplay();
        syncToolbarState();
        recomputeSimulation(0);
      }
    });

    runBtn.addEventListener('click', () => {
      stopPlayback();
      if (isEditing) {
        const rawText = aceInstance ? aceInstance.getValue() : textarea.value;
        config = parseBTreeInput(rawText, config.type, config.order);
        syncToolbarState();
      }
      recomputeSimulation(0);
    });

    // ---- Rendering Sub-components ----
    function renderKeyPills(frame) {
      const activeKeyIdx = frame ? frame.keyIdx : -1;
      let html = `<span class="btree-quick-label">Keys:</span>`;
      config.keys.forEach((k, idx) => {
        let cls = 'btree-key-pill';
        if (idx === activeKeyIdx) cls += ' active';
        else if (idx < activeKeyIdx) cls += ' done';
        else cls += ' pending';
        html += `<button type="button" class="${cls}" data-kidx="${idx}" title="Jump to insertion of ${k}">${k}</button>`;
      });
      keyPillsContainer.innerHTML = html;

      keyPillsContainer.querySelectorAll('.btree-key-pill').forEach(btn => {
        btn.addEventListener('click', () => {
          stopPlayback();
          const kIdx = parseInt(btn.dataset.kidx, 10);
          const targetFrame = sim.keyFirstFrame[kIdx];
          if (targetFrame !== undefined) {
            currentFrameIdx = targetFrame;
            renderStep();
          }
        });
      });
    }

    function renderLegend() {
      const bplus = config.type === 'bplus';
      legendStrip.innerHTML = `
        <span class="btree-legend-item"><span class="btree-swatch btree-swatch-hl"></span> Inserted / Updated node</span>
        <span class="btree-legend-item"><span class="btree-swatch btree-swatch-warn"></span> Overflow (&gt; ${config.order - 1} keys, must split)</span>
        <span class="btree-legend-item"><span class="btree-swatch btree-swatch-split"></span> Split result / Promoted</span>
        ${bplus ? `<span class="btree-legend-item"><span class="btree-swatch-link"></span> Sequential leaf link (B+ tree)</span>` : ''}
      `;
    }

    function renderExplanation(frame) {
      if (!frame) {
        explanationCard.className = 'btree-explanation-card';
        explanationCard.innerHTML = `
          <div class="btree-explanation-title">
            <span class="btree-icon">${ICONS.info}</span>
            <span>Ready</span>
          </div>
          <div class="btree-explanation-body">Add keys or click <strong>Run</strong> to step through insertions.</div>
        `;
        return;
      }

      let cardModifier = '';
      let iconHtml = ICONS.info;
      let iconColor = 'var(--bt-primary)';

      if (frame.kind === 'overflow') {
        cardModifier = ' warn';
        iconHtml = ICONS.alert;
        iconColor = 'var(--bt-warn-badge)';
      } else if (frame.kind === 'split') {
        cardModifier = ' split';
        iconHtml = ICONS.check;
        iconColor = 'var(--bt-success-badge)';
      }

      explanationCard.className = `btree-explanation-card${cardModifier}`;
      explanationCard.innerHTML = `
        <div class="btree-explanation-title">
          <span class="btree-icon" style="color:${iconColor};">${iconHtml}</span>
          <span>Step ${frame.stepIndex + 1}: ${frame.title}</span>
        </div>
        <div class="btree-explanation-body">${frame.msg}</div>
      `;
    }

    function renderControls(frame) {
      const total = sim.frames.length;
      const isFirst = currentFrameIdx <= 0;
      const isLast = currentFrameIdx >= total - 1;
      const isPlaying = Boolean(playTimer);

      controlsBar.innerHTML = `
        <div class="btree-step-controls">
          <button type="button" class="btree-btn" data-act="first" title="Jump to First Step" ${isFirst ? 'disabled' : ''}>
            ${ICONS.first} <span>Start</span>
          </button>
          <button type="button" class="btree-btn btree-btn-primary" data-act="prev" title="Previous Step" ${isFirst ? 'disabled' : ''}>
            ${ICONS.stepBack} <span>Previous</span>
          </button>
          <button type="button" class="btree-btn" data-act="play" title="${isPlaying ? 'Pause' : 'Auto-play steps'}" ${total <= 1 ? 'disabled' : ''}>
            ${isPlaying ? ICONS.pause : ICONS.play} <span>${isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button type="button" class="btree-btn btree-btn-primary" data-act="next" title="Next Step" ${isLast ? 'disabled' : ''}>
            <span>Next</span> ${ICONS.stepForward}
          </button>
          <button type="button" class="btree-btn" data-act="last" title="Jump to Final Step" ${isLast ? 'disabled' : ''}>
            <span>End</span> ${ICONS.last}
          </button>
          <span class="btree-step-counter">
            Step <b>${total ? currentFrameIdx + 1 : 0}</b> of ${total}
          </span>
        </div>
        <div class="btree-kpis">
          <div class="btree-kpi-item">
            Height: <span class="btree-kpi-badge btree-kpi-primary">${frame ? frame.height : 0}</span>
          </div>
          <div class="btree-kpi-item">
            Nodes: <span class="btree-kpi-badge btree-kpi-success">${frame ? frame.nodeCount : 0}</span>
          </div>
          <div class="btree-kpi-item">
            Splits: <span class="btree-kpi-badge btree-kpi-warn">${frame ? frame.splitCount : 0}</span>
          </div>
        </div>
      `;

      controlsBar.querySelector('[data-act="first"]').addEventListener('click', () => {
        stopPlayback();
        currentFrameIdx = 0;
        renderStep();
      });

      controlsBar.querySelector('[data-act="prev"]').addEventListener('click', () => {
        stopPlayback();
        if (currentFrameIdx > 0) {
          currentFrameIdx--;
          renderStep();
        }
      });

      controlsBar.querySelector('[data-act="play"]').addEventListener('click', () => {
        if (playTimer) {
          stopPlayback();
          renderControls(sim.frames[currentFrameIdx]);
        } else {
          startPlayback();
        }
      });

      controlsBar.querySelector('[data-act="next"]').addEventListener('click', () => {
        stopPlayback();
        if (currentFrameIdx < sim.frames.length - 1) {
          currentFrameIdx++;
          renderStep();
        }
      });

      controlsBar.querySelector('[data-act="last"]').addEventListener('click', () => {
        stopPlayback();
        currentFrameIdx = Math.max(0, sim.frames.length - 1);
        renderStep();
      });
    }

    function renderStep() {
      const frame = sim.frames[currentFrameIdx] || null;
      renderKeyPills(frame);
      renderTreeSVG(svgEl, frame, config.type === 'bplus', uid);
      renderLegend();
      renderExplanation(frame);
      renderControls(frame);
    }

    function recomputeSimulation(targetIdx = 0) {
      sim = buildTreeSimulation(config.keys, config.order, config.type);
      currentFrameIdx = Math.min(Math.max(0, targetIdx), Math.max(0, sim.frames.length - 1));
      renderStep();
    }

    syncToolbarState();
    renderStep();
  }

  function initBTreeRunners() {
    ensureCSSLoaded();

    const selectors = [
      'code.sourceCode.btree',
      'code.btree',
      'code[check="btree"]',
      'code[data-check="btree"]'
    ];

    const codeElements = document.querySelectorAll(selectors.join(', '));
    codeElements.forEach(codeEl => {
      const scaffold = codeEl.closest('.code-copy-outer-scaffold') || codeEl.closest('.sourceCode') || codeEl.closest('pre');
      if (scaffold && !scaffold.dataset.btreeRunnerInit) {
        setupBTreeBlock(scaffold, codeEl);
      }
    });

    document.querySelectorAll('pre.btree, pre[data-check="btree"], pre[check="btree"], div[data-check="btree"]').forEach(el => {
      const code = el.querySelector('code') || el;
      const scaffold = code.closest('.code-copy-outer-scaffold') || code.closest('.sourceCode') || el;
      if (scaffold && !scaffold.dataset.btreeRunnerInit) {
        setupBTreeBlock(scaffold, code);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBTreeRunners);
  } else {
    initBTreeRunners();
  }
})();
