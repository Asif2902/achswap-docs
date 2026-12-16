// Keeps Mermaid diagrams crisp, never clipped, and expandable across viewports.
// - Never forces desktop horizontal overflow (which previously triggered left-edge clipping).
// - Fits wide SVGs cleanly inside the article column via `width: <natural>px; max-width: 100%`.
// - Rounds flowchart node/cluster rectangles consistently to match the site's card radius.
// - Adds a click-to-expand fullscreen zoom lightbox on every Mermaid diagram.
import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';

let activeLightbox = null;

function closeLightbox() {
  if (!activeLightbox) return;
  const {overlay, onKeyDown} = activeLightbox;
  document.removeEventListener('keydown', onKeyDown);
  overlay.remove();
  document.body.style.overflow = '';
  activeLightbox = null;
}

function openLightbox(sourceSvg) {
  closeLightbox();

  const overlay = document.createElement('div');
  overlay.className = 'mm-lightbox';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Expanded diagram view');

  const toolbar = document.createElement('div');
  toolbar.className = 'mm-lightbox__toolbar';

  const title = document.createElement('span');
  title.className = 'mm-lightbox__hint';
  title.textContent = 'Scroll or use controls to inspect · Esc to close';

  const controls = document.createElement('div');
  controls.className = 'mm-lightbox__controls';

  const stage = document.createElement('div');
  stage.className = 'mm-lightbox__stage';

  const clone = sourceSvg.cloneNode(true);
  const naturalW =
    (sourceSvg.viewBox && sourceSvg.viewBox.baseVal && sourceSvg.viewBox.baseVal.width) || 960;
  clone.style.minWidth = '';
  clone.style.maxWidth = 'none';
  clone.style.height = 'auto';

  let scale = 1;
  const fitWidth = Math.max(320, Math.min(window.innerWidth - 96, 1360));
  const baseWidth = Math.min(naturalW, fitWidth);

  function applyZoom() {
    clone.style.width = `${Math.round(baseWidth * scale)}px`;
    zoomLabel.textContent = `${Math.round(scale * 100)}%`;
  }

  function makeBtn(label, aria, onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mm-lightbox__btn';
    btn.textContent = label;
    btn.setAttribute('aria-label', aria);
    btn.addEventListener('click', onClick);
    return btn;
  }

  const zoomOutBtn = makeBtn('−', 'Zoom out', () => {
    scale = Math.max(0.5, Number((scale - 0.25).toFixed(2)));
    applyZoom();
  });
  const zoomLabel = document.createElement('span');
  zoomLabel.className = 'mm-lightbox__zoom';
  const zoomInBtn = makeBtn('+', 'Zoom in', () => {
    scale = Math.min(3, Number((scale + 0.25).toFixed(2)));
    applyZoom();
  });
  const resetBtn = makeBtn('Fit', 'Reset zoom', () => {
    scale = 1;
    applyZoom();
  });
  const closeBtn = makeBtn('✕', 'Close diagram view', closeLightbox);

  controls.append(zoomOutBtn, zoomLabel, zoomInBtn, resetBtn, closeBtn);
  toolbar.append(title, controls);
  stage.appendChild(clone);
  overlay.append(toolbar, stage);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target === stage) closeLightbox();
  });

  const onKeyDown = (e) => {
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === '+' || e.key === '=') {
      scale = Math.min(3, Number((scale + 0.25).toFixed(2)));
      applyZoom();
    } else if (e.key === '-') {
      scale = Math.max(0.5, Number((scale - 0.25).toFixed(2)));
      applyZoom();
    } else if (e.key === '0') {
      scale = 1;
      applyZoom();
    }
  };

  applyZoom();
  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', onKeyDown);
  activeLightbox = {overlay, onKeyDown};
}

function fit(svg) {
  const width = svg.viewBox && svg.viewBox.baseVal ? svg.viewBox.baseVal.width : 0;
  if (width > 0) {
    // Render at natural width up to 100% of the container — never clip left or right.
    svg.style.width = `${Math.round(width)}px`;
    svg.style.minWidth = '';
    svg.style.maxWidth = '100%';
    svg.style.height = 'auto';
  }

  svg.querySelectorAll('.node rect').forEach((rect) => {
    rect.setAttribute('rx', '10');
    rect.setAttribute('ry', '10');
  });
  svg.querySelectorAll('.cluster rect').forEach((rect) => {
    rect.setAttribute('rx', '12');
    rect.setAttribute('ry', '12');
  });
  svg.querySelectorAll('rect.actor').forEach((rect) => {
    rect.setAttribute('rx', '8');
    rect.setAttribute('ry', '8');
  });

  const container = svg.closest('.docusaurus-mermaid-container');
  if (container && !container.dataset.mmEnhanced) {
    container.dataset.mmEnhanced = '1';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mm-expand-btn';
    btn.textContent = 'Expand';
    btn.setAttribute('aria-label', 'Expand diagram');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const liveSvg = container.querySelector('svg');
      if (liveSvg) openLightbox(liveSvg);
    });
    container.appendChild(btn);

    svg.style.cursor = 'zoom-in';
    svg.addEventListener('click', () => openLightbox(svg));
  }
}

function scan(root) {
  root.querySelectorAll('.docusaurus-mermaid-container svg').forEach(fit);
}

if (ExecutionEnvironment.canUseDOM) {
  new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches && node.matches('.docusaurus-mermaid-container svg')) fit(node);
        else if (node.querySelectorAll) scan(node);
      }
    }
  }).observe(document.documentElement, {childList: true, subtree: true});
}

export function onRouteDidUpdate() {
  if (ExecutionEnvironment.canUseDOM) {
    closeLightbox();
    scan(document);
  }
}
