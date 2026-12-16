"""Wiki 页面 frontmatter 的 Pydantic 校验模型。

用法：
    python schema.py wiki/my-research/
    python schema.py wiki/my-research/entities/alpha-corp.md

Agent 在 ingest 完成后应自动运行校验。lint 操作也会调用。
"""

from __future__ import annotations

import json
import re
import sys
import tempfile
from collections import Counter
from datetime import date
from enum import Enum
from pathlib import Path
from typing import Any, Optional, Union

import yaml
from pydantic import BaseModel, Field, field_validator, model_validator


# ── 枚举 ──────────────────────────────────────────────────

class PageType(str, Enum):
    source = "source"
    entity = "entity"          # subtype: institution | instrument | indicator
    concept = "concept"        # 机制 / 框架
    event = "event"            # T4 事件
    analysis = "analysis"      # 派生视图 / 研究课题
    mental_model = "mental-model"
    ontology = "ontology"      # 领域本体契约页（_ontology.md）


class Confidence(str, Enum):
    high = "high"
    medium = "medium"
    low = "low"
    contested = "contested"


class SourceType(str, Enum):
    primary = "一手"
    authoritative_secondary = "二手·权威"
    secondary = "二手"
    hearsay = "转述"
    inference = "推断"
    oral = "口述"


# ── 关系 ──────────────────────────────────────────────────

class Relation(BaseModel):
    """页面间的类型化关系。"""
    target: str                             # 目标页面 slug
    type: str                               # 关系类型

    @field_validator("type")
    @classmethod
    def known_type(cls, v: str) -> str:
        """建议使用标准关系类型，但不强制。"""
        standard = {
            "part_of", "manages", "regulated_by", "competes_with",
            "implements", "derived_from", "contradicts", "influenced_by",
            "applies_to", "supplies", "subsidiary_of", "contrasted_with",
        }
        if v not in standard:
            import warnings
            warnings.warn(
                f"非标准关系类型 '{v}'（允许使用，但建议对齐标准类型：{', '.join(sorted(standard))}）",
                stacklevel=2,
            )
        return v


# ── 三重验证（cognitive 类型专用）──────────────────────────

class MentalModelVerification(BaseModel):
    """心智模型的三重验证结果。"""
    cross_domain: bool = False              # 跨域复现
    generative: bool = False                # 有生成力
    exclusive: bool = False                 # 有排他性
    domains: list[str] = Field(default_factory=list)  # 出现过的领域


# ── 页面基类 ──────────────────────────────────────────────

class BasePage(BaseModel):
    """所有页面的公共字段。"""
    title: str
    type: PageType
    created: Union[str, date]               # YYYY-MM-DD（YAML 可能解析为 date 对象）
    updated: Union[str, date]               # YYYY-MM-DD
    sources: list[str] = Field(default_factory=list)
    confidence: Confidence = Confidence.high

    @field_validator("created", "updated", mode="before")
    @classmethod
    def coerce_date(cls, v: Any) -> str:
        """YAML 会把 2026-04-07 自动解析为 datetime.date，统一转为 str。"""
        if isinstance(v, date):
            return v.isoformat()
        if isinstance(v, str):
            try:
                date.fromisoformat(v)
            except ValueError:
                raise ValueError(f"日期必须为 YYYY-MM-DD 格式: {v}")
            return v
        raise ValueError(f"日期类型错误: {type(v)}")


class SourcePage(BasePage):
    """source 类型页面。"""
    type: PageType = PageType.source
    source_type: SourceType
    source_origin: str                      # 来源出处
    source_date: Union[str, date]           # 原始材料日期
    source_url: str = ""                    # 来源 URL

    @field_validator("source_date", mode="before")
    @classmethod
    def coerce_source_date(cls, v: Any) -> str:
        if isinstance(v, date):
            return v.isoformat()
        return v

    @model_validator(mode="after")
    def sources_should_be_empty(self) -> "SourcePage":
        if self.sources:
            raise ValueError("source 类型页面的 sources 应为空列表")
        return self


class DataPage(BasePage):
    """entity / concept / analysis 页面。
    结构化数据（data/history）存在 data.db 中，不在 frontmatter。
    relations 保留在 frontmatter（Obsidian wikilink 渲染），同时写入 data.db。
    """
    relations: list[Relation] = Field(default_factory=list)

    @model_validator(mode="after")
    def sources_not_empty(self) -> "DataPage":
        if self.type != PageType.source and not self.sources:
            raise ValueError(f"{self.type.value} 类型页面的 sources 不能为空")
        return self


