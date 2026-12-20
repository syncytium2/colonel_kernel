#!/usr/bin/env python
"""The explainer of the three kernel-recovery methods and the STA, in two layouts.

    <python with matplotlib> scripts/dataset-summary/methods_explainer.py

Writes darkroom/methods_explainer.{pdf,png,svg} (landscape) and methods_explainer_phone.svg
(the same panels stacked, readable at ~350 px wide). Synthetic illustrative curves, no data.
Every kernel panel shares one y-range and draws the true kernel on top, dashed, because the
comparison with it is what the figure is for.
"""
import os

import matplotlib
import numpy as np

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

plt.rcParams["svg.hashsalt"] = "colonel-kernel"  # stable element ids
C_TRACE = "#2a9d8f"  # the app's trace color, not a method's
C_DEC, C_PAR, C_CON, C_STA = "#1177aa", "#4f7f16", "#b84c00", "#666666"
C_TRUE = "#111111"
TITLE = "Four ways to look for the calcium kernel"
META = {"Title": TITLE + " (Colonel Kernel)", "Creator": "Colonel Kernel, kernel.tonydefazio.com"}

lag = np.linspace(-5, 5, 501)


def dexp(t, tr, td, amp):
    k = np.where(t >= 0, np.exp(-t / td) - np.exp(-t / tr), 0.0)
    return amp * k / k.max()


k_true = dexp(lag, 0.25, 1.5, 1.0)
rng = np.random.default_rng(7)

# Every curve is drawn from the generator once, here, so both layouts show the same ones.
spk = [0.6, 1.4, 3.1, 4.0, 6.2, 7.7]
t_ca = np.linspace(0, 9, 900)
ca = sum(np.where(t_ca >= s, np.exp(-(t_ca - s) / 1.5) - np.exp(-(t_ca - s) / 0.25), 0.0) for s in spk)
ca = ca / ca.max() + 0.04 * rng.standard_normal(t_ca.size)
y_dec = k_true + 0.06 * rng.standard_normal(lag.size) - 0.05 * lag / 5
y_par = dexp(lag, 0.32, 1.7, 1.02)
y_con = k_true + 0.015 * rng.standard_normal(lag.size)
y_con[lag < 0] *= 0.3
snips = [k_true * (0.7 + 0.5 * rng.random()) + 0.1 * rng.standard_normal(lag.size) for _ in range(5)]
blur = np.convolve(k_true, np.ones(60) / 60, mode="same")

CARDS = [
    (C_DEC, "Free-vector", ["Mathematically undo the", "mixing (spikes → calcium).", "No shape assumed."],
     "recovers any shape", "wiggly, baseline can drift", [(y_dec, 1.4, 1)]),
    (C_PAR, "Parametric", ["Assume the shape (fast", "rise, slow decay); fit", "just a few numbers."],
     "clean, few knobs", "wrong if the shape differs", [(y_par, 2.8, 1)]),
    (C_CON, "Shaped", ["Undo the mixing, but keep", "it smooth, with a flat", "baseline before the spike."],
     "flexible and clean", "penalties can bias it", [(y_con, 2.6, 1)]),
    (C_STA, "Spike-triggered average (STA)", ["Average the calcium around", "each isolated spike (pale", "lines: single spikes)."],
     "simple, no shape assumed", "blurs when spikes crowd", [(s, 0.6, 0.3) for s in snips] + [(blur, 2.8, 1)]),
]


def card(fig, gpos, spec, body, small, head):
    color, name, lines, good, watch, curves = spec
    sub = gpos.subgridspec(2, 2, width_ratios=[1.12, 1], height_ratios=[0.16, 1], wspace=0.2, hspace=0.12)
    bar = fig.add_subplot(sub[0, :])
    bar.axis("off")
    bar.set_xlim(0, 1), bar.set_ylim(0, 1)
    bar.add_patch(FancyBboxPatch((0, 0), 1, 1, boxstyle="square,pad=0", fc=color, ec="none"))
    bar.text(0.018, 0.46, name, fontsize=head, weight="bold", color="white", va="center")
    txt = fig.add_subplot(sub[1, 0])
    txt.axis("off")
    txt.text(0.0, 0.97, "\n".join(lines), transform=txt.transAxes, fontsize=body, color="#222", va="top", linespacing=1.35)
    txt.text(0.0, 0.27, f"✓  {good}", transform=txt.transAxes, fontsize=body - 0.7, color="#161", va="top")
    txt.text(0.0, 0.08, f"⚠  {watch}", transform=txt.transAxes, fontsize=body - 0.7, color="#a22", va="top")
    ax = fig.add_subplot(sub[1, 1])
    ax.axhline(0, color="#ddd", lw=0.8), ax.axvline(0, color="#ddd", lw=0.8)
    for y, lw, alpha in curves:
        ax.plot(lag, y, color=color, lw=lw, alpha=alpha)
    ax.plot(lag, k_true, color=C_TRUE, lw=1.5, ls=(0, (4, 2.5)), zorder=5)
    ax.set_xlim(-2, 5), ax.set_ylim(-0.35, 1.4)
    ax.set_yticks([0, 1]), ax.set_xticks([-2, 0, 2, 4])
    ax.tick_params(labelsize=small)
    ax.set_xlabel("time after spike (s)", fontsize=small)
    ax.set_ylabel("kernel (normalized)", fontsize=small)


