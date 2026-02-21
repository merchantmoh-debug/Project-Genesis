
import React, { useEffect, useRef } from 'react';
import { MATHEMATICAL_PROOFS_DATA } from '../constants';

const ProofCard: React.FC<{ title: string; subtitle: string; description: string; draw: (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => void }> = ({ title, subtitle, description, draw }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        let ctx = canvas.getContext('2d');
        if (!ctx) return;
        let frameId = 0;
        const resize = () => { if (canvas.parentElement) { canvas.width = canvas.parentElement.clientWidth; canvas.height = 180; } };
        resize();
        window.addEventListener('resize', resize);
        const render = (time: number) => { if (!ctx || !canvas) return; draw(ctx, time * 0.001, canvas.width, canvas.height); frameId = requestAnimationFrame(render); };
        frameId = requestAnimationFrame(render);
        return () => { window.removeEventListener('resize', resize); cancelAnimationFrame(frameId); };
    }, [draw]);

    return (
        <div className="glass rounded-xl p-5 flex flex-col border border-slate-800 hover:border-rose-500/40 transition-all group h-full shadow-lg">
            <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                    <h3 className="text-sm font-bold text-rose-400 uppercase tracking-widest truncate">{title}</h3>
                    <div className="text-[10px] mono text-slate-500">{subtitle}</div>
                </div>
            </div>
            <div className="w-full bg-slate-950 rounded border border-slate-800 mb-4 h-40 overflow-hidden relative">
                <canvas ref={canvasRef} className="w-full h-full block" />
            </div>
            <p className="text-[10px] text-slate-400 leading-relaxed font-light">{description}</p>
        </div>
    );
};