class MentalModelPage(BasePage):
    """mental-model 类型页面（cognitive wiki 专用）。"""
    type: PageType = PageType.mental_model
    verification: Optional[MentalModelVerification] = None
    relations: list[Relation] = Field(default_factory=list)


class EntityPage(DataPage):
    """entity 页面（机构/工具/指标）。subtype 细分；时态字段可选（写入 data.db）。
    制度类 subtype 另有 R9 设立依据必填（anchor:/ground:，标量 wikilink），见 _check_r9。"""
    type: PageType = PageType.entity
    subtype: Optional[str] = None             # institution | instrument | indicator
    aliases: list[str] = Field(default_factory=list)


class ConceptPage(DataPage):
    """concept（机制/框架）页面。T2 耐用逻辑用 durability/preconditions/falsifiable_by。"""
    type: PageType = PageType.concept
    durability: Optional[str] = None          # high | medium | low
    preconditions: list[str] = Field(default_factory=list)
    falsifiable_by: list[str] = Field(default_factory=list)
    is_current: bool = True
    valid_to: Optional[Union[str, date]] = None


class EventPage(BasePage):
    """event 页面（T4）。append-only，记录状态切换的盖章者。"""
    type: PageType = PageType.event
    event_date: Union[str, date]
    actor: Optional[str] = None
    relations: list[Relation] = Field(default_factory=list)

    @field_validator("event_date", mode="before")
    @classmethod
    def coerce_event_date(cls, v: Any) -> str:
        if isinstance(v, date):
            return v.isoformat()
        return v


# ── 解析与校验 ────────────────────────────────────────────

def parse_frontmatter(path: Path) -> dict[str, Any]:
    """从 markdown 文件中提取 YAML frontmatter。"""
    return _read_page(path)[0]


def _read_page(path: Path) -> tuple[dict[str, Any], str]:
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---"):
        raise ValueError(f"页面缺少 YAML frontmatter: {path}")
    parts = text.split("---", 2)
    if len(parts) < 3:
        raise ValueError(f"YAML frontmatter 格式错误: {path}")
    return yaml.safe_load(parts[1]) or {}, parts[2]


# ── R9 设立依据（宪法第五编第九条，批·硬）──────────────────
# 口径与生效日来自实例配置 anchor_required: {subtypes: [...], since: "YYYY-MM-DD"}
# （环 1a 判据数据，引擎不硬编码制度类清单；realm 落表后改契约驱动，见 ROADMAP 0.5.0）。
# created >= since 才硬拦——落地即生效、不溯及存量，存量黄由 patrol 巡检。

_ANCHOR_CFG: dict[str, dict] = {}


def _anchor_required_for(path: Path) -> dict:
    key = str(path.resolve().parent)
    if key not in _ANCHOR_CFG:
        try:
            sys.path.insert(0, str(Path(__file__).resolve().parent))
            import instance  # noqa: PLC0415
            _ANCHOR_CFG[key] = instance.load(path).get("anchor_required") or {}
        except Exception:
            _ANCHOR_CFG[key] = {}
    return _ANCHOR_CFG[key]


def _check_r9(path: Path, fm: dict[str, Any]) -> str:
    """制度类 entity 新页必填 anchor:/ground:。返回空串 = 通过。"""
    req = _anchor_required_for(path)
    subtypes = set(req.get("subtypes") or [])
    subtype = str(fm.get("subtype") or "")
    if not subtypes or subtype not in subtypes:
        return ""
    since = str(req.get("since") or "")
    created = str(fm.get("created") or "")
    if since and created and created < since:
        return ""
    missing = [k for k in ("anchor", "ground") if not str(fm.get(k) or "").strip()]
    if missing:
        return (f"R9 设立依据: 制度实体（subtype={subtype}）新页必填 {'、'.join(missing)}"
                "——anchor=这类东西凭什么存在（界Ⅳ来源页），ground=这一家凭什么有此身份（T4 事件页）")
    return ""


