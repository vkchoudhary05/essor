import React from 'react';

/**
 * Shows a markdown-lite guidance answer (from the AI service or its built-in
 * knowledge bank) as clean text: "###" becomes a heading, "• **Title**:" starts
 * a section, "-" / "•" / "1." lines become list items, and **bold** is rendered
 * instead of printing the asterisks. Any stray markdown symbols are dropped.
 */

type Block =
  | { kind: 'heading'; text: string }
  | { kind: 'para'; text: string }
  | { kind: 'section'; title: string; lead?: string; items: Item[] }
  | { kind: 'list'; items: Item[] };

type Item = { text: string; number?: string; nested: boolean };

const cleanStray = (text: string) => text.replace(/^#+\s*/, '').replace(/\*/g, '').replace(/`/g, '').trim();

/** Renders **bold** runs; anything else is plain text with stray symbols removed. */
const Inline: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
      /^\*\*[^*]+\*\*$/.test(part) ? (
        <strong key={index} className="font-bold" style={{ color: '#012B53' }}>
          {part.slice(2, -2)}
        </strong>
      ) : (
        <React.Fragment key={index}>{part.replace(/\*/g, '').replace(/`/g, '')}</React.Fragment>
      )
    )}
  </>
);

const parse = (raw: string): Block[] => {
  const blocks: Block[] = [];
  let current: Extract<Block, { kind: 'section' | 'list' }> | null = null;

  for (const line of raw.replace(/\r/g, '').split('\n')) {
    if (!line.trim()) continue;
    const indent = line.length - line.trimStart().length;
    const text = line.trim();

    if (/^#{1,6}\s/.test(text)) {
      blocks.push({ kind: 'heading', text: cleanStray(text) });
      current = null;
      continue;
    }

    const bullet = text.match(/^(?:[•\-*]|(\d+)[.)])\s+(.*)$/);
    // A top-level item that is just a bold title ("• **HACCP**:" or "1. **Title**:") opens a section.
    if (bullet && indent === 0) {
      const sectionTitle = bullet[2].match(/^\*\*(.+?)\*\*\s*:?\s*(.*)$/);
      if (sectionTitle) {
        const section: Block = {
          kind: 'section',
          title: cleanStray(sectionTitle[1]).replace(/:$/, ''),
          lead: sectionTitle[2] ? sectionTitle[2] : undefined,
          items: [],
        };
        blocks.push(section);
        current = section;
        continue;
      }
    }

    if (bullet) {
      const item: Item = { text: bullet[2], number: bullet[1], nested: indent > 0 };
      if (current && (indent > 0 || current.kind === 'list')) current.items.push(item);
      else {
        const list: Block = { kind: 'list', items: [item] };
        blocks.push(list);
        current = list;
      }
      continue;
    }

    // Plain text indented under a section belongs to that section.
    if (current?.kind === 'section' && indent > 0) {
      current.lead = current.lead ? `${current.lead} ${text}` : text;
      continue;
    }
    blocks.push({ kind: 'para', text });
    current = null;
  }
  return blocks;
};

const ItemRow: React.FC<{ item: Item }> = ({ item }) => (
  <li className="flex items-start gap-2.5">
    {item.number ? (
      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#0C5A91]/10 text-[11px] font-bold text-[#0C5A91]">
        {item.number}
      </span>
    ) : (
      <span className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#75B72B]" aria-hidden="true" />
    )}
    <span className="flex-1" style={{ color: '#334155' }}>
      <Inline text={item.text} />
    </span>
  </li>
);

export const FormattedAnswer: React.FC<{ raw: string; className?: string }> = ({ raw, className = '' }) => {
  const blocks = parse(raw);
  return (
    <div className={`space-y-3 text-sm leading-relaxed ${className}`} style={{ color: '#334155' }}>
      {blocks.map((block, index) => {
        if (block.kind === 'heading') {
          return (
            <h3 key={index} className="text-base font-black sm:text-lg" style={{ color: '#012B53' }}>
              {block.text}
            </h3>
          );
        }
        if (block.kind === 'para') {
          return (
            <p key={index} style={{ color: '#334155' }}>
              <Inline text={block.text} />
            </p>
          );
        }
        if (block.kind === 'list') {
          return (
            <ul key={index} className="space-y-1.5">
              {block.items.map((item, i) => <ItemRow key={i} item={item} />)}
            </ul>
          );
        }
        return (
          <div key={index} className="rounded-xl border border-slate-200 border-l-4 border-l-[#3E7D25] bg-slate-50/70 px-4 py-3">
            <p className="text-sm font-bold" style={{ color: '#012B53' }}>{block.title}</p>
            {block.lead && (
              <p className="mt-1" style={{ color: '#334155' }}>
                <Inline text={block.lead} />
              </p>
            )}
            {block.items.length > 0 && (
              <ul className="mt-2 space-y-1.5">
                {block.items.map((item, i) => <ItemRow key={i} item={item} />)}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default FormattedAnswer;
