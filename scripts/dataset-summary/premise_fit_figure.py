#!/usr/bin/env python3
"""Tab 0's second figure: what recovery returns on the simulated premise trace.

    node scripts/dataset-summary/emit_premise_sim.mjs darkroom/premise_sim.json
    python3 scripts/dataset-summary/premise_fit_figure.py

Left, the recovered kernel over the true one: believable. Right, the trace around the slow event
with that kernel's prediction: it follows the bursts and misses the event. Every number and curve
comes from the app's own recovery (the `fit` block of the JSON); this script only draws.
Writes darkroom/premise_fit.svg (side by side) and premise_fit_phone.svg (stacked).
"""
import json
import pathlib

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

plt.rcParams["svg.hashsalt"] = "colonel-kernel"
DARK = pathlib.Path(__file__).resolve().parents[2] / "darkroom"
TRACE, MACHINE, MARK = "#2a9d8f", "#c0392b", "#f0a800"  # the app's light palette (app.css)
WINDOW = (396, 472)

d = json.loads((DARK / "premise_sim.json").read_text())
fit, dt = d["fit"], d["dt"]
t = [d["t0"] + i * dt for i in range(d["n"])]
slow = next(e for e in d["independentEvents"] if e["shape"] == "slow")
keep = [i for i, v in enumerate(t) if WINDOW[0] <= v <= WINDOW[1]]


def draw(size, grid, fs, name, **adjust):
    fig, (a, b) = plt.subplots(*grid, figsize=size, gridspec_kw={"width_ratios": [1, 1.7]} if grid[1] == 2 else None)
    a.axhline(0, color="#ddd", lw=0.8)
    a.plot(fit["lag"], fit["kernel"], color=MACHINE, lw=2, label="recovered")
    a.plot(fit["lag"], fit["trueKernel"], color="#111", lw=1.5, ls=(0, (4, 2.5)), label="true")
    a.set_xlim(-2, 5)
    a.set_title("The kernel looks believable", fontsize=fs + 1.5, weight="bold", loc="left")
    a.set_xlabel("time after spike (s)", fontsize=fs)
    b.axvspan(slow["atS"] + d["shadeS"][0], slow["atS"] + d["shadeS"][1], color=MARK, alpha=0.3, lw=0)
    b.plot([t[i] for i in keep], [d["calcium"][i] for i in keep], color=TRACE, lw=1.4, label="trace")
    b.plot([t[i] for i in keep], [fit["recon"][i] for i in keep], color=MACHINE, lw=1.8, label="predicted from the spikes")
    lo, hi = -0.06, 0.3
    b.vlines([s for s in d["spikes"] if WINDOW[0] <= s <= WINDOW[1]], lo + 0.01, lo + 0.035, color="#111", lw=1.2)
    b.text(403, lo + 0.0225, "spikes", fontsize=fs - 1, color="#111", va="center")
    b.set_xlim(*WINDOW), b.set_ylim(lo, hi)
    b.set_title("Its prediction misses the slow event", fontsize=fs + 1.5, weight="bold", loc="left")
    b.set_xlabel("time (s)", fontsize=fs)
    for ax in (a, b):
        ax.set_ylabel("dF/F₀", fontsize=fs)
        ax.tick_params(labelsize=fs - 1)
        ax.legend(fontsize=fs - 0.5, frameon=False, loc="upper right")
        for side in ("top", "right"):
            ax.spines[side].set_visible(False)
    fig.subplots_adjust(**adjust)
    fig.savefig(DARK / f"{name}.svg", metadata={
        "Title": "What recovery returns on the simulated trace (Colonel Kernel)",
        "Creator": "Colonel Kernel, kernel.tonydefazio.com", "Date": None})
    plt.close(fig)


draw((11, 3.9), (1, 2), 12, "premise_fit", left=0.07, right=0.985, top=0.9, bottom=0.16, wspace=0.22)
draw((5.2, 7.4), (2, 1), 11.5, "premise_fit_phone", left=0.15, right=0.97, top=0.95, bottom=0.085, hspace=0.42)
print(f"wrote darkroom/premise_fit.svg and premise_fit_phone.svg  (R2 {fit['r2']:.3f}; without the events {fit['r2Clean']:.3f})")
