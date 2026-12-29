---
id: projectile-range
title: Projectile motion
subject: Physics
about: The path of something thrown from the ground without air resistance. Set its speed, the angle and gravity, and read its range, greatest height and time in the air.
asks:
  - path of a projectile
  - range and maximum height of a ball thrown at an angle
  - which launch angle goes the farthest
  - a ball is kicked at 20 m/s at 30 degrees, how far does it go
  - time of flight formula
---
## inputs
v = slider(5, 50, value=20, unit="m/s", label="Speed")
angle = slider(5, 85, value=45, unit="°", label="Angle")
g = slider(1.6, 24.8, step=0.1, value=9.8, unit="m/s²", label="Gravity")

## work
a = math.radians(angle)
flight = 2 * v * math.sin(a) / g
reach = v * math.cos(a) * flight
high = (v * math.sin(a)) ** 2 / (2 * g)
xs = [reach * i / 40 for i in range(41)]
ys = [x * math.tan(a) - g * x ** 2 / (2 * (v * math.cos(a)) ** 2) for x in xs]
ys = [round(max(0, y), 4) for y in ys]

## chart
import matplotlib.pyplot as plt
plt.plot({{xs}}, {{ys}})
plt.xlabel("Distance (m)")
plt.ylabel("Height (m)")

## note aside
# {{reach:.1f}} m far
{{high:.1f}} m high, {{flight:.1f}} s in the air

$R = \frac{v^2 \sin 2\theta}{g}$
$H = \frac{v^2 \sin^2\theta}{2g}$

## checks
v=20, angle=45, g=9.8 -> reach=40.8, high=10.2, flight=2.89
v=20, angle=30, g=9.8 -> reach=35.3, high=5.1
v=10, angle=80, g=10 -> reach=3.42
