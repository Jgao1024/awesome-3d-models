"""创建一个可直接导出的 Three.js 模型示例。"""
import argparse
import json
from pathlib import Path
import re

parser = argparse.ArgumentParser()
parser.add_argument("slug")
parser.add_argument("name")
args = parser.parse_args()
if not re.fullmatch("[a-z0-9][a-z0-9-]*", args.slug):
    parser.error("目录名使用小写英文、数字和连字符")
root = Path(__file__).resolve().parents[1]
folder = root / "assets" / args.slug
if folder.exists():
    parser.error(f"目录已存在 {folder}")
(folder / "src").mkdir(parents=True)
meta = {
    "name": args.name,
    "slug": args.slug,
    "category": "未分类",
    "tags": [],
    "subtitle": "",
    "origin": "",
    "threeVersionLocked": "0.186.1",
    "sourceEntry": "src/model.js",
    "motionsFile": "",
    "glbFile": "model.glb",
    "factory": "createModel",
    "defaultAction": "Float",
    "animations": [{"name": "Float", "label": "上下浮动", "duration": 2}],
    "camera": [0.82, 0.31],
    "actionViews": {},
}
(folder / "meta.json").write_text(
    json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
)
(folder / "src/model.js").write_text("""import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const labels = { Float: '上下浮动' };

export function createModel() {
  const root = new T.Group();
  const block = new T.Mesh(
    new RoundedBoxGeometry(1, 1, 1, 3, .12),
    new T.MeshStandardMaterial({ color: 0x428aff, roughness: .35 })
  );
  block.name = 'Block';
  block.position.y = .5;
  root.add(block);
  const track = new T.VectorKeyframeTrack(
    'Block.position', [0, 1, 2], [0,.5,0, 0,.65,0, 0,.5,0]
  );
  return { root, animations: [new T.AnimationClip('Float', 2, [track])] };
}
""", encoding="utf8")
print(f"已创建 {folder}\nnode tools/export.mjs {args.slug}")