SUBTITLE = "kernel = the calcium one action potential (spike) adds;  dashed = the true kernel"
FOOT = "If one kernel fits, all four should roughly agree.", "Also check how much of the trace it explains."


def landscape():
    fig = plt.figure(figsize=(15, 10.6))
    fig.text(0.5, 0.975, TITLE, fontsize=25, weight="bold", ha="center", va="top")
    fig.text(0.5, 0.925, SUBTITLE, ha="center", va="top", fontsize=15, color="#444")
    top = fig.add_gridspec(1, 3, left=0.05, right=0.97, top=0.82, bottom=0.67, wspace=0.34)
    ax = [fig.add_subplot(top[i]) for i in range(3)]
    ax[0].eventplot([spk], colors="#333", lineoffsets=0.5, linelengths=0.85, linewidths=2)
    ax[1].plot(lag, k_true, color="#333", lw=3), ax[1].set_xlim(-2, 5)
    ax[2].plot(t_ca, ca, color=C_TRACE, lw=1.3)
    for a, (t, c) in zip(ax, [("action potentials (measured)", "#000"), ("the kernel: unknown", "#b00"), ("calcium signal (measured)", "#000")]):
        a.axis("off"), a.set_title(t, fontsize=15, weight="bold", color=c)
    ax[0].set_xlim(0, 9), ax[2].set_xlim(0, 9)
    fig.text(0.345, 0.745, "⊛", fontsize=28, ha="center", va="center", color="#333")
    fig.text(0.345, 0.7, "convolve", fontsize=13, ha="center", color="#555")
    fig.text(0.667, 0.745, "=", fontsize=28, ha="center", va="center", color="#333")
    gs = fig.add_gridspec(2, 2, left=0.035, right=0.975, top=0.63, bottom=0.115, hspace=0.36, wspace=0.12)
    for i, spec in enumerate(CARDS):
        card(fig, gs[divmod(i, 2)], spec, body=14, small=11.5, head=16)
    fig.text(0.5, 0.025, "  ".join(FOOT), ha="center", fontsize=15, weight="bold", color="#222")
    fig.savefig("darkroom/methods_explainer.pdf", metadata={"Title": META["Title"], "CreationDate": None})
    fig.savefig("darkroom/methods_explainer.png", dpi=140, metadata={"Title": META["Title"], "Author": META["Creator"]})
    fig.savefig("darkroom/methods_explainer.svg", metadata={**META, "Date": None})


def phone():
    fig = plt.figure(figsize=(5.2, 16))
    fig.text(0.5, 0.99, "Four ways to look for\nthe calcium kernel", fontsize=18, weight="bold", ha="center", va="top")
    fig.text(0.5, 0.95, SUBTITLE.replace(";  ", "\n"), ha="center", va="top", fontsize=10.5, color="#444")
    top = fig.add_gridspec(3, 1, left=0.46, right=0.95, top=0.912, bottom=0.735, hspace=0.35)
    ax = [fig.add_subplot(top[i]) for i in range(3)]
    ax[0].eventplot([spk], colors="#333", lineoffsets=0.5, linelengths=0.85, linewidths=2), ax[0].set_xlim(0, 9)
    ax[1].plot(lag, k_true, color="#333", lw=2.5), ax[1].set_xlim(-2, 7)
    ax[2].plot(t_ca, ca, color=C_TRACE, lw=1.2), ax[2].set_xlim(0, 9)
    for a, (t, c) in zip(ax, [("action potentials\n(measured)", "#000"), ("convolved (⊛) with\nthe unknown kernel", "#b00"), ("= calcium signal\n(measured)", "#000")]):
        a.axis("off")
        a.text(-0.06, 0.5, t, transform=a.transAxes, ha="right", va="center", fontsize=11.5, weight="bold", color=c)
    gs = fig.add_gridspec(4, 1, left=0.035, right=0.975, top=0.715, bottom=0.07, hspace=0.36)
    for i, spec in enumerate(CARDS):
        card(fig, gs[i], spec, body=11.5, small=10, head=13)
    fig.text(0.5, 0.034, "\n".join(FOOT), ha="center", va="top", fontsize=11.5, weight="bold", color="#222")
    fig.savefig("darkroom/methods_explainer_phone.svg", metadata={**META, "Date": None})


os.makedirs("darkroom", exist_ok=True)
landscape()
phone()
print("wrote darkroom/methods_explainer.{pdf,png,svg} and methods_explainer_phone.svg")
