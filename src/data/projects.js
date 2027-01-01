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
    slug: "philosophers",
    no: "06",
    name: "philosophers",
    title: "Dining Philosophers",
    authorship: "SOLO",
    what: "A study of how close ten ways to avoid deadlock at the philosophers' table get to the shortest time_to_die that is survivable in theory, with the predictions written down before the runs.",
    langs: ["C", "Python"],
    tests: "175 Python cases",
    source: null,
    proofs: [
      { file: "docs/bound.md", claim: "Proof that no endless run survives below D*, with a schedule that survives at it" },
      { file: "harness/checker.py", claim: "Log checker that rejects a run where two neighbours eat at once or a death is reported more than 10 ms late" },
    ],
    sections: [
      {
        id: "what",
        title: "What it is",
        blocks: [
          {
            type: "p",
            text: "In the philosophers project at 42 a philosopher dies if more than time_to_die passes since the start of its last meal, so avoiding deadlock is not enough, and this study measures how close a real program can get to the shortest time_to_die that is survivable in theory. With eating time e and sleeping time s, in a run that never ends nothing survives below D* = max(e + s, N / ⌊N/2⌋ · e), which is 500 ms for five philosophers with e = s = 200 ms, and every margin on this page is a percentage above D*.",
          },
          {
            type: "p",
            text: "The grid and eleven predictions were written down before any counted run, and then I ran ten strategies over 592 cells and 29,485 runs on up to four logical CPUs of a Linux server (AMD EPYC 9224). Four of the strategies keep to the 42 rules, with mutexes and usleep only, and the other six lift them. Seven predictions held, three of them being only checks on my own code, and four were refuted, and the full write-up is the post in the writing section.",
          },
          {
            type: "p",
            text: "At five philosophers with e = s = 200 ms, the time-triggered schedule survives from 505 ms, a margin of 1 %, while my own 42 submission and ordered forks, the textbook fix, need 600 ms and 610 ms, which is 20 % and 22 %. For odd N from 5 up those two stay near 600 ms while the bound falls towards 400, so at N = 199 both survive from 604 ms, which is 50 % above D*, and for even N they sit within 1 % of it.",
          },
        ],
      },
      {
        id: "how",
        title: "How it works",
        blocks: [
          {
            type: "p",
            text: "Every run prints its events in the 42 format and a separate checker reads the log, so a run that survives while printing something illegal does not count as survived. The boundary of a strategy is the smallest time_to_die on the grid from which every run survived, with ten runs per value for the 42-rules strategies on four logical CPUs and five runs everywhere else.",
          },
          {
            type: "p",
            text: "The time-triggered schedule comes from the proof of the bound. A philosopher computes when each of its meals is due from its id and the arguments, and it still takes both mutexes before eating, because a neighbour that is running late can be holding one.",
          },
          {
            type: "code",
            file: "src/a/scheduled.c",
            lines: [
              "\tk = t->n / 2;",
              "\tperiod = (t->eat + t->sleep) * k;",
              "\tif (t->n * t->eat > period)",
              "\t\tperiod = t->n * t->eat;",
              "\tif (t->n % 2)",
              "\t\toffset = ((long)p->id * k % t->n) * t->eat;",
              "\telse",
              "\t\toffset = (p->id % 2) * t->eat * k;",
              "\treturn (t->start + (meal_index * period + offset) * 1000 / k);",
            ],
          },
          {
            type: "margin",
            key: "drift",
            text: "period and offset are kept multiplied by k and divided only at the end, so the timetable does not drift.",
          },
        ],
      },
      {
        id: "hard",
        title: "What was hard",
        blocks: [
          {
            type: "p",
            text: "Four of the predictions were refuted, and I left them as they are, since the reason for writing them down first was to not be able to move them afterwards.",
          },
          {
            type: "list",
            items: [
              "H5: I expected fewer CPUs to cost the schedule some margin at N = 199 and 200, and its boundary was the same on one hardware thread as on four logical CPUs.",
              "H6: I expected the control with no deadlock handling to deadlock at N = 2, 3, 4, 5 and 7, and it did at N = 2 and 3, in 2 and 3 runs of 5, but never at the other three.",
              "H8: I expected the tighter admission limit to be the fairer one, and it was the other way round at all four N I tested, with a median longest gap between two meals of 1,401 ms against 601 ms at N = 5.",
              "H9: One part of it said that the arbiter, one thread that owns every fork, would survive nowhere on one hardware thread at N = 31, 199 and 200, and at N = 31 all five runs survived at 1,240 ms, the largest value in the grid, which is enough to refute it.",
            ],
          },
          {
            type: "p",
            text: "Afterwards I looked in the traces for what lies behind H6, and this part is not pre-registered. At N = 4, 5 and 7 the last philosopher asks for its first fork at least 9 microseconds after the start, and by then somebody may already hold both forks, so I think the number of CPUs had more to do with it than the strategy, but no experiment here tests that.",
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
              "One machine with five or ten runs per point, so a boundary only means that every run I made survived there.",
              "A run is 20 meals long, so a rare delay that a longer run would meet is missed.",
              "The true boundary lies somewhere between the value I give and the grid value below it.",
              "The server was shared, and 3 of the 592 cells were still disturbed by other load after their one rerun.",
              "The strategies that come from other fields are my own small versions, and I do not think they say much about how the real systems behave.",
            ],
          },
        ],
      },
    ],
  },
];
