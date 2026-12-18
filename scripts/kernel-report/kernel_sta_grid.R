# Kernel report, step 3 of 3: one page, one row per recording, zero aligned (Tony 2026-12-02: "put all the
# kernels and sta on a one page pdf. align zero, use the same scale for all. (col 2 and 3 share y). col 2, raw,
# col 1, normalized, col 3 sta"; "the one page summary looks good").
#   col 1 normalized kernel (each curve / its max |value| over 0..5 s; one y for the column)
#   col 2 raw kernel, col 3 STA (columns 2 and 3 share one y)
# Regions superimposed in each panel, in file order: first (baseline) in ink, second orange, third blue, as on the
# review page (Tony 2026-12-07: "superimpose baseline, treat1, treat2 if available").
# Kernel and STA zeroed on their mean over -1 .. -0.3 s (shaded; Tony 2026-12-02: "appropriate for now").
# Y scales: only curves from >= min_aps APs set them (a 4-AP kernel would flatten every row). Every analyzable
# curve is still drawn; a panel where one runs off the scale says "clipped".
# usage: Rscript kernel_sta_grid.R <kernels.json> <null.json or -> <outdir> <armory artifact_name.py> <date YYYYMMDD>
#                <version> <treatment> <groups> [min_aps, default 30]
a <- commandArgs(TRUE)
if (length(a) < 8) stop("usage: Rscript kernel_sta_grid.R <kernels.json> <null.json or -> <outdir> <artifact_name.py> <date> <version> <treatment> <groups> [min_aps]")
j <- jsonlite::fromJSON(a[1], simplifyVector = FALSE)
nul <- if (a[2] == "-") NULL else jsonlite::fromJSON(a[2], simplifyVector = FALSE)
MINAP <- if (length(a) >= 9) as.numeric(a[9]) else 30
nm <- system2("python", c("-I", shQuote(a[4]), "build", "--source", "patch", "--type", "kernel", "--treatment", a[7],
  "--groups", a[8], "--date", a[5], "--ext", "pdf", "--version", a[6]), stdout = TRUE)
nm <- trimws(tail(nm, 1))
if (!grepl("\\.pdf$", nm)) stop(paste("naming tool refused:", nm))
out <- file.path(a[3], nm)

num <- function(x) vapply(x, function(v) if (is.null(v)) NA_real_ else as.numeric(v), 0)
LAGS <- c(-2, 5); Z <- c(-1, -0.3)
COL <- c("#222222", "#D55E00", "#0072B2")
zero_on <- function(t, y) y - mean(y[t >= Z[1] - 1e-9 & t < Z[2] - 1e-9], na.rm = TRUE)
inv <- function(t) t >= LAGS[1] - 1e-9 & t <= LAGS[2] + 1e-9

cells <- Filter(function(c) any(vapply(c$windows, function(w) isTRUE(w$analyzable), TRUE)), j$cells)
nb <- function(c) as.numeric(c$windows[[1]]$nSpikes)
cells <- cells[order(-vapply(cells, nb, 0))]
none <- Filter(function(c) !any(vapply(c$windows, function(w) isTRUE(w$analyzable), TRUE)), j$cells)
for (i in seq_along(cells)) {
  for (k in seq_along(cells[[i]]$windows)) {
    w <- cells[[i]]$windows[[k]]
    if (!isTRUE(w$analyzable)) next
    t <- num(w$lag); kk <- zero_on(t, num(w$k))
    ts <- num(w$staLag); ss <- num(w$s); if (length(ss)) ss <- zero_on(ts, ss)
    w$t <- t; w$kk <- kk; w$kn <- kk / max(abs(kk[t > -1e-9 & t <= 5 + 1e-9]), na.rm = TRUE); w$ts <- ts; w$ss <- ss
    w$col <- COL[k]; w$sets <- as.numeric(w$nSpikes) >= MINAP
    cells[[i]]$windows[[k]] <- w
  }
}
# The values (in view) of every curve that may set a scale: $n normalized kernels, $r raw kernels and STAs.
curves <- function(pick) {
  n <- c(); r <- c()
  for (c in cells) for (w in c$windows) if (isTRUE(w$analyzable) && pick(w)) {
    n <- c(n, w$kn[inv(w$t)]); r <- c(r, w$kk[inv(w$t)], w$ss[inv(w$ts)])
  }
  list(n = n[is.finite(n)], r = r[is.finite(r)])
}
pad <- function(r) r + c(-0.06, 0.06) * diff(r)
setters <- curves(function(w) w$sets)
if (!length(setters$r)) setters <- curves(function(w) TRUE)
yN <- pad(range(setters$n))
yR <- pad(range(setters$r))

