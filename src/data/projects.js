export const projects = [
  {
    slug: "options-pricing",
    no: "01",
    name: "options-pricing",
    title: "Options Pricing Engine",
    authorship: "SOLO",
    what: "Prices European calls and puts by the Black–Scholes formula and by Monte Carlo, and Asian calls with control variates, in C++ on one asset on a CPU and in Python on a GPU for a ten-asset Heston basket.",
    langs: ["C++17", "Python"],
    tests: "106 C++ cases, 23 Python",
    source: "https://github.com/sakemyali/options-pricing",
    proofs: [
      { file: "tests/test_mc_antithetic.cpp", claim: "Variance of the antithetic estimator measured across 40 seeds" },
      { file: "src/implied_volatility.cpp", claim: "Newton step kept inside a bisection bracket that always holds the root" },
    ],
    sections: [
      {
        id: "what",
        title: "What it is",
        blocks: [
          {
            type: "p",
            text: "It prices European calls and puts on one underlying with no dividends, either by the closed-form Black–Scholes formula or by Monte Carlo over the price at expiry, and it also works out the Greeks and solves back from a price to the implied volatility.",
          },
          {
            type: "p",
            text: "It also prices an arithmetic Asian call, where the payoff depends on the average price over twelve equally spaced dates, with classical control variates and with a small neural network used as one, and a study compares them at equal CPU time. The network did not pay for itself: the best one reached 0.41 of the efficiency of antithetic pairs with the geometric Asian control, because it runs once per path and date and each run costs far more than a simulation step.",
          },
          {
            type: "p",
            text: "A second study moves to a basket of ten assets under Heston, simulated on a GPU in one fused Triton kernel, with a network that learns a few directions in the random numbers, following El Filali Ech-Chafiq, Lelong and Reghai. Under a rule fixed before the runs, the network on top of the classical controls was 1.28 times as efficient as the best classical method on a case with strong stochastic volatility, and 1.24 times on the paper's parameters. But classical controls aimed at the variance path, which I built after seeing that result, close most of the gap on the strong case, and least squares on the network's own directions does about as well as the network there, though finding those directions still takes training it. Once training time is counted for one pricing the network loses everywhere, and against the original classical method it pays back only after about 1.6 million pricings on the strong case. The full write-up is the post in the writing section.",
          },
        ],
      },
      {
        id: "how",
        title: "How it works",
        blocks: [
          {
            type: "p",
            text: "The Monte Carlo loop allocates nothing, the drift, diffusion and discount are worked out once before it starts, and each pass draws one normal, moves the price to expiry and adds the payoff to the running statistics.",
          },
          {
            type: "code",
            file: "src/monte_carlo_pricer.cpp",
            lines: [
              "const double drift     = (r - 0.5 * sigma * sigma) * T;",
              "const double diffusion = sigma * std::sqrt(T);",
              "const double discount  = std::exp(-r * T);",
              "",
              "StatisticsGatherer stats;",
              "for (std::size_t i = 0; i < num_paths_; ++i) {",
              "    const double z   = rng_.next_normal();",
              "    const double S_T = S0 * std::exp(drift + diffusion * z);",
              "    stats.add(option.pay_off().compute(S_T));",
              "}",
            ],
          },
          {
            type: "margin",
            key: "normals",
            text: "Normals: mt19937_64 with the Marsaglia polar method. Statistics: Welford's online algorithm.",
          },
        ],
      },
      {
        id: "hard",
        title: "What was hard",
        blocks: [
          {
            type: "p",
            text: "One antithetic run reported almost the same standard error as plain Monte Carlo, 0.01569 against 0.01577, because the running statistics assume the samples are independent and antithetic pairs are not. So the test does not trust that figure, it prices the same option with forty seeds of 10,000 paths, plain and paired, and the variance of the paired prices has to come in under 0.81 of the plain one.",
          },
        ],
      },
      {
        id: "limits",
        title: "Limits",
        blocks: [
          {
            type: "list",
            items: ["The C++ engine prices one underlying with no dividends, and no American options.", "Each Asian case has its own network, and batched or SIMD inference was not tried.", "The Heston study covers one option family on one GPU, and the classical methods that came closest on the strong case were built after the result was known.", "No continuous integration yet."],
          },
        ],
      },
    ],
  },
  {
    slug: "minirt",
    no: "02",
    name: "minirt",
    title: "miniRT",
    authorship: "SOLO",
    what: "A ray tracer in C that renders spheres, planes, cylinders and cones from a text scene file.",
    langs: ["C"],
    tests: "77 cases",
    source: null,
    proofs: [
      { file: "src_bonus/render/cone_bonus.c", claim: "Cone quadratic with a linear fallback and range tests that reject NaN" },
      { file: "scenes/test_invalid.sh", claim: "Every bad scene must exit 1 and print Error, under valgrind when it is installed" },
    ],
    sections: [
      {
        id: "what",
        title: "What it is",
        blocks: [
          {
            type: "p",
            text: "It reads a .rt scene and renders it at 1280 x 720 with one ray per pixel. The core build draws spheres, planes and capped cylinders lit by one point light, and the bonus build adds cones, Phong specular, any number of coloured lights, checkerboards and bump maps.",
          },
        ],
      },
      {
        id: "how",
        title: "How it works",
        blocks: [
          {
            type: "p",
            text: "Every ray is tested against every object and the nearest hit wins, then the normal is turned to face the ray, which is what lets the inside of a sphere or a cylinder light up, and for each light a second ray checks whether anything sits in the way.",
          },
          {
            type: "code",
            file: "src_bonus/render/light_bonus.c",
            lines: [
              "static bool\tin_shadow(t_scene *scene, t_hit *hit, t_light *light)",
              "{",
              "\tt_ray\tray;",
              "\tt_hit\tblock;",
              "\tt_vec3\tto_light;",
              "\tdouble\tdist;",
              "",
              "\tray.origin = vec_add(hit->point, vec_scale(hit->normal, SHADOW_BIAS));",
              "\tto_light = vec_sub(light->pos, ray.origin);",
              "\tdist = vec_length(to_light);",
              "\tif (dist < EPSILON)",
              "\t\treturn (false);",
              "\tray.dir = vec_scale(to_light, 1.0 / dist);",
              "\treturn (find_hit(scene, ray, &block) && block.t < dist - SHADOW_BIAS);",
              "}",
            ],
          },
          {
            type: "margin",
            key: "bias",
            text: "The shadow ray starts 1e-4 along the geometric normal, since the bumped normal could tilt the start back under the surface.",
          },
        ],
      },
      {
        id: "hard",
        title: "What was hard",
        blocks: [
          {
            type: "p",
            text: "The cone's equation breaks down in two places, when the ray runs parallel to the slope the squared term is zero, so that case is solved as a linear equation, and at the apex the normal has no length, so it falls back to the axis. I also wrote the range tests as !(t > EPSILON && t < hit->t), so that a NaN from a bad quadratic fails the test instead of slipping through.",
          },
        ],
      },
      {
        id: "limits",
        title: "Limits",
        blocks: [
          {
            type: "list",
            items: [
              "One thread and no acceleration structure, so every ray is tested against every object.",
              "No anti-aliasing, reflection or refraction.",
              "The core build reads the light's colour but does not use it.",
              "No continuous integration.",
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "fract-ol",
    no: "03",
    name: "fract-ol",
    title: "fract-ol",
    authorship: "SOLO",
    what: "Three fractals in C, drawn in a window you can zoom and pan.",
    langs: ["C"],
    tests: "—",
    source: "https://github.com/sakemyali/fract-ol",
    proofs: [
      { file: "mouse_and_keys.c", claim: "Zoom by 1.42x that keeps the point under the cursor in place" },
      { file: "burning_ship.c", claim: "Burning Ship as the Mandelbrot loop with absolute values" },
    ],
    sections: [
      {
        id: "what",
        title: "What it is",
        blocks: [
          {
            type: "p",
            text: "It draws the Mandelbrot set, Julia sets and the Burning Ship in a 700 x 700 window, with the Julia constant read from the command line. The mouse wheel zooms around the cursor, the arrow keys move the view by 42 pixels at any depth, and a few more keys change the iteration limit and the palette or reset the view.",
          },
        ],
      },
      {
        id: "how",
        title: "How it works",
        blocks: [
          {
            type: "p",
            text: "Pixel (x, y) maps to (x / zoom + offset_x, y / zoom + offset_y), and zooming in recomputes the offset so that the point under the cursor stays on the same pixel at the new scale, while each notch adds 10 iterations.",
          },
          {
            type: "code",
            file: "mouse_and_keys.c",
            lines: [
              "\tif (zoom == 1)",
              "\t{",
              "\t\tfractal->offset_x = (x / fractal->zoom + fractal->offset_x) - (x",
              "\t\t\t\t/ (fractal->zoom * zoom_level));",
              "\t\tfractal->offset_y = (y / fractal->zoom + fractal->offset_y) - (y",
              "\t\t\t\t/ (fractal->zoom * zoom_level));",
              "\t\tfractal->zoom *= zoom_level;",
              "\t\tif (fractal->max_iterations <= 4190)",
              "\t\t\tfractal->max_iterations += 10;",
              "\t}",
            ],
          },
          {
            type: "margin",
            key: "escape",
            text: "There is no radius-2 test, the loop runs until |z|² reaches DBL_MAX, which over the launch view costs 8.96 extra iterations per escaping pixel (measured with a copy of the loop).",
          },
        ],
      },
      {
        id: "hard",
        title: "What was hard",
        blocks: [
          {
            type: "p",
            text: "Zoom and detail pull against each other, with a fixed iteration limit the deep views turn black, because points near the set need more steps before they escape. So the limit goes up by 10 for every notch in and down by 10 for every notch out, between 42 and 4,200, and every redraw still works through all 490,000 pixels on one thread.",
          },
        ],
      },
      {
        id: "limits",
        title: "Limits",
        blocks: [
          {
            type: "list",
            items: [
              "With the default colour, color * i overflows a signed int from 130 iterations on.",
              "j passes the real part of c twice, so the imaginary part never changes.",
              "Escape and the close button both exit with status 1.",
              "One thread, and no tests or continuous integration.",
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "minishell",
    no: "04",
    name: "minishell",
    title: "Minishell",
    authorship: "TEAM OF 2",
    what: "A bash-like shell in C, with pipes, redirections, heredocs and signals.",
    langs: ["C"],
    tests: "27 cases",
    source: "https://github.com/sakemyali/minishell",
    proofs: [
      { file: "src/exec/exec_pipeline.c", claim: "Fork and pipe loop that waits for every child and keeps the last one's status" },
      { file: "src/exec/exec_child.c", claim: "Exit codes 126 and 127 for exec errors" },
    ],
    sections: [
      {
        id: "what",
        title: "What it is",
        blocks: [
          {
            type: "p",
            text: "It has a readline loop, a tokenizer and a parser, $VAR and $? expansion, pipes, redirections, heredocs, seven built-ins and signal handling. About four fifths of the lines are mine, and my teammate wrote much of the parser, the PATH lookup, the signals and several of the built-ins.",
          },
        ],
      },
      {
        id: "how",
        title: "How it works",
        blocks: [
          {
            type: "p",
            text: "A pipeline forks one child per command, each reading from the previous pipe, and the shell then waits for every child and keeps the status of the last one in the line.",
          },
          {
            type: "code",
            file: "src/exec/exec_pipeline.c",
            lines: [
              "void\twait_pipeline(pid_t last_pid, t_shell *shell)",
              "{",
              "\tpid_t\twpid;",
              "\tint\t\tstatus;",
              "",
              "\twpid = wait(&status);",
              "\twhile (wpid > 0)",
              "\t{",
              "\t\tif (wpid == last_pid)",
              "\t\t\tupdate_status(status, shell);",
              "\t\twpid = wait(&status);",
              "\t}",
              "}",
            ],
          },
          {
            type: "margin",
            key: "exec",
            text: "Exec errors map to 126 and 127. Heredocs are read in a forked child.",
          },
        ],
      },
      {
        id: "hard",
        title: "What was hard",
        blocks: [
          {
            type: "p",
            text: "The hard part was finding where it differed from bash. A differential fuzzer in fuzzer/ generates shell input from a grammar and runs each case through our shell, built with AddressSanitizer, and through bash 5.2, then compares the output, the exit status and the files left behind. On seed 1, 6,440 of 10,000 cases failed before the fixes and 5 after, and those 5 are known differences listed in its README. It found most of the 24 bugs that were then fixed, one commit each, among them a use-after-free in the parser, quotes removed again after expansion, a lone built-in with a redirection run in a forked child, exit 42 ending the shell with status 0, and one heredoc file shared by every heredoc on the line.",
          },
        ],
      },
      {
        id: "limits",
        title: "Limits",
        blocks: [
          {
            type: "list",
            items: [
              "A few known differences from bash, most often a heredoc on a line that also has a syntax error.",
              "A very long line or unquoted heredoc line is slow, about 9 seconds for 100,000 characters.",
              "No &&, ||, ; or wildcards.",
              "No continuous integration.",
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "japonette",
    no: "05",
    name: "japonette",
    title: "Japonette",
    authorship: "SOLO",
    what: "A TypeScript command-line client for the 42 school API.",
    langs: ["TypeScript"],
    tests: "unit",
    source: "https://github.com/sakemyali/japonette",
    proofs: [
      { file: "worker/src/index.ts", claim: "A Worker that holds the client secret and brokers the OAuth exchange" },
      { file: "src/commands/login.ts", claim: "Localhost handoff with a random nonce" },
    ],
    sections: [
      {
        id: "what",
        title: "What it is",
        blocks: [
          {
            type: "p",
            text: "A TypeScript CLI over the 42 API for campus presence, profiles, logtime, seat maps and a local friends list. Sign-in goes through a Cloudflare Worker that holds the OAuth client secret, and the CLI waits on a localhost handoff guarded by a random nonce, so the secret never reaches your machine.",
          },
        ],
      },
      {
        id: "how",
        title: "How it works",
        blocks: [
          {
            type: "p",
            text: "Every request is spaced out and gets one retry, on a 429 it waits for Retry-After, and on a 401 it expires the cached token so that the next call refreshes through the Worker.",
          },
          {
            type: "code",
            file: "src/client.ts",
            lines: [
              "for (let attempt = 0; attempt < 2; attempt++) {",
              "  await pace();",
              "  const token = await getToken();",
              "  const resp = await fetch(buildUrl(path, params), {",
              "    headers: { Authorization: `Bearer ${token}` },",
              "  });",
              "  lastRequestAt = Date.now();",
              "",
              "  if (resp.status === 429 && attempt === 0) {",
              "    const retryAfter = Number(resp.headers.get(\"Retry-After\") ?? \"1\");",
              "    await sleep(Math.max(retryAfter * 1000, 500));",
              "    continue;",
              "  }",
            ],
          },
          {
            type: "margin",
            key: "cache",
            text: "The campus list is cached, and the cache refetches on a miss instead of failing.",
          },
        ],
      },
      {
        id: "hard",
        title: "What was hard",
        blocks: [
          {
            type: "p",
            text: "A CLI is a public client, anything bundled in it can be read, so the secret stays in the Worker and the tool only ever holds your own token. Only the client ID sits in the Worker's config, and a scan of the whole history found no secret committed.",
          },
        ],
      },
      {
        id: "limits",
        title: "Limits",
        blocks: [
          {
            type: "list",
            items: [
              "-c is ignored on campus online and friends online, because parent and child declare the same option.",
              "Logtime drops a session that began before the range, so totals can come out low.",
              "logout deletes the local token but does not revoke it on the server.",
              "No tests yet for login, the retry client, logtime or the Worker, and no continuous integration.",
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "nn-verify",
    no: "06",
    name: "nn-verify",
    title: "Neural Network Verifier",
    authorship: "SOLO",
    what: "A verifier in C++17 that proves a property of a small ReLU network over a box of inputs, or finds an input that breaks it.",
    langs: ["C++17", "Python"],
    tests: "27 cases, 15 planted bugs",
    source: null,
    proofs: [
      { file: "src/rounding.h", claim: "Outward steps of at least one double, and an overflowed bound turned into no bound" },
      { file: "results/mutants.txt", claim: "Fifteen planted bugs and the test line that caught each" },
    ],
    sections: [
      {
        id: "what",
        title: "What it is",
        blocks: [
          {
            type: "p",
            text: "It takes a network of fully connected ReLU layers, a box of inputs and a property of the outputs, and answers proved, falsified with a counterexample, or unknown. It has interval bounds, linear bounds by back-substitution (the CROWN or DeepPoly relaxation), branch and bound over input splits or ReLU splits with a timeout, and a counterexample search that samples at random and then runs projected gradient ascent.",
          },
          {
            type: "p",
            text: "All the numbers here come from one run of reproduce.sh on a Linux server (AMD EPYC 9224), each job pinned to one hardware thread, with up to four jobs at a time on two cores. On 2,000 random small networks decided by a MILP in scipy's HiGHS, no method gave a verdict that disagreed with it, and branch and bound with input splits, a 10 s timeout and no counterexample search left 2 of the 2,000 unknown. On the 186 ACAS Xu instances from VNN-COMP 2021, with 116 s each, branch and bound with input splits proved 117, falsified 46 and left 23 unknown, none against the published ground truth, and all 46 counterexamples also broke the property when the original ONNX network ran in onnxruntime in float32. The timeouts ran on one hardware thread each, so these counts cannot be compared with VNN-COMP results.",
          },
          {
            type: "p",
            text: "On a 784-100-100-10 MNIST network trained with plain cross-entropy and no robustness training, with 97.36% test accuracy, I checked the first 100 test images against L-infinity perturbations with pixels in [0, 1]. Branch and bound with ReLU splits and a 30 s timeout certified 99 at eps 0.005, the same number the attack left standing, but at eps 0.04 the attack left 50 standing and only 13 were certified, so the other 37 stayed unknown.",
          },
        ],
      },
      {
        id: "how",
        title: "How it works",
        blocks: [
          {
            type: "p",
            text: "Every bound is rounded outward, so it holds in exact arithmetic for the double weights in the network file. Each product and sum is worked out in double and then stepped outward by at least one double, down for a lower bound and up for an upper one, and a bound that is not finite becomes minus or plus infinity, so it can never lead to a proof. A counterexample is reported only after a plain forward pass shows the violation and an outward-rounded pass at the same point confirms it.",
          },
          {
            type: "code",
            file: "src/bounds.cpp",
            lines: [
              "double lo = layer.bias[i];",
              "double hi = layer.bias[i];",
              "for (int j = 0; j < layer.inputs; j++)",
              "{",
              "    if (w[j] >= 0.0)",
              "    {",
              "        lo = add_down(lo, mul_down(w[j], in.lower[j]));",
              "        hi = add_up(hi, mul_up(w[j], in.upper[j]));",
              "    }",
              "    else",
              "    {",
              "        lo = add_down(lo, mul_down(w[j], in.upper[j]));",
              "        hi = add_up(hi, mul_up(w[j], in.lower[j]));",
              "    }",
              "}",
              "out.lower[i] = lower_or_none(lo);",
              "out.upper[i] = upper_or_none(hi);",
            ],
          },
          {
            type: "margin",
            key: "step",
            text: "down(x) is (x - |x|·2⁻⁵²) - 2⁻¹⁰⁷⁴, and a test over a million random doubles checks that it lands at or below nextafter(x, -inf).",
          },
        ],
      },
      {
        id: "hard",
        title: "What was hard",
        blocks: [
          {
            type: "p",
            text: "One bug let a violated property be proved. A lower bound that overflowed became NaN, and because NaN < 0 is false the rounding charge was skipped. Now a bound that is not finite counts as no bound, and a test builds 100,000 random networks scaled up close to the overflow limit and checks that neither interval nor linear bounds prove a violated property on any of them.",
          },
          {
            type: "p",
            text: "Two smaller fixes were in the build and in the ONNX replay. Setting CXXFLAGS on the make command line used to drop -ffp-contract=off, the flag that stops the compiler fusing a multiply and an add into one operation with a single rounding, so the Makefile now adds its flags with override and every operation is rounded on its own as the code is written. And an ACAS Xu counterexample was replayed in onnxruntime after a plain cast to float32, which can move it just outside the box, so the point is now moved to the nearest float32 point inside the box first.",
          },
        ],
      },
      {
        id: "limits",
        title: "Limits",
        blocks: [
          {
            type: "list",
            items: [
              "Sound in exact arithmetic for the double weights in the .nnv file, not for the float32 arithmetic the ONNX model runs in. ACAS Xu counterexamples are replayed in onnxruntime as a check.",
              "Lower ReLU slopes are fixed at 0 or 1 rather than optimised, and ReLU splits only clamp bounds. The three VNN-COMP 2021 tools used as ground truth decided all 186 ACAS Xu instances, so I expect these to be the main reasons 23 stay unknown here, but I have not measured it.",
              "Fully connected ReLU layers only, on one thread and no GPU.",
              "No other verifier was run for comparison.",
              "Strict inequalities in VNN-LIB are read as non-strict, and decimal bounds as the nearest double.",
              "No continuous integration.",
            ],
          },
        ],
      },
    ],
  },
];
