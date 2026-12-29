---
id: carnot-heat-engine
title: Carnot heat engine efficiency
subject: Physics
about: Maximum theoretical efficiency of a heat engine between two temperatures. Adjust reservoir temperatures and heat input to see work output and waste heat.
asks:
  - carnot efficiency calculator
  - maximum efficiency of heat engine
  - carnot cycle eta = 1 - Tc/Th
  - heat engine efficiency between two temperatures
  - thermodynamic efficiency formula
---
## inputs
Th = slider(600, 1200, value=900, step=25, unit="K", label="Hot reservoir Th")
Tc = slider(200, 500, value=300, step=25, unit="K", label="Cold reservoir Tc")
Qh = slider(200, 2000, value=1000, step=100, unit="J", label="Heat input Qh")
## work
eta = 1.0 - (Tc / Th)
eta_pct = round(eta * 100.0, 1)

W = round(Qh * eta, 1)
Qc = round(Qh - W, 1)
## figure
\coordinate (TopBox) at (0,2.3);
\coordinate (Engine) at (0,0.5);
\coordinate (BotBox) at (0,-1.3);

\draw[thick] (-2,1.9) rectangle (2,2.7);
\node at (0,2.3) {Hot reservoir ($T_h = {{Th}}\text{ K}$)};

\draw[thick] (Engine) circle (0.6);
\node at (Engine) {Engine};

\draw[thick] (-2,-1.7) rectangle (2,-0.9);
\node at (0,-1.3) {Cold reservoir ($T_c = {{Tc}}\text{ K}$)};

\draw[thick,->] (0,1.9) -- (0,1.1) node[midway,right] {$Q_h = {{Qh}}\text{ J}$};
\draw[thick,->] (0,-0.1) -- (0,-0.9) node[midway,right] {$Q_c = {{Qc}}\text{ J}$};
\draw[thick,->] (0.6,0.5) -- (2.2,0.5) node[right] {$W = {{W}}\text{ J}$};
## note aside
# $\eta = {{eta_pct}}\%$ (W = {{W}} J)
$\eta_{Carnot} = 1 - \frac{T_c}{T_h} = \frac{W}{Q_h}$
$Q_c = {{Qc}}\text{ J}$ released to cold sink. Ideal thermodynamic limit; real engines achieve less.
## checks
Th=1000, Tc=500, Qh=1000 -> eta_pct=50.0, W=500.0, Qc=500.0
Th=800, Tc=200, Qh=1000 -> eta_pct=75.0, W=750.0, Qc=250.0
Th=1200, Tc=300, Qh=1000 -> eta_pct=75.0, W=750.0, Qc=250.0
Th=600, Tc=300, Qh=500 -> eta_pct=50.0, W=250.0, Qc=250.0
