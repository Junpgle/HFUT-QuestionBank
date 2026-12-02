import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import {formatReleaseNotes, rehypeSafeReleaseNotes} from './releaseNotes.js';

const render = body => renderToStaticMarkup(React.createElement(ReactMarkdown, {
  remarkPlugins: [remarkGfm],
  rehypePlugins: [rehypeRaw, rehypeSafeReleaseNotes],
}, formatReleaseNotes(body)));

test('GitHub Release 保留 Markdown、贡献者、PR 与完整日志链接，隐藏 HTML 注释', () => {
  const html = render('## 5.31.0\n\n<!-- Release notes generated using configuration -->\n\n### 新功能\n* **题库速览** by @Junpgle in https://github.com/Junpgle/HFUT-QuestionBank/pull/91\n\n**Full Changelog**: https://github.com/Junpgle/HFUT-QuestionBank/compare/v5.30.1...v5.31.0');
  assert.match(html, /<h3>新功能<\/h3>/);
  assert.match(html, /<strong>题库速览<\/strong>/);
  assert.match(html, /href="https:\/\/github.com\/Junpgle">?@Junpgle/);
  assert.match(html, /pull\/91">#91/);
  assert.match(html, /查看完整更新日志/);
  assert.doesNotMatch(html, /Release notes generated/);
});

test('安全 HTML、GFM 表格、图片及旧版纯文本日志可正常展示', () => {
  const html = render('<details><summary>详细说明</summary><p><b>更新</b> <img src="https://example.com/a.png" alt="图"></p></details>\n\n| A | B |\n| --- | --- |\n| 1 | 2 |');
  assert.match(html, /<details><summary>详细说明<\/summary>/);
  assert.match(html, /<b>更新<\/b>/);
  assert.match(html, /<img[^>]+src="https:\/\/example.com\/a.png"/);
  assert.match(html, /<table>/);
  assert.match(render('<!-- internal -->\n\n新功能\n• 题库速览'), /<h3>新功能<\/h3>[\s\S]*<li>题库速览<\/li>/);
  assert.equal(formatReleaseNotes('  '), '暂无更新说明。');
});

test('剥离危险元素、事件、样式、DOM 污染属性和危险 URL', () => {
  const html = render('<div id="app" style="position:fixed" onclick="alert(1)"><script>alert(1)</script><iframe src="https://example.com"></iframe><svg><a href="javascript:alert(1)">bad</a></svg><a href="javascript:alert(1)" onmouseover="alert(1)">危险链接</a><img src="data:image/svg+xml,evil" onerror="alert(1)" alt="图片"></div>\n\n[危险 Markdown](javascript:alert%281%29)');
  assert.doesNotMatch(html, /<script|<iframe|<svg|onclick|onmouseover|onerror|javascript:|data:image|style=|id="app"|alert\(1\)/i);
  assert.match(html, /危险链接/);
  assert.match(html, /危险 Markdown/);
});