ink <- "#222222"; grid0 <- "grey60"; red <- "#C0392B"
ax <- function(side, ...) axis(side, tcl = -0.2, lwd = 0.5, cex.axis = 0.62, mgp = c(1, if (side == 1) 0.1 else 0.3, 0), las = 1, ...)
panel <- function(ws, xf, yf, yl, last) {
  plot(NA, xlim = LAGS, ylim = yl, axes = FALSE, xlab = "", ylab = "", xaxs = "i")
  rect(Z[1], yl[1], Z[2], yl[2], col = "grey92", border = NA)
  abline(v = 0, lwd = 0.4, col = grid0, lty = 2); abline(h = 0, lwd = 0.4, col = grid0, lty = 2)
  clipped <- FALSE
  for (w in rev(ws)) {
    x <- w[[xf]]; y <- w[[yf]]
    if (!length(y)) next
    lines(x, y, lwd = if (identical(w$col, COL[1])) 1.2 else 1, col = w$col)
    v <- y[inv(x)]
    if (any(v < yl[1] | v > yl[2], na.rm = TRUE)) clipped <- TRUE
  }
  if (clipped) mtext("clipped", side = 3, line = -0.8, adj = 0.98, cex = 0.5, col = red, font = 2)
  ax(2)
  if (last) { ax(1, at = -2:5); mtext("lag from AP (s)", side = 1, line = 1.1, cex = 0.62) } else axis(1, at = -2:5, labels = FALSE, tcl = -0.15, lwd = 0.5)
}

n <- length(cells)
grDevices::cairo_pdf(out, width = 8.5, height = 11, family = "Arial")
par(ps = 9, col.axis = ink, fg = ink, bty = "n", oma = c(1.4, 0, 5.2, 0.4))
layout(cbind(seq(1, by = 4, length.out = n), seq(2, by = 4, length.out = n), seq(3, by = 4, length.out = n), seq(4, by = 4, length.out = n)),
       widths = c(1.45, 2, 2, 2))
