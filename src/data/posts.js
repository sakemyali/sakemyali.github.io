export const posts = [{
  "slug": "neural-control-variates",
  "no": "01",
  "title": "Neural control variates against classical ones, for Asian options",
  "dek": "Two experiments from my options pricing repository. This has not been peer reviewed.",
  "tag": "OPTIONS-PRICING",
  "figure": "settling",
  "state": "DRAFT",
  "blocks": [
    {
      "type": "p",
      "text": "I wanted to know whether a neural network used as a control variate can price an arithmetic Asian option more cheaply than the best classical variance reduction, once the time it costs is counted and not only the variance it removes. On one asset under Black-Scholes, in C++ on a CPU, it could not, and the best network reached 0.41 of the efficiency of antithetic pairs with the geometric control. On a basket of ten assets under Heston, on a GPU, following El Filali Ech-Chafiq, Lelong and Reghai [1], a network added on top of the classical controls was 1.28 times as efficient as the best classical method on a case with strong stochastic volatility, under a test I wrote down before running it, and 1.24 times on the paper's own parameters. Once I gave the classical side controls that can see the variance path, the ratio on the harder case fell to 1.06 and was no longer significant, and a plain least-squares fit on the few directions the network had learned did about as well as the network. With training time counted the network loses in both studies. These numbers come from a corrected version of the GPU code, and the first version had flattered the network, which I go through further down."
    },
    {
      "type": "h",
      "text": "Why I looked at this"
    },
    {
      "type": "p",
      "text": "An Asian option pays on the average price over its life, and for the arithmetic average there is no closed form, so it gets priced by Monte Carlo, where the error only falls with the square root of the number of paths. A control variate is the standard way around that: you pick something c whose mean you know exactly and which moves with the payoff f, and you average"
    },
    {
      "type": "formula",
      "text": "f − β (c − E[c])"
    },
    {
      "type": "p",
      "text": "instead of f, with β fitted by least squares on a small pilot sample. The estimator stays unbiased for any β, and if c follows f closely most of the noise cancels. The paper by El Filali Ech-Chafiq, Lelong and Reghai trains a neural network to be that c, and it compares the result with plain Monte Carlo, which is a fair first comparison but an easy one, and I was more curious about what happens against the strongest classical method available on the same hardware."
    },
    {
      "type": "p",
      "text": "To compare methods that cost different amounts of time I used efficiency, 1 / (variance × time), so a method that removes ten times the variance but takes ten times as long scores the same as plain sampling."
    },
    {
      "type": "h",
      "text": "Study 1: one asset, on a CPU"
    },
    {
      "type": "p",
      "text": "The first study is in the C++ engine. One asset, S = K = 100, r = 0.05 and 12 equally spaced dates, with a base case at σ = 0.2 and T = 1 and a harder one at σ = 0.5 and T = 3. Each method priced the option 400 times with 10,000 paths and a different seed, pinned to one core of a Linux server (AMD EPYC 9224)."
    },
    {
      "type": "p",
      "text": "The classical side here is very strong, because the geometric average of a lognormal price is itself lognormal, so a call on it has a closed form and makes a strong control. The network control is the profit of a learned hedge, which has mean zero whatever the weights are, so it can be added without computing any expectation. The networks are trained in PyTorch and run in C++ from a text file of weights."
    },
    {
      "type": "table",
      "head": [
        "method",
        "base: variance ratio vs plain",
        "base: efficiency vs antithetic + geometric",
        "hard: variance ratio",
        "hard: efficiency"
      ],
      "rows": [
        [
          "geometric control",
          "1,280.75",
          "0.744",
          "54.2",
          "0.678"
        ],
        [
          "antithetic + geometric",
          "1,178.68",
          "1",
          "54.2",
          "1"
        ],
        [
          "geometric + network, 1,217 parameters",
          "3,348.89",
          "0.055",
          "321.4",
          "0.116"
        ],
        [
          "geometric + network, 41 parameters",
          "2,946.61",
          "0.415",
          "not trained",
          "not trained"
        ]
      ]
    },
    {
      "type": "p",
      "text": "The network rows use the rational approximation of tanh described below."
    },
    {
      "type": "p",
      "text": "The network does what it is meant to do, since it leaves 2.6 times less variance than the geometric control on the base case and 5.9 times less on the hard one, and an analytic delta hedge does not come close to that. But it runs once for every path and every date, and each run costs far more than a step of the simulation, so at equal time the gain is gone, and the best one reaches 0.41 of antithetic pairs with the geometric control. A rational approximation of tanh made the larger network 1.6 times as efficient without changing its variance beyond seed noise, which made me ask how much faster inference could help at all. If inference were free the combined control would cost what the geometric one costs, so its advantage over the geometric control would be capped by its variance ratio, 2.6 on the base case and 5.9 on the hard one, and since antithetic pairs already make the geometric control more efficient (it reaches only 0.744 and 0.678 of them in the table), what would be left against antithetic pairs is 2.6 × 0.744 and 5.9 × 0.678, about 1.9 and 4.0. So there is room in principle, but not with this way of running the network, and training, 3.7 to 9.4 seconds on a GPU, never paid for itself."
    },
    {
      "type": "h",
      "text": "Study 2: ten assets under Heston, on a GPU"
    },
    {
      "type": "p",
      "text": "The paper's setting is harder for the classical side. Ten assets with equal weights, spot 100, pairwise correlation 0.75, strike 100, r = 0.05 and T = 1, with the call paying on the average over 10 dates and all assets, and each asset's variance following its own Heston process. Nothing here has an exact price, and the geometric control now only sees the paths through a Black-Scholes approximation."
    },
    {
      "type": "p",
      "text": "I ran two cases. Case A uses the paper's parameters, where the volatility barely moves (vol of vol 0.01), and some of the setup had to be assumed because the paper's section 5.3 does not state it. Case B has strong stochastic volatility (vol of vol 0.39, spot-vol correlation −0.64) on a finer time grid, and I should say that these values were meant to be a published S&P 500 fit but I have not checked them against the source, so it is better read as a hard setting than as a calibration."
    },
    {
      "type": "p",
      "text": "The classical controls are the geometric basket call, some extra geometric calls and arithmetic averages, and a spline fit along the geometric direction, each with plain, antithetic or randomised Sobol sampling. The network follows the paper's second method: it projects the path's normals onto a few learned directions and feeds those to a small multilayer perceptron, and because the projection is Gaussian, its exact mean is a low-dimensional integral that can be computed on a grid. The network is trained either on the payoff, as in the paper, or on what the best classical controls leave, in which case it is added on top of them. The paths are simulated in float32 on one RTX 6000 Ada, with the arithmetic date sums and the outputs kept in float64 and the log geometric average formed in float64, in one fused Triton kernel that draws four normals from each random number call and computes every control along the paths. One pricing uses 262,144 paths for every method except the Sobol ones, which use the points of one randomisation."
    },
    {
      "type": "p",
      "text": "Before the case B runs I committed the rule: every configuration is priced 200 times on selection seeds, each side's best method is priced again 1,000 times on separate final seeds, and the network wins only if the lower end of the 95% bootstrap interval of the efficiency ratio is above 1. The two best methods were then priced once more on another separate set, which I call the repeat seeds, with the network retrained. The method grid was fixed after the case A results and before case B, which matters for how much weight case A can carry."
    },
    {
      "type": "h",
      "text": "Results under the rule"
    },
    {
      "type": "table",
      "head": [
        "case",
        "best classical",
        "best network",
        "ratio, 95% interval",
        "repeat seeds, network retrained"
      ],
      "rows": [
        [
          "A",
          "antithetic, all fixed-grid classical controls",
          "the same + network on the residual, 3 directions",
          "1.24 [1.09, 1.41]",
          "1.26 [1.11, 1.43]"
        ],
        [
          "B",
          "antithetic, all fixed-grid classical controls",
          "the same + network on the residual, 4 directions",
          "1.28 [1.13, 1.46]",
          "1.47 [1.31, 1.65]"
        ]
      ]
    },
    {
      "type": "p",
      "text": "So the network won on both cases, but only on top of the classical controls, and alone, as in the paper, it reached at most about a fifth of their efficiency. The move from 1.28 to 1.47 on the repeat seeds looked large to me, so I trained the case B network eight more times, and the ratios went from 1.34 to 1.64 with a geometric mean of 1.47 [1.41, 1.53], which is an interval for the average training and not for any one of them, and that is why four of the eight fall outside it. I think that spread is about what estimating a variance from 1,000 replications gives anyway, so whatever the training and the pilot add on top does not show at this sample size."
    },
    {
      "type": "h",
      "text": "Trying to beat it afterwards"
    },
    {
      "type": "p",
      "text": "A win against classical controls that only see a Black-Scholes approximation of a stochastic volatility model is not a strong win, so after the result I added classical controls aimed at the variance path, and I call them the late controls from here on, since I designed them with the answer in view and they sit outside the rule. One is a least-squares fit in two variables, the geometric direction and a hand-picked direction for the integrated variance, and the other is conditional Monte Carlo: given the volatility paths the asset increments are Gaussian, so the geometric call has a Black-Scholes expectation that can be subtracted in closed form. I also tried principal Hessian directions, which removed less variance than those two on case B and did not reach the network's directions. So I read the late controls as evidence about the claim and not as a fair test of it."
    },
    {
      "type": "p",
      "text": "The late controls were priced on two new sets of seeds, 1,000 replications each, separate from the study's final and repeat seeds, and pooled below means the two new sets together. The first row is the comparison under the rule again, with the same network, and on case B it gave 1.54 on the first new set and 1.30 on the second, against 1.28 and 1.47 on the study's own seeds, which I read as how far one run of 1,000 replications can move and not as a disagreement between the two tables. On case A the same row gave 1.17 and 1.18, against 1.24 and 1.26."
    },
    {
      "type": "table",
      "head": [
        "ratio",
        "case B, pooled, 2,000 replications",
        "case B, first new set, 1,000 replications",
        "case A, pooled, 2,000 replications"
      ],
      "rows": [
        [
          "network / fixed-grid classical",
          "1.41 [1.30, 1.55]",
          "1.54 [1.36, 1.74]",
          "1.17 [1.07, 1.28]"
        ],
        [
          "best late classical / fixed-grid classical",
          "1.34 [1.22, 1.46]",
          "1.40 [1.24, 1.58]",
          "0.88 [0.81, 0.96]"
        ],
        [
          "network / best late classical",
          "1.06 [0.97, 1.15]",
          "1.10 [0.98, 1.24]",
          "1.33 [1.22, 1.46]"
        ],
        [
          "least squares on the network's directions / network",
          "0.99 [0.90, 1.08]",
          "0.93 [0.82, 1.05]",
          "1.23 [1.13, 1.34]"
        ]
      ]
    },
    {
      "type": "p",
      "text": "On case B the two late controls together close about 84% of the gap on a log scale, and what is left, 1.06, has an interval that includes 1 on each new set and pooled, so by the rule's test, the lower end of the interval above 1, the network does not win there. On case A, where volatility hardly moves, the best late method is less efficient than the fixed-grid classical method, so the 1.33 is a margin over a weaker baseline, and I think the row that counts is the first one, where the network stays ahead of the original grid at 1.17."
    },
    {
      "type": "h",
      "text": "What the network adds"
    },
    {
      "type": "p",
      "text": "The last row is the one I find most interesting. If you take the trained network's directions and fit least squares on a fixed polynomial basis of them, without the multilayer perceptron, you get something you cannot tell apart from the network on case B and that is better on case A. So I think what the network contributes is a few good directions in a space of thousands of normals, and over least squares on those directions the layers add nothing that shows at this sample size, although finding the directions still needs the training. More directions helped on case B, from 0.63 of classical with one to 1.16 with four, on case A the gain stopped at three, and bigger networks did not help: past about ten thousand parameters the variance hardly fell while inference got slower, and the 8.4-million-parameter one reached 0.04 on case B."
    },
    {
      "type": "h",
      "text": "Rerun on a corrected kernel"
    },
    {
      "type": "p",
      "text": "Everything above comes from the second version of the GPU kernel, and I should say why there is a second one. The first version drew one normal from each call to the random number generator when each call can give four, and it did the date sums and the log geometric average in float32. I only changed that after the first results, and after the late controls were already in, so I ran every stage again on the corrected kernel with the same rule, method grid, seeds and scripts. On the first kernel the network had been 1.90 [1.68, 2.13] times as efficient as the fixed-grid classical method on case B, 1.41 [1.25, 1.60] on case A and 1.15 [1.05, 1.25] pooled against the best late method on case B."
    },
    {
      "type": "p",
      "text": "On case B, what made the ratio fall was time. Over eight fresh trainings of the case B network its variance gain was the same on both kernels, 2.27 and 2.28 times, but the time it added on top of the classical pricing went from 28% of that pricing to 55%, because the shared simulation went from 13.6 to 7.8 ms while the network's own part went from 3.8 to 4.3 ms, so the slow first kernel had been hiding the network's cost."
    },
    {
      "type": "h",
      "text": "Training time"
    },
    {
      "type": "p",
      "text": "If I count setup, which is mostly training, in the time it takes to price one option to a standard error of 0.01, the network loses everywhere. Against the fixed-grid classical method it would pay back after about 1.6 million such pricings on case B and 90 million on case A, and against the late methods on case B the estimates are 5.3 million on the first new set of seeds and 21.5 million on the second, though those two rest on gains that are not significant."
    },
    {
      "type": "h",
      "text": "Limits"
    },
    {
      "type": "p",
      "text": "One option family and one GPU, with the paths in float32, and only one attempt at a stronger classical side, so a better classical method may well exist. On the first kernel the float32 sums put the classical estimate on case A about 1e-5 too low in price, against a reference price of 5.679139, which is about three standard errors of that reference. On the corrected kernel it matches the same estimator computed by the late methods' kernel with no late controls added, to every printed digit, although the conditional Monte Carlo controls still move the case A estimate by about a quarter of a reference standard error, for a reason I have not traced. The networks had a fixed training budget and no hyperparameter search. Timings come from one machine, and the case B parameters have an unverified source."
    },
    {
      "type": "h",
      "text": "Where this leaves it"
    },
    {
      "type": "p",
      "text": "I believe the answer is that a neural control variate did not beat a careful classical one here once training time is counted. On pricing time alone it did win against the grid fixed in advance, but on the stochastic volatility case that win did not hold once the classical controls could see the variance path, and if I take one thing from this it is the directions the network finds. The code and the full write-up, with the command behind each number, are in my options-pricing repository on GitHub."
    },
    {
      "type": "h",
      "text": "References"
    },
    {
      "type": "list",
      "items": [
        "[1] Z. El Filali Ech-Chafiq, J. Lelong, A. Reghai. Automatic control variates for option pricing using neural networks. Monte Carlo Methods and Applications 27(2), 91 to 104, 2021. doi:10.1515/mcma-2020-2081."
      ]
    }
  ]
}, {
  "slug": "dining-philosophers",
  "no": "02",
  "title": "Ten ways to avoid deadlock at the philosophers' table, measured against the bound",
  "dek": "A study where I wrote the predictions down before running it, and four of them did not hold. This has not been peer reviewed.",
  "tag": "PHILOSOPHERS",
  "figure": "philosophers",
  "state": "DRAFT",
  "blocks": [
    {
      "type": "p",
      "text": "In the philosophers project at 42 I found the timing harder than the deadlock, since a philosopher who gets its forks a few milliseconds late dies, and I wanted to know how close a real program can get to the shortest time_to_die that is survivable in theory, and then what happens once the 42 rules are lifted and the fixes come from other fields, from databases and networks, and from a paper on a trading exchange. I wrote the strategies, the grid of cases and eleven predictions down before any counted run, three of them being only checks on my own code, and then ran ten strategies over 592 cells and 29,485 runs on up to four logical CPUs of a Linux server (AMD EPYC 9224). A time-triggered schedule survived within about 1 % of the bound in every cell, the usual ordered-forks fix and my own 42 submission both ended near a cycle of three meals for odd N, and four of the eleven predictions were refuted, which I go through below."
    },
    {
      "type": "h",
      "text": "Why I looked at this"
    },
    {
      "type": "p",
      "text": "The subject is Dijkstra's problem, N philosophers at a round table with one fork between each pair, and each one needs both of its forks to eat. In the 42 version a philosopher also dies if more than time_to_die passes since the start of its last meal, so avoiding deadlock is not enough, the meals have to come round in time. It started from notes I had taken on how other fields deal with deadlock, where PostgreSQL, by its documentation [2], lets it happen and aborts one transaction, credit-based flow control in networks [4] lets a sender send only what the next buffer can take, and the LMAX paper [5] has a single thread do all the writes to a resource, and I wanted to run them on the same problem and measure them the same way."
    },
    {
      "type": "p",
      "text": "There is a bound to measure against. With eating time e and sleeping time s, in a run that never ends nothing survives a time_to_die below"
    },
    {
      "type": "formula",
      "text": "D* = max(e + s, N / ⌊N/2⌋ · e)"
    },
    {
      "type": "p",
      "text": "The first term is there because between two of its meals a philosopher has to eat and then sleep. The second is there because two neighbours cannot eat together, so at most ⌊N/2⌋ philosophers eat at once, on average a philosopher can be eating for only ⌊N/2⌋ / N of the time, its meals are then on average at least N / ⌊N/2⌋ · e apart, and time_to_die has to cover the longest gap, which is at least the average. With e = s = 200 ms this is 400 ms for even N, 600 ms at N = 3 and 500 ms at N = 5, and it falls back towards 400 as odd N grows."
    },
    {
      "type": "h",
      "text": "What I measured"
    },
    {
      "type": "p",
      "text": "For each strategy and eight values of N from 2 to 200 I ran a grid of time_to_die values around D*, and looked for the smallest value from which every run survived. I call that the measured boundary, and its distance above D* the margin. Every log went through a separate checker for the 42 output rules, so a run that survived while printing something illegal does not count as survived."
    },
    {
      "type": "p",
      "text": "Part A stays inside the 42 rules, mutexes and usleep only, with four strategies: my 42 submission unchanged, the textbook fix of taking the lower-numbered fork first, a time-triggered schedule where each philosopher eats at fixed times computed from its id, and the clean and dirty forks of Chandy and Misra [1]. Part B lifts the rules and takes six, a control with no handling and five from elsewhere: detecting a cycle and aborting one philosopher, which is what the PostgreSQL documentation describes for transactions [2], the wound-wait rule [3], an admission limit of N − 1 or of ⌊N/2⌋ philosophers in the spirit of credit-based flow control [4], and one arbiter thread that owns every fork and talks to busy-polling philosophers over ring buffers, after the single-writer design in the LMAX paper [5]. These are my own small versions of those ideas, and I do not think they say much about how the real systems behave."
    },
    {
      "type": "h",
      "text": "Under the 42 rules"
    },
    {
      "type": "p",
      "text": "Margin over D*, in percent, with e = s = 200 ms on four logical CPUs, 10 runs per point:"
    },
    {
      "type": "table",
      "head": [
        "strategy",
        "N = 4",
        "N = 5",
        "N = 7",
        "N = 31",
        "N = 199",
        "N = 200"
      ],
      "rows": [
        [
          "my 42 submission",
          "1",
          "20",
          "30",
          "45",
          "50",
          "1"
        ],
        [
          "ordered forks",
          "1",
          "22",
          "30",
          "48",
          "50",
          "1"
        ],
        [
          "time-triggered schedule",
          "1",
          "1",
          "0.07",
          "0.16",
          "0.24",
          "1"
        ],
        [
          "Chandy-Misra",
          "150",
          "30",
          "80",
          "200",
          "above 200",
          "above 200"
        ]
      ]
    },
    {
      "type": "p",
      "text": "The first grid step above D* is 1 % or less, so a 1 here means the strategy survived at the first value I tried above the bound. The schedule gets there everywhere, which I expected, since it runs the schedule from the proof of the bound. Ordered forks and my submission sit on the bound for even N, and for odd N their boundary stays near 600 ms whatever N is, so the margin grows from about 20 % at N = 5 to 50 % at N = 199 while the bound itself falls towards 400. Ordered forks makes a philosopher think for a whole extra meal, which gives a cycle of three meals, and my submission ends at about the same place although its think time is shorter, which I have not looked into. For ordered forks I had that from its think time, and for my submission I had only a band from a pilot run on my Mac, and both held in every cell. It means the usual think time for odd N survived in all my runs but leaves about a third of the time_to_die unused at large N."
    },
    {
      "type": "p",
      "text": "Chandy-Misra did badly. Built from mutexes and polling, at the start its philosophers can fall into a chain and eat one after another, and it fails one of the four standard evaluation cases, 4 410 200 200, in 8 of 10 runs, which I knew before the counted runs and wrote into the protocol."
    },
    {
      "type": "p",
      "text": "One prediction went wrong here. I expected fewer CPUs to cost the schedule some margin at N = 199 and 200, and its boundary was the same on one hardware thread as on four."
    },
    {
      "type": "h",
      "text": "With the rules lifted"
    },
    {
      "type": "p",
      "text": "The other three predictions that went wrong are in Part B. I expected the control with no handling to deadlock at every small N, and it did at N = 2 and 3, in 2 and 3 runs of 5, but never at N = 4, 5 or 7. Looking at the traces afterwards, at N = 4, 5 and 7 the last philosopher asks for its first fork at least 9 microseconds after the start, and by then somebody may already hold both forks, so I think the number of CPUs had more to do with it than the strategy, but I have not tested that."
    },
    {
      "type": "p",
      "text": "I expected the tighter admission limit to be the fairer one and it was the other way round at all four N I tested, with a median longest gap between two meals of about 1,400 ms against 600 ms at N = 5."
    },
    {
      "type": "p",
      "text": "The arbiter is the one I was most curious about. Its median handover is under one microsecond, but two other strategies tie with it at the resolution of my trace, so the prediction that it would be the lowest is not decided, and it keeps about three of the four logical CPUs busy at N = 2, about 595 ms of CPU time per meal where the others use between 1.3 and 2.6 ms. I had predicted that on a single hardware thread it would not survive at all from N = 31 up, and at N = 31 it survived at one grid point, which refutes that. At N = 199 and 200 on four logical CPUs, in the block where I measured latency and CPU time, every one of its runs ended with one or two philosophers who had never eaten, and on two cores the same cases survived but with longest gaps of 3.8 to 4.8 seconds between two meals. My arbiter serves the hungriest philosopher whose two forks are free and reserves nothing for one who is still waiting on a neighbour, so I believe this is starvation in my version of the design, and I cannot say from this whether the idea has it too."
    },
    {
      "type": "p",
      "text": "None of the five handlers was stopped by the watchdog on two cores, and the detector did find a cycle where the control had deadlocked. But most of Part B needed far more margin than plain ordered forks. With Chandy-Misra at N = 4, in 126 of the 150 runs between the bound and 800 ms on four logical CPUs the first meals came one at a time, and in 1 of 45 on fewer, so that a full round takes N meals, and that is how I read the boundaries of 1,000 ms at N = 4, and of 1,250 ms at N = 5 for the control and the detector."
    },
    {
      "type": "h",
      "text": "What I would not claim"
    },
    {
      "type": "p",
      "text": "Seven of the eleven predictions held and four did not, and I left the four as they are, since the reason for writing them down first was to not be able to move them afterwards. The explanations I give for the refuted ones came after I had seen the results, they are readings of the logs, and no experiment here tests them."
    },
    {
      "type": "p",
      "text": "All of this is one machine, with five or ten runs per point and runs of 20 meals, so a boundary means that every run I made survived there, and with five runs that only says the survival rate is probably above a half. During the last block something other than my runs used the CPUs I had been given, on and off for about two hours. The harness caught it from the CPU accounting, 23 cells were flagged and run again, and 3 were still disturbed the second time, which are marked in the results, and they enter only two of the verdicts, the floor check and the watchdog one, neither of which would change without them. The priority inheritance case from my notes is missing, because showing it needs real-time priorities that I did not have on the server."
    },
    {
      "type": "h",
      "text": "References"
    },
    {
      "type": "list",
      "items": [
        "[1] K. M. Chandy and J. Misra, The drinking philosophers problem, ACM TOPLAS 6(4), 1984.",
        "[2] PostgreSQL documentation, \"Explicit Locking\", section \"Deadlocks\".",
        "[3] D. J. Rosenkrantz, R. E. Stearns and P. M. Lewis, System level concurrency control for distributed database systems, ACM TODS 3(2), 1978.",
        "[4] H. T. Kung and R. Morris, Credit-based flow control for ATM networks, IEEE Network 9(2), 1995.",
        "[5] M. Thompson, D. Farley, M. Barker, P. Gee and A. Stewart, Disruptor: High performance alternative to bounded queues for exchanging data between concurrent threads, LMAX technical paper, 2011."
      ]
    }
  ]
}];

export const paper = {
  slug: "layered-security-overhead",
  year: "2027",
  title: "Quantifying Layered Security Overhead in Explainable Machine Learning Fraud Detection Systems",
  authors: "Moulay Ali El Idrissi, Richard I. Otuka and Augustine O. Nwajana",
  venue: "Book chapter in Secure Software Engineering in AI and Cloud Native Architectures (IGI Global).",
  book: "Secure Software Engineering in AI and Cloud Native Architectures",
  chapter: "13",
  pages: "415 to 462",
  publisher: "IGI Global Scientific Publishing",
  url: "https://doi.org/10.4018/979-8-2600-2070-8.ch013",
  desc: "We measured what each security layer adds to the latency of a FastAPI trading service, switching the layers on one at a time across eleven configurations. Apart from the fraud scoring, no layer added more than half a millisecond to a request, though TLS 1.3 cost about 1.1 ms whenever a new connection was opened, and the scoring depended on the model, about 5 ms per order for an Isolation Forest against about 0.5 ms for gradient-boosted trees.",
};
