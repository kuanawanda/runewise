/** Common Markdown envelope for every subject: flat front matter, heading,
 * reviewer notes and line numbers. Subject parsers own their script grammar. */
export function lessonMarkdown(md: string) {
  const errors: string[] = [], fm: Record<string, string> = {};
  const text = md.replace(/\r\n/g, '\n');
  const match = text.match(/^---\n([\s\S]*?)\n---\n?/);
  let body = text, offset = 0;
  if (!match) errors.push('missing front matter (the block between --- lines at the top)');
  else {
    match[1]!.split('\n').forEach((line, i) => {
      if (!line.trim()) return;
      const kv = line.match(/^([A-Za-z]+):\s*(.*)$/);
      if (!kv) { errors.push(`line ${i + 2}: front matter uses "key: value"`); return; }
      if (kv[1]! in fm) errors.push(`line ${i + 2}: duplicate front matter "${kv[1]}"`);
      fm[kv[1]!] = kv[2]!.trim();
    });
    body = text.slice(match[0].length);
    offset = match[0].split('\n').length - 1;
  }
  for (const key of ['id', 'title', 'chapter', 'order', 'skill']) if (!fm[key]) errors.push(`front matter is missing "${key}"`);
  const lines = body.split('\n');
  const heading = (lines.find(l => /^# /.test(l)) ?? '').replace(/^# /, '').trim();
  const firstSection = lines.findIndex(l => /^## /.test(l));
  const notes = lines.slice(0, firstSection < 0 ? lines.length : firstSection).filter(l => !/^# /.test(l)).join('\n').trim();
  return { fm, lines, offset, heading, notes, errors };
}
