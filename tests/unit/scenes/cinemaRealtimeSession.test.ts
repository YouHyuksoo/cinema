import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { JarvisRealtimeSession } from '@/cinema/jarvisRealtimeSession';
const startup = vi.hoisted(() => ({ stop: vi.fn(), finished: Promise.resolve() }));
vi.mock('@/cinema/jarvisStartupSound', () => ({ JARVIS_STARTUP_MESSAGE: 'HATCHERY initializing.', playJarvisStartupSound: () => startup }));
const stopTrack = vi.fn();
const audioTrack = { stop: stopTrack, enabled: true, addEventListener: vi.fn() };
const stream = { getTracks: () => [audioTrack], getAudioTracks: () => [audioTrack] };
const media = vi.fn(async () => stream);
const channel = { readyState: 'open', send: vi.fn(), close: vi.fn(), onopen: null as null | (() => void), onmessage: null as null | ((e: { data: string }) => void), onclose: null };
const peer = { addTrack: vi.fn(), createDataChannel: () => channel, createOffer: async () => ({ sdp: 'v=0\r\nm=audio' }),
  setLocalDescription: vi.fn(), setRemoteDescription: vi.fn(), close: vi.fn(), ontrack: null, onconnectionstatechange: null, connectionState: 'new' };
const callbacks = () => ({ phase: vi.fn(), message: vi.fn(), transcript: vi.fn(), analyser: vi.fn(), error: vi.fn(), chapter: vi.fn(), ended: vi.fn(), connection: vi.fn() });
type ToolCall = { type: string; name: string; call_id: string; arguments: string };
const control = (call_id: string, key: string, value: string): ToolCall => ({
  type: 'function_call', name: 'control_screen', call_id, arguments: JSON.stringify({ action: 'set', key, value }),
});
const toolResponse = (...output: ToolCall[]) => ({ type: 'response.done', response: { status: 'completed', output } });
async function deliver(event: unknown) {
  channel.onmessage?.({ data: JSON.stringify(event) });
  await vi.advanceTimersByTimeAsync(0);
}
function toolOutput(callId: string) {
  const message = channel.send.mock.calls.map(([json]) => JSON.parse(json)).find(event => event.item?.call_id === callId);
  return JSON.parse(message.item.output);
}
beforeEach(() => {
  vi.clearAllMocks(); vi.useFakeTimers(); media.mockResolvedValue(stream);
  startup.finished = Promise.resolve(); audioTrack.enabled = true;
  peer.connectionState = 'new';
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: media } });
  vi.stubGlobal('RTCPeerConnection', class { constructor() { return peer; } });
  vi.stubGlobal('Audio', class { autoplay = true; srcObject = null; pause() {} play() { return Promise.resolve(); } });
  vi.stubGlobal('AudioContext', class { destination = {}; resume = async () => {}; close = async () => {};
    createAnalyser = () => ({ fftSize: 0, connect() {}, disconnect() {} });
    createMediaStreamSource = () => ({ connect() {}, disconnect() {} }); });
  vi.stubGlobal('fetch', vi.fn(async () => new Response('v=0\r\nanswer')));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
