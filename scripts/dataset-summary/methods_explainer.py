#!/usr/bin/env python
# One-page, graphics-first explainer of the four kernel-recovery methods.
# Synthetic illustrative curves (data-safe). Colors match the dataset-summary PDF.
#   <python with matplotlib> scripts/dataset-summary/methods_explainer.py
# writes darkroom/methods_explainer.{pdf,png,svg} and the stacked phone version,
# darkroom/methods_explainer_phone.svg
import os
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

C_DEC, C_PAR, C_CON, C_STA = "#1177aa", "#77aa33", "#cc5500", "#666666"
TRUE = "#bbbbbb"

lag = np.linspace(-5, 5, 501)
def dexp(t, tr, td, amp):
    k = np.where(t >= 0, np.exp(-t/td) - np.exp(-t/tr), 0.0)
    return amp * k / k.max()
k_true = dexp(lag, 0.25, 1.5, 1.0)
rng = np.random.default_rng(7)

plt.rcParams["svg.hashsalt"] = "colonel-kernel"  # stable element ids
os.makedirs("darkroom", exist_ok=True)
fig = plt.figure(figsize=(15, 9.6))
fig.suptitle("Four ways to ask if there is a calcium kernel", fontsize=24, weight="bold", y=0.982)
fig.text(0.5, 0.923, "the kernel = the calcium bump caused by ONE action potential  (dashed gray = the true kernel)",
         ha="center", fontsize=13, color="#555", style="italic")

# ── TOP: the problem (spikes ⊛ kernel = calcium) ────────────────────────────────
gs_top = fig.add_gridspec(1, 3, left=0.06, right=0.965, top=0.86, bottom=0.63, wspace=0.42)
axS = fig.add_subplot(gs_top[0]); axK = fig.add_subplot(gs_top[1]); axC = fig.add_subplot(gs_top[2])

spk = [0.6, 1.4, 3.1, 4.0, 6.2, 7.7]
axS.eventplot([spk], colors="#333", lineoffsets=0.5, linelengths=0.85, linewidths=2)
axS.set_xlim(0, 9); axS.set_ylim(0, 1)
axS.set_title("action potentials\n(we MEASURE these)", fontsize=13, weight="bold")

axK.plot(lag, k_true, color="#333", lw=3)
axK.fill_between(lag, 0, k_true, color="#333", alpha=0.08)
axK.set_xlim(-2, 5)
axK.set_title("the KERNEL — unknown", fontsize=13, weight="bold", color="#b00")
axK.text(2.2, 0.55, "?", fontsize=42, color="#b00", weight="bold", ha="center")

t_ca = np.linspace(0, 9, 900); ca = np.zeros_like(t_ca)
for s in spk:
    tt = t_ca - s
    ca += np.where(tt >= 0, np.exp(-tt/1.5) - np.exp(-tt/0.25), 0.0)
ca = ca/ca.max() + 0.04*rng.standard_normal(t_ca.size) + 0.12*np.sin(t_ca/3)
axC.plot(t_ca, ca, color=C_DEC, lw=1.3); axC.set_xlim(0, 9)
axC.set_title("calcium signal\n(we MEASURE this)", fontsize=13, weight="bold")

for ax in (axS, axK, axC):
    ax.set_xticks([]); ax.set_yticks([])
    for s in ax.spines.values(): s.set_visible(False)
fig.text(0.353, 0.745, "⊛", fontsize=28, ha="center", va="center", color="#333")
fig.text(0.353, 0.675, "convolve", fontsize=9, ha="center", color="#888")
fig.text(0.655, 0.745, "=", fontsize=28, ha="center", va="center", color="#333")

# ── BOTTOM: 2×2 method cards ─────────────────────────────────────────────────────
gs = fig.add_gridspec(2, 2, left=0.05, right=0.97, top=0.57, bottom=0.10, hspace=0.46, wspace=0.16)

def card(gpos, color, name, tag_lines, good, watch, draw):
    sub = gpos.subgridspec(1, 2, width_ratios=[1.25, 1], wspace=0.10)
    axtxt = fig.add_subplot(sub[0]); axpic = fig.add_subplot(sub[1])
    axtxt.set_xlim(0, 1); axtxt.set_ylim(0, 1); axtxt.axis("off")
    axtxt.add_patch(FancyBboxPatch((0.0, 0.83), 0.98, 0.15, boxstyle="round,pad=0.008",
                    fc=color, ec="none", transform=axtxt.transAxes))
    axtxt.text(0.04, 0.905, name, fontsize=16, weight="bold", color="white", va="center")
    axtxt.text(0.02, 0.72, "\n".join(tag_lines), fontsize=12, color="#222", va="top", linespacing=1.35)
    axtxt.text(0.02, 0.22, f"✓  {good}", fontsize=11, color="#161", va="top")
    axtxt.text(0.02, 0.09, f"⚠  {watch}", fontsize=11, color="#a22", va="top")
    axpic.axhline(0, color="#ddd", lw=0.8); axpic.axvline(0, color="#ddd", lw=0.8)
    axpic.plot(lag, k_true, color=TRUE, lw=2, ls="--", zorder=1)
    draw(axpic)
    axpic.set_xlim(-5, 5); axpic.set_yticks([]); axpic.tick_params(labelsize=7)
    axpic.set_xlabel("time after spike (s)", fontsize=8)
    axpic.set_title("recovered kernel", fontsize=8, color="#888")

