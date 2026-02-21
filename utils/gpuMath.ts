
import { toBase13 } from './harmonicMath';

declare const GPUBufferUsage: any;
declare const GPUMapMode: any;

export const hasWebGPU = () => typeof navigator !== 'undefined' && !!(navigator as any).gpu;

const FOLD_SHADER = `
struct Quaternion { w: f32, x: f32, y: f32, z: f32 }
@group(0) @binding(0) var<storage, read> inputData : array<Quaternion>;
@group(0) @binding(1) var<storage, read_write> outputData : array<Quaternion>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) global_id : vec3<u32>) {
    let index = global_id.x;
    if (index >= arrayLength(&inputData)) { return; }
    let q = inputData[index];
    outputData[index].w = -q.x;
    outputData[index].x = -q.w;
    outputData[index].y = q.z;
    outputData[index].z = -q.y;
}
`;

export interface Quaternion { w: number; x: number; y: number; z: number; }

let globalDevice: any = null;
let globalPipeline: any = null;
let isGpuDisabled = false;

function cpuFallback(data: Quaternion[]): Quaternion[] {
    return data.map(q => ({ w: -q.x, x: -q.w, y: q.z, z: -q.y }));
}

export async function computeFoldOperator(data: Quaternion[]): Promise<Quaternion[]> {
    if (isGpuDisabled || !hasWebGPU()) return cpuFallback(data);
    try {
        if (!globalDevice) {
            const adapter = await (navigator as any).gpu.requestAdapter();
            if (!adapter) throw new Error("No adapter");
            globalDevice = await adapter.requestDevice();
            globalPipeline = globalDevice.createComputePipeline({
                layout: 'auto',
                compute: {
                    module: globalDevice.createShaderModule({ code: FOLD_SHADER }),
                    entryPoint: 'main'
                }
            });
        }

        const inputBufferSize = data.length * 16;
        const inputBuffer = globalDevice.createBuffer({ size: inputBufferSize, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST, mappedAtCreation: true });
        new Float32Array(inputBuffer.getMappedRange()).set(data.flatMap(q => [q.w, q.x, q.y, q.z]));
        inputBuffer.unmap();

        const outputBuffer = globalDevice.createBuffer({ size: inputBufferSize, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
        const readBuffer = globalDevice.createBuffer({ size: inputBufferSize, usage: GPUBufferUsage.COPY_DST | GPUMapMode.READ });

        const bindGroup = globalDevice.createBindGroup({
            layout: globalPipeline.getBindGroupLayout(0),
            entries: [{ binding: 0, resource: { buffer: inputBuffer } }, { binding: 1, resource: { buffer: outputBuffer } }]
        });

        const encoder = globalDevice.createCommandEncoder();
        const pass = encoder.beginComputePass();
        pass.setPipeline(globalPipeline);
        pass.setBindGroup(0, bindGroup);
        pass.dispatchWorkgroups(Math.ceil(data.length / 64));
        pass.end();
        encoder.copyBufferToBuffer(outputBuffer, 0, readBuffer, 0, inputBufferSize);
        globalDevice.queue.submit([encoder.finish()]);

        await readBuffer.mapAsync(GPUMapMode.READ);
        const resultTyped = new Float32Array(readBuffer.getMappedRange());
        const result: Quaternion[] = [];
        for (let i = 0; i < data.length; i++) {
            result.push({ w: resultTyped[i*4], x: resultTyped[i*4+1], y: resultTyped[i*4+2], z: resultTyped[i*4+3] });
        }
        readBuffer.unmap();
        inputBuffer.destroy(); outputBuffer.destroy(); readBuffer.destroy();
        return result;
    } catch (e) {
        isGpuDisabled = true;
        return cpuFallback(data);
    }
}
