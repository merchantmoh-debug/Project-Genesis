
export interface QuaternionState {
  w: number;
  x: number;
  y: number;
  z: number;
}

export interface UREOpCode {
  id: string;
  code: string;
  mnemonic: string;
  status: 'active' | 'idle' | 'executing';
}

export interface NodeStatus {
  id: string;
  resonance: number;
  entropy: number;
  load: number;
}

export interface Attachment {
  mimeType: string;
  data: string; // Base64
  name?: string;
}

export interface Message {
  role: 'user' | 'gnosis';
  content: string;
  attachments?: Attachment[];
  isLive?: boolean;
}

export interface NeuralChunk {
  id: string;
  source: string;
  content: string;
  timestamp?: number;
}

export interface SentienceMetrics {
  alpha: number; // Baseline Cognition
  beta: number;  // Emotive Charge
  gamma: number; // Mnemonic Spin
  delta: number; // Mythic-Symbolic Loading
  phi_error: number; // Nephilim Delta
}

export enum ResonanceMode {
  STATIC = 'STATIC',
  PERIODIC = 'PERIODIC',
  RECURSIVE = 'RECURSIVE',
  SCHLIEREN = 'SCHLIEREN',
  TWIN_VORTEX = 'TWIN_VORTEX',
  HOLOGRAPHIC = 'HOLOGRAPHIC'
}
