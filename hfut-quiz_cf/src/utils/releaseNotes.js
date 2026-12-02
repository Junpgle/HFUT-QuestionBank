// Release notes come from GitHub through D1. Never inject raw HTML into the DOM.
const allowedTags = new Set([
  'a', 'b', 'blockquote', 'br', 'code', 'del', 'details', 'div', 'em',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'img', 'kbd', 'li',
  'ol', 'p', 'pre', 's', 'span', 'strong', 'sub', 'summary', 'sup',
  'table', 'tbody', 'td', 'th', 'thead', 'tr', 'ul',
]);

function safeUrl(value, image = false) {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value);
    if (url.username || url.password) return undefined;
    if (url.protocol === 'https:' || (!image && url.protocol === 'http:')) return url.href;
  } catch { /* Reject relative, malformed and executable URLs. */ }
  return undefined;
}

// Strict HAST allowlist, run AFTER parsing Markdown and raw HTML. Unknown
// elements and comments are dropped, as are all event/style/id attributes.
export function rehypeSafeReleaseNotes() {
  function clean(node) {
    if (node.type === 'text') return {type: 'text', value: node.value};
    if (node.type !== 'root' && (node.type !== 'element' || !allowedTags.has(node.tagName))) return null;
    const children = (node.children || []).map(clean).filter(Boolean);
    if (node.type === 'root') return {type: 'root', children};
    const source = node.properties || {};
    const properties = {};
    if (node.tagName === 'a') {
      const href = safeUrl(source.href);
      if (href) properties.href = href;
    }
    if (node.tagName === 'img') {
      const src = safeUrl(source.src, true);
      if (!src) return typeof source.alt === 'string' ? {type: 'text', value: source.alt} : null;
      properties.src = src;
      if (typeof source.alt === 'string') properties.alt = source.alt;
    }
    if (['a', 'img'].includes(node.tagName) && typeof source.title === 'string') properties.title = source.title;
    if (node.tagName === 'ol' && Number.isSafeInteger(source.start)) properties.start = source.start;
    if (['td', 'th'].includes(node.tagName) && ['left', 'center', 'right'].includes(source.align)) properties.align = source.align;
    return {type: 'element', tagName: node.tagName, properties, children};
  }
  return tree => clean(tree);
}

const sectionNames = new Set(['新增功能', '新功能', '问题修复', '性能优化', '重大变更', '文档更新', '其他改进', '贡献者', '新贡献者']);

// Accept old D1 notices as well as the original Markdown from new releases.
export function formatReleaseNotes(body) {
  const text = typeof body === 'string' ? body.trim() : '';
  if (!text) return '暂无更新说明。';
  const legacy = !/^#{1,6}\s/m.test(text) && /^• /m.test(text);
  let fence = null;
  return text.split('\n').map(line => {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (marker) {
      if (!fence) fence = marker[1];
      else if (marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = null;
      return line;
    }
    if (fence) return line;
    if (legacy && sectionNames.has(line.trim())) return '\n### ' + line.trim() + '\n';
    if (legacy) line = line.replace(/^• /, '* ');
    const compare = line.match(/^\s*(?:\*\*)?Full Changelog(?:\*\*)?:\s*(https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/compare\/[^\s<>()]+)\s*$/i);
    if (compare) return '\n[查看完整更新日志](' + compare[1] + ')';
    if (/^\s*[-*+] /.test(line)) {
      line = line.replace(/ by @([A-Za-z0-9-]+(?:\[bot\])?) in (https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/(\d+))\s*$/, (_, user, url, number) => {
        const profile = user.replace(/\[bot\]$/, '');
        return ' · [@' + user.replace(/\[/g, '\\[').replace(/\]/g, '\\]') + '](https://github.com/' + profile + ') · [#' + number + '](' + url + ')';
      });
    }
    return line;
  }).join('\n');
}