for (i in seq_len(n)) {
  c <- cells[[i]]; last <- i == n
  ws <- Filter(function(w) isTRUE(w$analyzable), c$windows)
  par(mar = c(if (last) 2 else 0.5, 0, 0.5, 0)); plot.new()
  text(0.02, 0.90, c$id, adj = 0, font = 2, cex = 0.95)
  text(0.02, 0.76, sprintf("baseline verdict: kernel %s, STA %s", c$verdict$kernel, c$verdict$sta), adj = 0, cex = 0.6, col = red, font = 2)
  yy <- 0.62
  for (k in seq_along(c$windows)) {
    w <- c$windows[[k]]
    # Each window's own kernel verdict (kernels.json from 2026-12-18 on; older files carry none).
    vk <- if (!is.null(w$verdict)) sprintf(" [%s]", w$verdict$kernel) else ""
    txt <- if (isTRUE(w$analyzable)) sprintf("%s %d AP, STA %d/%d%s", w$name, as.integer(w$nSpikes), as.integer(w$staN), as.integer(w$staEvents), vk) else sprintf("%s %d AP: none%s", w$name, as.integer(w$nSpikes), vk)
    text(0.02, yy, txt, adj = 0, cex = 0.56, col = if (isTRUE(w$analyzable)) COL[k] else "grey55", font = if (isTRUE(w$analyzable) && !isTRUE(w$sets)) 3 else 1)
    yy <- yy - 0.13
  }
  r <- if (is.null(nul)) NULL else nul$results[[c$id]]
  if (!is.null(r)) {
    nn <- length(nul$results)
    flag <- r$B$p < 0.05 / nn && r$A$p < 0.05 / nn
    text(0.02, max(yy, 0.04), sprintf("baseline pre-AP p %.3f / %.3f%s", r$A$p, r$B$p, if (flag) " *" else ""), adj = 0, cex = 0.56, font = if (flag) 2 else 1)
  }
  par(mar = c(if (last) 2 else 0.5, 3.2, 0.5, 0.6))
  panel(ws, "t", "kn", yN, last)
  panel(ws, "t", "kk", yR, last)
  panel(ws, "ts", "ss", yR, last)
}
mtext("normalized kernel", side = 3, outer = TRUE, line = 1.0, at = 0.16 + 0.5 * 0.28, cex = 0.8, font = 2)
mtext(expression(bold("kernel, " * Delta * "F/F"[0] * " per AP")), side = 3, outer = TRUE, line = 1.0, at = 0.16 + 1.5 * 0.28, cex = 0.8)
mtext(expression(bold("STA, " * Delta * "F/F"[0])), side = 3, outer = TRUE, line = 1.0, at = 0.16 + 2.5 * 0.28, cex = 0.8)
regs <- unique(unlist(lapply(cells, function(c) vapply(seq_along(c$windows), function(k) sprintf("%d %s", k, c$windows[[k]]$name), ""))))
mtext(sprintf("Target-ROI kernels and STAs by region, producer dF/F0, %s. Free-vector, lambda %s, +/-5 s; masked frames: '%s'.",
      basename(j$klabFolder), j$settings$lambda, j$settings$fvMode), side = 3, outer = TRUE, line = 4.2, cex = 0.66, adj = 0, at = 0.01, font = 2)
mtext(sprintf("Regions in file order: first ink, second orange, third blue (%s). Zero aligned; zeroed on mean over -1 to -0.3 s (gray). Normalized: each curve / its max |value| over 0-5 s.",
      paste(unique(sub("^[0-9]+ ", "", regs)), collapse = ", ")), side = 3, outer = TRUE, line = 3.4, cex = 0.55, adj = 0, at = 0.01)
mtext(sprintf("Each column one y; kernel and STA columns share y. Only curves from >= %d APs set the y scales (others in italics in the row label); a panel that runs off them says 'clipped'.", MINAP),
      side = 3, outer = TRUE, line = 2.75, cex = 0.55, adj = 0, at = 0.01)
ptxt <- if (is.null(nul)) "No null run supplied." else sprintf("Baseline pre-AP p: excursion mean(-1..-0.3) - mean(-5..-2) vs APs shifted 20 s..T-20 s / shifted +/-10-40 s; * = both below 0.05/%d.", length(nul$results))
nn0 <- if (length(none)) paste0(" No kernel in any region: ", paste(vapply(none, function(c) c$id, ""), collapse = ", "), ".") else ""
mtext(paste0(ptxt, nn0), side = 1, outer = TRUE, line = 0.1, cex = 0.5, adj = 0, at = 0.01, col = "grey30")
mtext(sprintf("colonel_kernel %s%s; scripts/kernel-report; %s", substr(j$code$commit, 1, 7), if (isTRUE(j$code$dirty)) " (UNCOMMITTED changes)" else "", a[5]),
      side = 1, outer = TRUE, line = 0.7, cex = 0.5, adj = 0, at = 0.01, col = "grey30")
invisible(dev.off())
cat(out, "\n")
