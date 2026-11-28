# Talk plan, Brest version
BRAIN team seminar, IMT Atlantique, 30/11/2026. About 45 minutes.
Federated Learning on Riemannian Manifolds: Personalization and Differential Privacy

Budget (content slides, dividers excluded)
  Front matter       3 min   title, about me, collaborators, contents
  1. Problem         5 min   4 slides, unchanged
  2. Geometry        5 min   3 slides
  3. SPDNet          4 min   2 slides, architecture with batch norm and size track
  4. Riemannian FL   5 min   4 slides, FL + local step + two aggregation slides
  5. Personalisation 9 min   7 slides, ICASSP 2027 results, batch norm, low-data regimes
  6. Privacy        11 min   8 slides, TMLR submission
  7. Perspectives    3 min   current work, future work, papers with QR codes
                    ------
                    45 min

Backup after "Questions": references, threat model, f-DP calibration, proof schema.

Data sources
  src/js/data/paper-results.js  extracted from the ICASSP fig_23.tex and the batch-norm
                                study fig_datasize.tex (tools script, not in the repo)
  src/js/figures/pfl-results.js ICASSP Table 3 and batch-norm tab_bn.tex, typed in
  src/js/figures/results.js     TMLR tables/table_fed.tex
