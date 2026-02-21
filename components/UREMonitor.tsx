
import React, { useState, useEffect, useRef } from 'react';
import { URE_OPCODES, OPCODE_DESCRIPTIONS } from '../constants';

interface Props {
  ticker: number;
}

// Sub-component: 3D Quaternion Wireframe Projection
const QuaternionScope: React.FC<{ q: { w: number, x: number, y: number, z: number } }> = ({ q }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Resize
        const parent = canvas.parentElement;
        if (parent) {
            canvas.width = parent.clientWidth;
            canvas.height = parent.clientHeight;
        }

        const cx = canvas.width / 2;
        const cy = canvas.height / 2;
        const size = Math.min(cx, cy) * 0.7;

        let frameId = 0;
        let angle = 0;

        const project = (x: number, y: number, z: number) => {
            // Simple rotation matrix around Y and X
            const cosA = Math.cos(angle);
            const sinA = Math.sin(angle);
            
            // Rotate Y
            let x1 = x * cosA - z * sinA;
            let z1 = z * cosA + x * sinA;
            
            // Rotate X
            let y1 = y * cosA - z1 * sinA;
            let z2 = z1 * cosA + y * sinA;

            // Perspective
            const scale = 2 / (2 + z2 * 0.5);
            return {
                x: cx + x1 * size * scale,
                y: cy + y1 * size * scale,
                s: scale
            };
        };

        const draw = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            angle += 0.015;

            // Draw Grid Floor (Ark Precision)
            ctx.strokeStyle = 'rgba(51, 65, 85, 0.2)';
            ctx.lineWidth = 0.5;
            for (let i = -2; i <= 2; i += 0.5) {
                const p1 = project(i, 1, -2);
                const p2 = project(i, 1, 2);
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.stroke();

                const p3 = project(-2, 1, i);
                const p4 = project(2, 1, i);
                ctx.beginPath();
                ctx.moveTo(p3.x, p3.y);
                ctx.lineTo(p4.x, p4.y);
                ctx.stroke();
            }

            // Draw Sphere Rings (Wireframe)
            ctx.strokeStyle = `rgba(99, 102, 241, 0.4)`; // Indigo glow
            ctx.lineWidth = 1;

            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.setLineDash(i === 0 ? [] : [2, 2]);
                for (let a = 0; a <= Math.PI * 2; a += 0.1) {
                    const r = 1;
                    let x = 0, y = 0, z = 0;
                    if (i === 0) { x = Math.cos(a); y = Math.sin(a); } // XY Ring
                    if (i === 1) { x = Math.cos(a); z = Math.sin(a); } // XZ Ring
                    if (i === 2) { y = Math.cos(a); z = Math.sin(a); } // YZ Ring
                    
                    const p = project(x, y, z);
                    if (a === 0) ctx.moveTo(p.x, p.y);
                    else ctx.lineTo(p.x, p.y);
                }
                ctx.stroke();
            }
            ctx.setLineDash([]);

            // Draw Quaternion Vector
            const mag = Math.sqrt(q.x*q.x + q.y*q.y + q.z*q.z) + 0.001;
            const vx = (q.x / mag) * q.w;
            const vy = (q.y / mag) * q.w;
            const vz = (q.z / mag) * q.w;

            const origin = project(0,0,0);
            const vecTip = project(vx * 1.2, vy * 1.2, vz * 1.2);

            // Vector Shadow
            const shadowTip = project(vx * 1.2, 1, vz * 1.2);
            ctx.beginPath();
            ctx.moveTo(origin.x, project(0,1,0).y);
            ctx.lineTo(shadowTip.x, shadowTip.y);
            ctx.strokeStyle = 'rgba(0,0,0,0.3)';
            ctx.stroke();

            // Main Vector
            ctx.beginPath();
            ctx.moveTo(origin.x, origin.y);
            ctx.lineTo(vecTip.x, vecTip.y);
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Tip Glow
            ctx.beginPath();
            ctx.arc(vecTip.x, vecTip.y, 4 * vecTip.s, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#22d3ee';
            ctx.fill();
            ctx.shadowBlur = 0;

            frameId = requestAnimationFrame(draw);
        };

        frameId = requestAnimationFrame(draw);
        return () => cancelAnimationFrame(frameId);
    }, [q]);

    return (
        <div className="w-full h-full relative group cursor-crosshair">
            <canvas ref={canvasRef} className="w-full h-full" />
            
            {/* Hover Tooltip */}
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                <div className="text-[10px] text-indigo-300 font-bold mb-1">STATE VECTOR (q)</div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[9px] mono text-slate-400">
                    <div>W: <span className="text-white">{q.w.toFixed(2)}</span></div>
                    <div>X: <span className="text-cyan-400">{q.x.toFixed(2)}</span></div>
                    <div>Y: <span className="text-cyan-400">{q.y.toFixed(2)}</span></div>
                    <div>Z: <span className="text-cyan-400">{q.z.toFixed(2)}</span></div>
                </div>
            </div>
        </div>
    );
};