def validate_page(path: Path) -> tuple[bool, str]:
    """校验单个页面。返回 (通过?, 消息)。"""
    # Folder notes (type starts with _) are navigation aids, skip validation
    raw = path.read_text(encoding="utf-8")
    if raw.startswith("---"):
        parts = raw.split("---", 2)
        if len(parts) >= 3:
            try:
                _fm = yaml.safe_load(parts[1]) or {}
                if str(_fm.get("type", "")).startswith("_"):
                    return True, "OK (folder note, skipped)"
            except Exception:
                pass

    try:
        fm = parse_frontmatter(path)
    except Exception as e:
        return False, f"PARSE ERROR: {e}"

    page_type = fm.get("type", "")
    warnings_list: list[str] = []

    # data/history 应在 data.db 中，不在 frontmatter
    if "data" in fm and fm["data"]:
        warnings_list.append("MIGRATE: frontmatter 中有 data 字段，应迁移到 data.db（python store.py init）")
    if "history" in fm and fm["history"]:
        warnings_list.append("MIGRATE: frontmatter 中有 history 字段，应迁移到 data.db")

    # 从 fm 中移除 data/history 避免 Pydantic 报错（模型已不包含这些字段）
    fm_clean = {k: v for k, v in fm.items() if k not in ("data", "history")}

    try:
        if page_type == "ontology":
            return True, "OK (ontology contract, skipped)"
        elif page_type == "source":
            SourcePage(**fm_clean)
        elif page_type == "mental-model":
            MentalModelPage(**fm_clean)
        elif page_type == "event":
            EventPage(**fm_clean)
        elif page_type == "entity":
            EntityPage(**fm_clean)
        elif page_type == "concept":
            ConceptPage(**fm_clean)
        elif page_type == "analysis":
            DataPage(**fm_clean)
        else:
            return False, f"UNKNOWN TYPE: {page_type}"
        if page_type == "entity":
            r9 = _check_r9(path, fm)
            if r9:
                return False, r9
        if warnings_list:
            return True, "OK ( " + "; ".join(warnings_list) + ")"
        return True, "OK"
    except Exception as e:
        return False, f"VALIDATION ERROR: {e}"


def _node_subdirs(wiki_dir: Path) -> list[Path]:
    """领域无关：扫描 wiki 下所有非隐藏子目录（机构/工具/指标/机制/事件/分析/来源 等任意命名）。"""
    return sorted(p for p in wiki_dir.iterdir()
                  if p.is_dir() and not p.name.startswith(".") and not p.name.startswith("_"))


def validate_wiki(wiki_dir: Path) -> list[tuple[str, bool, str]]:
    """校验整个 wiki 目录。返回 [(文件名, 通过?, 消息)]。"""
    results = []
    for d in _node_subdirs(wiki_dir):
        for f in sorted(d.glob("*.md")):
            if f.name.startswith("_"):
                continue
            ok, msg = validate_page(f)
            rel = f.relative_to(wiki_dir)
            results.append((str(rel), ok, msg))
    return results


# ── Report 数据提取 ──────────────────────────────────────


def _extract_wikilinks(body: str) -> list[str]:
    """提取正文中的 [[slug]] 或 [[slug|display]] 链接。"""
    return re.findall(r"\[\[([^\]|]+)(?:\|[^\]]+)?\]\]", body)

def _excerpt(body: str) -> str:
    """只取第一段短文本，图谱不复制全文或嵌入 Markdown 里的 HTML。"""
    for block in re.split(r"\n\s*\n", body.strip()):
        lines = [line.strip() for line in block.splitlines()
                 if not line.lstrip().startswith(("#", "|", "```", "<", "[["))]
        text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", " ".join(lines))
        text = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]+)\]\]", r"\1", text)
        text = text.replace("**", "").replace("`", "").strip()
        if text:
            return text[:160] + ("…" if len(text) > 160 else "")
    return ""


