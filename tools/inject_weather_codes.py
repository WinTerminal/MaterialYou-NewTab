#!/usr/bin/env python3
"""One-off generator: inject WMO weather-code translations into all locale files.

Reads tools/weather_codes_data.json and adds a nested `weatherCodes` object to
each locales/<code>.js dictionary. Idempotent: skips files already containing
the key. Run with: python3 -I tools/inject_weather_codes.py
"""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
LOCALES = ROOT / "locales"
DATA = json.loads((ROOT / "tools" / "weather_codes_data.json").read_text(encoding="utf-8"))
CODES = DATA["codes"]
TRANSLATIONS = DATA["translations"]


def js_string(value):
    return '"' + value.replace("\\", "\\\\").replace('"', '\\"') + '"'


def inject(path, values):
    text = path.read_text(encoding="utf-8")
    if "weatherCodes" in text:
        return False
    if len(values) != len(CODES):
        raise ValueError(f"{path.name}: expected {len(CODES)} values, got {len(values)}")
    lines = ["", "    // WMO weather interpretation codes -> localized text", "    weatherCodes: {"]
    for code, val in zip(CODES, values):
        lines.append(f"        {code}: {js_string(val)},")
    lines.append("    },")
    idx = text.rfind("};")
    if idx < 0:
        raise ValueError(f"{path.name}: closing '}};' not found")
    prefix = text[:idx].rstrip()
    # Ensure the last dictionary entry has a trailing comma before appending.
    if not prefix.endswith(","):
        prefix += ","
    text = prefix + "\n" + "\n".join(lines) + "\n" + text[idx:]
    path.write_text(text, encoding="utf-8")
    return True


def main():
    for code, values in TRANSLATIONS.items():
        if len(values) != len(CODES):
            raise ValueError(f"Translation '{code}': expected {len(CODES)} values, got {len(values)}")
    changed = []
    for code, values in TRANSLATIONS.items():
        path = LOCALES / f"{code}.js"
        if not path.exists():
            print(f"SKIP missing {path.name}")
            continue
        if inject(path, values):
            changed.append(path.name)
        else:
            print(f"SKIP already has weatherCodes: {path.name}")
    print("Updated:", ", ".join(changed))


if __name__ == "__main__":
    main()