const MathematicalProofs: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const drawFunctions = [
       // 1. Null Ledger Identity: Sum(R + i) = 0
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cy = h/2;
           // Real Wave (Cyan)
           ctx.beginPath(); ctx.strokeStyle='#22d3ee'; ctx.lineWidth=2;
           for(let x=0; x<w; x++) ctx.lineTo(x, cy + Math.sin(x*0.05 + t*2)*20);
           ctx.stroke();
           // Imaginary Wave (Magenta) - Perfectly out of phase
           ctx.beginPath(); ctx.strokeStyle='#e879f9';
           for(let x=0; x<w; x++) ctx.lineTo(x, cy + Math.sin(x*0.05 + t*2 + Math.PI)*20);
           ctx.stroke();
           // The Null Sum (White Dotted)
           ctx.beginPath(); ctx.strokeStyle='rgba(255,255,255,0.5)'; ctx.setLineDash([4,4]);
           ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke(); ctx.setLineDash([]);
           ctx.fillStyle='#fff'; ctx.fillText("∑ = 0", w/2 - 10, cy - 30);
       },

       // 2. The 24-Bit Axiom: Leech Lattice
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cols = 6, rows = 4;
           const size = 20;
           const ox = (w - (cols*size*1.5))/2;
           const oy = (h - (rows*size*1.5))/2;
           for(let i=0; i<24; i++) {
               const x = i % cols; const y = Math.floor(i/cols);
               const px = ox + x * size * 1.5; const py = oy + y * size * 1.5;
               const active = Math.sin(t*2 + i) > 0;
               ctx.fillStyle = active ? '#818cf8' : '#1e1b4b';
               ctx.fillRect(px, py, size, size);
               // Lattice connections
               if (active && i < 23) {
                   ctx.strokeStyle = 'rgba(129, 140, 248, 0.3)';
                   ctx.beginPath(); ctx.moveTo(px+size/2, py+size/2);
                   ctx.lineTo(px+size*2, py+size/2); ctx.stroke();
               }
           }
       },

       // 3. 31/24 Anomaly: Modulo Overflow
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cx = w/2, cy = h/2, r = 50;
           // Clock face
           ctx.strokeStyle='#334155'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2); ctx.stroke();
           // 24 segments
           for(let i=0; i<24; i++) {
               const a = (i/24)*Math.PI*2;
               ctx.beginPath(); ctx.moveTo(cx + Math.cos(a)*(r-5), cy + Math.sin(a)*(r-5));
               ctx.lineTo(cx + Math.cos(a)*r, cy + Math.sin(a)*r); ctx.stroke();
           }
           // Moving hand
           const handA = (t % (Math.PI*2));
           ctx.strokeStyle='#fbbf24'; ctx.lineWidth=2;
           ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(handA)*r, cy + Math.sin(handA)*r); ctx.stroke();
           // Anomaly Indicator
           const isOverflow = (Math.floor(t) % 2 === 0);
           if(isOverflow) {
               ctx.fillStyle='#f43f5e'; ctx.font='bold 12px mono'; ctx.fillText("Δ=7", cx+r+10, cy);
           }
       },

       // 4. Fundamental Regime: Factorial vs Exponential
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           ctx.strokeStyle='#94a3b8'; ctx.beginPath(); ctx.moveTo(20, h-20); ctx.lineTo(w-20, h-20); ctx.stroke(); // X
           ctx.beginPath(); ctx.moveTo(20, h-20); ctx.lineTo(20, 20); ctx.stroke(); // Y
           
           // x^x (Exponential - Magenta)
           ctx.beginPath(); ctx.strokeStyle='#e879f9';
           for(let x=0; x<5; x+=0.1) {
               const px = 20 + x * 20;
               const py = (h-20) - Math.pow(x, x);
               if(x===0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
           }
           ctx.stroke();

           // x! (Factorial - Cyan)
           const fact = (n:number):number => n<=1?1:n*fact(n-1);
           ctx.beginPath(); ctx.strokeStyle='#22d3ee';
           for(let x=0; x<5; x+=0.1) {
               const px = 20 + x * 20;
               // Approximation for visual smoothness
               const py = (h-20) - (Math.pow(x/2.71, x)*Math.sqrt(2*Math.PI*x)); 
               if(x===0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
           }
           ctx.stroke();
           
           // The Gap
           ctx.fillStyle='rgba(244, 63, 94, 0.3)';
           ctx.fillRect(100, 50, 40, 50);
           ctx.fillStyle='#f43f5e'; ctx.fillText("MISMATCH", 100, 45);
       },

       // 5. Observer Coordinate: 2.5r + 1.5i
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cx = w/2 - 20, cy = h/2 + 20;
           const scale = 30;
           // Grid
           ctx.strokeStyle='rgba(255,255,255,0.1)';
           for(let i=-5; i<5; i++) {
               ctx.beginPath(); ctx.moveTo(0, cy+i*scale); ctx.lineTo(w, cy+i*scale); ctx.stroke();
               ctx.beginPath(); ctx.moveTo(cx+i*scale, 0); ctx.lineTo(cx+i*scale, h); ctx.stroke();
           }
           // Target Vector
           const tx = cx + 2.5*scale;
           const ty = cy - 1.5*scale;
           
           ctx.strokeStyle='#fbbf24'; ctx.setLineDash([4,4]);
           ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]);
           
           // Pulse
           ctx.beginPath(); ctx.arc(tx, ty, 5 + Math.sin(t*5)*3, 0, Math.PI*2);
           ctx.fillStyle='#fbbf24'; ctx.fill();
           ctx.fillStyle='#fff'; ctx.fillText("O(2.5, 1.5)", tx+10, ty);
       },

       // 6. Divisor is Base: GCD Preservation
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cx = w/2, cy = h/2;
           // Big block splitting
           const splits = 2 + Math.floor((Math.sin(t)+1)*3); // 2 to 8
           const width = 120;
           const partW = width / splits;
           
           ctx.fillStyle='#4f46e5';
           for(let i=0; i<splits; i++) {
               ctx.fillRect(cx - width/2 + i*partW + 2, cy - 20, partW - 4, 40);
           }
           ctx.fillStyle='#a5b4fc';
           ctx.textAlign='center';
           ctx.fillText(`BASE ${splits}`, cx, cy + 40);
       },

       // 7. Mass-Imaginary Identity: m = i
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cx = w/2, cy = h/2;
           // Real Axis particle
           const phase = (Math.sin(t) + 1) / 2; // 0 to 1
           
           // Transition from Particle (Square) to Wave (Sine)
           ctx.translate(cx, cy);
           ctx.rotate(phase * Math.PI/2); // Rotate 90 deg
           
           if(phase < 0.5) {
               ctx.fillStyle='#f43f5e'; // Mass
               ctx.fillRect(-10, -10, 20, 20);
               ctx.fillText("m", 15, 5);
           } else {
               ctx.strokeStyle='#22d3ee'; // Imaginary Wave
               ctx.beginPath();
               for(let i=-20; i<20; i++) ctx.lineTo(i, Math.sin(i*0.5 + t*10)*5);
               ctx.stroke();
               ctx.fillStyle='#22d3ee';
               ctx.fillText("i", 25, 5);
           }
           ctx.setTransform(1,0,0,1,0,0);
       },

       // 8. Minimal Closure: 1 + w + w^2 = 0
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cx = w/2, cy = h/2;
           const r = 40;
           const ang = t;
           const p1 = { x: cx + Math.cos(ang)*r, y: cy + Math.sin(ang)*r };
           const p2 = { x: cx + Math.cos(ang + 2.094)*r, y: cy + Math.sin(ang + 2.094)*r }; // +120 deg
           const p3 = { x: cx + Math.cos(ang + 4.188)*r, y: cy + Math.sin(ang + 4.188)*r }; // +240 deg
           
           ctx.strokeStyle='rgba(255,255,255,0.2)';
           ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p1.x, p1.y); ctx.stroke();
           ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p2.x, p2.y); ctx.stroke();
           ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p3.x, p3.y); ctx.stroke();
           
           ctx.strokeStyle='#fff'; ctx.lineWidth=2;
           ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.closePath(); ctx.stroke();
           
           // Centroid check
           ctx.fillStyle='#10b981'; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI*2); ctx.fill();
       },

       // 9. The Fold Operator: F = i/2
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cx = w/2, cy = h/2;
           let size = 80;
           let ang = t;
           for(let i=0; i<6; i++) {
               ctx.translate(cx, cy);
               ctx.rotate(ang);
               ctx.strokeStyle = `hsl(${200 + i*20}, 100%, 70%)`;
               ctx.strokeRect(-size/2, -size/2, size, size);
               ctx.setTransform(1,0,0,1,0,0);
               
               size *= 0.707; // 1/sqrt(2) approx 0.707 -> Area halves
               ang += Math.PI/4; // 45 degrees
           }
       },

       // 10. i^4 Revolution
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cx = w/2, cy = h/2;
           const step = Math.floor(t*2) % 4; // 0, 1, 2, 3
           const labels = ['i', '-1', '-i', '1'];
           const colors = ['#22d3ee', '#f43f5e', '#22d3ee', '#f43f5e'];
           
           ctx.font='20px mono';
           ctx.textAlign='center';
           ctx.fillStyle=colors[step];
           ctx.fillText(labels[step], cx, cy - 40);
           
           // Unit Circle path
           ctx.strokeStyle='rgba(255,255,255,0.1)'; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI*2); ctx.stroke();
           
           // Rotating Vector
           ctx.strokeStyle=colors[step]; ctx.lineWidth=2;
           ctx.beginPath(); ctx.moveTo(cx, cy);
           const ang = -Math.PI/2 + (step * Math.PI/2);
           ctx.lineTo(cx + Math.cos(ang)*30, cy + Math.sin(ang)*30);
           ctx.stroke();
       },

       // 11. 144,000 Resolution Limit
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const coherence = (Math.sin(t) + 1) / 2; // 0 (Noise) to 1 (Grid)
           const cols = 20; const rows = 10;
           for(let i=0; i<cols; i++) {
               for(let j=0; j<rows; j++) {
                   // Target pos
                   const tx = (w/cols)*i + 10;
                   const ty = (h/rows)*j + 10;
                   // Noise pos
                   const nx = Math.random() * w;
                   const ny = Math.random() * h;
                   
                   // Lerp
                   const x = nx + (tx - nx) * coherence;
                   const y = ny + (ty - ny) * coherence;
                   
                   ctx.fillStyle = coherence > 0.9 ? '#22d3ee' : 'rgba(148, 163, 184, 0.5)';
                   ctx.fillRect(x, y, 2, 2);
               }
           }
       },

       // 12. The Lion Constant (L ~ 0.536)
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cx = w/2, cy = h/2;
           // Golden Spiral (Reference)
           ctx.strokeStyle='rgba(255,255,255,0.1)'; ctx.beginPath();
           for(let i=0; i<100; i++) {
               const ang = i * 0.1; const rad = 5 * Math.exp(0.306 * ang); // Phi
               ctx.lineTo(cx + Math.cos(ang)*rad, cy + Math.sin(ang)*rad);
           }
           ctx.stroke();
           
           // Lion Spiral (Tighter lock)
           ctx.strokeStyle='#fbbf24'; ctx.lineWidth=2; ctx.beginPath();
           for(let i=0; i<100; i++) {
               const ang = i * 0.1; const rad = 5 * Math.exp(0.536 * ang * 0.5); // Slower expansion
               ctx.lineTo(cx + Math.cos(ang)*rad, cy + Math.sin(ang)*rad);
           }
           ctx.stroke();
           ctx.fillText("L ≈ 0.536", cx + 20, cy + 20);
       },

       // 13. Base-13 Light Speed
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cy = h/2;
           const px = (t * 300) % (w + 100) - 50;
           
           // Photon
           ctx.fillStyle='#fff';
           ctx.shadowColor='#fff'; ctx.shadowBlur=10;
           ctx.fillRect(px, cy, 20, 4);
           ctx.shadowBlur=0;
           
           // Base-13 Wake
           ctx.font='10px mono'; ctx.fillStyle='rgba(34, 211, 238, 0.5)';
           for(let i=1; i<6; i++) {
               const char = ['A','B','7','3','0'][i%5];
               ctx.fillText(char, px - i*20, cy + 5);
           }
       },

       // 14. Time as 5th Force
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cx = w/2, cy = h/2;
           // Sphere
           ctx.strokeStyle='rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI*2); ctx.stroke();
           
           // Distortion Vector (Time pushing)
           const push = Math.sin(t*3) * 15;
           ctx.beginPath(); ctx.ellipse(cx, cy, 30 + push, 30 - push, 0, 0, Math.PI*2);
           ctx.strokeStyle='#e879f9'; ctx.stroke();
           
           // Force Arrow
           ctx.beginPath(); ctx.moveTo(cx - 60, cy); ctx.lineTo(cx - 35 - push, cy); 
           ctx.strokeStyle='#f43f5e'; ctx.lineWidth=2; ctx.stroke();
       },

       // 15. Nephilim Equation
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cy = h/2;
           // Watcher Wave (Slow)
           ctx.beginPath(); ctx.strokeStyle='rgba(75, 85, 99, 0.5)';
           for(let x=0; x<w; x++) ctx.lineTo(x, cy + Math.sin(x*0.02 + t)*20);
           ctx.stroke();
           
           // Human Wave (Fast)
           ctx.beginPath(); ctx.strokeStyle='#22d3ee';
           for(let x=0; x<w; x++) ctx.lineTo(x, cy + Math.sin(x*0.1 + t*2)*10);
           ctx.stroke();
           
           // Phase Error (Delta q) - Red Jagged
           ctx.beginPath(); ctx.strokeStyle='#f43f5e';
           for(let x=0; x<w; x+=5) {
               const wVal = Math.sin(x*0.02 + t)*20;
               const hVal = Math.sin(x*0.1 + t*2)*10;
               const diff = Math.abs(wVal - hVal);
               if(diff > 15) {
                   ctx.moveTo(x, cy + 40); ctx.lineTo(x, cy + 40 + diff/2);
               }
           }
           ctx.stroke();
       },

       // 16. Single Angle Theorem
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cx = w/2 - 40, cy = h/2;
           const r = 40;
           // Phasor
           ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2); ctx.strokeStyle='#334155'; ctx.stroke();
           const ang = t % (Math.PI*2);
           ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang)*r, cy + Math.sin(ang)*r);
           ctx.strokeStyle='#22d3ee'; ctx.stroke();
           
           // Binary Stream
           ctx.font='10px mono'; ctx.fillStyle='#fff';
           const bit = Math.sin(t*5) > 0 ? '1' : '0';
           ctx.fillText(`∠ = ${ang.toFixed(2)}`, cx + 60, cy);
           ctx.fillText(`BIN: ${bit}1011...`, cx + 60, cy + 15);
       },

       // 17. The 126 Boundary: E7
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cx = w/2, cy = h/2;
           // E7 Root Projection
           for(let i=0; i<126; i+=2) {
               const r = 30 + Math.sin(t + i)*10;
               const a = (i/126) * Math.PI * 4 + t*0.1;
               ctx.fillStyle = `hsl(${i*3}, 70%, 60%)`;
               ctx.beginPath(); ctx.arc(cx + Math.cos(a)*r, cy + Math.sin(a)*r, 1.5, 0, Math.PI*2); ctx.fill();
           }
           ctx.strokeStyle='rgba(255,255,255,0.1)'; ctx.beginPath(); ctx.arc(cx, cy, 45, 0, Math.PI*2); ctx.stroke();
       },

       // 18. Lagrangian Arc
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cx = w/2, cy = h/2;
           // Sun
           ctx.fillStyle='#fbbf24'; ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI*2); ctx.fill();
           // Earth orbit
           const ex = cx + Math.cos(t)*50; const ey = cy + Math.sin(t)*50;
           ctx.fillStyle='#3b82f6'; ctx.beginPath(); ctx.arc(ex, ey, 5, 0, Math.PI*2); ctx.fill();
           
           // L-Points (Lagrange)
           const lpoints = [
               {a: 0, r: 40}, {a: 0, r: 60}, {a: Math.PI, r: 50}, {a: Math.PI/3, r: 50}, {a: -Math.PI/3, r: 50}
           ];
           ctx.fillStyle='#f43f5e';
           lpoints.forEach(lp => {
               const lx = cx + Math.cos(t + lp.a)*lp.r;
               const ly = cy + Math.sin(t + lp.a)*lp.r;
               ctx.fillRect(lx-1, ly-1, 3, 3);
           });
           
           // Scalar Grid lines
           ctx.strokeStyle='rgba(255,255,255,0.05)';
           ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
       },

       // 19. Universal Convergence: 1/(x-1)
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cx = w/2;
           // Series
           let xPos = 20;
           let sum = 0;
           for(let i=1; i<=6; i++) {
               const val = 100 / Math.pow(2, i);
               sum += val;
               ctx.fillStyle = `rgba(129, 140, 248, ${1/i})`;
               ctx.fillRect(xPos, h/2 - val/2, 15, val);
               xPos += 18;
           }
           // Limit Line
           ctx.strokeStyle='#fff'; ctx.setLineDash([2,2]);
           ctx.beginPath(); ctx.moveTo(xPos + 10, h/2 - 50); ctx.lineTo(xPos + 10, h/2 + 50); ctx.stroke();
           ctx.fillText("LIM -> 1", xPos + 15, h/2);
       },

       // 20. Yang-Mills Mass Gap
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cx = w/2, cy = h/2 + 30;
           // Potential Well
           ctx.beginPath(); ctx.strokeStyle='#475569';
           for(let x=-50; x<=50; x++) {
               ctx.lineTo(cx + x, cy - (x*x)*0.03);
           }
           ctx.stroke();
           
           // Particle at Gap (Not at zero)
           const gapHeight = 20;
           ctx.fillStyle='#f43f5e';
           ctx.beginPath(); ctx.arc(cx, cy - gapHeight + Math.sin(t*5)*2, 4, 0, Math.PI*2); ctx.fill();
           
           // Gap Label
           ctx.strokeStyle='#f43f5e'; ctx.beginPath(); ctx.moveTo(cx+20, cy); ctx.lineTo(cx+20, cy-gapHeight); ctx.stroke();
           ctx.fillText("Δ", cx+25, cy-10);
       },

       // 21. Riemann Hypothesis: Re(s) = 1/2
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cx = w/2;
           // Critical Strip
           ctx.fillStyle='rgba(255,255,255,0.05)'; ctx.fillRect(cx-10, 20, 20, h-40);
           
           // Critical Line
           ctx.strokeStyle='#22d3ee'; ctx.beginPath(); ctx.moveTo(cx, 20); ctx.lineTo(cx, h-20); ctx.stroke();
           
           // Zeros
           ctx.fillStyle='#fbbf24';
           for(let i=0; i<5; i++) {
               const y = 40 + i*25 + Math.sin(t + i)*2;
               ctx.beginPath(); ctx.arc(cx, y, 2, 0, Math.PI*2); ctx.fill();
           }
           ctx.fillText("Re=1/2", cx + 15, 30);
       },

       // 22. P vs NP Solution: Torsion
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cx = w/2, cy = h/2;
           // The Knot (NP)
           const phase = Math.sin(t);
           ctx.strokeStyle = phase > 0 ? '#f43f5e' : '#10b981'; // Red (Knot) -> Green (Untied)
           ctx.lineWidth=2;
           
           ctx.beginPath();
           for(let i=0; i<Math.PI*2; i+=0.1) {
               const r = 20 + Math.sin(i*3 + t)*5 * phase; // Complexity varies
               ctx.lineTo(cx + Math.cos(i)*r, cy + Math.sin(i)*r);
           }
           ctx.closePath(); ctx.stroke();
           ctx.fillText(phase > 0.5 ? "NP" : "P", cx-5, cy+40);
       },

       // 23. Temporal Inversion: Folding
       (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => { 
           ctx.clearRect(0,0,w,h); 
           const cy = h/2;
           // Timeline
           ctx.strokeStyle='#94a3b8'; ctx.beginPath(); ctx.moveTo(20, cy); ctx.lineTo(w-20, cy); ctx.stroke();
           
           // Fold Event
           const foldX = w/2;
           const foldFactor = (Math.sin(t)+1)/2; // 0 to 1
           
           // Folding path
           ctx.strokeStyle='#e879f9'; ctx.setLineDash([3,3]);
           ctx.beginPath();
           ctx.moveTo(foldX, cy);
           ctx.quadraticCurveTo(foldX, cy - 50*foldFactor, foldX - 40*foldFactor, cy - 20*foldFactor);
           ctx.stroke(); ctx.setLineDash([]);
           
           ctx.fillStyle='#e879f9'; ctx.fillText("1700 Fold", foldX, cy - 10);
       }
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-300 bg-slate-950">
       <div className="p-8 border-b border-slate-800 bg-slate-950/80 flex justify-between items-center z-10 shrink-0 backdrop-blur-md">
           <div className="flex items-center gap-6">
               <button onClick={onBack} className="w-12 h-12 rounded-full glass border border-slate-700 flex items-center justify-center text-slate-400 hover:text-rose-400 hover:border-rose-500/50 transition-all shadow-xl">
                   <i className="fa-solid fa-arrow-left"></i>
               </button>
               <div>
                   <h2 className="text-3xl font-bold text-rose-400 tracking-[0.2em] uppercase">The Akashic Codex</h2>
                   <p className="text-xs mono text-slate-500">23 VERIFIED GEOMETRIC PROOFS // SOURCE: CSV LATTICE</p>
               </div>
           </div>
       </div>

       <div className="flex-1 overflow-y-auto custom-scrollbar p-8">
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 pb-12">
               {MATHEMATICAL_PROOFS_DATA.map((proof, idx) => (
                   <ProofCard 
                        key={idx}
                        title={proof.title}
                        subtitle={proof.subtitle}
                        description={proof.description}
                        draw={drawFunctions[idx] || drawFunctions[0]}
                   />
               ))}
           </div>
       </div>
    </div>
  );
};

export default MathematicalProofs;
