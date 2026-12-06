// Keeps Mermaid diagrams crisp and readable across viewports.
// - On narrow screens, gives wide diagrams a minimum width of 72% of their natural size so labels
//   stay legible and scroll horizontally inside the framed container instead of shrinking to microscopic text.
// - Rounds flowchart node and cluster rectangles consistently so diagrams match the site's card radius.
import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';

const MIN_SCALE = 0.72;

function fit(svg) {
  const width = svg.viewBox && svg.viewBox.baseVal ? svg.viewBox.baseVal.width : 0;
  if (width > 0) {
    svg.style.minWidth = `${Math.round(Math.min(width, Math.max(width * MIN_SCALE, 300)))}px`;
    svg.style.maxWidth = `${Math.round(Math.max(width, 640))}px`;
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
  if (ExecutionEnvironment.canUseDOM) scan(document);
}
