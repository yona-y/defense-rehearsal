#!/usr/bin/env python3
"""docx -> markdown 纯文本转换（只依赖标准库）。

用法：
    python scripts/docx2md.py 02-interview/raw/理工科/P01.docx [输出路径]

不装 pandoc 也能跑：直接解 docx 的 word/document.xml，按文档顺序还原
段落与表格，保留原文用词，不做任何润色。
"""

import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


def para_text(p) -> str:
    """把一个 w:p 里的所有文字按顺序拼起来，处理换行与制表符。"""
    buf = []
    for node in p.iter():
        if node.tag == W + "t":
            buf.append(node.text or "")
        elif node.tag == W + "tab":
            buf.append("\t")
        elif node.tag in (W + "br", W + "cr"):
            buf.append("\n")
    return "".join(buf).strip()


def para_style(p) -> str:
    ppr = p.find(W + "pPr")
    if ppr is None:
        return ""
    st = ppr.find(W + "pStyle")
    return st.get(W + "val", "") if st is not None else ""


def table_md(tbl) -> list[str]:
    rows = []
    for tr in tbl.findall(W + "tr"):
        cells = []
        for tc in tr.findall(W + "tc"):
            txt = " ".join(para_text(p) for p in tc.findall(W + "p")).strip()
            cells.append(txt.replace("|", "\\|"))
        rows.append(cells)
    if not rows:
        return []
    width = max(len(r) for r in rows)
    rows = [r + [""] * (width - len(r)) for r in rows]
    out = ["| " + " | ".join(rows[0]) + " |", "|" + "---|" * width]
    for r in rows[1:]:
        out.append("| " + " | ".join(r) + " |")
    return out


def convert(src: Path) -> str:
    with zipfile.ZipFile(src) as z:
        xml = z.read("word/document.xml")
    root = ET.fromstring(xml)
    body = root.find(W + "body")
    lines: list[str] = []
    for child in body:
        if child.tag == W + "p":
            text = para_text(child)
            if not text:
                continue
            style = para_style(child)
            if style.lower().startswith("heading") or style.startswith("a"):
                level = "".join(c for c in style if c.isdigit()) or "2"
                level = level if level.isdigit() and len(level) == 1 else "2"
                lines.append("#" * int(level) + " " + text)
            else:
                lines.append(text)
            lines.append("")
        elif child.tag == W + "tbl":
            md = table_md(child)
            if md:
                lines.extend(md)
                lines.append("")
    return "\n".join(lines).rstrip() + "\n"


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 1
    src = Path(sys.argv[1])
    dst = Path(sys.argv[2]) if len(sys.argv) > 2 else src.with_suffix(".md")
    text = convert(src)
    dst.write_text(text, encoding="utf-8")
    chars = len(text)
    print(f"{src.name} -> {dst}  ({chars} 字)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
