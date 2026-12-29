---
id: medical-test-base-rate
title: Medical test and base rate
subject: Statistics
about: A test with a given sensitivity and specificity on a population with a given prevalence. Change the three rates to see how many of 1000 people test positive and what a positive result really means.
asks:
  - if a test is 99% accurate and disease is rare
  - chance of disease after a positive test
  - false positives outweigh true positives
  - base rate fallacy with medical testing
  - how prevalence changes positive predictive value
---
## inputs
prevalence = slider(0.1, 50, value=1, step=0.1, unit="%", label="Prevalence")
sensitivity = slider(50, 100, value=99, step=1, unit="%", label="Sensitivity")
specificity = slider(50, 100, value=99, step=1, unit="%", label="Specificity")

## work
total = 1000
sick = total * prevalence / 100
well = total - sick
tp = sick * sensitivity / 100
fn = sick - tp
fp = well * (1 - specificity / 100)
tn = well - fp
ppv = tp / (tp + fp)

## table
| Per 1000 | Test positive | Test negative |
|---|---|---|
| Disease | {{ tp :.1f }} | {{ fn :.1f }} |
| No disease | {{ fp :.1f }} | {{ tn :.1f }} |

## note aside
# {{ 100 * ppv :.1f }}%
of positive tests are true.
$P(D|+) = \frac{TP}{TP + FP}$

## checks
prevalence=1, sensitivity=99, specificity=99 -> ppv=0.5
prevalence=10, sensitivity=90, specificity=90 -> ppv=0.5
prevalence=50, sensitivity=80, specificity=90 -> ppv=0.8889
prevalence=0.1, sensitivity=99, specificity=99 -> ppv=0.0902