describe('Realtime lifecycle', () => {
  it('reports a live connection only after the channel opens and clears it on stop', async () => {
    const cb = callbacks(), session = new JarvisRealtimeSession(cb);
    await session.start('cedar');
    expect(cb.connection).not.toHaveBeenCalledWith(true);
    channel.onopen?.(); await Promise.resolve();
    expect(cb.connection).toHaveBeenLastCalledWith(true);
    session.stop();
    expect(cb.connection).toHaveBeenLastCalledWith(false);
  });
  it('clears connection status during a network interruption and restores it on reconnect', async () => {
    const cb = callbacks(), session = new JarvisRealtimeSession(cb);
    await session.start('cedar'); channel.onopen?.(); await Promise.resolve();
    peer.connectionState = 'disconnected';
    (peer.onconnectionstatechange as (() => void) | null)?.();
    expect(cb.connection).toHaveBeenLastCalledWith(false);
    peer.connectionState = 'connected';
    (peer.onconnectionstatechange as (() => void) | null)?.();
    expect(cb.connection).toHaveBeenLastCalledWith(true);
    session.stop();
  });
  it('waits for the startup sound, announces once, and opens the microphone only after playback', async () => {
    let finish!: () => void;
    startup.finished = new Promise(resolve => { finish = resolve; });
    const session = new JarvisRealtimeSession(callbacks()); await session.start('cedar');
    channel.onopen?.(); channel.onopen?.();
    expect(channel.send).not.toHaveBeenCalled(); expect(audioTrack.enabled).toBe(false);
    finish(); await Promise.resolve();
    const events = channel.send.mock.calls.map(([value]) => JSON.parse(value));
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: 'response.create', response: { tool_choice: 'none', instructions: expect.stringContaining('HATCHERY initializing.') } });
    channel.onmessage?.({ data: JSON.stringify({ type: 'response.done', response: { status: 'completed' } }) });
    expect(audioTrack.enabled).toBe(false);
    channel.onmessage?.({ data: JSON.stringify({ type: 'output_audio_buffer.stopped' }) });
    expect(audioTrack.enabled).toBe(true); session.stop();
  });
  it('cancels startup audio and does not send a late greeting after stop', async () => {
    let finish!: () => void;
    startup.finished = new Promise(resolve => { finish = resolve; });
    const session = new JarvisRealtimeSession(callbacks()); await session.start('cedar');
    channel.onopen?.(); session.stop(); finish(); await Promise.resolve();
    expect(startup.stop).toHaveBeenCalledOnce(); expect(channel.send).not.toHaveBeenCalled();
  });
  it('does not access media until start and releases media, peer and channel on stop', async () => {
    const session = new JarvisRealtimeSession(callbacks());
    expect(media).not.toHaveBeenCalled();
    await session.start('cedar'); session.stop(); session.stop();
    expect(stopTrack).toHaveBeenCalledOnce(); expect(peer.close).toHaveBeenCalledOnce(); expect(channel.close).toHaveBeenCalledOnce();
  });
  it('stops media granted after the session was cancelled without contacting OpenAI', async () => {
    let grant!: (s: typeof stream) => void;
    media.mockImplementationOnce(() => new Promise(resolve => { grant = resolve; }));
    const session = new JarvisRealtimeSession(callbacks());
    const pending = session.start('cedar'); await Promise.resolve(); session.stop(); grant(stream); await pending;
    expect(stopTrack).toHaveBeenCalledOnce(); expect(fetch).not.toHaveBeenCalled();
  });
  it('executes the requested scene and keeps the microphone connected through acknowledgement', async () => {
    const screen = vi.fn(async () => ({ ok: true, message: '열림' }));
    const session = new JarvisRealtimeSession({ ...callbacks(), screen }); await session.start('cedar');
    await deliver(toolResponse(control('c1', 'scene', 'spc')));
    expect(screen).toHaveBeenCalledExactlyOnceWith({ action: 'set', key: 'scene', value: 'spc' });
    await deliver({ type: 'output_audio_buffer.started', response_id: 'ack' });
    await deliver({ type: 'output_audio_buffer.stopped', response_id: 'ack' });
    expect(screen).toHaveBeenCalledOnce();
    expect(stopTrack).not.toHaveBeenCalled();
    session.stop(); expect(stopTrack).toHaveBeenCalledOnce();
  });
  it('does not repeat a scene action when the microphone picks up its acknowledgement', async () => {
    const screen = vi.fn(async () => ({ ok: true, message: '열림' }));
    const session = new JarvisRealtimeSession({ ...callbacks(), screen }); await session.start('cedar');
    await deliver(toolResponse(control('c1', 'scene', 'wave')));
    await deliver({ type: 'output_audio_buffer.started', response_id: 'ack-wave' });
    await deliver({ type: 'input_audio_buffer.speech_started' });
    await deliver({ type: 'output_audio_buffer.stopped', response_id: 'ack-wave' });
    expect(screen).toHaveBeenCalledExactlyOnceWith({ action: 'set', key: 'scene', value: 'wave' });
    session.stop();
  });
  it('opens the transcribed scene once even when the model repeats the command', async () => {
    const screen = vi.fn(async () => ({ ok: true, message: '열림' }));
    const session = new JarvisRealtimeSession({ ...callbacks(), screen }); await session.start('cedar');
    await deliver({ type: 'conversation.item.input_audio_transcription.completed', item_id: 'u1', transcript: '온습도 화면으로 전환해' });
    expect(screen).toHaveBeenCalledExactlyOnceWith({ action: 'set', key: 'scene', value: 'wave' });
    await deliver(toolResponse(control('same', 'scene', 'wave')));
    expect(screen).toHaveBeenCalledOnce();
    session.stop();
  });
  it('executes spoken main and settings menu commands without waiting for a model tool call', async () => {
    const screen = vi.fn(async () => ({ ok: true, message: '적용 완료' }));
    const session = new JarvisRealtimeSession({ ...callbacks(), screen }); await session.start('cedar');
    channel.onmessage?.({ data: JSON.stringify({ type: 'conversation.item.input_audio_transcription.completed', item_id: 'u1', transcript: '메인 메뉴로 가' }) });
    await Promise.resolve(); await Promise.resolve();
    expect(screen).toHaveBeenCalledWith({ action: 'set', key: 'home', value: 'true' });
    channel.onmessage?.({ data: JSON.stringify({ type: 'conversation.item.input_audio_transcription.completed', item_id: 'u2', transcript: '연출 설정 열어줘' }) });
    await Promise.resolve(); await Promise.resolve();
    expect(screen).toHaveBeenCalledWith({ action: 'set', key: 'settings', value: 'true' });
    session.stop();
  });
  it('does not execute the same screen action again when the model repeats the locally handled command', async () => {
    const screen = vi.fn(async () => ({ ok: true, message: '적용 완료' }));
    const session = new JarvisRealtimeSession({ ...callbacks(), screen }); await session.start('cedar');
    channel.onmessage?.({ data: JSON.stringify({ type: 'conversation.item.input_audio_transcription.completed', item_id: 'u1', transcript: '연출 설정 열어줘' }) });
    await Promise.resolve(); await Promise.resolve();
    channel.onmessage?.({ data: JSON.stringify({ type: 'response.done', response: { status: 'completed', output: [
      { type: 'function_call', name: 'control_screen', call_id: 'same-1', arguments: JSON.stringify({ action: 'set', key: 'settings', value: 'true' }) },
    ] } }) });
    await Promise.resolve(); await Promise.resolve();
    expect(screen).toHaveBeenCalledExactlyOnceWith({ action: 'set', key: 'settings', value: 'true' });
    session.stop();
  });
  it('rejects the retired open_scene tool even after its spoken preamble ends', async () => {
    const cb = callbacks(), screen = vi.fn();
    const session = new JarvisRealtimeSession({ ...cb, screen }); await session.start('cedar');
    await deliver({ type: 'output_audio_buffer.started', response_id: 'preamble' });
    await deliver(toolResponse({ ...control('old', 'scene', 'spc'), name: 'open_scene' }));
    await deliver({ type: 'output_audio_buffer.stopped', response_id: 'preamble' });
    expect(toolOutput('old')).toEqual({ ok: false, message: '지원하지 않는 도구입니다.' });
    expect(screen).not.toHaveBeenCalled(); expect(cb.chapter).not.toHaveBeenCalled(); session.stop();
  });
  it.each([undefined, 'pcb', 'car', 'invalid'])('validates machine subject %s before navigating', async subject => {
    const screen = vi.fn(async () => ({ ok: true, message: '완료' }));
    const session = new JarvisRealtimeSession({ ...callbacks(), screen }); await session.start('cedar');
    const calls = subject === undefined ? [] : [control('subject', 'machine', subject)];
    await deliver(toolResponse(...calls, control('open', 'scene', 'machine')));
    if (subject === 'invalid') {
      expect(screen).not.toHaveBeenCalled();
      expect(toolOutput('subject').ok).toBe(false);
      expect(toolOutput('open').ok).toBe(false);
    } else {
      expect(screen.mock.calls).toEqual([
        ...(subject ? [[{ action: 'set', key: 'machine', value: subject }]] : []),
        [{ action: 'set', key: 'scene', value: 'machine' }],
      ]);
    }
    session.stop();
  });
  it('manual interruption cancels the response and clears buffered sound', async () => {
    const session = new JarvisRealtimeSession(callbacks()); await session.start('cedar');
    channel.onmessage?.({ data: JSON.stringify({ type: 'response.created', response: { id: 'r1' } }) });
    session.interrupt();
    const events = channel.send.mock.calls.map(([value]) => JSON.parse(value));
    expect(events).toContainEqual({ type: 'response.cancel' });
    expect(events).toContainEqual({ type: 'output_audio_buffer.clear' });
    session.stop();
  });
});

