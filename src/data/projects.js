export const projects = [
  {
    slug: "options-pricing",
    no: "01",
    name: "options-pricing",
    title: "Options Pricing Engine",
    authorship: "SOLO",
    what: "European option pricer: closed-form Black–Scholes, Monte Carlo, Greeks three ways and an implied-volatility solver.",
    statement: "A European option pricer in C++17, with tests that justify their own tolerances.",
    langs: ["C++17"],
    tests: "76 cases",
    testsDetail: "76 cases in 18 files",
    size: "3,329 lines",
    source: "https://github.com/sakemyali/options-pricing",
    proofs: [
      { file: "tests/test_mc_antithetic.cpp", claim: "Variance of the antithetic estimator measured across 40 seeds" },
      { file: "src/implied_volatility.cpp", claim: "Newton step kept inside a bisection bracket that always holds the root" },
      { file: "src/monte_carlo_pricer.cpp", claim: "Allocation-free inner loop over an injected random-number source" },
    ],
    sections: [
      {
        id: "what",
        title: "What it is",
        blocks: [
          {
            type: "p",
            text: "It prices European calls and puts on one non-dividend underlying in two ways: by the closed-form Black–Scholes formula and by Monte Carlo over the price at expiry.",
          },
          {
            type: "p",
            text: "Greeks come three ways: closed form, central finite differences over any pricer, and finite differences over the Monte Carlo pricer with common random numbers. An implied-volatility solver inverts the price.",
          },
        ],
      },
      {
        id: "how",
        title: "How it works",
        blocks: [
          {
            type: "p",
            text: "The Monte Carlo loop allocates nothing. Drift, diffusion and discount are computed once outside it. Each pass draws one normal, moves the price to expiry and hands the payoff to a running-statistics object.",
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
        id: "evidence",
        title: "Evidence",
        blocks: [
          {
            type: "rows",
            rows: [
              {
                file: "tests/test_mc_antithetic.cpp",
                claim: "Estimator variance measured across 40 seeds. The paired variance must come in under 0.81 of the plain one.",
              },
              {
                file: "tests/test_fd_vs_mc_greeks.cpp",
                claim: "Finite-difference Greeks over the Monte Carlo pricer, with common random numbers.",
              },
              {
                file: "tests/test_implied_volatility.cpp",
                claim: "The solver falls back to bisection deep in the money.",
              },
            ],
          },
        ],
      },
      {
        id: "hard",
        title: "What was hard",
        blocks: [
          {
            type: "p",
            text: "A single antithetic run reports almost the same standard error as plain Monte Carlo. The running statistics assume independent samples, and antithetic pairs are not independent.",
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
            text: "So the test stops trusting that figure. It prices the same option forty times, with forty seeds of 10,000 paths, plain and paired, and compares the variance of the forty prices.",
          },
        ],
      },
      {
        id: "limits",
        title: "Limits",
        blocks: [
          {
            type: "list",
            items: ["European calls and puts only.", "One underlying, no dividends.", "No continuous integration yet."],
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
    what: "CPU ray tracer: spheres, planes, capped cylinders and cones from a text scene file, with Phong light, coloured lights, hard shadows, checkerboards and bump maps.",
    statement: "A ray tracer in C with no maths or image library beyond libm and MiniLibX, that rejects a bad scene with its line number and the reason.",
    langs: ["C"],
    tests: "77 cases",
    testsDetail: "67 bad scenes, 5 CLI cases per build",
    size: "3,024 lines",
    source: null,
    proofs: [
      { file: "src_bonus/render/cone_bonus.c", claim: "Cone quadratic with a linear fallback and range tests that reject NaN" },
      { file: "src_bonus/render/light_bonus.c", claim: "Shadow ray offset along the geometric normal, not the bumped one" },
      { file: "scenes/test_invalid.sh", claim: "Every bad scene must exit 1 and print Error, under valgrind when it is installed" },
    ],
    sections: [
      {
        id: "what",
        title: "What it is",
        blocks: [
          {
            type: "p",
            text: "It reads a .rt scene and renders it at 1280 x 720, one ray per pixel. miniRT draws spheres, planes and capped cylinders with ambient and diffuse light from one point light. miniRT_bonus adds cones, Phong specular, any number of coloured lights, checkerboards and bump maps from XPM height maps.",
          },
          {
            type: "p",
            text: "It uses libc, libm, MiniLibX for the window and my own libft. Vectors, rays and colours are structs passed by value. The Makefile picks the MiniLibX for macOS or Linux from uname.",
          },
        ],
      },
      {
        id: "how",
        title: "How it works",
        blocks: [
          {
            type: "p",
            text: "Every object is tested against every ray, and the nearest hit above 1e-6 wins. The normal is then turned to face the ray, which is what lights the inside of a sphere or a cylinder. For each light, a second ray checks whether anything sits between the hit and the light.",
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
            text: "The shadow ray starts 1e-4 along the geometric normal. The bumped normal could tilt the start back under the surface.",
          },
        ],
      },
      {
        id: "evidence",
        title: "Evidence",
        blocks: [
          {
            type: "rows",
            rows: [
              {
                file: "src_bonus/render/cone_bonus.c",
                claim: "Cone side as a quadratic, solved as linear when the ray runs along the slope, with a closed base disc.",
              },
              { file: "src_bonus/render/intersect_bonus.c", claim: "Nearest hit over every object, then the normal turned to face the ray." },
              {
                file: "src_bonus/render/texture_bonus.c",
                claim: "Bump normal from bilinear heights and central differences one texel apart.",
              },
              {
                file: "scenes/test_invalid.sh",
                claim: "Runs every bad scene and five command-line cases. Each must exit 1 with Error on the first line of stderr.",
              },
            ],
          },
          {
            type: "numbers",
            items: [
              { value: "57", label: "Bad core scenes" },
              { value: "10", label: "Bad bonus scenes" },
              { value: "77 / 77", label: "Cases passing", accent: true },
            ],
          },
        ],
      },
      {
        id: "hard",
        title: "What was hard",
        blocks: [
          {
            type: "p",
            text: "The cone's equation breaks down in two places. When the ray runs parallel to the slope the squared term is zero, so that case is solved as a linear equation. At the apex the normal has no length, so it falls back to the axis.",
          },
          {
            type: "p",
            text: "Its range tests are written as !(t > EPSILON && t < hit->t) rather than t <= EPSILON || t >= hit->t. A NaN from a degenerate quadratic then fails the test instead of passing it.",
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
              "One thread and no acceleration structure: every primary and shadow ray is tested against every object.",
              "No anti-aliasing, reflection or refraction.",
              "The core build takes one light and checks its colour, but does not use it.",
              "On a cone the checker squares narrow toward the apex, because they are sized from the base radius.",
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
    what: "Interactive viewer for the Mandelbrot set, Julia sets and the Burning Ship fractal, in C on MiniLibX and X11.",
    statement: "A fractal viewer in C that zooms around the cursor and raises the iteration limit as it goes deeper.",
    langs: ["C"],
    tests: "—",
    testsDetail: "None",
    size: "725 lines",
    source: "https://github.com/sakemyali/fract-ol",
    proofs: [
      { file: "mouse_and_keys.c", claim: "Zoom by 1.42x that keeps the point under the cursor in place" },
      { file: "burning_ship.c", claim: "Burning Ship as the Mandelbrot loop with absolute values" },
      { file: "utils3.c", claim: "The Julia constant checked and parsed by hand" },
    ],
    sections: [
      {
        id: "what",
        title: "What it is",
        blocks: [
          {
            type: "p",
            text: "Three fractals in a 700 x 700 window. Mandelbrot and Burning Ship start z at 0 for each point of the plane. Julia starts z at the pixel and keeps the constant c fixed, read from the command line.",
          },
          {
            type: "p",
            text: "The mouse wheel zooms around the cursor. Arrow keys move the view by 42 screen pixels at any depth, p and m change the iteration limit, c shifts the palette and r resets the view.",
          },
        ],
      },
      {
        id: "how",
        title: "How it works",
        blocks: [
          {
            type: "p",
            text: "Pixel (x, y) maps to (x / zoom + offset_x, y / zoom + offset_y). Zooming in recomputes the offset so the point under the cursor lands on the same pixel at the new scale, and each notch adds 10 iterations.",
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
            text: "There is no radius-2 test: the loop stops when |z|² reaches DBL_MAX. Over the launch view that costs 8.96 extra iterations per escaping pixel, measured with a copy of the loop.",
          },
        ],
      },
      {
        id: "evidence",
        title: "Evidence",
        blocks: [
          {
            type: "rows",
            rows: [
              {
                file: "mouse_and_keys.c",
                claim: "Zoom around the cursor, and arrow steps of 42 / zoom, which is 42 pixels at any depth.",
              },
              { file: "burning_ship.c", claim: "The Mandelbrot loop with fabs taken in the update." },
              { file: "julia.c", claim: "z starts at the pixel and c stays fixed." },
              { file: "utils3.c", claim: "Command-line numbers checked and parsed without strtod." },
            ],
          },
          {
            type: "numbers",
            items: [
              { value: "1.42x", label: "Zoom per notch" },
              { value: "42 to 4,200", label: "Iteration limit" },
              { value: "490,000", label: "Pixels per redraw", accent: true },
            ],
          },
        ],
      },
      {
        id: "hard",
        title: "What was hard",
        blocks: [
          {
            type: "p",
            text: "Zoom and detail pull against each other. With a fixed iteration limit, deep views turn black, because points near the set need more steps before they escape. So the limit rises by 10 for every notch in and falls by 10 for every notch out, within 42 to 4,200.",
          },
          {
            type: "p",
            text: "Every key except Escape, and every mouse button event, recomputes all 490,000 pixels on one thread before the image is put in the window.",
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
              "julia 0 0 draws the default constant: c = 0 is taken as unset.",
              "Escape and the close button both exit with status 1.",
              "One thread: THREAD_NUMBER is defined but never used.",
              "No tests and no continuous integration.",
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
    what: "A bash-like shell: tokenizer, parser, pipes, redirections, heredocs, built-ins and signals.",
    statement: "A bash-like shell in C, written by two people: from the typed line to tokens, to commands, to processes.",
    langs: ["C"],
    tests: "—",
    testsDetail: "None",
    size: "2,442 lines",
    source: "https://github.com/sakemyali/minishell",
    proofs: [
      { file: "exec_pipeline.c", claim: "Fork and pipe loop that waits for every child and keeps the last one's status" },
      { file: "exec_child.c", claim: "Exit codes 126 and 127 for exec errors" },
      { file: "process_heredocs.c", claim: "Heredocs read in a forked child" },
    ],
    sections: [
      {
        id: "what",
        title: "What it is",
        blocks: [
          {
            type: "p",
            text: "A readline loop, a tokenizer, a parser to a command list, $VAR and $? expansion, pipes, redirections, heredocs, seven built-ins and signal handling. cd keeps PWD and OLDPWD up to date and takes cd -.",
          },
          {
            type: "p",
            text: "Two people wrote it. By line, about three quarters is mine; my teammate's commits cover much of the parser, PATH lookup, signals and several built-ins.",
          },
        ],
      },
      {
        id: "how",
        title: "How it works",
        blocks: [
          {
            type: "p",
            text: "A pipeline forks one child per command, each reading from the previous pipe. The shell then waits for every child and keeps the status of the last one in the line.",
          },
          {
            type: "code",
            file: "exec_pipeline.c",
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
        id: "evidence",
        title: "Evidence",
        blocks: [
          {
            type: "rows",
            rows: [
              { file: "exec_pipeline.c", claim: "Fork and pipe loop that waits for all children and takes the last one's status." },
              { file: "exec_child.c", claim: "Exit codes 126 and 127 for exec errors." },
              { file: "process_heredocs.c", claim: "Heredocs read in a forked child." },
              { file: "expand_cmd_utils.c", claim: "${VAR} expansion alongside $VAR." },
            ],
          },
        ],
      },
      {
        id: "hard",
        title: "What was hard",
        blocks: [
          {
            type: "p",
            text: "Bash's rules come in layers: quotes, then expansion, then quote removal, and the order matters. Here quote removal runs after expansion, so quotes that came from a variable's value are stripped too, and an empty quoted argument is lost.",
          },
          {
            type: "p",
            text: "A lone built-in with a redirection runs in a forked child, so cd /tmp > f or export A=1 > f does not change the shell itself.",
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
              "No tests.",
              "A double free on ls || wc: the parser frees a token tail the loop frees again.",
              "exit 42 ends the shell with status 0.",
              "Every heredoc reuses one temporary file.",
              "No &&, ||, ; or wildcards.",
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
    what: "Command-line client for the 42 school API, with a Cloudflare Worker that brokers sign-in so no secret ships in the tool.",
    statement: "A command-line client for the 42 school API that never ships its client secret: a Cloudflare Worker brokers the sign-in.",
    langs: ["TypeScript"],
    tests: "unit",
    testsDetail: "39 cases in 8 files",
    size: "About 2,150 lines + Worker",
    source: "https://github.com/sakemyali/japonette",
    proofs: [
      { file: "worker/src/index.ts", claim: "A Worker that holds the client secret and brokers the OAuth exchange" },
      { file: "src/commands/login.ts", claim: "Localhost handoff with a random nonce" },
      { file: "src/client.ts", claim: "Request spacing with one retry on 401 and 429" },
    ],
    sections: [
      {
        id: "what",
        title: "What it is",
        blocks: [
          {
            type: "p",
            text: "A TypeScript CLI over the 42 API for campus presence, profiles, logtime, seat maps and a local friends list, with generated shell completions and six cluster maps.",
          },
          {
            type: "p",
            text: "Sign-in goes through a Cloudflare Worker that holds the OAuth client secret. The CLI waits on a localhost handoff guarded by a random nonce, so the secret never reaches the user's machine.",
          },
        ],
      },
      {
        id: "how",
        title: "How it works",
        blocks: [
          {
            type: "p",
            text: "Every request is spaced and gets one retry. On 429 it waits for Retry-After; on 401 it expires the cached token, so the next call refreshes through the Worker.",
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
        id: "evidence",
        title: "Evidence",
        blocks: [
          {
            type: "rows",
            rows: [
              { file: "worker/src/index.ts", claim: "The Worker holds the client secret and completes the OAuth exchange." },
              { file: "src/commands/login.ts", claim: "Localhost handoff guarded by a random nonce." },
              { file: "src/client.ts", claim: "Request spacing, with one retry on 401 and on 429." },
              { file: "src/completion.ts", claim: "Shell completions generated from the command tree." },
            ],
          },
          {
            type: "numbers",
            items: [
              { value: "39", label: "Test cases" },
              { value: "8", label: "Test files" },
              { value: "6", label: "Cluster maps", accent: true },
            ],
          },
        ],
      },
      {
        id: "hard",
        title: "What was hard",
        blocks: [
          {
            type: "p",
            text: "A CLI is a public client: anything bundled in it can be read. So the secret stays in the Worker, and the tool only ever holds the user's own token.",
          },
          {
            type: "p",
            text: "Only the client ID sits in the Worker's config. A scan of the whole history found no secret committed.",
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
              "-c is ignored on campus online and friends online: parent and child declare the same option.",
              "Logtime drops a session that began before the range, so totals can come out low.",
              "logout deletes the local token; it does not revoke it on the server.",
              "No tests yet for login, the retry client, logtime or the Worker.",
              "No continuous integration.",
            ],
          },
        ],
      },
    ],
  },
];
