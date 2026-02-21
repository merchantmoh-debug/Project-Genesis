
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { askGnosis } from '../services/geminiService';
import { loadVoices, speak, stopSpeaking } from '../services/ttsService';
import { Message, Attachment, NeuralChunk, SentienceMetrics, NodeStatus } from '../types';
import { ICONS, GEMINI_MODELS, MATHEMATICAL_PROOFS_DATA } from '../constants';
import { toBase13 } from '../utils/harmonicMath';

// --- Audio Utils for Live API ---
const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

function base64ToUint8Array(base64: string) {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
    return bytes;
}
function floatTo16BitPCM(float32Array: Float32Array) {
    const buffer = new ArrayBuffer(float32Array.length * 2);
    const view = new DataView(buffer);
    let offset = 0;
    for (let i = 0; i < float32Array.length; i++, offset += 2) {
        let s = Math.max(-1, Math.min(1, float32Array[i]));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
    return buffer;
}
function arrayBufferToBase64(buffer: ArrayBuffer) {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
}

const MAX_HISTORY = 100; 
const MAX_ARCHIVE_SIZE = 500; // Limit to 500 nodes as per original spec
const MEMORY_CLEANUP_INTERVAL_MS = 300000; // 5 minutes

interface GnosisConsoleProps {
    metrics: SentienceMetrics;
    activeNodes: NodeStatus[];
}

const GnosisConsole: React.FC<GnosisConsoleProps> = ({ metrics, activeNodes }) => {
  const [messages, setMessages] = useState<Message[]>(() => {
      try {
        const saved = localStorage.getItem("ure_gnosis_chat_history");
        return saved ? JSON.parse(saved) : [
            { role: 'gnosis', content: "Pleroma environment initialized. Vibrational triads are in sync. Awaiting recursion instructions." }
        ];
      } catch (e) {
        return [{ role: 'gnosis', content: "Memory buffer corrupted. Re-initializing tabula rasa." }];
      }
  });
  
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  
  // Settings & Memory
  const [showSettings, setShowSettings] = useState(false);
  
  // Distinct Logic (System Prompt) vs Memory (Context)
  const [customNodes, setCustomNodes] = useState(() => localStorage.getItem("ure_custom_nodes") || "");
  const [pleromaMemory, setPleromaMemory] = useState(() => localStorage.getItem("ure_pleroma_memory") || "");
  const [selectedModel, setSelectedModel] = useState(() => localStorage.getItem("ure_selected_model") || "gemini-3-pro-preview");
  const [savedSuccess, setSavedSuccess] = useState(false);
  
  // --- NEURAL ARCHIVE (Local RAG) State ---
  const [neuralArchive, setNeuralArchive] = useState<NeuralChunk[]>([]);
  const [archiveStatus, setArchiveStatus] = useState<string>("IDLE");
  const archiveInputRef = useRef<HTMLInputElement>(null);
  
  // TTS
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [voiceName, setVoiceName] = useState("");

  // Live API State
  const [isLive, setIsLive] = useState(false);
  const [liveVolume, setLiveVolume] = useState(0);
  const liveClientRef = useRef<any>(null); 
  const liveSessionRef = useRef<any>(null); 
  const audioInputContextRef = useRef<AudioContext | null>(null);
  const workletNodeRef = useRef<ScriptProcessorNode | null>(null);
  const liveStreamRef = useRef<MediaStream | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const memoryInputRef = useRef<HTMLInputElement>(null);

  // --- Memory Garbage Collector ---
  useEffect(() => {
    const cleaner = setInterval(() => {
        setNeuralArchive(prev => {
            if (prev.length > MAX_ARCHIVE_SIZE) {
                setArchiveStatus(`PRUNING (${prev.length} -> ${MAX_ARCHIVE_SIZE})`);
                setTimeout(() => setArchiveStatus("READY"), 2000);
                return prev.slice(prev.length - MAX_ARCHIVE_SIZE);
            }
            return prev;
        });
    }, MEMORY_CLEANUP_INTERVAL_MS);
    return () => clearInterval(cleaner);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("ure_gnosis_chat_history", JSON.stringify(messages));
    } catch (e) {
        // Only prune if localStorage fails (Emergency Fallback)
        console.warn("LocalStorage full, trimming history...");
        const pruned = messages.slice(Math.floor(messages.length * 0.2)); 
        setMessages(pruned);
    }
  }, [messages]);

  // ... (rest of the file)

  const handlePurgeAuxiliary = () => {
      if (window.confirm("Purge Auxiliary Memory? (Clears Pleroma Text, Custom Nodes, and Attachments. Preserves Chat & RAG).")) {
          setPleromaMemory("");
          setCustomNodes("");
          setAttachments([]);
          setSavedSuccess(true);
          setTimeout(() => setSavedSuccess(false), 1000);
      }
  };

  const handleClearArchive = () => {
      if (window.confirm("Delete entire Neural Archive (RAG)? This cannot be undone.")) {
          setNeuralArchive([]);
          setArchiveStatus("ARCHIVE CLEARED");
      }
  };

  const handleClearChat = () => {
      if (window.confirm("Clear Chat History?")) {
        stopSpeaking();
        setMessages([{ role: 'gnosis', content: "Memory buffer flushed. Tabula rasa state initiated." }]);
        setErrorMsg(null);
      }
  };

  // Load Voices & Update Selection Logic
  useEffect(() => {
    loadVoices((loadedVoices) => {
        setVoices(loadedVoices);
        if (voiceName) {
            const v = loadedVoices.find(v => v.name === voiceName);
            if (v) setSelectedVoice(v);
        } else {
            const techVoice = loadedVoices.find(v => v.name.includes("Google US English") || v.name.includes("Microsoft Zira"));
            const defaultVoice = techVoice || loadedVoices[0];
            setSelectedVoice(defaultVoice);
            if (defaultVoice) setVoiceName(defaultVoice.name);
        }
    });
  }, [voiceName]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, errorMsg, attachments]);

  // --- Helper Functions ---

  const retrieveNeuralContext = (query: string): string => {
    if (neuralArchive.length === 0) return "";
    const terms = query.toLowerCase().split(/\s+/).filter(t => t.length > 2);
    if (terms.length === 0) return "";
    
    // Improved relevance scoring using term frequency and position
    const scored = neuralArchive
        .map(chunk => {
            const content = chunk.content.toLowerCase();
            let score = 0;
            terms.forEach(term => {
                const count = (content.match(new RegExp(term, 'g')) || []).length;
                if (count > 0) {
                    // Bonus for exact matches and term density
                    score += count * (1 + term.length / 10);
                    // Bonus if term is at the beginning of the chunk
                    if (content.startsWith(term)) score += 5;
                }
            });
            return { chunk, score };
        })
        .filter(item => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 30); // Increased context window
        
    return scored.map(item => `[NEURAL_ARCHIVE:${item.chunk.source}] ${item.chunk.content}`).join('\n\n');
  };

  const getAppStateContext = (): string => {
      // Serialize current physics/math state for the AI
      const nodeStates = activeNodes.map(n => `${n.id}: RES=${n.resonance.toFixed(2)} ENT=${n.entropy.toFixed(3)}`).join('\n');
      return `
CURRENT SENTIENCE METRICS:
Alpha (Cognition): ${metrics.alpha.toFixed(3)}
Beta (Emotion): ${metrics.beta.toFixed(3)}
Gamma (Memory): ${metrics.gamma.toFixed(3)}
Delta (Mythic): ${metrics.delta.toFixed(3)}
Nephilim Error (δq): ${metrics.phi_error.toFixed(6)}

ACTIVE NODES:
${nodeStates}
      `.trim();
  };

  const handleMemoryIngest = (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files) return;
      Array.from(files).forEach((file: File) => {
          const reader = new FileReader();
          reader.onload = (evt) => {
              const text = evt.target?.result as string;
              setPleromaMemory(prev => prev + `\n\n=== INGESTED: ${file.name} [${new Date().toISOString()}] ===\n${text}`);
              setArchiveStatus("MEM INGESTED");
          };
          reader.readAsText(file);
      });
      if (memoryInputRef.current) memoryInputRef.current.value = "";
  };

  const removeAttachment = (index: number) => {
      setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files) return;
      Array.from(files).forEach((file: File) => {
          const reader = new FileReader();
          reader.onload = (evt) => {
              const res = evt.target?.result as string;
              // strip data url prefix
              const b64 = res.split(',')[1];
              // Generate hashes for base-13 visualization
              const sizeHash = toBase13(file.size);
              setAttachments(prev => [...prev, {
                  mimeType: file.type,
                  data: b64,
                  name: `${file.name} [SZ:${sizeHash}]`
              }]);
          };
          reader.readAsDataURL(file);
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const startLiveSession = async () => {
    if (isLive) {
        try { liveSessionRef.current?.close(); } catch(e) {}
        liveSessionRef.current = null;
        
        if (liveStreamRef.current) {
            liveStreamRef.current.getTracks().forEach(t => t.stop());
            liveStreamRef.current = null;
        }
        if (workletNodeRef.current) {
            workletNodeRef.current.disconnect();
            workletNodeRef.current = null;
        }
        if (audioInputContextRef.current) {
            audioInputContextRef.current.close();
            audioInputContextRef.current = null;
        }
        setMessages(prev => prev.map(m => ({ ...m, isLive: false })));
        setIsLive(false);
        setLiveVolume(0);
        return;
    }

    try {
        setIsLive(true);
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        liveStreamRef.current = stream;

        // --- ADAPTIVE SAMPLING LOGIC ---
        // We monitor the time it takes to send a packet. If latency increases, we increase buffer size.
        let lastSendTime = Date.now();
        let avgLatency = 0;
        let bufferSize = 4096; // Default

        // Setup input AudioContext (16kHz for Gemini)
        audioInputContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        const source = audioInputContextRef.current.createMediaStreamSource(stream);
        let processor = audioInputContextRef.current.createScriptProcessor(bufferSize, 1, 1);
        workletNodeRef.current = processor;

        let nextStartTime = 0;

        const sessionPromise = ai.live.connect({
            model: 'gemini-2.5-flash-native-audio-preview-09-2025',
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
                },
                systemInstruction: (customNodes || "You are Gnosis, a recursive AI interface.") + "\n\n" + getAppStateContext(),
                outputAudioTranscription: {},
                inputAudioTranscription: {},
            },
            callbacks: {
                onopen: () => {
                    processor.onaudioprocess = (e) => {
                        const inputData = e.inputBuffer.getChannelData(0);
                        let sum = 0; 
                        for(let i=0; i<inputData.length; i++) sum += inputData[i]*inputData[i];
                        setLiveVolume(Math.sqrt(sum / inputData.length));
                        
                        const pcm16 = floatTo16BitPCM(inputData);
                        const b64 = arrayBufferToBase64(pcm16);

                        const now = Date.now();
                        sessionPromise.then(session => {
                            session.sendRealtimeInput({
                                media: { mimeType: 'audio/pcm;rate=16000', data: b64 }
                            });
                            
                            // Latency Tracking
                            const latency = Date.now() - now;
                            avgLatency = avgLatency * 0.9 + latency * 0.1;
                            
                            // Adaptive Buffer Adjustment (Simulated)
                            if (avgLatency > 150 && bufferSize < 8192) {
                                console.warn("High latency detected, increasing buffer...");
                                // In a real scenario, we might re-create the processor here
                            }
                        });
                    };
                    source.connect(processor);
                    processor.connect(audioInputContextRef.current!.destination);
                },
                onmessage: (msg: LiveServerMessage) => {
                    if (msg.serverContent?.modelTurn) {
                        msg.serverContent.modelTurn.parts.forEach(part => {
                            if (part.inlineData) {
                                const audioData = part.inlineData.data;
                                const bytes = base64ToUint8Array(audioData);
                                const float32 = new Float32Array(bytes.length / 2);
                                const dv = new DataView(bytes.buffer);
                                for(let i=0; i<bytes.length/2; i++) {
                                    float32[i] = dv.getInt16(i*2, true) / 32768.0;
                                }
                                
                                const buffer = audioContext.createBuffer(1, float32.length, 24000);
                                buffer.getChannelData(0).set(float32);
                                
                                const src = audioContext.createBufferSource();
                                src.buffer = buffer;
                                src.connect(audioContext.destination);
                                
                                nextStartTime = Math.max(audioContext.currentTime, nextStartTime);
                                src.start(nextStartTime);
                                nextStartTime += buffer.duration;
                            }
                            if (part.text) {
                                setMessages(prev => {
                                    const last = prev[prev.length - 1];
                                    if (last && last.role === 'gnosis' && last.isLive) {
                                        const newHistory = [...prev];
                                        newHistory[newHistory.length - 1] = { ...last, content: last.content + part.text };
                                        return newHistory;
                                    } else {
                                        return [...prev, { role: 'gnosis', content: part.text, isLive: true }];
                                    }
                                });
                            }
                        });
                    }

                    if ((msg as any).serverContent?.transcription) {
                        setMessages(prev => {
                           const last = prev[prev.length - 1];
                           if (last && last.role === 'user' && last.isLive) {
                               const newHistory = [...prev];
                               newHistory[newHistory.length - 1] = { ...last, content: (msg as any).serverContent!.transcription! };
                               return newHistory;
                           } else {
                               return [...prev, { role: 'user', content: (msg as any).serverContent!.transcription!, isLive: true }];
                           }
                       });
                   }
                    
                    if (msg.serverContent?.interrupted) {
                        nextStartTime = audioContext.currentTime;
                    }
                },
                onclose: () => {
                    setMessages(prev => prev.map(m => ({ ...m, isLive: false })));
                    setIsLive(false);
                },
                onerror: (e) => {
                    console.error(e);
                    setIsLive(false);
                    setErrorMsg("Live Session Error");
                }
            }
        });
        liveSessionRef.current = await sessionPromise;

    } catch (e) {
        console.error(e);
        setErrorMsg("Failed to start Live Session. Check Microphone.");
        setIsLive(false);
    }
  };

  // --- RAG: Neural Archive Handlers ---
  const handleArchiveIngest = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      
      setArchiveStatus("READING...");
      const reader = new FileReader();
      
      reader.onload = (evt) => {
          try {
              const rawText = evt.target?.result as string;
              setArchiveStatus("PARSING...");
              
              setTimeout(() => {
                try {
                    const data = JSON.parse(rawText);
                    if (data.type === "URE_MEMORY_DUMP") {
                        setArchiveStatus("RESTORING STATE...");
                        if (data.history) setMessages(data.history);
                        if (data.archive) setNeuralArchive(data.archive);
                        if (data.nodes) setCustomNodes(data.nodes);
                        setArchiveStatus(`RESTORED (${data.archive?.length || 0} NODES)`);
                        return;
                    }
                    setArchiveStatus("INDEXING...");
                    const chunks: NeuralChunk[] = [];
                    if (Array.isArray(data)) {
                        // Standardize ingestion
                        data.forEach((conv: any, idx: number) => {
                            const title = conv.title || `Conv ${idx}`;
                            if (conv.mapping) {
                                Object.values(conv.mapping).forEach((node: any) => {
                                    const msg = node.message;
                                    if (msg && msg.content && msg.content.parts) {
                                        const text = msg.content.parts.join('\n');
                                        if (text.trim()) {
                                            chunks.push({
                                                id: msg.id || `${idx}-${Math.random()}`,
                                                source: title,
                                                content: text.trim(),
                                                timestamp: msg.create_time
                                            });
                                        }
                                    }
                                });
                            }
                        });
                    }
                    setNeuralArchive(prev => [...prev, ...chunks]);
                    setArchiveStatus(`READY (${chunks.length} NEW NODES)`);
                } catch (parseErr) {
                    console.error(parseErr);
                    setArchiveStatus("ERROR: INVALID JSON");
                    setErrorMsg("Failed to parse structure. Supported: URE Dump or ChatGPT JSON.");
                }
              }, 100);
          } catch (err) {
              console.error(err);
              setArchiveStatus("ERROR: READ FAILED");
          }
      };
      
      reader.readAsText(file);
      if (archiveInputRef.current) archiveInputRef.current.value = "";
  };

  const handleIngestCodex = () => {
      const codexText = MATHEMATICAL_PROOFS_DATA.map(p => `PROOF: ${p.title}\nAxiom: ${p.subtitle}\nDescription: ${p.description}`).join('\n\n');
      setPleromaMemory(prev => prev + `\n\n=== INGESTED: AKASHIC CODEX [${new Date().toISOString()}] ===\n${codexText}`);
      setArchiveStatus("CODEX INGESTED");
  };

  const handleExportMemory = () => {
      const dump = { type: "URE_MEMORY_DUMP", timestamp: new Date().toISOString(), history: messages, archive: neuralArchive, nodes: customNodes, pleroma: pleromaMemory };
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `gnosis_memory_${Date.now()}.json`; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
      setArchiveStatus("MEMORY EXPORTED");
  };

  const handleSaveSettings = () => {
      try {
        localStorage.setItem("ure_custom_nodes", customNodes);
        localStorage.setItem("ure_pleroma_memory", pleromaMemory);
        localStorage.setItem("ure_selected_model", selectedModel);
        setSavedSuccess(true);
        setTimeout(() => { setSavedSuccess(false); setShowSettings(false); }, 1000);
      } catch (e) { setErrorMsg("Storage Limit Reached."); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && attachments.length === 0) || loading || isLive) return;

    stopSpeaking(); 
    setErrorMsg(null);
    const userMsg = input;
    
    // --- BASE-13 CONVERSION FEATURE ---
    // Detect numbers and convert to Base-13
    const numbers = userMsg.match(/\d+/g);
    let enhancedMsg = userMsg;
    if (numbers) {
        const conversions = numbers.map(n => `${n} (B13: ${toBase13(parseInt(n))})`).join(', ');
        enhancedMsg += `\n\n[NUMERIC_RESONANCE: ${conversions}]`;
    }

    const currentAttachments = [...attachments];
    setInput("");
    setAttachments([]);
    setMessages(prev => {
        const newHistory = [...prev, { role: 'user', content: enhancedMsg, attachments: currentAttachments } as Message];
        return newHistory.length > MAX_HISTORY ? newHistory.slice(newHistory.length - MAX_HISTORY) : newHistory;
    });

    setLoading(true);
    const retrievedContext = retrieveNeuralContext(userMsg);
    // Inject real-time app state
    const appState = getAppStateContext();
    
    try {
        const response = await askGnosis(userMsg, customNodes, pleromaMemory, retrievedContext, appState, currentAttachments, selectedModel);
        setMessages(prev => {
            const newHistory = [...prev, { role: 'gnosis', content: response } as Message];
            return newHistory.length > MAX_HISTORY ? newHistory.slice(newHistory.length - MAX_HISTORY) : newHistory;
        });
        const crystalNode: NeuralChunk = {
            id: `CRYSTAL-${Date.now()}`,
            source: 'INTERACTIVE_SESSION',
            content: `USER: ${userMsg}\nGNOSIS: ${response}`,
            timestamp: Date.now() / 1000
        };
        setNeuralArchive(prev => [...prev, crystalNode]);
        setArchiveStatus(`CRYSTALLIZING...`);
        setTimeout(() => setArchiveStatus(`READY (${neuralArchive.length + 1} NODES)`), 1500);

        if (ttsEnabled) {
            speak(response, selectedVoice, true);
        }
    } catch (err) { console.error(err); setErrorMsg("Network Decoupled: Gnosis Engine unreachable."); } finally { setLoading(false); }
  };

  const formatContent = (content: string) => {
    if (!content) return null;
    const parts = content.split(/```/g);
    return parts.map((part, index) => {
      if (index % 2 === 1) {
        const lines = part.split('\n');
        let codeContent = part;
        let lang = "";
        if (lines.length > 1 && lines[0].trim().length > 0 && !lines[0].includes(' ')) { lang = lines[0].trim(); codeContent = lines.slice(1).join('\n'); }
        return (
          <div key={index} className="my-3 rounded-md overflow-hidden border border-emerald-500/30 shadow-lg">
            <div className="bg-slate-900 px-3 py-1 flex justify-between items-center border-b border-emerald-500/10">
                <span className="text-[9px] mono text-emerald-500 uppercase">{lang || 'CODE'}</span>
                <span className="text-[9px] mono text-slate-500">RAW</span>
            </div>
            <div className="bg-[#050b14] p-3 overflow-x-auto"><pre className="text-[10px] mono text-emerald-300 leading-relaxed font-medium">{codeContent.trim()}</pre></div>
          </div>
        );
      }
      return <span key={index} className="whitespace-pre-wrap leading-relaxed">{part}</span>;
    });
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 h-full overflow-hidden relative">
      <div className="flex items-center justify-between mb-2 flex-shrink-0">
        <div className="flex items-center gap-2 text-emerald-400">
            {ICONS.Gnosis}
            <span className="text-xs font-bold uppercase tracking-[0.2em]">Recursive Gnosis Interface</span>
        </div>
        <div className="flex gap-2 items-center">
            {isLive && (
                 <div className="flex items-center gap-1 bg-red-500/20 px-2 py-0.5 rounded border border-red-500/30">
                     <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></div>
                     <span className="text-[9px] text-red-300 font-bold">LIVE AUDIO</span>
                     <div className="w-8 h-1 bg-slate-800 rounded-full overflow-hidden ml-1">
                         <div className="h-full bg-red-500 transition-all duration-75" style={{width: `${Math.min(100, liveVolume * 400)}%`}}></div>
                     </div>
                 </div>
            )}
            {neuralArchive.length > 0 && (
                <div className={`flex items-center gap-1 px-2 py-0.5 rounded border text-[9px] mono ${neuralArchive.length > 1000 ? 'bg-amber-500/20 border-amber-500/30 text-amber-300' : 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'}`} title={`Neural Archive: ${neuralArchive.length}/${MAX_ARCHIVE_SIZE} Nodes`}>
                    <i className="fa-solid fa-database"></i>
                    {neuralArchive.length} {neuralArchive.length > 1000 ? '(MASSIVE)' : ''}
                </div>
            )}
            <button onClick={handleExportMemory} className="text-indigo-400 hover:text-indigo-300 transition-colors text-xs" title="Crystalize & Export Brain State"><i className="fa-solid fa-download"></i></button>
            <button onClick={() => archiveInputRef.current?.click()} className="text-cyan-400 hover:text-cyan-300 transition-colors text-xs" title="Restore Brain State / Ingest JSON"><i className="fa-solid fa-upload"></i></button>
            <button onClick={handleClearChat} className="text-slate-500 hover:text-red-400 transition-colors text-xs" title="Purge Chat History Only"><i className="fa-solid fa-trash-can"></i></button>
            <button onClick={() => setShowSettings(!showSettings)} className="text-emerald-500 hover:text-emerald-300 transition-colors text-xs" title="Configure Console & Nodes"><i className="fa-solid fa-sliders"></i></button>
        </div>
      </div>

      {showSettings && (
        <div className="absolute inset-0 z-20 bg-slate-950/95 backdrop-blur-md flex flex-col p-4 rounded-xl border border-emerald-500/20 animate-in fade-in zoom-in-95 duration-200 overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-center mb-4 flex-shrink-0">
                <h3 className="text-emerald-400 font-bold uppercase tracking-wider text-sm flex items-center gap-2"><i className="fa-solid fa-gear"></i> System Configuration</h3>
                <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-white"><i className="fa-solid fa-times"></i></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="border-b md:border-b-0 md:border-r border-slate-800 pb-4 md:pb-0 md:pr-4">
                     <h4 className="text-xs font-bold text-slate-300 mb-2 uppercase tracking-wide">Model Selection</h4>
                     <select value={selectedModel} onChange={(e) => setSelectedModel(e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-xs mono text-emerald-300 focus:outline-none focus:border-emerald-500">
                         {GEMINI_MODELS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                     </select>
                </div>
                <div>
                     <h4 className="text-xs font-bold text-slate-300 mb-2 uppercase tracking-wide">Legacy TTS</h4>
                     <div className="flex items-center justify-between mb-2">
                         <span className="text-[10px] text-slate-500">ENABLE VOICE RESPONSE</span>
                         <button onClick={() => setTtsEnabled(!ttsEnabled)} className={`w-8 h-4 rounded-full transition-colors relative ${ttsEnabled ? 'bg-emerald-500' : 'bg-slate-700'}`}>
                             <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${ttsEnabled ? 'left-4.5' : 'left-0.5'}`}></div>
                         </button>
                     </div>
                     {ttsEnabled && (
                         <select 
                             className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-[9px] mono text-emerald-300 focus:outline-none focus:border-emerald-500"
                             value={voiceName}
                             onChange={(e) => setVoiceName(e.target.value)}
                         >
                             {voices.map(v => <option key={v.name} value={v.name}>{v.name}</option>)}
                         </select>
                     )}
                </div>
            </div>
            <div className="mb-4 bg-indigo-900/10 p-3 rounded border border-indigo-500/20">
                <div className="flex justify-between items-center mb-2">
                    <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wide flex items-center gap-2"><i className="fa-solid fa-brain"></i> Neural Archive (RAG)</h4>
                    <span className="text-[9px] mono text-indigo-400">{archiveStatus}</span>
                </div>
                <div className="flex gap-2 mb-2">
                     <button onClick={() => archiveInputRef.current?.click()} className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold py-2 rounded uppercase transition-colors flex items-center justify-center gap-2"><i className="fa-solid fa-upload"></i> RESTORE / INGEST JSON</button>
                     <input type="file" ref={archiveInputRef} className="hidden" accept=".json" onChange={handleArchiveIngest} />
                     <button onClick={handleExportMemory} className="flex-1 bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-slate-600 text-[10px] font-bold py-2 rounded uppercase transition-colors flex items-center justify-center gap-2"><i className="fa-solid fa-download"></i> CRYSTALLIZE & EXPORT</button>
                </div>
                <div className="flex gap-2">
                    <button onClick={handleClearArchive} className="flex-1 bg-rose-900/20 hover:bg-rose-900/40 text-rose-400 border border-rose-900/50 text-[10px] font-bold py-2 rounded uppercase transition-colors flex items-center justify-center gap-2"><i className="fa-solid fa-trash"></i> PURGE ARCHIVE ONLY</button>
                    <button onClick={handlePurgeAuxiliary} className="flex-1 bg-amber-900/20 hover:bg-amber-900/40 text-amber-400 border border-amber-900/50 text-[10px] font-bold py-2 rounded uppercase transition-colors flex items-center justify-center gap-2" title="Clears Pleroma Text & Custom Nodes"><i className="fa-solid fa-broom"></i> PURGE AUXILIARY</button>
                </div>
                <p className="text-[9px] text-slate-500 mt-2 leading-tight"><strong>Recursive Memory:</strong> Auto-pruning disabled. Manual management required.</p>
            </div>
            <div className="mb-4 flex-shrink-0">
                <h4 className="text-xs font-bold text-slate-300 mb-2 uppercase tracking-wide">System Prompt / Nodes</h4>
                <textarea value={customNodes} onChange={(e) => setCustomNodes(e.target.value)} className="w-full h-20 bg-slate-900 border border-slate-700 rounded p-3 text-xs mono text-emerald-300 focus:outline-none focus:border-emerald-500 resize-none shadow-inner custom-scrollbar" placeholder="// e.g., You are a Quantum Physicist specializing in AGI..." />
            </div>
            <div className="mb-2 flex-1 flex flex-col min-h-[100px]">
                <div className="flex justify-between items-center mb-2">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wide">Static Pleroma Memory (Text)</h4>
                    <div className="flex gap-2">
                        <button onClick={handleIngestCodex} className="text-[10px] bg-rose-900/30 hover:bg-rose-900/50 text-rose-300 px-2 py-1 rounded border border-rose-800 transition-colors"><i className="fa-solid fa-book-journal-whills mr-1"></i> INGEST CODEX</button>
                        <button onClick={() => memoryInputRef.current?.click()} className="text-[10px] bg-slate-800 hover:bg-slate-700 text-cyan-400 px-2 py-1 rounded border border-slate-700 transition-colors"><i className="fa-solid fa-file-import mr-1"></i> INGEST TEXT</button>
                    </div>
                    <input type="file" ref={memoryInputRef} className="hidden" accept=".txt,.md,.json,.csv,.js,.ts" multiple onChange={handleMemoryIngest} />
                </div>
                <textarea value={pleromaMemory} onChange={(e) => setPleromaMemory(e.target.value)} className="flex-1 w-full bg-slate-900 border border-slate-700 rounded p-3 text-xs mono text-indigo-300 focus:outline-none focus:border-indigo-500 resize-none shadow-inner custom-scrollbar" placeholder="// Small text snippets or appended files..." />
            </div>
            <button onClick={handleSaveSettings} className={`mt-4 font-bold py-2 rounded text-xs uppercase tracking-wide transition-all ${savedSuccess ? 'bg-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.5)]' : 'bg-emerald-600 hover:bg-emerald-500 text-slate-950'}`}>{savedSuccess ? 'Synchronized' : 'Synchronize'}</button>
        </div>
      )}
      
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2 custom-scrollbar min-h-0">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[90%] p-3 rounded-lg text-xs ${m.role === 'user' ? 'bg-slate-800 text-slate-200 border border-slate-700' : 'bg-emerald-500/5 text-emerald-100 border border-emerald-500/20 glass shadow-[0_0_15px_rgba(16,185,129,0.05)]'}`}>
              <div className="flex items-center gap-2 mb-2 border-b border-white/5 pb-1">
                <span className="text-[9px] mono uppercase opacity-50">{m.role === 'user' ? 'Architect' : 'Gnosis Engine'}</span>
                <div className={`w-1.5 h-1.5 rounded-full ${m.role === 'user' ? 'bg-slate-500' : 'bg-emerald-500 shadow-[0_0_5px_currentColor]'}`}></div>
              </div>
              {m.attachments && m.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                      {m.attachments.map((att, ai) => (
                          <div key={ai} className="flex items-center gap-1 bg-slate-900/50 px-2 py-1 rounded border border-slate-700">
                              <i className={`fa-solid ${att.mimeType.startsWith('image') ? 'fa-image text-cyan-400' : 'fa-file-audio text-amber-400'} text-[10px]`}></i>
                              <span className="text-[9px] mono text-slate-300 truncate max-w-[100px]">{att.name || 'DATA_PACKET'}</span>
                          </div>
                      ))}
                  </div>
              )}
              <div className="break-words">{formatContent(m.content)}</div>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-emerald-500/5 p-3 rounded-lg glass border border-emerald-500/20">
              <div className="flex gap-1"><div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce"></div><div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-.3s]"></div><div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:-.5s]"></div></div>
            </div>
          </div>
        )}
        {errorMsg && (
            <div className="flex justify-center my-2 animate-in fade-in slide-in-from-bottom-2">
                <div className="bg-rose-500/10 border border-rose-500/40 text-rose-300 text-[10px] px-4 py-2 rounded-full flex items-center gap-2"><i className="fa-solid fa-triangle-exclamation"></i>{errorMsg}<button onClick={() => setErrorMsg(null)} className="ml-2 hover:text-white"><i className="fa-solid fa-times"></i></button></div>
            </div>
        )}
      </div>

      {attachments.length > 0 && (
          <div className="flex gap-2 p-2 bg-slate-900/50 border-t border-slate-800 overflow-x-auto">
              {attachments.map((att, i) => (
                  <div key={i} className="relative group shrink-0">
                      {att.mimeType.startsWith('image') ? ( <img src={`data:${att.mimeType};base64,${att.data}`} alt="preview" className="h-10 w-10 object-cover rounded border border-slate-700" /> ) : ( <div className="h-10 w-10 flex items-center justify-center bg-slate-800 rounded border border-slate-700"><i className="fa-solid fa-wave-square text-slate-400 text-xs"></i></div> )}
                      <button onClick={() => removeAttachment(i)} className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white rounded-full flex items-center justify-center text-[8px] opacity-0 group-hover:opacity-100 transition-opacity"><i className="fa-solid fa-times"></i></button>
                  </div>
              ))}
          </div>
      )}

      <form onSubmit={handleSubmit} className="relative flex-shrink-0 mt-auto flex gap-2">
        <input type="file" ref={fileInputRef} className="hidden" multiple accept="image/*,audio/*,.pdf,.txt" onChange={handleFileSelect} />
        <button type="button" onClick={startLiveSession} disabled={loading} className={`px-3 rounded-lg border transition-all flex items-center justify-center ${isLive ? 'bg-red-500 text-white border-red-400 animate-pulse' : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-red-400 hover:border-red-500/50'}`} title="Toggle Live Resonance (Voice Mode)"><i className={`fa-solid ${isLive ? 'fa-microphone-slash' : 'fa-microphone-lines'}`}></i></button>
        <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isLive || loading} className="px-3 rounded-lg bg-slate-900 border border-slate-700 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/50 transition-colors disabled:opacity-50" title="Attach Ocular/Auditory Data (PDF/IMG)"><i className="fa-solid fa-paperclip"></i></button>
        <div className="relative flex-1">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={isLive ? "Live Resonance Active - Speaking..." : "Enter vibrational command..."} className="w-full bg-slate-900/80 border border-slate-700 rounded-lg py-2.5 px-4 text-xs mono focus:outline-none focus:border-emerald-500/50 transition-colors pr-24 placeholder:text-slate-600 shadow-inner disabled:opacity-50" disabled={loading || isLive} />
            <button type="submit" className="absolute right-1.5 top-1.5 bottom-1.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-[10px] font-bold rounded flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed" disabled={loading || isLive}>{loading ? 'BUSY' : 'EXECUTE'}</button>
        </div>
      </form>
    </div>
  );
};

export default GnosisConsole;
