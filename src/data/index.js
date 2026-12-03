export const person = {
  name: "Moulay Ali Sakurai El Idrissi",
  headline: "SYSTEMS, NUMBERS,\nPEOPLE.",
  role: "SYSTEM ENGINEERING STUDENT / 42 TOKYO · GEORGIA TECH M.S. CS",
  statement:
    "I build trading systems and numerical code, and the tests that prove them. Six projects below, strongest first.",
  email: "myali.sakurai.elidrissi@gmail.com",
  cv: "/cv.pdf",
  links: [
    { label: "GitHub", href: "https://github.com/sakemyali" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/sakemyali/" },
    { label: "Hugging Face", href: "https://huggingface.co/sakemyali" },
    { label: "CV", href: "/cv.pdf" },
  ],
};

export const projects = [
  {
    slug: "options-pricing",
    no: "01",
    piece: "♔",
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
    slug: "layered-security-bench",
    no: "02",
    piece: "♕",
    name: "layered-security-bench",
    title: "Layered Security Bench",
    authorship: "SOLO",
    what: "A trading service whose security layers switch on one at a time, each timed, with a benchmark harness that measures what every layer costs.",
    statement: "A trading service and the harness that charges each of its security layers for its own latency, and nothing else.",
    langs: ["Python"],
    tests: "600",
    testsDetail: "600 in 43 files",
    size: "11 configs, 15 tiers",
    source: null,
    proofs: [
      { file: "app/layers/timing.py", claim: "Enter and exit marks subtract the inner app's time from each layer's span" },
      { file: "app/storage/audit.py", claim: "Hash-chained audit log serialised by an advisory lock, with its verifier" },
      { file: "bench/run_matrix.py", claim: "Refuses a dirty working tree and pins the image to the commit label" },
    ],
    sections: [
      {
        id: "what",
        title: "What it is",
        blocks: [
          {
            type: "p",
            text: "A FastAPI trading service on PostgreSQL 18 with pg_tde: orders matched per symbol, a hash-chained audit log, role-based access and server-built pages. An inline anomaly scorer loads frozen models: Isolation Forest, LOF, one-class SVM, LightGBM and a random forest.",
          },
          {
            type: "p",
            text: "Around it sits a Linux benchmark harness, standard library only, that runs a CPU-pinned Docker Compose stack under k6 load. It climbs a ladder of 11 configurations, from L0 to L5, each adding one layer, across 15 tiers, with validation gates on every run.",
          },
        ],
      },
      {
        id: "how",
        title: "How it works",
        blocks: [
          {
            type: "p",
            text: "Each layer is wrapped by two marks. The outer one notes when a request enters the layer; the inner one notes when it reaches the code inside and when the response leaves it. The layer is charged for the time on either side, and each total is reported as a Server-Timing span.",
          },
          {
            type: "code",
            file: "app/layers/timing.py",
            lines: [
              "mark = scope[self.key] = [perf_counter_ns(), 0, 0]",
              "",
              "async def send_out(message: Message) -> None:",
              "    if message[\"type\"] == \"http.response.start\":",
              "        now = perf_counter_ns()",
              "        entered, reached, left = mark",
              "        spent = (reached - entered) + (now - left) if reached else now - entered",
              "        timings[self.name] = timings.get(self.name, 0) + spent",
              "    await send(message)",
            ],
          },
          {
            type: "margin",
            key: "flags",
            text: "Six layers are app flags. TLS and encryption at rest are switched by the runner: a compose overlay and a prepared data directory.",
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
              { file: "app/layers/timing.py", claim: "Enter and exit marks around every layer, so each span excludes the inner app's time." },
              { file: "app/storage/audit.py", claim: "Hash-chained audit log, serialised by an advisory lock, with a verifier." },
              { file: "app/storage/matching.py", claim: "Per-symbol order matching under its own lock key." },
              { file: "bench/run_matrix.py", claim: "Refuses a dirty working tree and pins the image to the commit label." },
              { file: "bench/gates.py", claim: "Validation gates checked for every config run." },
            ],
          },
          {
            type: "numbers",
            items: [
              { value: "600", label: "Test functions" },
              { value: "43", label: "Test files" },
              { value: "11", label: "Configurations", accent: true },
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
            text: "A middleware timer measures everything beneath it. Stack the layers and the outer ones are charged for all the inner ones. So the inner mark is installed under the layer and the outer mark over it, and only the gap on each side counts.",
          },
          {
            type: "p",
            text: "Not every layer lives in the app. TLS terminates in nginx and encryption at rest lives in the database build, so the runner switches those two itself and the app only reports them.",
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
              "The async scoring mode is accepted but does the same as off.",
              "The app connects to PostgreSQL as the superuser.",
              "The benchmark host must match a fixed 48-CPU layout, and its CPU confinement is partial.",
              "No continuous integration.",
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "fyp",
    no: "03",
    piece: "♖",
    name: "fyp",
    title: "Secure Trading Platform",
    authorship: "SOLO",
    what: "Trading platform with an order-matching engine, a hash-chained audit log and an encrypted database, plus an anomaly-detection service in Go.",
    statement: "A trading platform on one encrypted database, read by a Python app and a Go anomaly service through a driver written for it.",
    langs: ["Python", "Go"],
    tests: "203",
    testsDetail: "167 Python, 36 Go",
    size: "3 containers",
    source: null,
    proofs: [
      { file: "services/detect-svc-go/db_cipher_driver.go", claim: "A database/sql driver over libsqlcipher that keys the connection before any PRAGMA" },
      { file: "platform/audit.py", claim: "SHA-256 hash-chained audit log with append and chain verification" },
      { file: "platform/order_book.py", claim: "In-memory limit-order book with price-time matching" },
    ],
    sections: [
      {
        id: "what",
        title: "What it is",
        blocks: [
          {
            type: "p",
            text: "A FastAPI app with server-rendered pages: registration and login with Argon2id passwords and revocable JWTs, an in-memory limit-order book with price-time matching, a SHA-256 hash-chained audit log, and GDPR export, anonymisation and retention purge. Everything is stored in SQLCipher.",
          },
          {
            type: "p",
            text: "A Go service extracts five features from price windows, scores them with an Isolation Forest and writes anomalies with perturbation contributions. Docker Compose runs the app, the scorer and nginx with TLS 1.3 and rate limiting.",
          },
        ],
      },
      {
        id: "how",
        title: "How it works",
        blocks: [
          {
            type: "p",
            text: "Both languages open the same encrypted file. The Go side could not use go-sqlite3: it runs a PRAGMA before any connect hook fires, and SQLCipher rejects every statement until the key is applied. So the service carries its own database/sql driver over CGO, which keys the connection straight after opening it.",
          },
          {
            type: "code",
            file: "services/detect-svc-go/db_cipher_driver.go",
            lines: [
              "static int openCipher(const char *path, sqlite3 **db, const char *keyStr) {",
              "    int rc = sqlite3_open_v2(path, db,",
              "        SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_FULLMUTEX,",
              "        NULL);",
              "    if (rc != SQLITE_OK) return rc;",
              "",
              "    rc = sqlite3_key(*db, keyStr, (int)strlen(keyStr));",
              "    if (rc != SQLITE_OK) {",
              "        sqlite3_close_v2(*db);",
              "        *db = NULL;",
              "        return rc;",
              "    }",
              "    return SQLITE_OK;",
              "}",
            ],
          },
          {
            type: "margin",
            key: "hexkey",
            text: "The key is passed as x'…', which SQLCipher reads as a raw hex key with no passphrase KDF, the same form the Python side uses.",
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
                file: "services/detect-svc-go/db_cipher_driver.go",
                claim: "A database/sql driver over libsqlcipher through CGO that applies the key before any PRAGMA.",
              },
              { file: "tests/test_audit.py", claim: "17 tests over appending to the audit log and verifying the chain." },
              { file: "tests/test_trading.py", claim: "18 tests over the order book and matching." },
              { file: "tests/test_cross_validation.py", claim: "Go anomaly scores cross-checked against scikit-learn." },
            ],
          },
          {
            type: "numbers",
            items: [
              { value: "0.7241", label: "Isolation Forest F1" },
              { value: "0.8669", label: "Isolation Forest AUC" },
              { value: "203", label: "Tests", accent: true },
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
            text: "Measuring the layers honestly. The load test drives only GET requests. Audit hashing runs on writes, and the Go scorer is not started in any layer, so two of the layers it lists are never exercised.",
          },
          {
            type: "numbers",
            items: [
              { value: "9.0 ms", label: "p95, layers 0–3" },
              { value: "12.0 ms", label: "p95, layer 5", accent: true },
            ],
          },
          {
            type: "p",
            text: "The numbers are measured, but they price reading a page through TLS, encryption, headers and authentication.",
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
              "All market data is synthetic.",
              "The anomaly set has 500 rows, with a test split of 150.",
              "time_of_day is constant in that set, and bid_ask_spread is a range proxy, not a spread.",
              "Certificates are self-signed.",
              "No continuous integration.",
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "ichack26",
    no: "04",
    piece: "♗",
    name: "ichack26",
    title: "Soil Erosion Assessment",
    authorship: "TEAM OF 3",
    what: "Soil-erosion assessment tool. I wrote the validation middleware and the backend that computes the erosion model.",
    statement: "A soil-erosion assessment tool built by three people. I wrote the middleware that validates the drawn area and the backend that computes the erosion model.",
    langs: ["Python"],
    tests: "unit",
    testsDetail: "59 cases in 2 files",
    size: "About 6,500 lines mine",
    source: "https://github.com/sakemyali/ichack26",
    proofs: [
      { file: "middleware/validators.py", claim: "Polygon validation with geodesic area and aspect-ratio checks" },
      { file: "backend/compute_rusle.py", claim: "One function per RUSLE factor, each from its own public data source" },
      { file: "middleware/services/backend_client.py", claim: "Backend calls retried with exponential backoff" },
    ],
    sections: [
      {
        id: "what",
        title: "What it is",
        blocks: [
          {
            type: "p",
            text: "The user draws a polygon on a 3D globe. A FastAPI middleware validates the geometry and fans the request out to services. A FastAPI backend computes the RUSLE erosion equation, fetching each factor's inputs from Open-Meteo, SoilGrids, OpenLandMap and Open-Elevation.",
          },
          {
            type: "p",
            text: "It also offers random-forest crop-yield prediction and forest-carbon data from the GROA dataset. Ujaan Das wrote most of the frontend, and data-tuna added the GROA integration.",
          },
        ],
      },
      {
        id: "how",
        title: "How it works",
        blocks: [
          { type: "formula", text: "A  =  R · K · LS · C · P" },
          {
            type: "p",
            text: "Each factor has its own function and its own source. Before any of that runs, the middleware checks the polygon: valid geometry, geodesic area and aspect ratio. Then it calls the backend, retrying with exponential backoff.",
          },
          {
            type: "margin",
            key: "rfactor",
            text: "R is rainfall erosivity, from a year of Open-Meteo archive data at the polygon's centre.",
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
              { file: "middleware/validators.py", claim: "Polygon validation with geodesic area and aspect-ratio checks." },
              { file: "backend/compute_rusle.py", claim: "One function per RUSLE factor, each fetching its own public data." },
              { file: "middleware/services/backend_client.py", claim: "Calls to the backend retried with exponential backoff." },
              { file: "middleware/services/sentinel_client.py", claim: "Copernicus OAuth token cached between calls." },
              { file: "middleware/tests/testvalidators.py", claim: "38 tests over the validators, with 21 more in testmain.py." },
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
            text: "Four public APIs, any of which can fail during a demo. When the rainfall API fails, the R factor falls back to a value by latitude band, with noise added.",
          },
          {
            type: "code",
            file: "backend/compute_rusle.py",
            lines: [
              "if abs(avg_lat) < 23:  # Tropics",
              "    r_value = 2000 + random.uniform(-300, 300)",
              "elif abs(avg_lat) < 40:  # Subtropics",
              "    r_value = 1200 + random.uniform(-200, 200)",
              "elif abs(avg_lat) < 60:  # Temperate",
              "    r_value = 800 + random.uniform(-150, 150)",
              "else:  # Polar",
              "    r_value = 400 + random.uniform(-100, 100)",
            ],
          },
          {
            type: "p",
            text: "That keeps the map drawing, and it makes the result non-deterministic: the same polygon can give two answers.",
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
              "The R factor is random when the rainfall API fails.",
              "The hotspots endpoint is a single threshold rule, not a model.",
              "A bare pytest collects none of the tests: the files have to be named on the command line.",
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
    piece: "♘",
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
  {
    slug: "minishell",
    no: "06",
    piece: "♙",
    name: "minishell",
    title: "Minishell",
    authorship: "TEAM OF 2",
    what: "A bash-like shell: tokenizer, parser, pipes, redirections, heredocs, built-ins and signals.",
    statement: "A bash-like shell in C, written by two people: from the typed line to tokens, to commands, to processes.",
    langs: ["C"],
    tests: "—",
    testsDetail: "None",
    size: "2,366 lines",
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
            text: "A readline loop, a tokenizer, a parser to a command list, $VAR and $? expansion, pipes, redirections, heredocs, seven built-ins and signal handling.",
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
];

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

export const experience = [
  {
    period: "Aug 2026 — Present",
    title: "AI/ML Engineer",
    company: "Dassault Systèmes",
    lines: [
      "Serving LLMs and 3D physics simulation models on in-house hardware",
      "Turning plain-language requests into inputs those models can run",
      "Connecting LLM agents to internal tools and data through MCP",
    ],
    months: [{ year: 2026, from: 8, to: null }],
  },
  {
    period: "Aug 2026",
    title: "Summer Intern",
    company: "Morgan Stanley",
    lines: ["Institutional Equity Division — Sales & Trading"],
    months: [{ year: 2026, from: 8, to: 8 }],
  },
  {
    period: "May 2026 — Present",
    title: "Backend & ML Engineer",
    company: "Stealth Startup",
    lines: ["Pulling rental listings scattered across Japanese platforms into one API", "Predicting property prices from that data"],
    months: [{ year: 2026, from: 5, to: null }],
  },
  {
    period: "Feb 2026 — Apr 2026",
    title: "Backend Engineer",
    company: "DIGITAL GRID Corporation",
    lines: ["Made electricity trading data searchable in plain language", "Auth, access control and monitoring across the backend"],
    months: [{ year: 2026, from: 2, to: 4 }],
  },
];

export const education = [
  {
    period: "Oct 2026 — Jun 2028",
    school: "Georgia Institute of Technology",
    degree: "M.S. Computer Science — Computing Systems",
    desc: null,
  },
  {
    period: "Sep 2025 — Present",
    school: "42 Tokyo",
    degree: "Software Engineering Program",
    desc: "Ranked 1st place in the Piscine entrance exam. Peer-to-peer learning in C, algorithms, and systems programming.",
  },
  {
    period: "Sep 2022 — May 2025",
    school: "Nottingham Trent University",
    degree: "BSc Cyber Security — 1st Class Honours",
    desc: "CS Project Prize. Focus on cryptography, penetration testing, and secure systems.",
  },
];

export const paper = {
  year: "2026",
  title: "Quantifying Layered Security Overhead in Explainable ML Fraud Detection Systems",
  venue: "MDPI Technologies (special issue) — manuscript in submission",
  desc: "Measures the performance cost of defense-in-depth in an explainable fraud-detection service: STRIDE-modeled three-container architecture with a crypto-agile config layer, Isolation Forest anomaly pipeline with an /explain endpoint, and per-layer overhead benchmarks against published fraud-detection baselines.",
};
