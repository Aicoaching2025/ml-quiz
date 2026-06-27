import { useState, useEffect, useRef } from "react";

const QUESTIONS = [
  // ───────────────────────── BAYESIAN METHODS ─────────────────────────
  {
    id: 1, category: "Bayesian", categoryColor: "#00D4FF", icon: "🎲",
    question: "You hold a weak (diffuse) prior that a new macro signal has positive expected return. You then observe 250 days of strongly positive performance. What does your posterior look like?",
    options: [
      "The prior dominates — your conclusion barely moves",
      "The likelihood dominates — with a diffuse prior and lots of data, the posterior concentrates near the data-driven estimate",
      "Prior and likelihood cancel out, leaving you uncertain",
      "The posterior is undefined without a conjugate prior"
    ],
    correct: 1,
    explanation: "When the prior is weak/diffuse and the data is plentiful and informative, the likelihood dominates the posterior. Posterior ∝ Prior × Likelihood — a flat prior contributes little, so the posterior collapses toward the maximum-likelihood estimate. The flip side matters on the job: when data is SPARSE (the role's whole premise), a thoughtful prior does a lot of the work and should be chosen deliberately, not by default.",
    roleLink: "Core to the role: 'generate insight from incomplete or noisy data.' With short or fragmented histories, your prior is not a nuisance parameter — it's where domain expertise enters the model."
  },
  {
    id: 2, category: "Bayesian", categoryColor: "#00D4FF", icon: "🎲",
    question: "You model the probability that a leading indicator correctly calls a market move, having seen 8 hits in 10 tries. You put a Beta prior on that probability. Why is Beta the natural choice?",
    options: [
      "Beta is the only distribution bounded on [0,1]",
      "Beta is conjugate to the Binomial likelihood — the posterior is also Beta(α+hits, β+misses), available in closed form with no sampling",
      "Beta guarantees the estimate equals 0.8",
      "Beta removes the need for a likelihood entirely"
    ],
    correct: 1,
    explanation: "Beta is the conjugate prior for a Binomial/Bernoulli likelihood: start with Beta(α, β), observe h hits and m misses, and the posterior is exactly Beta(α+h, β+m). No MCMC, no integration — just update the counts. With Beta(1,1) (uniform) + 8 hits, 2 misses → Beta(9,3), posterior mean 9/12 = 0.75. Conjugacy buys you fast, analytic updating, which is invaluable when you're refreshing views as new data streams in.",
    roleLink: "Conjugate updates are the backbone of online/streaming belief updating — refresh a probability as each new print arrives without re-fitting from scratch."
  },
  {
    id: 3, category: "Bayesian", categoryColor: "#00D4FF", icon: "🎲",
    question: "Your model produces a 95% credible interval of [0.3, 1.1] for a strategy's Sharpe ratio. What is the correct interpretation?",
    options: [
      "If we repeated the study many times, 95% of such intervals would contain the true Sharpe",
      "Given the data and prior, there is a 95% probability the true Sharpe lies in [0.3, 1.1]",
      "95% of historical Sharpe values fell in this range",
      "The Sharpe ratio is definitely 0.7 ± 0.4"
    ],
    correct: 1,
    explanation: "A Bayesian credible interval is a DIRECT probability statement about the parameter: given your model and data, there's a 95% probability the true value lies inside. That's the intuitive interpretation people WANT — and it's exactly what a frequentist confidence interval does NOT give you (option A is the CI interpretation, which is about the procedure across hypothetical repetitions). This distinction matters when you tell a client 'we're 95% sure.'",
    roleLink: "Clients hear 'confidence' and assume the Bayesian meaning. Using credible intervals lets you say what they think you're saying — and you must communicate uncertainty honestly to non-technical audiences."
  },
  {
    id: 4, category: "Bayesian", categoryColor: "#00D4FF", icon: "🎲",
    question: "You need expected-return estimates for 60 stocks, but many have only a few months of history. A hierarchical (multilevel) Bayesian model helps how?",
    options: [
      "It throws out the short-history names so estimates are clean",
      "It applies partial pooling — noisy, data-poor estimates shrink toward the cross-sectional mean, while data-rich names stay close to their own data",
      "It forces every stock to the same expected return",
      "It guarantees higher returns by combining stocks"
    ],
    correct: 1,
    explanation: "Hierarchical models share statistical strength across groups via PARTIAL POOLING. Each stock's estimate is a precision-weighted blend of its own (noisy) data and the group-level distribution. Names with little data get pulled hard toward the population mean (shrinkage); names with lots of data barely move. This reduces overfitting to noise and outperforms both 'estimate each separately' and 'lump everyone together.' It's the James–Stein insight made principled.",
    roleLink: "Directly maps to 'sparse, noisy, fragmented datasets.' Hierarchical shrinkage is the canonical Bayesian tool for getting stable estimates when per-entity data is thin."
  },
  {
    id: 5, category: "Bayesian", categoryColor: "#00D4FF", icon: "🎲",
    question: "Your posterior has no closed form, so you run MCMC (e.g. Hamiltonian Monte Carlo / NUTS). What does it actually produce, and what must you check?",
    options: [
      "A single point estimate; check the R² value",
      "Draws from the posterior distribution; check convergence diagnostics like R-hat ≈ 1 and effective sample size",
      "The exact analytic posterior; no checks needed",
      "The prior distribution; check that it's uniform"
    ],
    correct: 1,
    explanation: "MCMC returns SAMPLES from the posterior. You summarize them to get posterior means, credible intervals, and probabilities of events — no closed form required. But the samples are only valid if the chains converged: check R-hat (should be ≈ 1.0; >1.01 is a warning), effective sample size (enough independent draws), trace plots (good mixing), and divergences (a red flag in HMC). Reporting posterior quantities from unconverged chains is a classic, costly mistake.",
    roleLink: "Modern probabilistic programming (PyMC, Stan, NumPyro) makes Bayesian models practical for production. Knowing the diagnostics separates a trustworthy model from a plausible-looking but broken one."
  },

  // ─────────────────────── PROBABILISTIC MODELING ───────────────────────
  {
    id: 6, category: "Probabilistic", categoryColor: "#FF6B6B", icon: "📈",
    question: "Your model says '70% chance this name beats its benchmark next quarter.' Across all your 70% calls, the event actually happens 52% of the time. What's the problem and the fix?",
    options: [
      "Nothing — 52% still beats a coin flip",
      "The model is miscalibrated (overconfident). Recalibrate (Platt/isotonic) and evaluate with a proper scoring rule like log loss or Brier",
      "Raise every probability to 90% so it's more confident",
      "Switch from probabilities to hard yes/no predictions"
    ],
    correct: 1,
    explanation: "A well-CALIBRATED model's 70% predictions come true about 70% of the time. Here, 70%-stated events happen only 52% — systematic overconfidence. Calibration is distinct from accuracy/discrimination: a model can rank-order well (good AUC) yet be badly calibrated. Fix by recalibrating (Platt scaling, isotonic regression) and judging probabilities with PROPER scoring rules (log loss, Brier score) that punish overconfidence, rather than accuracy alone.",
    roleLink: "If client deliverables quote probabilities, calibration is non-negotiable — a miscalibrated 'high conviction' call erodes trust the moment the base rate doesn't match."
  },
  {
    id: 7, category: "Probabilistic", categoryColor: "#FF6B6B", icon: "📈",
    question: "A colleague says 'we can shrink the model's uncertainty with more data.' When is that TRUE, and when is it not?",
    options: [
      "Always true — more data always means less uncertainty",
      "True for epistemic uncertainty (from limited data/knowledge), but aleatoric uncertainty is irreducible noise in the process and won't vanish with more data",
      "Never true — uncertainty is fixed",
      "Only true for linear models"
    ],
    correct: 1,
    explanation: "Two kinds of uncertainty. EPISTEMIC uncertainty comes from our limited data/knowledge about the model — it shrinks as you collect more data. ALEATORIC uncertainty is the irreducible randomness inherent in the data-generating process (markets are genuinely stochastic); no amount of data removes it. Conflating them leads to false precision: you can't 'collect your way' out of the inherent noise in returns. Quantifying and separating the two is exactly 'quantify uncertainty to inform decisions.'",
    roleLink: "'Build frameworks that quantify uncertainty.' Telling a client which part of the uncertainty is reducible (worth gathering more data) vs irreducible (must be hedged/accepted) is a high-value distinction."
  },
  {
    id: 8, category: "Probabilistic", categoryColor: "#FF6B6B", icon: "📈",
    question: "Returns look fat-tailed and visibly switch between calm and turbulent periods. Which probabilistic structure captures BOTH features?",
    options: [
      "A single Gaussian fit to all the data",
      "A regime-switching / Hidden Markov Model (or a mixture of distributions) with latent states for calm vs volatile periods",
      "Ordinary least squares regression",
      "A uniform distribution over returns"
    ],
    correct: 1,
    explanation: "A single Gaussian can't produce fat tails or volatility clustering. A MIXTURE / regime-switching model introduces a latent state (e.g., 'calm' vs 'stress') with its own variance, and a Hidden Markov Model adds persistence so regimes cluster in time. The marginal distribution becomes a mixture of Gaussians — fat-tailed and multimodal — matching what you see in markets. Latent-variable models are how you encode 'unobserved regime drives observed behavior.'",
    roleLink: "Regime models surface 'inconsistencies across macro indicators and market pricing' — they let you flag when the market has shifted into a different statistical state."
  },
  {
    id: 9, category: "Probabilistic", categoryColor: "#FF6B6B", icon: "📈",
    question: "You issue probabilistic forecasts for a binary market event and want to score them honestly. Why prefer Brier score / log loss over plain accuracy?",
    options: [
      "Accuracy is harder to compute",
      "They are proper scoring rules — minimized only by reporting your true probabilities, so they reward calibration and punish overconfidence; accuracy ignores how confident you were",
      "They always give higher numbers, which looks better",
      "Accuracy can't be used for binary events"
    ],
    correct: 1,
    explanation: "A PROPER scoring rule is one whose expected score is optimized by reporting your honest probability — so it discourages gaming and rewards calibration. Log loss and Brier score both qualify; they heavily penalize confident-but-wrong forecasts (log loss → ∞ as a confident wrong probability → certainty). Plain accuracy throws away the probability entirely: a 0.51 and a 0.99 'up' call both count the same, hiding overconfidence. For probabilistic deliverables, proper scores are the right evaluation.",
    roleLink: "When your product IS a probability, the evaluation metric must reward honest uncertainty — otherwise the incentive is to overstate conviction."
  },

  // ───────────────────────── CAUSAL INFERENCE ─────────────────────────
  {
    id: 10, category: "Causal", categoryColor: "#A855F7", icon: "🔗",
    question: "Two market variables move together tightly. Before telling a client one DRIVES the other, what must you rule out first?",
    options: [
      "Nothing — strong correlation is enough to claim causation",
      "A confounder (common cause driving both) and reverse causation — correlation alone can't distinguish these from a true causal link",
      "Whether the correlation is exactly 1.0",
      "Whether both series are stored in the same database"
    ],
    correct: 1,
    explanation: "Correlation is consistent with several stories: X→Y, Y→X, a confounder Z→X and Z→Y, or coincidence (spurious correlation, common with trending/non-stationary financial series). Before any causal claim you must rule out CONFOUNDING (e.g., both equity and credit moves driven by a shift in risk sentiment) and REVERSE causation. This is the discipline the role demands: 'apply causal inference to understand market drivers' — not just find co-movement.",
    roleLink: "The whole point of causal methods here is to move past 'these moved together' to 'this is a driver' — the distinction between a backtested correlation and an actionable investment view."
  },
  {
    id: 11, category: "Causal", categoryColor: "#A855F7", icon: "🔗",
    question: "You suspect policy rates affect equity valuations, but both also respond to growth expectations (a confounder). With observational data, how can you estimate the CAUSAL effect of rates?",
    options: [
      "Just regress valuations on rates and read the coefficient",
      "Use an instrumental variable — something that shifts rates but affects valuations ONLY through rates (e.g., an exogenous policy surprise)",
      "Use a larger sample so confounding disappears",
      "Drop the growth variable and ignore it"
    ],
    correct: 1,
    explanation: "A naive regression of valuations on rates is biased because growth expectations move both (confounding). An INSTRUMENTAL VARIABLE breaks this: find a variable that influences rates but is otherwise unrelated to valuations except through rates (e.g., the surprise component of a policy decision). Valid instruments must be relevant (truly move rates) and satisfy the exclusion restriction (no direct path to valuations). IV recovers the causal effect where adjustment alone can't, when you can't observe all confounders.",
    roleLink: "Natural experiments and instruments (policy shocks, index reconstitutions, regulatory changes) are how you get causal leverage from observational market data — you rarely get to run a clean RCT."
  },
  {
    id: 12, category: "Causal", categoryColor: "#A855F7", icon: "🔗",
    question: "A factor looks profitable in every individual sector, but UNPROFITABLE when you pool all sectors together. What's going on?",
    options: [
      "A data error — this is impossible",
      "Simpson's paradox — an aggregation effect; a lurking variable (sector mix/exposure) reverses the trend, so you must condition on the right grouping",
      "The factor is simply random noise",
      "You need more decimal places in the returns"
    ],
    correct: 1,
    explanation: "Simpson's paradox: a relationship that holds within every subgroup can reverse once subgroups are combined, because the grouping variable is correlated with both the treatment and the outcome (here, sector mix). Pooling lets a confounding composition effect dominate. The fix is causal, not numerical: identify the confounder and condition on it (the correct DAG tells you whether to aggregate or stratify). Blindly pooling — or blindly stratifying — can both mislead.",
    roleLink: "Surfacing this kind of aggregation trap is exactly 'surface inconsistencies across datasets' — and a great, intuitive story to explain to a non-technical stakeholder."
  },
  {
    id: 13, category: "Causal", categoryColor: "#A855F7", icon: "🔗",
    question: "A new regulation hits one sector but not a comparable one. To estimate its causal impact on returns, you compare both sectors before and after. What method is this, and what's the key assumption?",
    options: [
      "Simple before/after comparison; assumes nothing changed elsewhere",
      "Difference-in-differences; the key assumption is parallel trends — absent the regulation, treated and control would have moved in parallel",
      "Instrumental variables; assumes a strong instrument",
      "Pearson correlation; assumes linearity"
    ],
    correct: 1,
    explanation: "This is DIFFERENCE-IN-DIFFERENCES (DiD): take the change (after − before) in the treated sector and subtract the change in the control sector, netting out common shocks (market-wide moves) and fixed sector differences. Its identifying assumption is PARALLEL TRENDS: in the absence of the regulation, the two groups would have evolved in parallel. You support it by checking pre-treatment trends track each other. DiD is the workhorse for natural experiments in observational data.",
    roleLink: "Regulatory changes, index events, and policy shifts are natural experiments. DiD turns them into causal estimates of market impact — the basis for a defensible investment view."
  },

  // ──────────────────── UNCERTAINTY • SPARSE / NOISY DATA ────────────────────
  {
    id: 14, category: "Sparse & Noisy", categoryColor: "#10B981", icon: "🌫️",
    question: "An alternative-data feed has gaps, and the gaps appear MORE often during volatile periods (i.e., missingness depends on the unobserved value). What is this, and why is it dangerous?",
    options: [
      "Missing Completely At Random (MCAR) — safe to drop rows",
      "Missing Not At Random (MNAR) — the missingness carries information; naive deletion or mean-imputation biases your estimates",
      "Missing At Random (MAR) — imputation is always unbiased",
      "Not a problem — just interpolate linearly"
    ],
    correct: 1,
    explanation: "Three mechanisms: MCAR (missingness independent of everything — dropping is unbiased but wasteful), MAR (depends only on OBSERVED variables — principled imputation works), and MNAR (depends on the UNOBSERVED value itself). Here, data goes missing precisely when the underlying quantity is extreme (volatile periods), so the missingness is informative — MNAR. Deleting or mean-imputing systematically biases you toward the calm regime and understates tail risk. You must model the missingness mechanism (or do sensitivity analysis).",
    roleLink: "'Fragmented datasets' almost always means non-random missingness. Recognizing MNAR — and not silently dropping it — separates a robust framework from one that quietly understates risk."
  },
  {
    id: 15, category: "Sparse & Noisy", categoryColor: "#10B981", icon: "🌫️",
    question: "You have only 60 monthly return observations and want an uncertainty estimate for the Sharpe ratio WITHOUT assuming returns are normal. What's a robust approach?",
    options: [
      "Assume normality and use the textbook formula anyway",
      "Bootstrap — resample the returns with replacement many times to build an empirical sampling distribution of the Sharpe",
      "Report the point estimate with no interval",
      "Collect 600 more months instantly"
    ],
    correct: 1,
    explanation: "The BOOTSTRAP estimates a statistic's sampling distribution by resampling your data with replacement and recomputing the statistic each time. It makes no parametric (e.g., normality) assumption, which matters because returns are fat-tailed and the Sharpe's analytic standard error assumes normal IID returns. With 60 points you can produce a bootstrap confidence interval and see just how wide the uncertainty really is. (For dependence, use a block bootstrap to preserve autocorrelation.)",
    roleLink: "Small samples are the norm with monthly or regime-specific data. The bootstrap is the pragmatic way to attach honest error bars to performance numbers in deliverables."
  },
  {
    id: 16, category: "Sparse & Noisy", categoryColor: "#10B981", icon: "🌫️",
    question: "From a Bayesian view, adding an L2 (ridge) penalty on regression coefficients is equivalent to assuming WHAT about those coefficients?",
    options: [
      "A uniform prior — anything goes",
      "A zero-mean Gaussian prior on the coefficients (L1/Lasso corresponds instead to a Laplace prior)",
      "No prior at all — it's purely frequentist",
      "A prior that forces coefficients to exactly 1"
    ],
    correct: 1,
    explanation: "Regularization IS a prior. Maximizing the penalized likelihood equals finding the posterior mode (MAP). An L2 penalty λ‖β‖² corresponds to a zero-mean Gaussian prior on β (larger λ ⇒ tighter prior ⇒ more shrinkage). An L1 penalty (Lasso) corresponds to a Laplace prior, whose sharp peak at zero produces exact-zero coefficients (sparsity/selection). Seeing regularization as a prior tells you how to choose penalties: encode what you actually believe about coefficient size and sparsity.",
    roleLink: "With many noisy features and little data, shrinkage priors prevent the model from chasing noise — the Bayesian framing makes the strength of that shrinkage an explicit, defensible choice."
  },
  {
    id: 17, category: "Sparse & Noisy", categoryColor: "#10B981", icon: "🌫️",
    question: "You screen 500 candidate signals and find 12 with p < 0.05. A colleague wants to trade all 12. Why pump the brakes?",
    options: [
      "12 is too few signals to bother with",
      "Multiple testing — at α=0.05 you'd expect ~25 false positives by pure chance, so 'significant' here is uninformative; correct for it (FDR/Bonferroni) and demand out-of-sample validation",
      "p < 0.05 guarantees the signals are real",
      "You should lower the threshold to p < 0.10 to find more"
    ],
    correct: 1,
    explanation: "This is the multiple-comparisons / data-mining trap. Testing 500 signals at α=0.05 yields ~500×0.05 = 25 false positives even if NONE work — so finding 12 is actually fewer than chance noise would produce. Remedies: control the family-wise error (Bonferroni) or false discovery rate (Benjamini–Hochberg), insist on genuine out-of-sample/holdout testing, and use finance-specific tools like the Deflated Sharpe Ratio that adjust for the number of trials. Backtest overfitting is the cardinal sin of quant research.",
    roleLink: "'Hands-on modeling and applied research' in markets lives or dies on avoiding backtest overfitting. Reporting the number of trials and correcting for it is what makes a result trustworthy."
  },

  // ─────────────────────── GRAPH / NETWORK MODELS ───────────────────────
  {
    id: 18, category: "Network", categoryColor: "#FBBF24", icon: "🕸️",
    question: "Two stocks are highly correlated — but only because both track the broad market. How do you measure their DIRECT relationship, stripping out the common factor?",
    options: [
      "Use the raw Pearson correlation — it already accounts for this",
      "Use partial correlation — the correlation between the two after conditioning on the common factor(s); it isolates the direct link",
      "Multiply the two correlations together",
      "Switch to a bar chart"
    ],
    correct: 1,
    explanation: "Raw (marginal) correlation lumps direct and indirect (factor-mediated) co-movement together. PARTIAL correlation measures the association between two variables after removing the linear effect of the conditioning set (e.g., the market factor) — it answers 'are they related beyond their shared exposure?' This is the foundation of Gaussian graphical models, where the inverse covariance (precision) matrix encodes partial correlations and tells you which links are DIRECT vs merely induced by a common driver.",
    roleLink: "'Design network/graph-based models to capture relationships across diverse datasets.' Partial correlation / precision-matrix networks are precisely how you build a network of direct dependencies rather than a hairball of spurious factor-driven edges."
  },
  {
    id: 19, category: "Network", categoryColor: "#FBBF24", icon: "🕸️",
    question: "You've built a network of interlinked financial institutions. Which nodes are most likely to be SYSTEMICALLY important (their distress propagates widely)?",
    options: [
      "The nodes with the fewest connections",
      "High-centrality nodes — e.g., high eigenvector or betweenness centrality — that are connected to many others or sit on many paths through the network",
      "Whichever node was added to the dataset first",
      "Centrality is irrelevant to systemic risk"
    ],
    correct: 1,
    explanation: "Network centrality measures quantify how influential a node is. DEGREE centrality counts direct links; EIGENVECTOR centrality rewards being connected to other well-connected nodes (influence flows recursively); BETWEENNESS centrality flags nodes that lie on many shortest paths (bottlenecks/bridges through which contagion travels). Systemically important institutions tend to score high on these — their failure can cascade. Centrality turns a relationship graph into a ranked map of where risk concentrates.",
    roleLink: "Graph models let you 'capture relationships across diverse datasets' and quantify contagion/concentration — exactly the kind of structural risk insight that powers a differentiated client product."
  },
  {
    id: 20, category: "Network", categoryColor: "#FBBF24", icon: "🕸️",
    question: "A correlation-based asset network looks like a dense hairball with almost every node connected to every other. What's a principled way to extract the meaningful structure?",
    options: [
      "Keep all edges — more edges means more information",
      "Filter to the significant/strong structure — e.g., a Minimum Spanning Tree or a thresholded partial-correlation graph — to reveal the backbone of dependencies",
      "Randomly delete half the edges",
      "Conclude the assets are unrelated"
    ],
    correct: 1,
    explanation: "Empirical correlation matrices are dense and noisy — almost everything is weakly 'correlated,' producing an uninformative hairball where much of the structure is sampling noise (see random-matrix theory). To extract signal: build a Minimum Spanning Tree or Planar Maximally Filtered Graph to keep the strongest backbone, threshold/denoise the correlation matrix, or use partial correlations to drop factor-induced edges. The goal is a sparse, interpretable network whose remaining links are likely real.",
    roleLink: "Turning a noisy correlation matrix into a clean, interpretable network is the kind of 'framework' that makes graph insight legible to strategists and clients rather than an unreadable blob."
  },

  // ───────────────────── MARKETS • COMMUNICATION ─────────────────────
  {
    id: 21, category: "Markets & Comms", categoryColor: "#EC4899", icon: "💹",
    question: "A non-technical client asks: 'Will the market be up next month?' Your model gives a 58% posterior probability of an up move. What's the BEST way to communicate it?",
    options: [
      "Say 'Yes, it's going up' — clients want a clear answer",
      "Frame it as a modest, uncertain tilt: ~58% odds (only slightly better than even), explain the key drivers and what would change your view, and avoid false precision",
      "Quote '58.0000%' to sound rigorous",
      "Refuse to answer because the future is unknowable"
    ],
    correct: 1,
    explanation: "58% is a weak edge — barely above a coin flip — so presenting it as a confident 'yes' misrepresents the model and destroys trust on the first wrong call. Good communication: give the probability in plain terms ('slightly tilted up, far from certain'), anchor it against the base rate, name the main drivers, and state what new information would move the view. False precision (58.0000%) signals overconfidence you don't have. Honest framing of uncertainty is a core deliverable, not a hedge.",
    roleLink: "'Communicate complex statistical concepts to both technical and non-technical audiences' and 'translate quantitative outputs into clear, actionable insights.' Calibrated, honest framing of a probabilistic edge is the literal job."
  },
  {
    id: 22, category: "Markets & Comms", categoryColor: "#EC4899", icon: "💹",
    question: "A model fits your historical data almost perfectly — near-zero in-sample error. On sparse, noisy market data, why might that be a RED flag rather than a triumph?",
    options: [
      "A perfect fit always means the model is excellent",
      "It likely overfit the noise; on noisy/sparse data, low in-sample error often signals memorization, and out-of-sample performance will collapse",
      "It means you used too little data",
      "Perfect fits are impossible, so the data is wrong"
    ],
    correct: 1,
    explanation: "On genuinely noisy data, a near-perfect in-sample fit usually means the model has absorbed the NOISE, not the signal — the bias–variance tradeoff tipped fully into variance. The real test is out-of-sample / walk-forward performance, which will typically deteriorate sharply. Defenses: holdout and cross-validation (time-series-aware so you don't peek into the future), regularization/priors to limit complexity, and skepticism toward any backtest that looks too clean. With sparse data the temptation to overfit is highest exactly when you can least afford it.",
    roleLink: "In markets, an immaculate backtest is the most common way to fool yourself. The role rewards models that generalize to live, noisy conditions — not ones that flatter the history."
  },
  {
    id: 23, category: "Markets & Comms", categoryColor: "#EC4899", icon: "💹",
    question: "A screen flags a rare market event. The detector has 90% sensitivity and a 5% false-positive rate, but the event only occurs 2% of the time. When it fires, how worried should you be?",
    options: [
      "Very — it's 90% likely the event is real",
      "Use Bayes: most alerts are false positives. P(real | alert) ≈ (0.90×0.02) / (0.90×0.02 + 0.05×0.98) ≈ 27% — the low base rate dominates",
      "It's exactly a 50/50 coin flip",
      "Base rates don't matter once the alarm fires"
    ],
    correct: 1,
    explanation: "This is base-rate neglect, solved with Bayes' theorem. True positives ≈ 0.90 × 0.02 = 0.018. False positives ≈ 0.05 × 0.98 = 0.049. So P(real | alert) = 0.018 / (0.018 + 0.049) ≈ 0.27. Even a 'good' detector mostly cries wolf when the event is RARE, because the large no-event population generates many false alarms. The base rate (prior) is decisive — ignore it and you'll act on noise.",
    roleLink: "Rare-event detection (regime breaks, dislocations, fraud-like anomalies) is base-rate-dominated. Quoting precision/post-test probability — not just sensitivity — keeps clients from chasing false alarms."
  },
  {
    id: 24, category: "Markets & Comms", categoryColor: "#EC4899", icon: "💹",
    question: "Three signals — macro indicators, market pricing, and company fundamentals — disagree about a name's outlook. How do you turn this 'inconsistency' into something useful for clients?",
    options: [
      "Pick whichever signal you like best and ignore the rest",
      "Treat the disagreement itself as the insight: quantify each view's uncertainty, combine them probabilistically, and flag the gap as a potential mispricing or risk to investigate",
      "Average the three numbers and report the mean with no caveats",
      "Wait until all three agree before saying anything"
    ],
    correct: 1,
    explanation: "Disagreement across data sources is signal, not noise to be smoothed away. A principled approach: model each view with its own uncertainty, combine them (Bayesian updating / ensembling weighted by reliability), and explicitly surface WHERE and WHY they diverge — divergence between fundamentals and pricing, for instance, is the classic setup for a mispricing thesis or a hidden risk. Naively averaging hides exactly the tension that's most informative.",
    roleLink: "Literally the job: 'surface inconsistencies across macro indicators, market pricing, company fundamentals, and alternative data' to 'power client deliverables and investment views.'"
  },
];

