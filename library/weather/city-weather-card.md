---
id: city-weather-card
title: Weather in a city
subject: Weather
about: The weather in a city right now and the next five days, from Open-Meteo, which needs no key. Pick another city to see its sky.
asks:
  - what's the weather in Delhi
  - do I need an umbrella this week
  - five day forecast for Tokyo
  - how cold is it in London right now
---
## inputs
city = choice("Delhi", "London", "New York", "Tokyo", "Nairobi", label="City")

## data
now: https://api.open-meteo.com/v1/forecast?latitude={{ {"Delhi": 28.61, "London": 51.51, "New York": 40.71, "Tokyo": 35.69, "Nairobi": -1.29}[city] }}&longitude={{ {"Delhi": 77.21, "London": -0.13, "New York": -74.01, "Tokyo": 139.69, "Nairobi": 36.82}[city] }}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5

## sample
now: {"current": {"temperature_2m": 21.5, "relative_humidity_2m": 48, "wind_speed_10m": 9.5, "weather_code": 1, "is_day": 1}, "daily": {"time": ["2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"], "weather_code": [1, 3, 61, 80, 0], "temperature_2m_max": [22.4, 20.4, 17.6, 18.6, 20.9], "temperature_2m_min": [9.6, 10.1, 11.1, 9.6, 8.7]}}

## work
here = now["current"]
days = now["daily"]
temp = here["temperature_2m"]
warmest = max(days["temperature_2m_max"])
wet = sum(1 for c in days["weather_code"] if c >= 51)
night = "" if here["is_day"] else " night"
sky = "\n".join(str(c) for c in days["weather_code"])
def weekday(iso):
    y, m, d = [int(x) for x in iso.split("-")]
    t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4][m - 1]
    y = y - 1 if m < 3 else y
    return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][(y + y // 4 - y // 100 + y // 400 + t + d) % 7]
names = [weekday(t) for t in days["time"]]
head = "| " + " | ".join(names) + " |"
rule = "|" + "---|" * len(names)
highs = "| " + " | ".join(f"**{round(t)}°**" for t in days["temperature_2m_max"]) + " |"
lows = "| " + " | ".join(f"~~{round(t)}°~~" for t in days["temperature_2m_min"]) + " |"

## glyph
{{ here["weather_code"] }}{{ night }}

## note aside
# {{ temp :.0f }}° in {{ city }}
Wind {{ here["wind_speed_10m"] :.0f }} km/h, humidity {{ here["relative_humidity_2m"] :.0f }}%
{{ "No rain this week" if wet == 0 else f"Rain or snow on {wet} of the next 5 days" }}

## table
{{ head }}
{{ rule }}
{{ highs }}
{{ lows }}

## checks
city="Delhi" -> temp=21.5, wet=2, warmest=22.4
city="Tokyo" -> names[0] == "Tue", names[4] == "Sat"
city="London" -> len(names)=5
