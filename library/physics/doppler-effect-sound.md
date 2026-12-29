---
id: doppler-effect-sound
title: Doppler effect for sound
subject: Physics
about: Perceived sound frequency from a moving source. Set the source frequency and speed to see wavefront compression and the pitch shift.
asks:
  - doppler effect calculator
  - moving source sound frequency shift
  - why does a siren change pitch passing by
  - observed frequency of approaching source
  - f prime equals f times v over v minus vs
---
## inputs
f0 = slider(200, 1000, value=440, step=20, unit="Hz", label="Source frequency f0")
vs = slider(0, 120, value=30, step=5, unit="m/s", label="Source speed vs")
## work
v_sound = 343.0

f_app = f0 * (v_sound / (v_sound - vs))
f_rec = f0 * (v_sound / (v_sound + vs))

f_app_round = round(f_app, 1)
f_rec_round = round(f_rec, 1)

shift = round(1.2 * (vs / v_sound), 2)
c1_x = round(0.0 * shift, 2)
c2_x = round(-1.0 * shift, 2)
c3_x = round(-2.0 * shift, 2)
c4_x = round(-3.0 * shift, 2)
## figure
\coordinate (S) at (0,0);
\draw[dashed] (-3.5,0) -- (3.5,0);
\draw ({{c1_x}},0) circle (0.7);
\draw ({{c2_x}},0) circle (1.4);
\draw ({{c3_x}},0) circle (2.1);
\draw ({{c4_x}},0) circle (2.8);
\fill (S) circle (0.12) node[above] {Source};
\draw[thick,->] (0,0) -- (0.8,0) node[right] {$v_s$};
\node[right] at (3.0,1.5) {Approaching};
\node[left] at (-3.0,1.5) {Receding};
## note aside
# {{f_app_round}} Hz ahead, {{f_rec_round}} Hz behind
$f' = f_0 \left(\frac{v}{v \mp v_s}\right)$
Source emits {{f0}} Hz in air ($v = 343\text{ m/s}$). Wavefronts bunch in front and stretch behind.
## checks
f0=440, vs=0 -> f_app_round=440.0, f_rec_round=440.0
f0=440, vs=30 -> f_app_round=482.2, f_rec_round=404.6
f0=500, vs=60 -> f_app_round=606.0, f_rec_round=425.6
f0=1000, vs=100 -> f_app_round=1411.5, f_rec_round=774.3