describe('Realtime value commands', () => {
  it('waits for screen execution and gives its failure back to the voice model', async () => {
    const screen = vi.fn(async () => ({ ok: false, message: '권한 거절' }));
    const session = new JarvisRealtimeSession({ ...callbacks(), screen }); await session.start('cedar');
    channel.onmessage?.({ data: JSON.stringify({ type: 'response.done', response: { status: 'completed', output: [
      { type: 'function_call', name: 'control_screen', call_id: 'screen-1', arguments: JSON.stringify({ action: 'set', key: 'playing', value: 'true' }) },
    ] } }) });
    await Promise.resolve(); await Promise.resolve();
    expect(screen).toHaveBeenCalledExactlyOnceWith({ action: 'set', key: 'playing', value: 'true' });
    const sent = channel.send.mock.calls.map(([value]) => JSON.parse(value));
    const output = sent.find(message => message.item?.call_id === 'screen-1');
    expect(JSON.parse(output.item.output)).toEqual({ ok: false, message: '권한 거절' });
    expect(sent.at(-1).type).toBe('response.create');
    session.stop();
  });
  it('delegates analysis with the actual transcript without changing live data', async () => {
    const analyze = vi.fn(async () => '분석 결과'), patch = vi.fn();
    const session = new JarvisRealtimeSession({ ...callbacks(), analyze, patch }); await session.start('cedar');
    await deliver({ type: 'conversation.item.input_audio_transcription.completed', transcript: '지표의 원인을 설명해 줘' });
    await deliver(toolResponse({ type: 'function_call', name: 'delegate_analysis', call_id: 'v1', arguments: '{"transcript":"다른 내용"}' }));
    expect(analyze).toHaveBeenCalledExactlyOnceWith('지표의 원인을 설명해 줘');
    expect(toolOutput('v1')).toEqual({ reply: '분석 결과' });
    expect(patch).not.toHaveBeenCalled(); expect(stopTrack).not.toHaveBeenCalled();
    session.stop();
  });
  it('rejects direct value mutation from the voice model without touching the store', async () => {
    const patch = vi.fn(), session = new JarvisRealtimeSession({ ...callbacks(), patch }); await session.start('cedar');
    await deliver(toolResponse({ type: 'function_call', name: 'set_scene_object_values', call_id: 'v1',
      arguments: JSON.stringify({ scene: 'bars', objects: [{ id: 'M01-loss-rate', field: 'value', value: .4 }] }) }));
    expect(patch).not.toHaveBeenCalled();
    expect(toolOutput('v1')).toEqual({ ok: false, message: '지원하지 않는 도구입니다.' });
    session.stop();
  });
});
