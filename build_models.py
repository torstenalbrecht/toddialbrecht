"""
Prepare the mini-llm base model for the project pages of this website.

    python build_models.py ../../torstenalbrecht/ai-lab

The argument is the folder that contains the mini-llm and mini-llm-surgery
repositories. Needs PyTorch 2.6 or newer. Run it again when models/base.pt has changed.

Weights become 8-bit integers with one scale per row: about 0.9 MB instead of
3.4 MB, base64-encoded in model.json. The surgery page also gets the measured
damage for every combination of removed heads within a layer.
"""
import base64
import json
import sys
from pathlib import Path

import torch

SITE = Path(__file__).resolve().parent / "site"


def convert(checkpoint: Path, extra: dict | None = None) -> dict:
    # Our own checkpoint; with weights_only PyTorch runs no code from the file
    # nosemgrep: pickles-in-pytorch
    ck = torch.load(checkpoint, map_location="cpu", weights_only=True)
    blob, tensors = bytearray(), []
    for name, t in ck["state_dict"].items():
        if name == "head.weight":  # tied to tok_emb.weight
            continue
        rows = t.float().reshape(t.shape[0], -1) if t.dim() == 2 else t.float().reshape(1, -1)
        scale = rows.abs().amax(1).clamp(min=1e-12) / 127
        q = (rows / scale[:, None]).round().to(torch.int8)
        tensors.append({"name": name, "shape": list(t.shape), "at": len(blob),
                        "scale": [float(f"{s:.6g}") for s in scale.tolist()]})
        blob += bytes(q.view(torch.uint8).flatten().tolist())
    return {"config": ck["config"], "steps": (ck.get("meta") or {}).get("steps"), **(extra or {}),
            "tensors": tensors, "data": base64.b64encode(bytes(blob)).decode()}


def measure(checkpoint: Path, text: Path, backend: Path) -> dict:
    sys.path.insert(0, str(backend))
    from model import load_model
    from surgery import Patient

    patient = Patient(load_model(checkpoint)[0], text.read_bytes())
    healthy, heads = patient.healthy["loss"], patient.cfg.n_head
    combos = {}
    for layer in range(patient.cfg.n_layer):  # index = bit mask of the removed heads
        combos[f"L{layer}"] = [
            round(patient.vitals({f"L{layer}.H{h}": 0.0 for h in range(heads) if mask >> h & 1}, "zero")["loss"] - healthy, 4)
            for mask in range(2 ** heads)]
    return {"loss": round(healthy, 4), "combos": combos,
            "damage": {f"{l}.H{h}": c[1 << h] for l, c in combos.items() for h in range(heads)}}


def write(page: str, data: dict):
    target = SITE / page / "model.json"
    target.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
    print(f"written {target.relative_to(SITE.parent)} ({target.stat().st_size / 1e6:.1f} MB)")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    lab = Path(sys.argv[1])
    base, text = lab / "mini-llm/models/base.pt", lab / "mini-llm/data/shakespeare.txt"
    plain = convert(base)
    write("mini-llm", plain)
    write("mini-llm-kiosk", plain)
    write("mini-llm-surgery", convert(base, measure(base, text, lab / "mini-llm-surgery/backend")))
