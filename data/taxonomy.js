// Taxonomy used by the framework explorer and the findings matrix.
// Edit labels and descriptions freely. Each node's `match(p)` decides which works it lists.
//   kind "class": derived from Tables II–V (corpus works only)
//   kind "cited": works cited in that section of the survey (may include non-corpus references)
(function () {
  const has = (arr, v) => Array.isArray(arr) && arr.includes(v);
  const cited = (sec) => (p) => has(p.sections, sec);

  const families = {
    classical: { label: "Classical & model-based", short: "Classical", section: "III-A",
      desc: "Nominal behaviour from control laws, planners, primitives or heuristics." },
    rl: { label: "RL-pretrained", short: "RL-pretrained", section: "III-B",
      desc: "Base policies acquired in a preceding RL stage: single experts, mixtures or motion trackers." },
    demo: { label: "Demo-based (task-specific)", short: "Demo-based", section: "III-C",
      desc: "Nominal behaviour from demonstrations of the target task, learned or retargeted." },
    lbm: { label: "LBM (multi-task)", short: "LBM", section: "III-D",
      desc: "Large behaviour models pretrained on multi-task data, mostly VLAs." },
  };

  const subgroups = {
    il: { label: "Imitation-learned policies", desc: "A model is trained on the demonstrations (DP, ACT, flow matching, DMPs…)." },
    ref: { label: "Motion references", desc: "Human motion retargeted to the robot without learning a policy." },
  };

  const spaces = {
    cart: { label: "Cartesian", inj: 1, desc: "End-effector position, displacement or velocity corrections." },
    joint: { label: "Joint", inj: 1, desc: "Corrections to joint positions, velocities or torques." },
    pose: { label: "Orientation & SE(3) pose", inj: 1, desc: "Rotational or full-pose corrections, additive or composed on SO(3)." },
    base: { label: "Base action space", inj: 1, desc: "The residual lives in whatever action space the base policy outputs." },
    fic: { label: "Force, impedance & controller signals", inj: 2, desc: "Force or wrench references, compliance parameters, controller feedback or gains." },
    prim: { label: "Primitive / trajectory parameters", inj: 3, desc: "Corrections to the parameters that shape a primitive or trajectory." },
    latent: { label: "Latent representation", inj: 4, desc: "Perturbations to a latent or noise variable decoded by the frozen policy." },
  };

  const injections = {
    1: { label: "Action level", desc: "The residual corrects the executed action." },
    2: { label: "Controller level", desc: "The residual acts on references, gains or feedback of the low-level controller." },
    3: { label: "Parameter level", desc: "The residual corrects the parameters of a primitive or trajectory generator." },
    4: { label: "Latent level", desc: "The residual perturbs an internal representation of the base policy." },
  };

  const training = {
    sim: { label: "Sim", desc: "Residual trained and evaluated in simulation." },
    sim2real: { label: "Sim2Real", desc: "Trained in simulation and deployed on hardware." },
    simreal: { label: "Sim + Real", desc: "Trained both in simulation and on hardware." },
    real: { label: "Real", desc: "Trained directly on hardware." },
  };

  const trainingFlags = {
    distilled: "A policy distilled from residual rollouts is evaluated on hardware; the residual itself is not.",
    replayed: "Trajectories optimised in simulation are replayed open-loop on hardware; the residual is not deployed.",
  };

  const observations = {
    vision: { label: "Vision" },
    force: { label: "Force / tactile" },
    proprio: { label: "Proprioception" },
    language: { label: "Language" },
  };

  const sections = {
    "II-B": "Residual policy composition",
    "II-C": "Terminology and conceptual boundaries",
    "III-A": "Classical and model-based controllers",
    "III-B": "RL-trained base policies",
    "III-C": "Task-specific demonstration-based priors",
    "III-D": "Large behaviour models",
    "IV-A": "Action-level residuals",
    "IV-B": "Force, impedance and controller-level residuals",
    "IV-C": "Primitive and trajectory-parameter residuals",
    "IV-D": "Latent-space residuals",
    "V-A": "On-policy and off-policy learning",
    "V-B": "Exploration strategies and constraints",
    "V-C": "Reward design and learning signals",
    "V-D": "Sample efficiency",
    "VI-A": "Precision assembly and insertion",
    "VI-B": "Grasping and dexterous manipulation",
    "VI-C": "Tabletop manipulation",
    "VI-D": "Whole-body control and loco-manipulation",
    "VI-E": "Deformable, dynamic and specialized settings",
    "VII-A": "Simulation benchmarks",
    "VII-B": "Real-world deployment and sim-to-real",
    "VII-C": "Evaluation metrics and reporting",
    "VIII-A": "Updating the base policy",
    "VIII-B": "Selecting or steering without updating the base",
    "VIII-C": "Supervised and human-corrected residuals",
    "IX-A": "When is residual adaptation preferable?",
  };

  // ------------------------------------------------------------------ nodes
  const nodes = {};
  for (const [k, f] of Object.entries(families)) {
    nodes["fam-" + k] = { kind: "class", label: f.label, section: f.section, desc: f.desc, family: k,
      match: (p) => p.corpus && p.family === k };
  }
  for (const [k, s] of Object.entries(subgroups)) {
    nodes["sub-" + k] = { kind: "class", label: s.label, section: "III-C", desc: s.desc, family: "demo",
      match: (p) => p.corpus && p.family === "demo" && p.subgroup === k };
  }
  for (const [k, s] of Object.entries(spaces)) {
    nodes["sp-" + k] = { kind: "class", label: s.label, section: "IV", desc: s.desc,
      match: (p) => p.corpus && p.space === k };
  }
  for (const [n, s] of Object.entries(injections)) {
    nodes["inj-" + n] = { kind: "class", label: `Injection point ${n}: ${s.label.toLowerCase()}`, section: "IV", desc: s.desc,
      match: (p) => p.corpus && spaces[p.space] && spaces[p.space].inj === Number(n) };
  }
  for (const [k, t] of Object.entries(training)) {
    nodes["tr-" + k] = { kind: "class", label: `Trained: ${t.label}`, section: "VII-B", desc: t.desc,
      match: (p) => p.corpus && p.training === k };
  }
  for (const [k, o] of Object.entries(observations)) {
    nodes["obs-" + k] = { kind: "class", label: `Observes: ${o.label}`, section: "II", desc: "Works whose residual observes this modality.",
      match: (p) => p.corpus && has(p.obs, k) };
  }

  Object.assign(nodes, {
    "comb": { kind: "cited", label: "Combination mechanisms", section: "II-B",
      desc: "Additive, scaled, bounded, gated and multi-rate compositions of base and residual.", match: cited("II-B") },
    "z": { ...nodes["inj-4"], label: "Latent zₜ (injection point 4)" },
    "gen": { ...nodes["inj-3"], label: "Action generator (injection point 3)" },
    "ctrl": { ...nodes["inj-2"], label: "Low-level controller (injection point 2)" },
    "reward": { kind: "cited", label: "Reward design and learning signals", section: "V-C",
      desc: "Sparse success, dense tracking, demonstration-derived, VLM-specified and human rewards.", match: cited("V-C") },

    "learn-algo": { kind: "cited", label: "Algorithms", section: "V-A",
      desc: "On-policy (PPO, GRPO) versus off-policy (SAC, TD3, DDPG, RLPD) residual learning.", match: cited("V-A") },
    "learn-explore": { kind: "cited", label: "Exploration & constraints", section: "V-B",
      desc: "Zero-initialised, bounded, progressive and contact-aware residual exploration.", match: cited("V-B") },
    "learn-reward": { kind: "cited", label: "Rewards & signals", section: "V-C",
      desc: "How residuals are rewarded and supervised.", match: cited("V-C") },
    "learn-sample": { kind: "cited", label: "Sample efficiency", section: "V-D",
      desc: "Reported gains in interaction and supervision cost, and value-learning bottlenecks.", match: cited("V-D") },

    "app-assembly": { kind: "cited", label: "Assembly & insertion", section: "VI-A",
      desc: "Peg-in-hole, plug insertion, furniture and aerospace assembly.", match: cited("VI-A") },
    "app-dex": { kind: "cited", label: "Grasping & dexterous", section: "VI-B",
      desc: "Multi-fingered grasping, in-hand manipulation and human-to-robot transfer.", match: cited("VI-B") },
    "app-tabletop": { kind: "cited", label: "Tabletop manipulation", section: "VI-C",
      desc: "Pick-and-place and stacking, pushing and flipping, articulated objects, tool use and surface contact; most LBM works.", match: cited("VI-C") },
    "app-wb": { kind: "cited", label: "Whole-body & loco-manipulation", section: "VI-D",
      desc: "Quadrupeds and humanoids that manipulate while moving.", match: cited("VI-D") },
    "app-other": { kind: "cited", label: "Deformable, dynamic & specialized", section: "VI-E",
      desc: "Garments, suspended loads and other dynamic tasks, plus specialized sectors: food processing, space, healthcare, micro-robotics, music.", match: cited("VI-E") },

    "bm-robomimic": { kind: "cited", label: "RoboMimic", section: "VII-A", desc: "Works evaluated on RoboMimic tasks.",
      match: (p) => [35, 96, 118, 119, 127, 144].includes(p.id) },
    "bm-maniskill": { kind: "cited", label: "ManiSkill", section: "VII-A", desc: "Works evaluated on ManiSkill tasks.",
      match: (p) => [36, 11, 118, 127, 88].includes(p.id) },
    "bm-furniture": { kind: "cited", label: "FurnitureBench", section: "VII-A", desc: "Works evaluated on FurnitureBench.",
      match: (p) => [37, 6].includes(p.id) },
    "bm-libero": { kind: "cited", label: "LIBERO", section: "VII-A", desc: "Works evaluated on LIBERO tasks.",
      match: (p) => [140, 12, 139, 119].includes(p.id) },
    "ev-deploy": { kind: "cited", label: "Real-world deployment", section: "VII-B",
      desc: "Sim-to-real transfer and residuals learned directly on hardware.", match: cited("VII-B") },

    "alt-update": { kind: "cited", label: "Update the base", section: "VIII-A",
      desc: "RL fine-tuning and hybrid methods that change the base policy's parameters.", match: cited("VIII-A") },
    "alt-steer": { kind: "cited", label: "Steer the base", section: "VIII-B",
      desc: "Critic-guided selection, generative steering and proposal-conditioned actors.", match: cited("VIII-B") },
    "alt-supervised": { kind: "cited", label: "Supervised residuals", section: "VIII-C",
      desc: "Residuals trained by regression or human corrections instead of RL.", match: cited("VIII-C") },
  });

  window.SURVEY_TAXONOMY = { families, subgroups, spaces, injections, training, trainingFlags, observations, sections, nodes };
})();
