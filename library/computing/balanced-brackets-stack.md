---
id: balanced-brackets-stack
title: Matching brackets with a stack
subject: Computer science
about: Checks whether brackets are balanced, one character at a time, showing the stack as it grows and shrinks. Type your own brackets and step through.
asks:
  - how to check for balanced parentheses using a stack
  - valid parentheses problem explained
  - are these brackets matched {[()]}
  - why is a stack used to match brackets
  - trace the stack for ([)]
---
## inputs
text = words("{[()()]}", most=16, label="brackets")
step = steps("count", label="step")
## work
chars = [c for c in text if c in "()[]{}"]
pair = {")": "(", "]": "[", "}": "{"}
stack = []
states = [(0, [], "Nothing read yet.")]
bad = False
for i, c in enumerate(chars):
    if c in "([{":
        stack.append(c)
        say = c + " opens, so push it."
    elif stack and stack[-1] == pair[c]:
        stack.pop()
        say = c + " closes " + pair[c] + ", so pop it."
    elif stack:
        say = c + " does not match " + stack[-1] + " on top."
        bad = True
    else:
        say = c + " has nothing to close."
        bad = True
    states.append((i + 1, list(stack), say))
    if bad:
        break
balanced = 1 if not bad and not stack else 0
count = len(states)
now = min(step, count - 1)
pos, held, msg = states[now]
if now < count - 1:
    verdict = "Reading"
elif balanced:
    verdict = "Balanced"
else:
    verdict = "Not balanced"
end = ""
if now == count - 1 and not bad and stack:
    end = "Something was left open."
seen = []
for j, c in enumerate(chars):
    if j == pos - 1:
        seen.append("**" + c + "**")
    elif j < pos - 1:
        seen.append("~~" + c + "~~")
    else:
        seen.append(c)
if not seen:
    seen = ["–"]
depth = max(1, max(len(s[1]) for s in states))
cells = held + [" "] * (depth - len(held))
top = "| _input_ | " + " | ".join(seen) + " |"
low = "| _stack_ | " + " | ".join(cells) + " |"
## table
{{ top }}
## table
{{ low }}
## note
# {{verdict}}
{{msg}}
{{end}}
The top of the stack is on the right.
## checks
text="{[()()]}", step=8 -> balanced=1, count=9
text="([)]", step=3 -> balanced=0, count=4
text="((", step=2 -> balanced=0, count=3
text=")", step=1 -> balanced=0, count=2