// Sub-component: Wavelet Oscilloscope with precise tooltip
const WaveletScope: React.FC<{ label: string, value: number, color: string }> = ({ label, value, color }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const historyRef = useRef<number[]>(new Array(50).fill(0));

    useEffect(() => {
        // Shift buffer
        historyRef.current.push(value);
        if (historyRef.current.length > 50) historyRef.current.shift();
    }, [value]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Resize
        const parent = canvas.parentElement;
        if (parent) {
            canvas.width = parent.clientWidth;
            canvas.height = parent.clientHeight;
        }

        const w = canvas.width;
        const h = canvas.height;

        const draw = () => {
            ctx.clearRect(0, 0, w, h);
            
            ctx.beginPath();
            const buffer = historyRef.current;
            const step = w / (buffer.length - 1);
            
            for (let i = 0; i < buffer.length; i++) {
                // Map value: 1.0 is center. 
                const y = h/2 - (buffer[i] - 1.0) * (h * 0.4); 
                const x = i * step;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Fill area
            ctx.lineTo(w, h);
            ctx.lineTo(0, h);
            ctx.globalAlpha = 0.1;
            ctx.fillStyle = color;
            ctx.fill();
            ctx.globalAlpha = 1.0;
        };

        requestAnimationFrame(draw);

    }, [value, color]);

    return (
        <div className="flex flex-col h-12 bg-slate-900/50 rounded border border-slate-800 overflow-hidden relative group">
            <div className="absolute top-0.5 left-1 text-[8px] mono text-slate-500 uppercase z-10">{label}</div>
            
            {/* Standard Value Display */}
            <div className="absolute top-0.5 right-1 text-[8px] mono font-bold z-10 transition-opacity group-hover:opacity-0" style={{color}}>
                {value.toFixed(4)}
            </div>
            
            {/* Enhanced Hover Tooltip - High Precision */}
            <div className="absolute inset-0 z-20 bg-slate-950/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none">
                <span className="text-[10px] mono font-bold" style={{color}}>
                    VAL: {value.toFixed(8)}
                </span>
            </div>
            
            <canvas ref={canvasRef} className="w-full h-full" />
        </div>
    );
};

