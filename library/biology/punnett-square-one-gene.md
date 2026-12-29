---
id: punnett-square-one-gene
title: Punnett square for one gene
subject: Biology
about: A Punnett square for one gene with a dominant allele A and a recessive a. Set each parent to AA, Aa or aa and see the odds for a child.
asks:
  - punnett square for Aa x Aa
  - if both parents are carriers what are the chances the child is affected
  - monohybrid cross genotype and phenotype ratios
  - can two brown eyed parents have a child with the recessive trait
  - cross a heterozygous with a homozygous recessive
---
## inputs
mother = choice("AA", "Aa", "aa", value="Aa", label="mother")
father = choice("AA", "Aa", "aa", value="Aa", label="father")
## work
kids = []
rows = []
for a in mother:
    cells = []
    for b in father:
        g = "".join(sorted(a + b))
        kids.append(g)
        cells.append("**aa**" if g == "aa" else g)
    rows.append("| _" + a + "_ | " + " | ".join(cells) + " |")
top = "| _×_ | _" + father[0] + "_ | _" + father[1] + "_ |"
row1 = rows[0]
row2 = rows[1]
pure = 25 * kids.count("AA")
carrier = 25 * kids.count("Aa")
recessive = 25 * kids.count("aa")
dominant = pure + carrier
## table
{{ top }}
{{ row1 }}
{{ row2 }}
## note aside
# {{recessive}}% show the recessive trait
{{dominant}}% show the dominant one.

AA {{pure}}%, Aa {{carrier}}%, aa {{recessive}}%
Rows are the mother's alleles, columns the father's.
These are the odds for each child.
## checks
mother="Aa", father="Aa" -> pure=25, carrier=50, recessive=25, dominant=75
mother="Aa", father="aa" -> recessive=50, carrier=50
mother="AA", father="aa" -> carrier=100, recessive=0
mother="aa", father="aa" -> recessive=100, dominant=0