CARDS = []
def d_dec(ax):
    ax.plot(lag, k_true + 0.06*rng.standard_normal(lag.size) - 0.05*lag/5, color=C_DEC, lw=1.6)
CARDS.append((C_DEC, "FREE-VECTOR",
     ["Mathematically undo the", "mixing (spikes → calcium).", "No shape assumed."],
     "recovers ANY shape", "wiggly, baseline can drift", d_dec)); card(gs[divmod(len(CARDS) - 1, 2)], *CARDS[-1])

def d_par(ax):
    ax.plot(lag, dexp(lag, 0.32, 1.7, 1.02), color=C_PAR, lw=2.6)
    ax.text(-0.35, 0.5, "rise", fontsize=8, color=C_PAR, ha="right"); ax.text(2.6, 0.5, "decay", fontsize=8, color=C_PAR)
CARDS.append((C_PAR, "PARAMETRIC",
     ["Assume the shape (fast", "rise + slow decay); fit", "just a few numbers."],
     "clean, few knobs", "wrong if the shape differs", d_par)); card(gs[divmod(len(CARDS) - 1, 2)], *CARDS[-1])

def d_con(ax):
    y = k_true + 0.015*rng.standard_normal(lag.size); y[lag < 0] *= 0.3
    ax.plot(lag, y, color=C_CON, lw=2.2)
CARDS.append((C_CON, "SHAPED",
     ["Undo the mixing, but keep", "it behaving — smooth, flat", "baseline, no pre-spike bump."],
     "flexible AND clean", "penalties can bias the shape", d_con)); card(gs[divmod(len(CARDS) - 1, 2)], *CARDS[-1])

def d_sta(ax):
    for _ in range(5):
        ax.plot(lag, dexp(lag, 0.25, 1.5, 1.0)*(0.7+0.5*rng.random()) + 0.12*rng.standard_normal(lag.size),
                color=C_STA, lw=0.6, alpha=0.28)
    blur = np.convolve(k_true, np.ones(25)/25, mode="same")
    ax.plot(lag, blur/blur.max(), color=C_STA, lw=2.6)
CARDS.append((C_STA, "STA",
     ["Spike-triggered average:", "snip the calcium around", "every spike (pale), average."],
     "simple, no shape assumed", "blurs when spikes crowd", d_sta)); card(gs[divmod(len(CARDS) - 1, 2)], *CARDS[-1])

fig.text(0.5, 0.035, "A real kernel should make all four roughly AGREE.   Also check how much of the trace it explains.",
         ha="center", fontsize=13.5, weight="bold", color="#333")

fig.savefig("darkroom/methods_explainer.pdf")
fig.savefig("darkroom/methods_explainer.png", dpi=140)
fig.savefig("darkroom/methods_explainer.svg", metadata={"Date": None})  # for the in-app "About the methods" modal
print("wrote darkroom/methods_explainer.pdf (+ .png, .svg)")

# ── PHONE: the same figure stacked, so its text is readable at ~350 px wide ───────
ph = plt.figure(figsize=(5.2, 13.6))
ph.text(0.5, 0.985, "Four ways to ask if there is\na calcium kernel", fontsize=17, weight="bold", ha="center", va="top")
ph.text(0.5, 0.937, "the kernel = the calcium bump caused by\nONE action potential (dashed = the true kernel)",
        ha="center", va="top", fontsize=11, color="#555", style="italic")
top = ph.add_gridspec(3, 1, left=0.46, right=0.95, top=0.895, bottom=0.685, hspace=0.35)
rows = [("action potentials\n(we MEASURE these)", "#000"), ("⊛  the KERNEL\n(unknown)", "#b00"), ("=  calcium signal\n(we MEASURE this)", "#000")]
axs = [ph.add_subplot(top[i]) for i in range(3)]
axs[0].eventplot([spk], colors="#333", lineoffsets=0.5, linelengths=0.85, linewidths=2); axs[0].set_xlim(0, 9)
axs[1].plot(lag, k_true, color="#333", lw=2.5); axs[1].set_xlim(-2, 7)
axs[2].plot(t_ca, ca, color=C_DEC, lw=1.2); axs[2].set_xlim(0, 9)
for a, (txt, c) in zip(axs, rows):
    a.axis("off")
    a.text(-0.06, 0.5, txt, transform=a.transAxes, ha="right", va="center", fontsize=11, weight="bold", color=c)
fig = ph  # card() draws on the current figure
gs = ph.add_gridspec(4, 1, left=0.04, right=0.96, top=0.665, bottom=0.085, hspace=0.36)
_g = [gs[i] for i in range(4)]
for g, args in zip(_g, CARDS):
    card(g, *args)
ph.text(0.5, 0.045, "A real kernel should make all four roughly AGREE.\nAlso check how much of the trace it explains.",
        ha="center", va="top", fontsize=11, weight="bold", color="#333")
ph.savefig("darkroom/methods_explainer_phone.svg", metadata={"Date": None})
print("wrote darkroom/methods_explainer_phone.svg")