def collect_report_data(wiki_dir: Path) -> dict[str, Any]:
    """扫描 wiki 目录，提取完整的报告数据。"""
    meta_path = wiki_dir / "meta.yaml"
    meta = {}
    if meta_path.exists():
        meta = yaml.safe_load(meta_path.read_text(encoding="utf-8")) or {}

    nodes: list[dict] = []
    edges: list[dict] = []
    data_rows: list[dict] = []
    type_counts: Counter = Counter()
    confidence_counts: Counter = Counter()
    contested_pages: list[str] = []
    inlink_counts: Counter = Counter()
    page_slugs: set[str] = set()
    freshness: list[dict] = []

    # 领域无关：扫描所有节点子目录（机构/工具/指标/机制/事件/分析/来源 等任意命名）
    for d in _node_subdirs(wiki_dir):
        for f in sorted(d.glob("*.md")):
            if f.name.startswith("_"):
                continue
            slug = f.stem
            rel_path = f.relative_to(wiki_dir).as_posix()

            try:
                fm, body = _read_page(f)
            except Exception:
                continue

            if not isinstance(fm, dict):
                continue
            page_slugs.add(slug)
            page_type = str(fm.get("type") or "unknown")
            subtype = fm.get("subtype", "")
            confidence = str(fm.get("confidence") or "unknown")
            title = str(fm.get("title") or slug)
            updated = str(fm.get("updated", ""))

            type_counts[page_type] += 1
            confidence_counts[confidence] += 1

            if confidence == "contested":
                contested_pages.append(rel_path)

            nodes.append({
                "id": slug,
                "label": title,
                "type": page_type,
                "subtype": subtype,
                "excerpt": _excerpt(body),
                "source_date": str(fm.get("source_date") or ""),
                "event_date": str(fm.get("event_date") or ""),
                "source_url": fm.get("source_url") or "",
                "confidence": confidence,
                "updated": updated,
                "path": rel_path,
            })

            freshness.append({"slug": slug, "updated": updated, "type": page_type})

            # 关系 → 边
            for rel in fm.get("relations") or []:
                if not isinstance(rel, dict):
                    continue
                target = str(rel.get("target") or "")
                rel_type = str(rel.get("type") or "")
                if target:
                    edges.append({
                        "from": slug,
                        "to": target,
                        "label": rel_type,
                    })

            # 正文 wikilinks → 入链统计
            for linked_slug in _extract_wikilinks(body):
                inlink_counts[linked_slug] += 1

    by_slug = {n["id"]: n for n in nodes}

    # 从 data.db 读取结构化数据（唯一数据源）
    db_path = wiki_dir / "data.db"
    if db_path.exists():
        import sqlite3 as _sqlite3
        _conn = _sqlite3.connect(str(db_path))
        _conn.row_factory = _sqlite3.Row
        rows = _conn.execute("""
            SELECT d.*, COALESCE(p.title, d.page_slug) AS page_title
            FROM data_points d LEFT JOIN pages p ON p.slug = d.page_slug
            ORDER BY d.page_slug, d.field, d.period, d.recorded_at, d.source_slug
        """)
        for r in rows:
            page_title = r["page_title"]
            data_rows.append({
                "page": page_title, "slug": r["page_slug"], "field": r["field"],
                "value": r["value"], "unit": r["unit"], "period": r["period"],
                "source": r["source_slug"], "verified": r["verified"],
                "confidence": r["confidence"] or "high", "recorded_at": r["recorded_at"],
            })
        # DB relations 补充 frontmatter edges
        edge_set = {(e["from"], e["to"], e["label"]) for e in edges}
        for r in _conn.execute("SELECT * FROM relations ORDER BY from_slug, to_slug, type").fetchall():
            key = (r["from_slug"], r["to_slug"], r["type"])
            if key not in edge_set:
                edges.append({"from": r["from_slug"], "to": r["to_slug"], "label": r["type"]})
        # DB contested 补充
        contested_set = set(contested_pages)
        for r in _conn.execute("SELECT DISTINCT page_slug FROM data_points WHERE confidence='contested' ORDER BY page_slug"):
            node = by_slug.get(r["page_slug"])
            if node and node["path"] not in contested_set:
                contested_pages.append(node["path"])
                contested_set.add(node["path"])
        _conn.close()

    # frontmatter relations 也算入链
    for edge in edges:
        inlink_counts[edge["to"]] += 1

    # 覆盖度分析
    coverage_gaps: list[dict] = []
    for slug, node in by_slug.items():
        inlinks = inlink_counts.get(slug, 0)
        if inlinks == 0 and node["type"] != "source":
            coverage_gaps.append({
                "slug": slug,
                "issue": "orphan",
                "detail": f"零入链（无其他页面引用）",
            })

    # 被大量引用但内容可能薄的页面（通过 wikilink 被引用但不在 page_slugs 中）
    for linked, count in inlink_counts.most_common():
        if linked not in page_slugs and count >= 2:
            coverage_gaps.append({
                "slug": linked,
                "issue": "missing",
                "detail": f"被引用 {count} 次但页面不存在",
            })

    # 校准布局：position_encoding.py 产出的确定性坐标（可选）
    positions = None
    pos_path = wiki_dir / "_positions.json"
    if pos_path.exists():
        try:
            positions = json.loads(pos_path.read_text(encoding="utf-8")).get("positions")
        except Exception:
            positions = None

    return {
        "name": meta.get("name", wiki_dir.name),
        "hub": meta.get("hub") or "",
        "ontology_type": meta.get("ontology_type", "unknown"),
        "description": meta.get("description", ""),
        "seed": meta.get("seed", ""),
        "total_pages": len(nodes),
        "type_counts": dict(type_counts),
        "confidence_counts": dict(confidence_counts),
        "contested_pages": contested_pages,
        "nodes": nodes,
        "edges": edges,
        "data_rows": data_rows,
        "freshness": freshness,
        "coverage_gaps": coverage_gaps,
        "positions": positions,
    }


