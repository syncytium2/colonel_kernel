#!/usr/bin/env python3
"""Tab 0's second figure: what recovery returns on the simulated premise trace.

    node scripts/dataset-summary/emit_premise_sim.mjs darkroom/premise_sim.json
    python3 scripts/dataset-summary/premise_fit_figure.py

Left, the recovered kernel over the true one: believable. Right, the trace around the slow event
with that kernel's prediction: it follows the bursts and misses the event. Below, the variance
explained with and without the events. Every number and curve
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
assert WINDOW[0] < slow["atS"] < WINDOW[1] - 20, "the slow event moved out of the plotted window"
BARS = [("trace as shown", fit["r2"]), ("without the slow event", fit["r2NoSlow"]), ("without all three events", fit["r2Clean"])]
keep = [i for i, v in enumerate(t) if WINDOW[0] <= v <= WINDOW[1]]


def draw(size, grid, fs, name, **adjust):
    fig = plt.figure(figsize=size)
    if grid == "wide":
        gs = fig.add_gridspec(2, 2, width_ratios=[1, 1.7], height_ratios=[3.1, 1])
        a, b, c = fig.add_subplot(gs[0, 0]), fig.add_subplot(gs[0, 1]), fig.add_subplot(gs[1, :])
    else:
        gs = fig.add_gridspec(3, 1, height_ratios=[3, 3, 1.1])
        a, b, c = (fig.add_subplot(gs[i]) for i in range(3))
    a.axhline(0, color="#ddd", lw=0.8)
    a.plot(fit["lag"], fit["kernel"], color=MACHINE, lw=2, label="recovered")
    a.plot(fit["lag"], fit["trueKernel"], color="#111", lw=1.5, ls=(0, (4, 2.5)), label="true")
    a.set_xlim(-5, 5)
    a.set_title("A  The kernel looks believable", fontsize=fs + 1.5, weight="bold", loc="left")
    a.set_xlabel("time after spike (s)", fontsize=fs)
    b.axvspan(slow["atS"] + d["shadeS"][0], slow["atS"] + d["shadeS"][1], color=MARK, alpha=0.3, lw=0)
    b.plot([t[i] for i in keep], [d["calcium"][i] for i in keep], color=TRACE, lw=1.4, label="trace")
    b.plot([t[i] for i in keep], [fit["recon"][i] for i in keep], color=MACHINE, lw=1.8, label="predicted from the spikes")
    lo, hi = -0.06, 0.3
    b.vlines([s for s in d["spikes"] if WINDOW[0] <= s <= WINDOW[1]], lo + 0.01, lo + 0.035, color="#111", lw=1.2)
    b.text(403, lo + 0.0225, "spikes", fontsize=fs - 1, color="#111", va="center")
    b.text(slow["atS"] + sum(d["shadeS"]) / 2, lo + 0.0225, "no spikes", fontsize=fs - 1, color="#111", ha="center", va="center")
    b.set_xlim(*WINDOW), b.set_ylim(lo, hi)
    b.set_title("B  Its prediction misses the slow event", fontsize=fs + 1.5, weight="bold", loc="left")
    b.set_xlabel("time (s)", fontsize=fs)
    for ax in (a, b):
        ax.set_ylabel("dF/F₀", fontsize=fs)
        ax.tick_params(labelsize=fs - 1)
        ax.legend(fontsize=fs - 0.5, frameon=False, loc="upper left" if ax is a else "upper right", handlelength=1.3)
        for side in ("top", "right"):
            ax.spines[side].set_visible(False)
    for i, (_, r2) in enumerate(BARS):
        c.barh(i, r2, height=0.62, color=MACHINE if i == 0 else "#8a8a8a")
        c.text(r2 + 0.01, i, f"{100 * r2:.0f}%", va="center", fontsize=fs)
    c.set_yticks(range(3), [n for n, _ in BARS], fontsize=fs), c.invert_yaxis()
    c.set_xlim(0, 1.08), c.set_xticks([]), c.tick_params(length=0)
    c.set_title("C  The fit gives it away: variance explained (R²)" if grid == "wide" else "C  Variance explained (R²)", fontsize=fs + 1.5, weight="bold",
                loc="left", x=0 if grid == "wide" else -0.58)
    for side in ("top", "right", "bottom"):
        c.spines[side].set_visible(False)
    fig.subplots_adjust(**adjust)
    if grid == "wide":  # room for the bar labels, under the left panel's axis
        p = c.get_position()
        c.set_position([0.21, p.y0, p.x1 - 0.21, p.height])
    else:
        p = c.get_position()
        c.set_position([0.43, p.y0, p.x1 - 0.43, p.height])
    fig.savefig(DARK / f"{name}.svg", metadata={
        "Title": "What recovery returns on the simulated trace (Colonel Kernel)",
        "Creator": "Colonel Kernel, kernel.tonydefazio.com", "Date": None})
    plt.close(fig)


draw((11, 5.6), "wide", 12, "premise_fit", left=0.07, right=0.985, top=0.935, bottom=0.03, wspace=0.22, hspace=0.62)
draw((5.2, 9.2), "tall", 11.5, "premise_fit_phone", left=0.15, right=0.97, top=0.96, bottom=0.02, hspace=0.5)
print(f"wrote darkroom/premise_fit.svg and premise_fit_phone.svg  (R2 {fit['r2']:.3f}; without the events {fit['r2Clean']:.3f})")
