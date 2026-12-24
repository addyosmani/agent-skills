'use strict';

/**
 * markdown-anchors.js - GitHub-style anchors for a Markdown file, shared by
 * validate-reference-links.js and validate-markdown-links.js.
 */

const fs = require('fs');
const { stripFencedCodeBlocks } = require('./skill-lint');

// GitHub's heading anchor: the rendered text, lowercased, with everything but
// letters, numbers, `_`, `-` and spaces dropped, then spaces turned to hyphens.
function slugify(heading) {
  // One left-to-right pass, so markup inside a code span is left alone: GitHub
  // renders `<dialog>` in a code span as the text <dialog>, which slugs to `dialog`.
  const text = heading.replace(
    /(`+)([\s\S]*?)\1|!?\[([^\]]*)\]\([^)]*\)|<[^>]+>/g,
    (match, ticks, code, linkText) => {
      if (ticks) return code;                      // code spans keep their text as written
      if (linkText !== undefined) return linkText; // links and images keep their text
      return '';                                   // inline HTML renders no text
    }
  );
  return text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}_\- ]/gu, '').replace(/ /g, '-');
}

// The anchors a file produces, outside fenced blocks: the slugs of its ATX
// headings (a repeated slug gets `-1`, `-2`, ... as on GitHub) plus explicit
// `<a id="x">` and `<a name="x">` anchors, which keep their id as written.
function headingAnchors(file) {
  const anchors = new Set();
  const seen = new Map();
  const lines = stripFencedCodeBlocks(fs.readFileSync(file, 'utf8')).split('\n');
  for (const line of lines) {
    const match = line.match(/^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/);
    if (match) {
      const slug = slugify(match[1]);
      let count = seen.get(slug) || 0;
      let anchor = count === 0 ? slug : `${slug}-${count}`;
      while (anchors.has(anchor)) anchor = `${slug}-${++count}`;
      anchors.add(anchor);
      seen.set(slug, count + 1);
    }
    for (const tag of line.matchAll(/<a\b[^>]*>/gi)) {
      for (const attr of tag[0].matchAll(/\s(?:id|name)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
        const id = attr[1] ?? attr[2];
        if (id) anchors.add(id);
      }
    }
  }
  return anchors;
}

module.exports = { slugify, headingAnchors };
