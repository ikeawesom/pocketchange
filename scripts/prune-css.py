"""Remove CSS rules whose every selector references one of the given dead classes.
Usage: python scripts/prune-css.py <file.css> class1 class2 ...  (handles one level of @media nesting)."""
import re, sys

def prune(text, dead):
    pat = re.compile(r'\.(%s)(?![\w-])' % '|'.join(map(re.escape, dead)))
    out, i, n = [], 0, len(text)
    while i < n:
        j = text.find('{', i)
        if j < 0:
            out.append(text[i:]); break
        depth, k = 1, j + 1
        while depth:
            if text[k] == '{': depth += 1
            elif text[k] == '}': depth -= 1
            k += 1
        head, body = text[i:j], text[j + 1:k - 1]
        sel = re.sub(r'/\*.*?\*/', '', head, flags=re.S).strip()
        if sel.startswith('@'):
            inner = prune(body, dead)
            if inner.strip():
                out.append(head + '{' + inner + '}')
            else:
                out.append(head[: len(head) - len(head.lstrip())])
        elif sel and all(pat.search(s) for s in sel.split(',')):
            out.append(head[: len(head) - len(head.lstrip())].rstrip(' ') if False else '')
        else:
            out.append(head + '{' + body + '}')
        i = k
    return re.sub(r'\n{3,}', '\n\n', ''.join(out))

if __name__ == '__main__':
    f, dead = sys.argv[1], sys.argv[2:]
    s = open(f, encoding='utf-8').read()
    open(f, 'w', encoding='utf-8').write(prune(s, dead))
