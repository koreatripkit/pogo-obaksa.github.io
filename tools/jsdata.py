"""data/*.js 리터럴만 읽는 작은 파서.

이 저장소의 데이터 파일(data/raids.js, data/types.js, data/pokedex.js …)은
브라우저용 JS 파일이지만 값 자체는 전부 리터럴(객체·배열·문자열·숫자)이다.
빌드 도구가 Node 없이 그 값을 그대로 읽을 수 있도록, 리터럴 문법만 해석하는
최소 파서를 둔다. 함수 본문·연산자는 해석하지 않는다.

지원 문법
  - 객체 리터럴 { key: value, 'key': value, 1.5: value }  (따옴표 없는 키 허용)
  - 배열 [ value, ... ]
  - 문자열 '...' "..."  (\\n \\' \\" \\\\ 이스케이프)
  - 숫자 12, 1.5, .5, -3
  - true / false / null / undefined
  - 함수 호출 C('a','b',...)  → {'__call__': 'C', 'args': [...]}
  - // 줄 주석, /* 블록 주석 */, 마지막 원소 뒤 쉼표
"""

import re


class JsParseError(ValueError):
    pass


_IDENT_RE = re.compile(r'[A-Za-z_$][A-Za-z0-9_$]*')
_NUM_RE = re.compile(r'-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?')


class Parser:
    def __init__(self, text, pos=0):
        self.s = text
        self.i = pos
        self.n = len(text)

    # ── 저수준 ────────────────────────────────────────────
    def skip_ws(self):
        s, n = self.s, self.n
        while self.i < n:
            c = s[self.i]
            if c in ' \t\r\n\ufeff':
                self.i += 1
            elif c == '/' and self.i + 1 < n and s[self.i + 1] == '/':
                j = s.find('\n', self.i)
                self.i = n if j < 0 else j + 1
            elif c == '/' and self.i + 1 < n and s[self.i + 1] == '*':
                j = s.find('*/', self.i + 2)
                if j < 0:
                    raise JsParseError('닫히지 않은 블록 주석')
                self.i = j + 2
            else:
                break

    def peek(self):
        self.skip_ws()
        return self.s[self.i] if self.i < self.n else ''

    def expect(self, ch):
        if self.peek() != ch:
            raise JsParseError('%d 위치에서 %r 기대, %r 발견' % (self.i, ch, self.s[self.i:self.i + 30]))
        self.i += 1

    def read_string(self):
        s, n = self.s, self.n
        quote = s[self.i]
        self.i += 1
        out = []
        while self.i < n:
            c = s[self.i]
            if c == '\\':
                nxt = s[self.i + 1]
                if nxt == 'n':
                    out.append('\n')
                elif nxt == 't':
                    out.append('\t')
                elif nxt == 'r':
                    out.append('\r')
                elif nxt == 'u':
                    out.append(chr(int(s[self.i + 2:self.i + 6], 16)))
                    self.i += 4
                else:
                    out.append(nxt)
                self.i += 2
                continue
            if c == quote:
                self.i += 1
                return ''.join(out)
            out.append(c)
            self.i += 1
        raise JsParseError('닫히지 않은 문자열')

    # ── 값 ────────────────────────────────────────────────
    def parse_value(self):
        c = self.peek()
        if c == '{':
            return self.parse_object()
        if c == '[':
            return self.parse_array()
        if c in '"\'':
            return self.read_string()
        m = _NUM_RE.match(self.s, self.i)
        if m and (c.isdigit() or c in '-.' or c == '+'):
            self.i = m.end()
            txt = m.group(0)
            return float(txt) if ('.' in txt or 'e' in txt or 'E' in txt) else int(txt)
        m = _IDENT_RE.match(self.s, self.i)
        if m:
            word = m.group(0)
            self.i = m.end()
            if word == 'true':
                return True
            if word == 'false':
                return False
            if word in ('null', 'undefined'):
                return None
            if self.peek() == '(':                 # 함수 호출 — 인자만 남긴다
                self.i += 1
                args = []
                while True:
                    if self.peek() == ')':
                        self.i += 1
                        break
                    args.append(self.parse_value())
                    if self.peek() == ',':
                        self.i += 1
                return {'__call__': word, 'args': args}
            return {'__ident__': word}
        raise JsParseError('%d 위치에서 값을 해석할 수 없다: %r' % (self.i, self.s[self.i:self.i + 30]))

    def parse_object(self):
        self.expect('{')
        out = {}
        while True:
            c = self.peek()
            if c == '}':
                self.i += 1
                return out
            if c in '"\'':
                key = self.read_string()
            else:
                m = _NUM_RE.match(self.s, self.i)
                if m and (c.isdigit() or c in '-.'):
                    self.i = m.end()
                    txt = m.group(0)
                    key = float(txt) if ('.' in txt) else int(txt)
                else:
                    m = _IDENT_RE.match(self.s, self.i)
                    if not m:
                        raise JsParseError('%d 위치에서 키를 해석할 수 없다' % self.i)
                    key = m.group(0)
                    self.i = m.end()
            self.expect(':')
            out[key] = self.parse_value()
            if self.peek() == ',':
                self.i += 1
            elif self.peek() == '}':
                self.i += 1
                return out
            else:
                raise JsParseError('%d 위치: 객체 구분자 오류' % self.i)

    def parse_array(self):
        self.expect('[')
        out = []
        while True:
            c = self.peek()
            if c == ']':
                self.i += 1
                return out
            out.append(self.parse_value())
            if self.peek() == ',':
                self.i += 1
            elif self.peek() == ']':
                self.i += 1
                return out
            else:
                raise JsParseError('%d 위치: 배열 구분자 오류' % self.i)


def read_literal(src, name, start=0):
    """`var NAME = …` / `window.NAME = …` / `NAME = …` 뒤의 리터럴을 읽는다."""
    pat = re.compile(r'\b' + re.escape(name) + r'\s*=\s*')
    m = pat.search(src, start)
    if not m:
        raise JsParseError('%s 대입문을 찾을 수 없다' % name)
    return Parser(src, m.end()).parse_value()
