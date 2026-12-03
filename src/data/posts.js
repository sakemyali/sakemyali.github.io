export const posts = [
  {
    slug: "a-standard-error-that-lies",
    no: "01",
    title: "A standard error that lies",
    dek: "Why one antithetic Monte Carlo run reports the wrong error, and what to measure instead.",
    tag: "OPTIONS-PRICING",
    state: "DRAFT",
    blocks: [
      {
        type: "p",
        text: "Antithetic sampling pairs every normal draw z with −z. For a call option the two payoffs move in opposite directions, so their average is steadier than two independent draws. That is the whole trick, and it works.",
      },
      {
        type: "p",
        text: "The trouble starts when you ask how well it worked. My pricer feeds every payoff into a running-statistics object that reports a standard error. That object assumes the payoffs are independent. Paired payoffs are not.",
      },
      {
        type: "numbers",
        items: [
          { value: "0.01577", label: "Plain, one run" },
          { value: "0.01569", label: "Antithetic, one run" },
          { value: "0.995", label: "Ratio", accent: true },
        ],
      },
      {
        type: "p",
        text: "Read naively, pairing bought nothing. But the variance of the average of one pair is not what independent samples would give:",
      },
      { type: "formula", text: "Var( (X + Y) / 2 )  =  σ² (1 + ρ) / 2" },
      {
        type: "p",
        text: "With ρ below zero the real error is smaller than the reported one. So the test measures the thing itself: it prices the same option forty times with forty seeds, plain and paired, and compares the variance of the forty prices.",
      },
      { type: "margin", key: "NOTE 1", text: "M_RUNS is 40 and N_PER_RUN is 10,000." },
      {
        type: "code",
        file: "tests/test_mc_antithetic.cpp",
        lines: [
          "for (int k = 0; k < M_RUNS; ++k) {",
          "    engine::MersenneTwisterGen base(BASE_SEED + static_cast<std::uint64_t>(k));",
          "    engine::AntitheticGen      anti(base);",
          "    engine::MonteCarloPricer   pricer(anti, N_PER_RUN);",
          "    const double p = pricer.price(option, market).price;",
          "    anti_sum    += p;",
          "    anti_sum_sq += p * p;",
          "}",
        ],
      },
      { type: "p", text: "The paired variance has to come in under 0.81 of the plain one." },
      { type: "margin", key: "NOTE 2", text: "0.81 is 0.9 squared: a standard-error ratio moved into variance." },
    ],
  },
  {
    slug: "timing-a-layer",
    no: "02",
    title: "Timing a layer without timing what is inside it",
    dek: "Subtracting the inner application's time, so each security layer is charged only for itself.",
    tag: "LAYERED-SECURITY-BENCH",
    state: "DRAFT",
    blocks: [{ type: "p", text: "This post is not written yet." }],
  },
  {
    slug: "a-sqlcipher-driver-for-go",
    no: "03",
    title: "A SQLCipher driver for Go in one file",
    dek: "Why the key has to be applied before any other statement, and what that does to a database driver.",
    tag: "FYP",
    state: "DRAFT",
    blocks: [{ type: "p", text: "This post is not written yet." }],
  },
  {
    slug: "the-cheapest-move",
    no: "04",
    title: "The cheapest move",
    dek: "push_swap as a cost model: price every candidate move, take the minimum, repeat.",
    tag: "PUSH_SWAP",
    state: "DRAFT",
    blocks: [{ type: "p", text: "This post is not written yet." }],
  },
];

export const paper = {
  year: "2026",
  title: "Quantifying Layered Security Overhead in Explainable ML Fraud Detection Systems",
  venue: "MDPI Technologies (special issue) — manuscript in submission",
  desc: "Measures the performance cost of defense-in-depth in an explainable fraud-detection service: STRIDE-modeled three-container architecture with a crypto-agile config layer, Isolation Forest anomaly pipeline with an /explain endpoint, and per-layer overhead benchmarks against published fraud-detection baselines.",
};