const CATEGORIES = ["All", "Bayesian", "Probabilistic", "Causal", "Sparse & Noisy", "Network", "Markets & Comms"];
const CAT_COLORS = {
  "Bayesian": "#00D4FF",
  "Probabilistic": "#FF6B6B",
  "Causal": "#A855F7",
  "Sparse & Noisy": "#10B981",
  "Network": "#FBBF24",
  "Markets & Comms": "#EC4899",
};
const CAT_ICONS = {
  "All": "⚡",
  "Bayesian": "🎲",
  "Probabilistic": "📈",
  "Causal": "🔗",
  "Sparse & Noisy": "🌫️",
  "Network": "🕸️",
  "Markets & Comms": "💹",
};

export default function App() {
  const [screen, setScreen] = useState("home"); // home | quiz | result | review
  const [category, setCategory] = useState("All");
  const [queue, setQueue] = useState([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [results, setResults] = useState([]);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [showLLM, setShowLLM] = useState(false);
  const [animKey, setAnimKey] = useState(0);
  const streakRef = useRef(0);

  const startQuiz = (cat) => {
    setCategory(cat);
    const filtered = cat === "All" ? [...QUESTIONS] : QUESTIONS.filter(q => q.category === cat);
    const shuffled = filtered.sort(() => Math.random() - 0.5);
    setQueue(shuffled);
    setIdx(0);
    setSelected(null);
    setAnswered(false);
    setScore(0);
    setResults([]);
    setStreak(0);
    streakRef.current = 0;
    setMaxStreak(0);
    setShowLLM(false);
    setAnimKey(k => k + 1);
    setScreen("quiz");
  };

  const handleAnswer = (i) => {
    if (answered) return;
    setSelected(i);
    setAnswered(true);
    const correct = i === queue[idx].correct;
    if (correct) {
      setScore(s => s + 1);
      const newStreak = streakRef.current + 1;
      streakRef.current = newStreak;
      setStreak(newStreak);
      setMaxStreak(m => Math.max(m, newStreak));
    } else {
      streakRef.current = 0;
      setStreak(0);
    }
    setResults(r => [...r, { ...queue[idx], userAnswer: i, correct }]);
  };

  const next = () => {
    if (idx + 1 >= queue.length) {
      setScreen("result");
    } else {
      setIdx(i => i + 1);
      setSelected(null);
      setAnswered(false);
      setShowLLM(false);
      setAnimKey(k => k + 1);
    }
  };

  const q = queue[idx] || {};
  const pct = queue.length ? Math.round((idx / queue.length) * 100) : 0;

  return (
    <div style={{
      minHeight: "100vh", background: "#070B14",
      fontFamily: "'Syne', 'Space Grotesk', sans-serif",
      color: "#E8EEFF", overflowX: "hidden",
      backgroundImage: "radial-gradient(ellipse at 20% 50%, rgba(0,212,255,0.06) 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, rgba(168,85,247,0.06) 0%, transparent 50%)"
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=Space+Grotesk:wght@300;400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #0D1117; }
        ::-webkit-scrollbar-thumb { background: #2A3A5C; border-radius: 2px; }
        .opt-btn { transition: all 0.18s cubic-bezier(.4,0,.2,1); cursor: pointer; border: none; text-align: left; width: 100%; }
        .opt-btn:hover:not(:disabled) { transform: translateX(6px); }
        .cat-btn { transition: all 0.2s; cursor: pointer; border: none; }
        .cat-btn:hover { transform: translateY(-3px); }
        .pulse { animation: pulse 1.5s infinite; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        .slide-in { animation: slideIn 0.4s cubic-bezier(.4,0,.2,1) both; }
        @keyframes slideIn { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:translateY(0)} }
        .pop { animation: pop 0.35s cubic-bezier(.34,1.56,.64,1) both; }
        @keyframes pop { from{opacity:0;transform:scale(0.88)} to{opacity:1;transform:scale(1)} }
        .glow { box-shadow: 0 0 24px rgba(0,212,255,0.25); }
        .badge { display:inline-block; padding:3px 10px; border-radius:20px; font-size:11px; font-weight:700; letter-spacing:1px; text-transform:uppercase; }
      `}</style>

      {/* HOME */}
      {screen === "home" && (
        <div style={{ maxWidth: 700, margin: "0 auto", padding: "40px 20px" }}>
          {/* Header */}
          <div style={{ textAlign: "center", marginBottom: 48 }} className="slide-in">
            <div style={{ fontSize: 13, letterSpacing: 4, color: "#00D4FF", fontWeight: 700, marginBottom: 16, textTransform: "uppercase" }}>
              ◆ QUANT INTERVIEW PREP ◆
            </div>
            <h1 style={{ fontSize: "clamp(34px,7.5vw,60px)", fontWeight: 800, lineHeight: 1.05, marginBottom: 16 }}>
              <span style={{ color: "#E8EEFF" }}>BAYESIAN</span><br />
              <span style={{ background: "linear-gradient(90deg,#00D4FF,#A855F7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>MARKETS BRAIN</span>
            </h1>
            <p style={{ color: "#8A9BC4", fontSize: 16, lineHeight: 1.6, maxWidth: 520, margin: "0 auto" }}>
              Drill the core of a quant Data Scientist role — Bayesian inference, probabilistic modeling, causal inference, sparse & noisy data, network models, and communicating uncertainty to clients in financial markets.
            </p>
          </div>

          {/* Stats row */}
          <div style={{ display: "flex", gap: 12, marginBottom: 40, justifyContent: "center" }}>
            {[[String(QUESTIONS.length), "Questions"], [String(CATEGORIES.length - 1), "Topics"], ["Active", "Recall"]].map(([v, l]) => (
              <div key={l} style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "16px 24px", textAlign: "center", flex: 1, maxWidth: 160 }}>
                <div style={{ fontSize: 28, fontWeight: 800, color: "#00D4FF" }}>{v}</div>
                <div style={{ fontSize: 12, color: "#5A6B8A", letterSpacing: 1, textTransform: "uppercase", marginTop: 4 }}>{l}</div>
              </div>
            ))}
          </div>

          {/* Category cards */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, letterSpacing: 3, color: "#5A6B8A", fontWeight: 700, textTransform: "uppercase", marginBottom: 16, paddingLeft: 4 }}>
              Choose a Focus Area
            </div>
            <div style={{ display: "grid", gap: 10 }}>
              {CATEGORIES.map((cat, i) => {
                const count = cat === "All" ? QUESTIONS.length : QUESTIONS.filter(q => q.category === cat).length;
                const color = cat === "All" ? "#E8EEFF" : CAT_COLORS[cat];
                return (
                  <button key={cat} className="cat-btn" onClick={() => startQuiz(cat)}
                    style={{
                      background: cat === "All" ? "linear-gradient(135deg, rgba(0,212,255,0.15), rgba(168,85,247,0.15))" : "rgba(255,255,255,0.03)",
                      border: `1px solid ${cat === "All" ? "rgba(0,212,255,0.4)" : "rgba(255,255,255,0.07)"}`,
                      borderRadius: 14, padding: "18px 20px",
                      display: "flex", alignItems: "center", gap: 16,
                    }}>
                    <div style={{ fontSize: 28, width: 40, textAlign: "center" }}>{CAT_ICONS[cat]}</div>
                    <div style={{ flex: 1, textAlign: "left" }}>
                      <div style={{ fontWeight: 700, fontSize: 16, color: color, marginBottom: 3 }}>{cat === "All" ? "Full Mock — All Topics" : cat}</div>
                      <div style={{ fontSize: 13, color: "#5A6B8A" }}>{count} questions</div>
                    </div>
                    <div style={{ fontSize: 20, color: "#2A3A5C" }}>›</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* QUIZ */}
      {screen === "quiz" && queue.length > 0 && (
        <div style={{ maxWidth: 700, margin: "0 auto", padding: "24px 20px" }}>
          {/* Top bar */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
            <button onClick={() => setScreen("home")}
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: "8px 14px", color: "#8A9BC4", cursor: "pointer", fontSize: 13 }}>
              ← Back
            </button>
            <div style={{ flex: 1, height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${pct}%`, background: "linear-gradient(90deg,#00D4FF,#A855F7)", borderRadius: 3, transition: "width 0.4s" }} />
            </div>
            <div style={{ fontSize: 13, color: "#5A6B8A", fontWeight: 600, whiteSpace: "nowrap" }}>
              {idx + 1} / {queue.length}
            </div>
            {streak >= 2 && (
              <div style={{ background: "rgba(255,165,0,0.2)", border: "1px solid rgba(255,165,0,0.4)", borderRadius: 8, padding: "4px 10px", fontSize: 13, color: "#FFB347", fontWeight: 700 }}>
                🔥 {streak}
              </div>
            )}
          </div>

          {/* Question card */}
          <div key={animKey} className="slide-in"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: "28px 24px", marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
              <span style={{ fontSize: 22 }}>{q.icon}</span>
              <span className="badge" style={{ background: `${q.categoryColor}22`, color: q.categoryColor, border: `1px solid ${q.categoryColor}44` }}>
                {q.category}
              </span>
            </div>
            <p style={{ fontSize: "clamp(15px,2.5vw,18px)", lineHeight: 1.65, fontWeight: 500, color: "#D0D8EE" }}>
              {q.question}
            </p>
          </div>

          {/* Options */}
          <div style={{ display: "grid", gap: 10, marginBottom: 20 }}>
            {q.options?.map((opt, i) => {
              const isCorrect = i === q.correct;
              const isSelected = i === selected;
              let bg = "rgba(255,255,255,0.03)";
              let border = "rgba(255,255,255,0.08)";
              let color = "#C0CBE0";
              if (answered) {
                if (isCorrect) { bg = "rgba(16,185,129,0.15)"; border = "rgba(16,185,129,0.6)"; color = "#6EE7B7"; }
                else if (isSelected) { bg = "rgba(239,68,68,0.15)"; border = "rgba(239,68,68,0.6)"; color = "#FCA5A5"; }
              } else if (isSelected) {
                bg = "rgba(0,212,255,0.1)"; border = "rgba(0,212,255,0.5)"; color = "#00D4FF";
              }
              return (
                <button key={i} className="opt-btn" disabled={answered} onClick={() => handleAnswer(i)}
                  style={{
                    background: bg, border: `1px solid ${border}`, borderRadius: 14,
                    padding: "16px 18px", color, fontSize: 14, lineHeight: 1.55,
                    display: "flex", alignItems: "flex-start", gap: 12,
                  }}>
                  <span style={{ width: 26, height: 26, borderRadius: 8, background: "rgba(255,255,255,0.05)", border: `1px solid ${border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, flexShrink: 0, marginTop: 1 }}>
                    {answered && isCorrect ? "✓" : answered && isSelected ? "✗" : String.fromCharCode(65 + i)}
                  </span>
                  {opt}
                </button>
              );
            })}
          </div>

          {/* Explanation */}
          {answered && (
            <div className="pop">
              <div style={{
                background: selected === q.correct ? "rgba(16,185,129,0.08)" : "rgba(239,68,68,0.08)",
                border: `1px solid ${selected === q.correct ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)"}`,
                borderRadius: 16, padding: "20px 20px", marginBottom: 12
              }}>
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 10, color: selected === q.correct ? "#10B981" : "#EF4444" }}>
                  {selected === q.correct ? "✓ Correct! " : "✗ Not quite — "}
                </div>
                <p style={{ fontSize: 14, lineHeight: 1.7, color: "#A0AEC4" }}>{q.explanation}</p>
              </div>
              <div style={{
                background: "rgba(168,85,247,0.08)", border: "1px solid rgba(168,85,247,0.25)",
                borderRadius: 16, padding: "16px 20px", marginBottom: 16
              }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#A855F7", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>💹 On The Job — Why This Matters</div>
                <p style={{ fontSize: 13, lineHeight: 1.65, color: "#9A8AC4" }}>{q.roleLink}</p>
              </div>
              <button onClick={next}
                style={{
                  width: "100%", padding: "16px", borderRadius: 14, border: "none", cursor: "pointer",
                  background: "linear-gradient(135deg,#00D4FF,#A855F7)", color: "#070B14",
                  fontWeight: 800, fontSize: 15, fontFamily: "inherit", letterSpacing: 0.5
                }}>
                {idx + 1 >= queue.length ? "See Results →" : "Next Question →"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* RESULT */}
      {screen === "result" && (
        <div style={{ maxWidth: 700, margin: "0 auto", padding: "40px 20px" }} className="slide-in">
          <div style={{ textAlign: "center", marginBottom: 40 }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>
              {score / queue.length >= 0.8 ? "🏆" : score / queue.length >= 0.6 ? "📈" : "💪"}
            </div>
            <h2 style={{ fontSize: 40, fontWeight: 800, marginBottom: 8 }}>
              <span style={{ background: "linear-gradient(90deg,#00D4FF,#A855F7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                {score} / {queue.length}
              </span>
            </h2>
            <p style={{ color: "#8A9BC4", fontSize: 16, marginBottom: 4 }}>
              {Math.round((score / queue.length) * 100)}% correct
            </p>
            {maxStreak >= 3 && <p style={{ color: "#FFB347" }}>🔥 Max streak: {maxStreak}</p>}
            <p style={{ color: "#6A7B9A", fontSize: 14, marginTop: 12 }}>
              {score / queue.length >= 0.8 ? "You're ready to talk through this in the interview. 🚀" : score / queue.length >= 0.6 ? "Solid foundation. Review the missed ones and run it again." : "Keep drilling — this is exactly the material the role tests. You've got this."}
            </p>
          </div>

          {/* Breakdown */}
          <div style={{ marginBottom: 24 }}>
            {results.map((r, i) => (
              <div key={i} style={{
                background: r.correct ? "rgba(16,185,129,0.06)" : "rgba(239,68,68,0.06)",
                border: `1px solid ${r.correct ? "rgba(16,185,129,0.2)" : "rgba(239,68,68,0.2)"}`,
                borderRadius: 12, padding: "14px 16px", marginBottom: 8,
                display: "flex", alignItems: "flex-start", gap: 12
              }}>
                <span style={{ fontSize: 18, flexShrink: 0 }}>{r.correct ? "✓" : "✗"}</span>
                <div>
                  <div style={{ fontSize: 13, color: "#9AA8C4", lineHeight: 1.5 }}>{r.question.slice(0, 90)}...</div>
                  {!r.correct && (
                    <div style={{ fontSize: 12, color: "#10B981", marginTop: 6 }}>
                      Correct: {r.options[r.correct]}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <button onClick={() => startQuiz(category)} style={{
              padding: 16, borderRadius: 14, border: "none", cursor: "pointer",
              background: "linear-gradient(135deg,#00D4FF,#A855F7)", color: "#070B14",
              fontWeight: 800, fontSize: 14, fontFamily: "inherit"
            }}>↺ Retry</button>
            <button onClick={() => setScreen("home")} style={{
              padding: 16, borderRadius: 14, cursor: "pointer", fontFamily: "inherit",
              background: "transparent", border: "1px solid rgba(255,255,255,0.15)",
              color: "#8A9BC4", fontWeight: 600, fontSize: 14
            }}>⌂ Home</button>
          </div>
        </div>
      )}
    </div>
  );
}
