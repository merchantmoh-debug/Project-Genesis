
import React, { useEffect, useRef, useState } from 'react';
import { ResonanceMode } from '../types';
import { computeFoldOperator, hasWebGPU, Quaternion } from '../utils/gpuMath';

interface Props {
  ticker: number;
  mode: ResonanceMode;
  onModeChange: (mode: ResonanceMode) => void;
}

type Intensity = 'LOW' | 'MEDIUM' | 'HIGH';
type Pattern = 'SINE' | 'NOISE' | 'CHORD';

const LatticeVisualizer: React.FC<Props> = ({ ticker, mode, onModeChange }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<any[]>([]);
  const gpuParticlesRef = useRef<Quaternion[]>([]);
  const [useGPU, setUseGPU] = useState(false);
  
  const [synthesisActive, setSynthesisActive] = useState(false);
  const [synthesisIntensity, setSynthesisIntensity] = useState(0);
  const [showConfig, setShowConfig] = useState(false);
  const [config, setConfig] = useState<{ intensity: Intensity, pattern: Pattern }>({
      intensity: 'MEDIUM',
      pattern: 'NOISE'
  });

  const triggerSynthesis = () => {
    let boost = 0;
    switch(config.intensity) {
        case 'LOW': boost = 1.0; break;
        case 'MEDIUM': boost = 2.0; break;
        case 'HIGH': boost = 4.0; break;
    }
    setSynthesisIntensity(boost);
    setSynthesisActive(true);
    setShowConfig(false);
  };
  
  useEffect(() => {
    const initParticles = () => {
        particlesRef.current = [];
        for (let i = 0; i < 300; i++) {
            particlesRef.current.push({
                x: Math.random() * 500,
                y: Math.random() * 500,
                vx: (Math.random() - 0.5) * 2,
                vy: (Math.random() - 0.5) * 2,
                life: Math.random(),
                color: Math.random() > 0.5 ? '#22d3ee' : '#e879f9',
                baseAngle: Math.random() * Math.PI * 2
            });
        }
    };
    initParticles();

    gpuParticlesRef.current = Array.from({ length: 256 }).map(() => ({
        w: Math.random(),
        x: (Math.random() - 0.5) * 2,
        y: (Math.random() - 0.5) * 2,
        z: (Math.random() - 0.5) * 2
    }));

    if (hasWebGPU()) setUseGPU(true);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let frameId = 0;
    let isMounted = true;

    const render = async () => {
        if (!isMounted || !canvas) return;
        
        const parent = canvas.parentElement;
        if (parent) {
            canvas.width = parent.clientWidth;
            canvas.height = parent.clientHeight;
        }
        
        const width = canvas.width;
        const height = canvas.height;
        const cx = width / 2;
        const cy = height / 2;
        const t = Date.now() * 0.001;

        if (synthesisIntensity > 0) {
            setSynthesisIntensity(prev => Math.max(0, prev - 0.02));
        } else if (synthesisActive) {
            setSynthesisActive(false);
        }

        let visualBoost = synthesisIntensity;
        if (synthesisActive) {
            if (config.pattern === 'SINE') visualBoost *= (Math.sin(t * 10) + 1.5);
            if (config.pattern === 'CHORD') visualBoost *= ((Math.sin(t * 5) + Math.sin(t * 8) + Math.sin(t * 12)) / 3 + 1.5);
            if (config.pattern === 'NOISE') visualBoost *= (Math.random() * 0.5 + 1);
        }

        ctx.fillStyle = `rgba(2, 6, 23, ${0.15 - (visualBoost * 0.05)})`;
        ctx.fillRect(0, 0, width, height);

        if (mode === ResonanceMode.TWIN_VORTEX) {
            const a1 = { x: cx - width * 0.2, y: cy };
            const a2 = { x: cx + width * 0.2, y: cy };
            particlesRef.current.forEach(p => {
                const d1x = a1.x - p.x; const d1y = a1.y - p.y;
                const d2x = a2.x - p.x; const d2y = a2.y - p.y;
                const d1 = Math.sqrt(d1x*d1x + d1y*d1y) + 1;
                const d2 = Math.sqrt(d2x*d2x + d2y*d2y) + 1;
                const chaos = synthesisActive ? (Math.random() - 0.5) * visualBoost * 4.0 : 0;
                p.vx += (d1y / d1) * 0.8 - (d2y / d2) * 0.8 + chaos;
                p.vy += -(d1x / d1) * 0.8 + (d2x / d2) * 0.8 + chaos;
                p.vx *= 0.95; p.vy *= 0.95;
                p.x += p.vx; p.y += p.vy;
                if (p.x < 0) p.x = width; if (p.x > width) p.x = 0;
                if (p.y < 0) p.y = height; if (p.y > height) p.y = 0;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 1.2 + visualBoost, 0, Math.PI * 2);
                ctx.fillStyle = visualBoost > 0.5 ? '#fff' : p.color;
                ctx.fill();
            });
        } 
        else if (mode === ResonanceMode.SCHLIEREN) {
            const gridSize = 12;
            for (let x = 0; x < width; x += gridSize) {
                for (let y = 0; y < height; y += gridSize) {
                    const dx = Math.sin(x * 0.05 + t) * 6 + (Math.random() * visualBoost * 15);
                    const dy = Math.cos(y * 0.05 - t) * 6 + (Math.random() * visualBoost * 15);
                    const px = x + dx; const py = y + dy;
                    const intensity = Math.abs(Math.sin(px * 0.02) * Math.cos(py * 0.02));
                    ctx.fillStyle = visualBoost > 0.8 ? `rgba(255, 255, 255, ${intensity})` : `rgba(236, 72, 153, ${intensity * 0.8})`;
                    ctx.fillRect(px, py, 2 + visualBoost, 2 + visualBoost);
                }
            }
        }
        else if (mode === ResonanceMode.RECURSIVE) {
            ctx.translate(cx, cy);
            ctx.strokeStyle = visualBoost > 0 ? '#fff' : '#e879f9';
            ctx.lineWidth = 1.0 + visualBoost;
            ctx.beginPath();
            for (let i = 0; i < 360; i+=2) {
                const rad = i * Math.PI / 180;
                const r = (Math.min(width, height) * 0.35) + Math.sin(rad * 5 + t * 2) * 25 + (Math.random() * visualBoost * 30);
                const x = Math.cos(rad) * r; const y = Math.sin(rad) * r;
                if (i===0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.closePath(); ctx.stroke();
            
            // Execute Fold Logic (CPU fallback handled internally by computeFoldOperator if !useGPU)
            const result = await computeFoldOperator(gpuParticlesRef.current);
            if (isMounted) {
                gpuParticlesRef.current = result;
                gpuParticlesRef.current.forEach(q => {
                    const x = q.x * (width * 0.3); const y = q.y * (height * 0.3);
                    ctx.fillStyle = `rgba(255,255,255,${0.6 + visualBoost})`;
                    ctx.fillRect(x, y, 1.2, 1.2);
                });
            }
            ctx.setTransform(1, 0, 0, 1, 0, 0);
        }
        else if (mode === ResonanceMode.HOLOGRAPHIC) {
            // BASE-13 HOLOGRAPHIC ARCHITECTURE VISUALIZER
            // Visualizing the 13-Lock and FMN Protocol
            
            const lockNodes = 13;
            const radius = Math.min(width, height) * 0.35;
            
            // Draw the 13-Lock Geometry (Static-ish)
            ctx.beginPath();
            ctx.strokeStyle = `rgba(251, 191, 36, 0.2)`; // Amber
            ctx.lineWidth = 1;
            for(let i=0; i<lockNodes; i++) {
                const angle = (i / lockNodes) * Math.PI * 2;
                const x = cx + Math.cos(angle + t*0.1) * radius;
                const y = cy + Math.sin(angle + t*0.1) * radius;
                if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
                
                // Connection to center (Spoke)
                ctx.moveTo(cx, cy);
                ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();

            // Simulate FMN Protocol on Particles
            particlesRef.current.forEach(p => {
                // N: Normalize distance to the Unit Ring (radius)
                const dx = p.x - cx;
                const dy = p.y - cy;
                const currentDist = Math.sqrt(dx*dx + dy*dy);
                const distError = radius - currentDist;
                
                // Angle to center
                const angle = Math.atan2(dy, dx);
                
                // F: Fold - 45 Degree Spiral Torque
                // Move towards nearest 13-sector
                const sectorStep = (Math.PI * 2) / 13;
                const sectorIdx = Math.round(angle / sectorStep);
                const targetAngle = sectorIdx * sectorStep;
                let angleDiff = targetAngle - angle;
                if (angleDiff > Math.PI) angleDiff -= Math.PI*2;
                if (angleDiff < -Math.PI) angleDiff += Math.PI*2;

                // Forces
                // 1. Radial Normalization (N)
                const radialForce = distError * 0.05;
                // 2. Angular Lock (13-Lock)
                const angularForce = angleDiff * 0.05;
                // 3. Fold Spiral (F) - Constant rotation
                const foldForce = 0.5 * (1.0 + visualBoost); 

                // Apply
                p.vx += (Math.cos(angle) * radialForce) + (Math.cos(angle + Math.PI/2) * angularForce * currentDist * 0.01);
                p.vy += (Math.sin(angle) * radialForce) + (Math.sin(angle + Math.PI/2) * angularForce * currentDist * 0.01);
                
                // Apply Fold (Spiral)
                p.vx += -Math.sin(angle) * foldForce * 0.1;
                p.vy += Math.cos(angle) * foldForce * 0.1;

                // M: Mirror - Stochastic Polarity Flip
                // The "Mirror" operator M(q) = -q occasionally flips the particle vector
                if (Math.random() < 0.005) {
                    p.x = cx - dx; // Mirror across origin
                    p.y = cy - dy;
                }

                p.vx *= 0.92;
                p.vy *= 0.92;
                p.x += p.vx;
                p.y += p.vy;

                // Color based on sector (Base-13 Palette Simulation)
                const sectorBase = Math.abs(sectorIdx) % 13;
                const isPrimeSector = [2,3,5,7,11].includes(sectorBase);

                ctx.beginPath();
                ctx.arc(p.x, p.y, 1.5 + visualBoost, 0, Math.PI * 2);
                ctx.fillStyle = isPrimeSector ? '#fbbf24' : (visualBoost > 0.5 ? '#fff' : '#22d3ee');
                ctx.fill();
            });
            
            // Draw "The Lost 2" Gap Indicator
            // Visualizing the 7-5=2 gap
            const gapAngle = -Math.PI/2 + t;
            const gapX = cx + Math.cos(gapAngle) * (radius * 1.2);
            const gapY = cy + Math.sin(gapAngle) * (radius * 1.2);
            ctx.fillStyle = '#f43f5e';
            ctx.font = '10px JetBrains Mono';
            ctx.fillText("Δ2", gapX, gapY);
        }
        else {
             ctx.translate(cx, cy); 
             ctx.strokeStyle = visualBoost > 0 ? '#fff' : '#22d3ee'; 
             ctx.lineWidth = 2 + visualBoost;
             ctx.beginPath(); 
             const pulse = 60 + Math.sin(t * 3) * 15 + visualBoost * 30;
             ctx.arc(0, 0, pulse, 0, Math.PI * 2); 
             ctx.stroke();
             // Secondary Ring
             ctx.beginPath();
             ctx.arc(0, 0, pulse * 1.5, 0, Math.PI * 2);
             ctx.setLineDash([5, 5]);
             ctx.stroke();
             ctx.setLineDash([]);
             ctx.setTransform(1, 0, 0, 1, 0, 0);
        }

        if (isMounted) frameId = requestAnimationFrame(render);
    };

    render();
    return () => { isMounted = false; cancelAnimationFrame(frameId); };
  }, [ticker, mode, useGPU, synthesisIntensity, synthesisActive, config]);

  return (
    <div className="w-full h-full relative overflow-hidden rounded-lg bg-slate-900 border border-slate-800 group">
       <canvas ref={canvasRef} className="w-full h-full block" />
       
       {/* UI Overlays */}
       <div className="absolute top-2 left-2 flex flex-col gap-1">
          <div className="text-[9px] mono text-slate-500 uppercase">
             LATTICE::{mode} // {useGPU ? 'GPU: COMPUTE' : 'CPU: FALLBACK'}
          </div>
       </div>

       {/* Mode Selection Buttons */}
       <div className="absolute top-2 right-2 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
           {(Object.keys(ResonanceMode) as Array<keyof typeof ResonanceMode>).map(mKey => (
               <button 
                  key={mKey}
                  onClick={() => onModeChange(ResonanceMode[mKey])}
                  className={`px-2 py-1 text-[8px] mono rounded border transition-all ${
                      mode === ResonanceMode[mKey] 
                      ? 'bg-indigo-500 text-white border-indigo-400' 
                      : 'bg-slate-950/80 text-slate-400 border-slate-800 hover:text-white hover:border-slate-600'
                  }`}
               >
                   {mKey}
               </button>
           ))}
       </div>

       {showConfig ? (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 z-20">
              <div className="bg-slate-900 border border-indigo-500/30 p-4 rounded-lg w-full max-w-xs shadow-2xl">
                  <h3 className="text-xs font-bold text-indigo-400 mb-4 uppercase tracking-wider">Synthesis Injector</h3>
                  <div className="mb-4 space-y-3">
                      <div>
                          <label className="text-[8px] text-slate-500 block mb-1 uppercase">Entropy Intensity</label>
                          <div className="flex gap-2">
                              {(['LOW', 'MEDIUM', 'HIGH'] as Intensity[]).map(lvl => (
                                  <button 
                                      key={lvl} 
                                      onClick={() => setConfig(prev => ({...prev, intensity: lvl}))} 
                                      className={`flex-1 py-1 text-[9px] mono border rounded transition-all ${config.intensity === lvl ? 'bg-indigo-500 text-white border-indigo-400' : 'bg-slate-800 text-slate-400 border-slate-700'}`}
                                  >
                                      {lvl}
                                  </button>
                              ))}
                          </div>
                      </div>
                      <div>
                          <label className="text-[8px] text-slate-500 block mb-1 uppercase">Resonance Pattern</label>
                          <div className="flex gap-2">
                              {(['SINE', 'NOISE', 'CHORD'] as Pattern[]).map(pat => (
                                  <button 
                                      key={pat} 
                                      onClick={() => setConfig(prev => ({...prev, pattern: pat}))} 
                                      className={`flex-1 py-1 text-[9px] mono border rounded transition-all ${config.pattern === pat ? 'bg-indigo-500 text-white border-indigo-400' : 'bg-slate-800 text-slate-400 border-slate-700'}`}
                                  >
                                      {pat}
                                  </button>
                              ))}
                          </div>
                      </div>
                  </div>
                  <div className="flex gap-2 pt-2 border-t border-slate-800">
                      <button onClick={() => setShowConfig(false)} className="flex-1 py-2 text-[9px] text-slate-500 hover:text-white uppercase font-bold">CANCEL</button>
                      <button onClick={triggerSynthesis} className="flex-1 py-2 bg-indigo-600 text-white text-[9px] rounded uppercase font-bold shadow-lg shadow-indigo-500/20">INITIALIZE</button>
                  </div>
              </div>
          </div>
      ) : (
        <button 
            onClick={() => setShowConfig(true)} 
            className={`absolute bottom-3 right-3 px-3 py-1.5 border text-[9px] mono uppercase rounded transition-all backdrop-blur-sm flex items-center gap-2 group-hover:opacity-100 opacity-0
                ${synthesisActive ? 'bg-indigo-500 text-white border-indigo-400' : 'bg-slate-950/80 border-slate-800 text-indigo-400 hover:text-white'}
            `}
        >
            <i className={`fa-solid fa-bolt ${synthesisActive ? 'animate-pulse' : ''}`}></i>
            {synthesisActive ? 'SYNTHESIZING' : 'SYNTHESIZE DATA'}
        </button>
      )}
    </div>
  );
};

export default LatticeVisualizer;
