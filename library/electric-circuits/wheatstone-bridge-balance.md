---
id: wheatstone-bridge-balance
title: Wheatstone bridge circuit
subject: Electric circuits
about: A four-resistor bridge for determining an unknown resistance. Adjust the resistors to balance the bridge and reduce the detector voltage to zero.
asks:
  - wheatstone bridge calculator
  - condition for balanced bridge
  - find unknown resistance Rx with wheatstone bridge
  - bridge circuit voltage difference
  - R1 / R2 = R3 / Rx formula
---
## inputs
Vin = slider(2, 24, value=10, step=1, unit="V", label="Source voltage Vin")
R1 = slider(100, 2000, value=1000, step=100, unit="Ω", label="R1")
R2 = slider(100, 2000, value=1000, step=100, unit="Ω", label="R2")
R3 = slider(100, 2000, value=1000, step=100, unit="Ω", label="R3")
Rx = slider(100, 2000, value=1200, step=100, unit="Ω", label="Rx")
## work
va = Vin * (R2 / (R1 + R2))
vb = Vin * (Rx / (R3 + Rx))
vg = va - vb

va_round = round(va, 2)
vb_round = round(vb, 2)
vg_round = round(vg, 2)

rx_bal = round((R2 * R3) / R1, 1)
balanced = abs(vg) < 0.005

if balanced:
    status = "Bridge is balanced (V_G = 0 V)"
else:
    status = f"V_G = {vg_round:+.2f} V"
## figure
\coordinate (Top) at (0,2.2);
\coordinate (Bot) at (0,-2.2);
\coordinate (Left) at (-2.2,0);
\coordinate (Right) at (2.2,0);

\draw[thick] (Top) -- (Left) node[midway,above left] {$R_1={{R1}}\,\Omega$};
\draw[thick] (Left) -- (Bot) node[midway,below left] {$R_2={{R2}}\,\Omega$};
\draw[thick] (Top) -- (Right) node[midway,above right] {$R_3={{R3}}\,\Omega$};
\draw[thick] (Right) -- (Bot) node[midway,below right] {$R_x={{Rx}}\,\Omega$};

\draw[dashed,thick] (Left) -- (Right) node[midway,above] {$V_G={{vg_round}}\text{ V}$};

\fill (Top) circle (0.08) node[above] {$V_{in}={{Vin}}\text{ V}$};
\fill (Bot) circle (0.08) node[below] {$0\text{ V}$};
\fill (Left) circle (0.08) node[left] {$V_A={{va_round}}\text{ V}$};
\fill (Right) circle (0.08) node[right] {$V_B={{vb_round}}\text{ V}$};
## note aside
# {{status}}
$\frac{R_1}{R_2} = \frac{R_3}{R_x} \implies R_x = \frac{R_2 R_3}{R_1} = {{rx_bal}}\,\Omega$ for balance.
When balanced, no current flows across the bridge ($V_A = V_B$).
## checks
Vin=10, R1=1000, R2=1000, R3=1000, Rx=1000 -> vg_round=0.0, balanced=True, rx_bal=1000.0
Vin=12, R1=1000, R2=2000, R3=500, Rx=1000 -> vg_round=0.0, balanced=True, rx_bal=1000.0
Vin=10, R1=1000, R2=1000, R3=1000, Rx=1200 -> vg_round=-0.45, balanced=False, rx_bal=1000.0
Vin=10, R1=500, R2=1000, R3=1000, Rx=1000 -> va_round=6.67, vb_round=5.0, vg_round=1.67