const UREMonitor: React.FC<Props> = ({ ticker }) => {
  const [logs, setLogs] = useState<{ id: number, code: string, timestamp: string }[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hoveredOp, setHoveredOp] = useState<{ code: string, top: number } | null>(null);
  const [vmState, setVmState] = useState({
      r0: "0000", r1: "0000", r2: "0000", r3: "0000",
      pc: "0000",
      q: { w: 1, x: 0, y: 0, z: 0 },
      phi: 1.618,
      psi: 0.618
  });

  useEffect(() => {
    const interval = setInterval(() => {
      const op = URE_OPCODES[Math.floor(Math.random() * URE_OPCODES.length)];
      const id = Math.floor(Math.random() * 0xFFFF);
      const now = new Date();
      const timestamp = now.toLocaleTimeString('en-US', { 
        hour12: false, 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit' 
      }) + '.' + now.getMilliseconds().toString().padStart(3, '0');
      
      setLogs(prev => [...prev.slice(-49), { id, code: op, timestamp }]);

      // Update VM State simulation
      const time = Date.now() * 0.001;
      setVmState(prev => ({
          r0: Math.floor(Math.random() * 0xFFFF).toString(16).toUpperCase().padStart(4, '0'),
          r1: Math.floor(Math.random() * 0xFFFF).toString(16).toUpperCase().padStart(4, '0'),
          r2: prev.r1,
          r3: prev.r2,
          pc: id.toString(16).toUpperCase().padStart(4, '0'),
          q: {
              w: Math.sin(time) + 1.2, // Pulsing scalar
              x: Math.cos(time),
              y: Math.sin(time * 0.5),
              z: Math.cos(time * 0.3)
          },
          phi: 1.618 + Math.sin(time * 2) * 0.1 + (Math.random() * 0.05), // Father Wavelet
          psi: 0.618 + Math.cos(time * 1.5) * 0.1 + (Math.random() * 0.05) // Mother Wavelet
      }));

    }, 400);
    
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
      {/* VM State Visualization */}
      <div className="mb-2 p-2 bg-slate-900/50 rounded border border-indigo-500/20 grid grid-cols-2 gap-2 flex-shrink-0">
          
          {/* Registers */}
          <div className="flex flex-col justify-between">
              <div className="text-[8px] mono text-slate-500 uppercase mb-1">Registers (Base-9i)</div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9px] mono">
                  <div className="flex justify-between"><span className="text-indigo-400">R0:</span> <span>{vmState.r0}</span></div>
                  <div className="flex justify-between"><span className="text-indigo-400">R1:</span> <span>{vmState.r1}</span></div>
                  <div className="flex justify-between"><span className="text-indigo-400">R2:</span> <span>{vmState.r2}</span></div>
                  <div className="flex justify-between"><span className="text-indigo-400">R3:</span> <span>{vmState.r3}</span></div>
              </div>
              <div className="mt-2 text-[8px] mono text-slate-500 uppercase">State Vector (Hyper-Sphere)</div>
              <div className="h-20 w-full bg-slate-950 rounded border border-slate-800 relative overflow-hidden">
                  <QuaternionScope q={vmState.q} />
              </div>
          </div>

          {/* Wavelets */}
          <div className="flex flex-col gap-2">
             <div className="text-[8px] mono text-slate-500 uppercase">Scalar Wavelets</div>
             <WaveletScope label="FATHER (φ)" value={vmState.phi} color="#fbbf24" />
             <WaveletScope label="MOTHER (ψ)" value={vmState.psi} color="#e879f9" />
          </div>

          <div className="col-span-2 pt-1 border-t border-slate-800 flex justify-between items-center">
              <span className="text-[9px] mono text-slate-500">PC: <span className="text-white">0x{vmState.pc}</span></span>
              <span className="text-[9px] mono text-emerald-400 animate-pulse">REVERSIBLE LOGIC ACTIVE</span>
          </div>
      </div>

      <div className="grid grid-cols-3 text-[10px] mono text-slate-500 border-b border-slate-800 pb-1 uppercase px-2 flex-shrink-0">
        <span>TIME</span>
        <span>ADDR</span>
        <span>OP (72 SET)</span>
      </div>
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-px mono text-[10px] pr-2 custom-scrollbar min-h-0"
        onMouseLeave={() => setHoveredOp(null)}
      >
        {logs.map((log, idx) => (
          <div 
            key={idx} 
            className="grid grid-cols-3 px-2 py-0.5 rounded transition-all opcode-row border-l-2 border-transparent relative group cursor-help hover:bg-white/5"
            onMouseEnter={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const containerRect = scrollRef.current?.getBoundingClientRect();
                if (containerRect) {
                    setHoveredOp({ 
                        code: log.code, 
                        top: rect.top - containerRect.top + 20 
                    });
                }
            }}
          >
            <span className="text-slate-500 truncate">{log.timestamp}</span>
            <span className="text-indigo-400 font-medium">0x{log.id.toString(16).padStart(4, '0').toUpperCase()}</span>
            <span className="text-slate-200 font-bold truncate">{log.code}</span>
          </div>
        ))}
      </div>
      
      {/* Tooltip */}
      {hoveredOp && (
          <div 
            className="absolute right-4 w-56 p-3 bg-slate-900/95 border border-indigo-500/40 rounded shadow-xl z-50 pointer-events-none glass backdrop-blur-md"
            style={{ top: Math.min(hoveredOp.top, 200) }} 
          >
              <div className="flex items-center gap-2 mb-1 border-b border-indigo-500/20 pb-1">
                  <span className="text-indigo-400 font-bold mono">{hoveredOp.code}</span>
                  <span className="text-[9px] text-slate-500 uppercase">INSTRUCTION</span>
              </div>
              <p className="text-[10px] text-slate-300 leading-relaxed">
                  {OPCODE_DESCRIPTIONS[hoveredOp.code] || "Unknown Operation"}
              </p>
          </div>
      )}

      <div className="pt-2 mt-auto border-t border-slate-800 flex justify-between items-center text-[10px] mono text-slate-500 flex-shrink-0 bg-slate-900/30 px-2 py-1">
        <span className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          VM ONLINE
        </span>
        <span className="text-indigo-400">URE-CORE v9.8 (GNOSTIC)</span>
      </div>
    </div>
  );
};

export default UREMonitor;
