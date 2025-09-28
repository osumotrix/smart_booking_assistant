// Fix: Removed non-exported `LiveSession` type as it is not available in the public API.
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';

import ChatBubble from './components/ChatBubble';
import Header from './components/Header';
import MicButton from './components/MicButton';
import { createBlob, decode, decodeAudioData } from './services/geminiService';
import { ConnectionState, Message, MessageType, Sender, GroundingChunk } from './types';

const App: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([
        {
            id: uuidv4(),
            sender: Sender.System,
            type: MessageType.Text,
            content: "Press the mic to start your conversation.",
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
    ]);
    const [connectionState, setConnectionState] = useState<ConnectionState>(ConnectionState.Idle);

    // Fix: Changed `LiveSession` to `any` because `LiveSession` is not an exported type.
    const sessionPromiseRef = useRef<Promise<any> | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const outputSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    const nextStartTimeRef = useRef<number>(0);
    const inputTranscriptionRef = useRef<string>('');
    const outputTranscriptionRef = useRef<string>('');
    const chatContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [messages]);

    const addMessage = (sender: Sender, type: MessageType, content: any) => {
        setMessages(prev => [...prev, {
            id: uuidv4(),
            sender,
            type,
            content,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }]);
    };
    
    const updateLastMessage = (updateFn: (content: string) => string, sender: Sender) => {
        setMessages(prev => {
            const newMessages = [...prev];
            // Fix: Replaced `findLastIndex` with a manual loop for wider browser compatibility.
            let lastMessageIndex = -1;
            for (let i = newMessages.length - 1; i >= 0; i--) {
                if (newMessages[i].sender === sender && newMessages[i].type === MessageType.Text) {
                    lastMessageIndex = i;
                    break;
                }
            }
            if (lastMessageIndex !== -1) {
                newMessages[lastMessageIndex] = {
                    ...newMessages[lastMessageIndex],
                    content: updateFn(newMessages[lastMessageIndex].content as string),
                };
                return newMessages;
            }
            return prev;
        });
    };

    const cleanupAudio = useCallback(() => {
        mediaStreamSourceRef.current?.disconnect();
        scriptProcessorRef.current?.disconnect();
        inputAudioContextRef.current?.close().catch(console.error);
        outputAudioContextRef.current?.close().catch(console.error);

        mediaStreamSourceRef.current = null;
        scriptProcessorRef.current = null;
        inputAudioContextRef.current = null;
        outputAudioContextRef.current = null;
        outputSourcesRef.current.forEach(source => source.stop());
        outputSourcesRef.current.clear();
        nextStartTimeRef.current = 0;
    }, []);

    const disconnect = useCallback(async () => {
        setConnectionState(ConnectionState.Disconnecting);
        try {
            if (sessionPromiseRef.current) {
                const session = await sessionPromiseRef.current;
                session.close();
            }
        } catch (error) {
            console.error('Error during disconnection:', error);
            addMessage(Sender.System, MessageType.Error, "Error closing the session.");
        } finally {
            cleanupAudio();
            sessionPromiseRef.current = null;
            setConnectionState(ConnectionState.Idle);
            addMessage(Sender.System, MessageType.Text, "Session ended. Press the mic to talk again.");
        }
    }, [addMessage, cleanupAudio]);

    const connect = useCallback(async () => {
        setConnectionState(ConnectionState.Connecting);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        setConnectionState(ConnectionState.Connected);
                        addMessage(Sender.System, MessageType.Text, "Connection established. You can start talking.");

                        inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
                        outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
                        
                        mediaStreamSourceRef.current = inputAudioContextRef.current.createMediaStreamSource(stream);
                        scriptProcessorRef.current = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
                        
                        scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const pcmBlob = createBlob(inputData);
                            sessionPromiseRef.current?.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };

                        mediaStreamSourceRef.current.connect(scriptProcessorRef.current);
                        scriptProcessorRef.current.connect(inputAudioContextRef.current.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                       if (message.serverContent?.inputTranscription) {
                           const text = message.serverContent.inputTranscription.text;
                           if (!inputTranscriptionRef.current) {
                               addMessage(Sender.User, MessageType.Text, text);
                           } else {
                               updateLastMessage(() => inputTranscriptionRef.current + text, Sender.User);
                           }
                           inputTranscriptionRef.current += text;
                       }

                       if (message.serverContent?.outputTranscription) {
                           const text = message.serverContent.outputTranscription.text;
                           if (!outputTranscriptionRef.current) {
                               addMessage(Sender.Assistant, MessageType.Text, text);
                           } else {
                               updateLastMessage(() => outputTranscriptionRef.current + text, Sender.Assistant);
                           }
                           outputTranscriptionRef.current += text;
                       }

                       const groundingChunks = message.serverContent?.groundingMetadata?.groundingChunks;
                       if (groundingChunks && Array.isArray(groundingChunks) && groundingChunks.length > 0) {
                           const uniqueChunks: GroundingChunk[] = [];
                           const seenUris = new Set<string>();
                           
                           for (const chunk of groundingChunks) {
                               if (chunk.web && chunk.web.uri && !seenUris.has(chunk.web.uri)) {
                                   uniqueChunks.push(chunk as GroundingChunk);
                                   seenUris.add(chunk.web.uri);
                               }
                           }
                           
                           if (uniqueChunks.length > 0) {
                               addMessage(Sender.System, MessageType.SearchResult, uniqueChunks);
                           }
                       }

                       const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                       if (audioData && outputAudioContextRef.current) {
                           const audioBuffer = await decodeAudioData(decode(audioData), outputAudioContextRef.current, 24000, 1);
                           nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContextRef.current.currentTime);
                           const source = outputAudioContextRef.current.createBufferSource();
                           source.buffer = audioBuffer;
                           source.connect(outputAudioContextRef.current.destination);
                           source.onended = () => outputSourcesRef.current.delete(source);
                           source.start(nextStartTimeRef.current);
                           nextStartTimeRef.current += audioBuffer.duration;
                           outputSourcesRef.current.add(source);
                       }
                       
                       if (message.serverContent?.turnComplete) {
                           inputTranscriptionRef.current = '';
                           outputTranscriptionRef.current = '';
                       }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Session error:', e);
                        addMessage(Sender.System, MessageType.Error, `An error occurred: ${e.message}`);
                        setConnectionState(ConnectionState.Error);
                        cleanupAudio();
                    },
                    onclose: () => {
                        stream.getTracks().forEach(track => track.stop());
                        if (connectionState !== ConnectionState.Disconnecting) {
                            cleanupAudio();
                            setConnectionState(ConnectionState.Idle);
                            addMessage(Sender.System, MessageType.Text, "Session closed unexpectedly.");
                        }
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                    tools: [{ googleSearch: {} }],
                    systemInstruction: "You are a friendly and helpful voice assistant. Be conversational and concise.",
                },
            });
        } catch (error) {
            console.error('Failed to start session:', error);
            addMessage(Sender.System, MessageType.Error, `Failed to start session. Please check microphone permissions.`);
            setConnectionState(ConnectionState.Error);
        }
    }, [addMessage, cleanupAudio, connectionState]);
    
    const handleMicClick = useCallback(() => {
        if (connectionState === ConnectionState.Idle || connectionState === ConnectionState.Error) {
            connect();
        } else if (connectionState === ConnectionState.Connected) {
            disconnect();
        }
    }, [connectionState, connect, disconnect]);

    return (
        <div className="bg-[#0b141a] h-screen w-screen flex flex-col font-sans">
            <Header connectionState={connectionState} />
            <main
                ref={chatContainerRef}
                className="flex-1 overflow-y-auto p-4 bg-cover bg-center"
                style={{ backgroundImage: "url('https://picsum.photos/seed/whatsappbg/1920/1080')" }}
            >
                <div className="flex flex-col space-y-2">
                    {messages.map((msg) => <ChatBubble key={msg.id} message={msg} />)}
                </div>
            </main>
            <MicButton connectionState={connectionState} onClick={handleMicClick} />
        </div>
    );
};

export default App;
