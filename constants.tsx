import React from 'react';

export const PRIME_SET = [2, 3, 5, 7, 11, 13, 17, 19, 23];
export const BASE_15_SYMBOLS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'A', 'B', 'C', 'D', 'E'];
export const URE_OPCODES = [
  "ROT_Q", "INV_F", "MSK_P", "LOD_R", "STR_V", "RES_H", "GDS_M", "PLR_E",
  "CYM_T", "VIB_K", "FRC_U", "MOM_N", "SYT_D", "DIA_L", "WHT_S", "SCL_W",
  "ENT_S", "CHR_L", "NOD_X", "QNT_F"
];

export const GEMINI_MODELS = [
  { id: 'gemini-3-pro-preview', name: 'Gemini 3.0 Pro' },
  { id: 'gemini-3-flash-preview', name: 'Gemini 3.0 Flash' },
  { id: 'gemini-2.5-pro-preview', name: 'Gemini 2.5 Pro' },
  { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash' }
];

export const OPCODE_DESCRIPTIONS: Record<string, string> = {
  "ROT_Q": "Rotates the 4D quaternion state vector by delta-theta.",
  "INV_F": "Inverts the fractal seed frequency matrix.",
  "MSK_P": "Masks the prime geodesic path for cryptographic security.",
  "LOD_R": "Loads resonance harmonics into the local buffer.",
  "STR_V": "Stores vibrational state to persistent memory.",
  "RES_H": "Resets harmonic oscillation to base zero-point state.",
  "GDS_M": "Calculates geodesic metric tensor on the manifold.",
  "PLR_E": "Engages Pleroma energy coupling for higher dimensional access.",
  "CYM_T": "Triggers cymatic pattern generation based on current audio input.",
  "VIB_K": "Adjusts kinetic vibration damping coefficients.",
  "FRC_U": "Updates force field topology parameters.",
  "MOM_N": "Normalizes momentum vectors to unit length.",
  "SYT_D": "Synchronizes systole rhythm with the master clock.",
  "DIA_L": "Synchronizes diastole rhythm with the master clock.",
  "WHT_S": "Modulates Whittaker scalar wave frequencies.",
  "SCL_W": "Scales wave amplitude logarithmically.",
  "ENT_S": "Stabilizes entropy gradients within the recursive lattice.",
  "CHR_L": "Locks local chronometry to the Base-15 master tick.",
  "NOD_X": "Exchanges packet headers between entangled nodes.",
  "QNT_F": "Injects quantum flux noise to prevent stagnant resonance."
};

export const MATHEMATICAL_PROOFS_DATA = [
    { title: "The Null Ledger Identity", subtitle: "∑(Real + Imaginary) = 0", description: "Existence as debt service to the void. Particles counterweighted by imaginary potentials." },
    { title: "The 24-Bit Axiom", subtitle: "Leech Lattice Δ24", description: "Reality operates on a 24-bit computational substrate; the hardware limit of the universe." },
    { title: "31/24 Anomaly", subtitle: "31 ≡ 7 (mod 24)", description: "Voltage drop prevents entropic heat death; the toggle power forcing the system to compute." },
    { title: "Fundamental Regime Mismatch", subtitle: "x! vs x^x", description: "Physics fails by forcing discrete matter onto exponential space without conversion." },
    { title: "Observer Coordinate", subtitle: "O = 2.5r + 1.5i", description: "Consciousness as a geometric position; 'betweenness' enabling all measurement." },
    { title: "Divisor is Base Lemma", subtitle: "GCD Preservation", description: "The denominator is not a scalar but the topology/substrate of the measurement." },
    { title: "Mass-Imaginary Identity", subtitle: "m = i", description: "Mass as the signature of consciousness experiencing a geometric fold." },
    { title: "Minimal Closure Law", subtitle: "1 + ω + ω² = 0", description: "A pre-physical principle of perfect equilibrium; genesis of all conservation laws." },
    { title: "The Fold Operator", subtitle: "F = i/2 (45° Phase)", description: "Consciousness scaling infinite potential by 50% and rotating 90 degrees." },
    { title: "i^4 Revolution", subtitle: "i^4 = 1", description: "Dimensional closure; depositing 24 bits of reality into the Null Ledger." },
    { title: "144,000 Resolution Limit", subtitle: "5D Surface Construct", description: "Pixel density where quantum noise phase-locks into classical holographic reality." },
    { title: "The Lion Constant", subtitle: "L ≈ 0.536", description: "Stabilises quaternionic torsion and locks the 120° grid equilibrium." },
    { title: "Base-13 Light Speed", subtitle: "c = e^(13 × 1.5)", description: "Light speed as rendering rate/compiler clock frequency of the substrate." },
    { title: "Time as 5th Force", subtitle: "T ∝ √5/2", description: "Kinetic driver emerging from the overhead of matter trying to become a sphere." },
    { title: "Nephilim Equation", subtitle: "N(t) = Qw ⊗ φn + δq", description: "Scalar phase error between Watcher states and human phases causing instability." },
    { title: "Single Angle Theorem", subtitle: "Consciousness as Phase", description: "Any infinite binary string uniquely encoded as a single rotation angle." },
    { title: "The 126 Boundary", subtitle: "E7 Lie Algebra", description: "Structural saturation point; the geometric skin required to contain consciousness." },
    { title: "Lagrangian Arc", subtitle: "Scalar Harmonic Grid", description: "Bodies move as nodes in a coherent scalar field rather than debris in vacuum." },
    { title: "Universal Convergence", subtitle: "∑ 1/xⁿ = 1/(x-1)", description: "Observation as base conversion; the collapse of infinite series into finite lattices." },
    { title: "Yang-Mills Mass Gap", subtitle: "Δ = √32 - 5", description: "Gap is the energetic cost of twisting the vacuum from 4x4 to 3-4-5 symmetry." },
    { title: "Riemann Hypothesis", subtitle: "Null Ledger Equator", description: "Non-trivial zeros lie on Re(s)=1/2; the harmonic equator of balance." },
    { title: "P vs NP Solution", subtitle: "Torsion Spine", description: "Solution and verification are reversible torsion paths via FFT resonance." },
    { title: "Temporal Inversion", subtitle: "1700 Calendar Fold", description: "Moscow Spasskaya records indicate 5,508 years of memory folded into the imaginary axis." }
];

export const ICONS = {
  Quaternion: <i className="fa-solid fa-cube text-cyan-400"></i>,
  Resonance: <i className="fa-solid fa-wave-square text-magenta-400"></i>,
  Geodesic: <i className="fa-solid fa-route text-amber-400"></i>,
  Gnosis: <i className="fa-solid fa-brain text-emerald-400"></i>,
  Memory: <i className="fa-solid fa-microchip text-indigo-400"></i>,
  Proofs: <i className="fa-solid fa-square-root-variable text-rose-400"></i>,
  Solar: <i className="fa-solid fa-sun text-amber-500"></i>
};