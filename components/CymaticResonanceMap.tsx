
import React, { useEffect, useRef } from 'react';

interface Props {
    frequency?: number;
    amplitude?: number;
}

const CymaticResonanceMap: React.FC<Props> = ({ frequency = 432, amplitude = 0.5 }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const resize = () => {
            const parent = canvas.parentElement;
            if (parent) {
                canvas.width = parent.clientWidth;
                canvas.height = parent.clientHeight;
            }
        };
        resize();
        window.addEventListener('resize', resize);

        let frameId = 0;
        let time = 0;

        const draw = () => {
            ctx.fillStyle = 'rgba(2, 6, 23, 0.2)'; // Slate-950 with trail
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            const cx = canvas.width / 2;
            const cy = canvas.height / 2;
            const maxR = Math.min(cx, cy) * 0.9;

            time += 0.01;
            
            // Cymatic pattern based on Chladni plate physics (simplified)
            // We use frequency to determine the number of nodes (n, m)
            const n = Math.floor(frequency / 100) + 2;
            const m = Math.floor((frequency % 100) / 10) + 2;

            ctx.beginPath();
            ctx.strokeStyle = `rgba(34, 211, 238, ${0.3 + amplitude * 0.5})`; // Cyan glow
            ctx.lineWidth = 1.5;

            // Draw a grid of points that form the pattern
            const step = 4;
            for (let x = -maxR; x < maxR; x += step) {
                for (let y = -maxR; y < maxR; y += step) {
                    const r = Math.sqrt(x*x + y*y);
                    if (r > maxR) continue;

                    // Chladni function: cos(n*pi*x/L)*cos(m*pi*y/L) - cos(m*pi*x/L)*cos(n*pi*y/L) = 0
                    // Normalized to circle
                    const nx = (x / maxR) * Math.PI;
                    const ny = (y / maxR) * Math.PI;
                    
                    const val = Math.cos(n * nx) * Math.cos(m * ny) - Math.cos(m * nx) * Math.cos(n * ny);
                    
                    // If near zero (node line), draw a point
                    if (Math.abs(val) < 0.1 * (1 - amplitude)) {
                        const pulse = Math.sin(time * 2 + r * 0.05) * 2;
                        ctx.fillStyle = `rgba(34, 211, 238, ${0.8 * amplitude})`;
                        ctx.fillRect(cx + x + pulse, cy + y + pulse, 1.5, 1.5);
                    }
                }
            }

            // Draw outer ring
            ctx.beginPath();
            ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(99, 102, 241, 0.2)';
            ctx.stroke();

            frameId = requestAnimationFrame(draw);
        };

        draw();
        return () => {
            cancelAnimationFrame(frameId);
            window.removeEventListener('resize', resize);
        };
    }, [frequency, amplitude]);

    return (
        <div className="w-full h-full relative overflow-hidden bg-slate-950/50 rounded-xl border border-slate-800">
            <canvas ref={canvasRef} className="w-full h-full" />
            <div className="absolute top-2 left-2 flex flex-col gap-1 pointer-events-none">
                <span className="text-[9px] mono text-cyan-400 uppercase tracking-widest">Cymatic Resonance Map</span>
                <span className="text-[8px] mono text-slate-500">FREQ: {frequency}Hz // AMP: {amplitude.toFixed(2)}</span>
            </div>
            <div className="absolute bottom-2 right-2">
                <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse shadow-[0_0_10px_#06b6d4]"></div>
            </div>
        </div>
    );
};

export default CymaticResonanceMap;