REPORT_ASSETS = Path(__file__).resolve().parent.parent / "assets" / "report"


def _write_changed(path: Path, content: bytes) -> None:
    """原子替换有变化的文件；资料更新不重写模板和样式。"""
    if path.is_file() and path.read_bytes() == content:
        return
    output = tempfile.NamedTemporaryFile(dir=path.parent, delete=False)
    temporary = Path(output.name)
    try:
        with output:
            output.write(content)
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)


def generate_report(wiki_dir: Path) -> Path:
    """生成可直接打开的静态报告。复制时带上同级 _report/ 目录。"""
    data = collect_report_data(wiki_dir)
    # 位置编码的高维向量只用于分析，渲染只需坐标和层级。
    if isinstance(data["positions"], dict):
        data["positions"] = {
            key: {k: pt[k] for k in ("x", "y", "layer") if k in pt}
            for key, pt in data["positions"].items()
            if isinstance(pt, dict) and "x" in pt and "y" in pt
        }
    # 节点已有 updated、type 和 id，前端不再需要第二份日期列表。
    data.pop("freshness")
    payload = json.dumps(data, ensure_ascii=False, default=str, separators=(",", ":")).encode()
    assets = wiki_dir / "_report"
    assets.mkdir(exist_ok=True)
    for name in ("report.css", "graph.js", "report.js"):
        _write_changed(assets / name, (REPORT_ASSETS / name).read_bytes())
    _write_changed(assets / "data.json", payload)
    # 浏览器通常禁止 file:// fetch 同级 JSON。只在本地加载同源数据的脚本包装。
    _write_changed(assets / "data.local.js", b"window.autoWikiData=" + payload + b";\n")
    out_path = wiki_dir / "_report.html"
    _write_changed(out_path, (REPORT_ASSETS / "index.html").read_bytes())
    return out_path


# ── CLI ───────────────────────────────────────────────────

def main():
    if len(sys.argv) < 2:
        print("Usage:")
        print("  python schema.py <wiki_dir>           — validate all pages")
        print("  python schema.py <page.md>             — validate one page")
        print("  python schema.py --report <wiki_dir>   — generate visual report")
        sys.exit(1)

    # --report 模式
    if sys.argv[1] == "--report":
        if len(sys.argv) < 3:
            print("Usage: python schema.py --report <wiki_dir>")
            sys.exit(1)
        target = Path(sys.argv[2])
        if not target.is_dir():
            print(f"Not a directory: {target}")
            sys.exit(1)
        out = generate_report(target)
        print(f"Report generated: {out}")
        sys.exit(0)

    target = Path(sys.argv[1])

    if target.is_file():
        ok, msg = validate_page(target)
        status = "" if ok else ""
        print(f"{status} {target.name}: {msg}")
        sys.exit(0 if ok else 1)

    if target.is_dir():
        results = validate_wiki(target)
        if not results:
            print("No pages found.")
            sys.exit(0)

        passed = sum(1 for _, ok, _ in results if ok)
        failed = sum(1 for _, ok, _ in results if not ok)

        print(f"\n{'='*60}")
        print(f"Wiki Validation: {target.name}")
        print(f"{'='*60}\n")

        for name, ok, msg in results:
            status = "" if ok else ""
            print(f"  {status} {name}")
            if not ok:
                # 缩进显示错误详情
                for line in str(msg).split("\n"):
                    print(f"     {line}")

        print(f"\n{'─'*60}")
        print(f"  Total: {len(results)} | Passed: {passed} | Failed: {failed}")
        if failed == 0:
            print("  Result: ALL PASSED ")
        else:
            print(f"  Result: {failed} FAILED ")
        print(f"{'─'*60}\n")

        sys.exit(0 if failed == 0 else 1)

    print(f"Not a file or directory: {target}")
    sys.exit(1)


if __name__ == "__main__":
    main()
