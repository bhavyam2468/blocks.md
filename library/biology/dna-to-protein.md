---
id: dna-to-protein
title: From DNA to mRNA to protein
subject: Biology
about: Transcribes a typed DNA sequence into mRNA and translates it codon by codon, from the first AUG to a stop. Choose coding or template strand.
asks:
  - transcribe and translate this DNA sequence
  - what protein does TACGGATTCACT make
  - convert DNA to mRNA to amino acids
  - how does the central dogma work with an example
  - which amino acids do these codons code for
---
## inputs
dna = words("TACGGATTCACT", most=24, label="DNA")
strand = choice("template", "coding", value="template", label="strand given")
## work
s = "".join(c for c in dna.upper().replace("U", "T") if c in "ACGT")
if strand == "coding":
    m = s.replace("T", "U")
else:
    pairs = {"A": "U", "T": "A", "G": "C", "C": "G"}
    m = "".join(pairs[c] for c in s)
code = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG"
three = {"A": "Ala", "R": "Arg", "N": "Asn", "D": "Asp", "C": "Cys", "Q": "Gln", "E": "Glu", "G": "Gly", "H": "His", "I": "Ile", "L": "Leu", "K": "Lys", "M": "Met", "F": "Phe", "P": "Pro", "S": "Ser", "T": "Thr", "W": "Trp", "Y": "Tyr", "V": "Val"}
start = m.find("AUG")
off = start if start >= 0 else 0
dcol = []
mcol = []
acol = []
names = []
stopped = False
if off > 0:
    dcol.append("~~" + s[:off] + "~~")
    mcol.append("~~" + m[:off] + "~~")
    acol.append("–")
for i in range(off, len(m), 3):
    d = s[i:i+3]
    c = m[i:i+3]
    a = "–"
    if stopped:
        d = "~~" + d + "~~"
        c = "~~" + c + "~~"
    elif start >= 0 and len(c) == 3:
        x = code[16 * "UCAG".index(c[0]) + 4 * "UCAG".index(c[1]) + "UCAG".index(c[2])]
        if x == "*":
            a = "Stop"
            stopped = True
        else:
            names.append(three[x])
            a = "**Met**" if i == start else three[x]
    dcol.append(d)
    mcol.append(c)
    acol.append(a)
if not dcol:
    dcol = ["–"]
    mcol = ["–"]
    acol = ["–"]
drow = "| _DNA_ | " + " | ".join(dcol) + " |"
mrow = "| _mRNA_ | " + " | ".join(mcol) + " |"
arow = "| _protein_ | " + " | ".join(acol) + " |"
protein = "-".join(names) if names else "none"
count = len(names)
if start < 0:
    msg = "No AUG start codon, so nothing is made."
elif stopped:
    msg = "Starts at AUG and ends at a stop codon."
else:
    msg = "Starts at AUG. No stop codon reached."
## table
{{ drow }}
{{ mrow }}
{{ arow }}
## note
**Protein: {{protein}}**
{{msg}}
The template strand is read here 3′ to 5′, the coding strand 5′ to 3′.
## checks
dna="TACGGATTCACT", strand="template" -> protein="Met-Pro-Lys", count=3
dna="ATGTTTTAA", strand="coding" -> protein="Met-Phe", count=2
dna="GGATGTGGTAG", strand="coding" -> protein="Met-Trp", count=2
dna="CCC", strand="coding" -> protein="none", count=0
