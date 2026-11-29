import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveJarvisCommand, jarvisOverview } from '@/cinema/jarvisCommands';
import { GET, POST } from '@/app/api/cinema/assistant/route';
import { jarvisMainData } from '@/cinema/jarvisMainData';
import type { FilmId } from '@/cinema/filmProgram';

afterEach(() => vi.unstubAllEnvs());

describe('Jarvis main commands and local endpoint', () => {
  it('summarizes production, process, quality and power while keeping temperature queries specific', () => {
    const overview = jarvisOverview();
    expect(overview.normal).toBe(8);
    expect(overview.outside.map(z => z.id)).toEqual(['ZONE 06', 'ZONE 08']);
    const reply = resolveJarvisCommand('현장 요약')!;
    expect(reply.reply).toContain(String(jarvisMainData.energy.production.value));
    expect(reply.reply).toContain(String(jarvisMainData.energy.power.value));
    expect(reply.reply).toContain('공정 병목');
    expect(reply.reply).toContain('SPC');
    expect(reply.reply).toContain('상세 화면');
    expect(reply.reply).not.toContain('상세 연출');
    expect(resolveJarvisCommand('온습도 요약')?.reply).toContain(overview.temperature.toFixed(1));
    expect(resolveJarvisCommand('온습도 요약')?.reply).toContain(overview.humidity.toFixed(1));
    expect(reply.reply).toContain('시연');
    expect(resolveJarvisCommand('오늘 현장 상태 알려줘')?.reply).toBe(reply.reply);
  });
  it('answers all ten zones without prefix-matching zone 10 as zone 1', () => {
    for (let n = 1; n <= 10; n++) {
      const zone = jarvisOverview().zones[n - 1];
      expect(resolveJarvisCommand('ZONE ' + n + ' 알려줘')?.reply).toContain(zone.name);
      expect(resolveJarvisCommand('존 ' + n + ' 온습도')?.reply).toContain(String(zone.temperature));
    }
    expect(resolveJarvisCommand('ZONE 100 알려줘')).toBeNull();
    expect(resolveJarvisCommand('6번 구역 알려줘')?.reply).toContain('29.4');
  });
  it('returns explicit menu actions only for requests to open supported scenes', () => {
    expect(resolveJarvisCommand('SPC 분석 보여줘')?.chapter).toBe('spc');
    expect(resolveJarvisCommand('에스 피 씨 분석 보여줘')?.chapter).toBe('spc');
    expect(resolveJarvisCommand('온습도 보여줘')?.chapter).toBe('wave');
    expect(resolveJarvisCommand('바이저 평면 열어줘')?.chapter).toBe('visorPan');
    expect(resolveJarvisCommand('온습도 알려줘')?.chapter).toBeUndefined();
    expect(resolveJarvisCommand('모든 설비 정지해')).toBeNull();
  });
  it('describes opened content as a screen or monitoring view without saying production', () => {
    expect(resolveJarvisCommand('SPC 분석 보여줘')?.reply).toBe('SPC 분석 화면을 엽니다.');
    expect(resolveJarvisCommand('온습도 보여줘')?.reply).toBe('온습도 모니터링을 엽니다.');
    expect(resolveJarvisCommand('CCTV 보여줘')?.reply).toBe('CCTV 모니터링을 엽니다.');
    expect(resolveJarvisCommand('PCB 불량 보여줘')?.reply).toBe('PCB 불량 분석 화면을 엽니다.');
    for (const command of ['SPC 분석 보여줘', '온습도 보여줘', 'CCTV 보여줘', 'PCB 불량 보여줘']) {
      expect(resolveJarvisCommand(command)?.reply).not.toContain('연출');
    }
  });
  it('maps every visible scene-menu name without relying on the AI model', () => {
    const menus: [string, FilmId][] = [
      ['온습도', 'wave'], ['기어', 'gears'], ['설비 스캔', 'scan'], ['지표', 'unfold'], ['변화 추적', 'trace'],
      ['정보창', 'console'], ['바이저 3D', 'visor'], ['바이저 평면', 'visorPan'], ['막대', 'bars'], ['파이', 'pie'],
      ['코너', 'corners'], ['PCB 검사', 'machine'], ['공정망', 'network'], ['에너지', 'energy'], ['내부 검사', 'product'],
      ['SPC', 'spc'], ['CCTV', 'cctv'],
    ];
    for (const [name, chapter] of menus) expect(resolveJarvisCommand(`${name} 화면으로 이동해`), name).toMatchObject({ chapter });
  });
  it('does not swallow free AI questions just because they address HATCHERY', () => {
    expect(resolveJarvisCommand('HATCHERY, 생산성을 어떻게 개선할까?')).toBeNull();
    expect(resolveJarvisCommand('HATCHERY')).toMatchObject({ source: 'local' });
  });
  it.each(['HATCHERY', 'hatchery', '헤처리', '해처리', '해쳐리', '자비스'])('introduces HATCHERY when addressed as %s', name => {
    expect(resolveJarvisCommand(name)).toMatchObject({ source: 'local', reply: expect.stringContaining('HATCHERY입니다.') });
    expect(resolveJarvisCommand(name)?.reply).not.toContain('연출');
    expect(resolveJarvisCommand(`${name}, 생산성을 어떻게 개선할까?`)).toBeNull();
  });
  it('keeps AI unconnected and handles unknown questions honestly without external calls', async () => {
    vi.stubEnv('HATCHERY_CONFIG_PATH', 'tests/fixtures/absent-cinema-config.json');
    vi.stubEnv('OPENAI_API_KEY', '');
    expect(await GET().json()).toMatchObject({ aiConfigured: false });
    const response = await POST(new Request('http://localhost:3000/api/cinema/assistant', {
      method: 'POST', body: JSON.stringify({ message: '일반 지식 질문' }) }));
    expect(await response.json()).toMatchObject({ source: 'unavailable' });
  });
  it('validates origin, malformed payloads and request size', async () => {
    for (const body of ['invalid', '{}', '{"message":""}', JSON.stringify({ message: 'a'.repeat(1201) })]) {
      expect((await POST(new Request('http://localhost:3000/api/cinema/assistant', { method: 'POST', body }))).status).toBe(400);
    }
    expect((await POST(new Request('http://localhost:3000/api/cinema/assistant', { method: 'POST',
      body: 'a'.repeat(48001) }))).status).toBe(413);
    expect((await POST(new Request('http://localhost:3000/api/cinema/assistant', { method: 'POST',
      headers: { origin: 'https://unrelated.example' }, body: '{"message":"안녕"}' }))).status).toBe(403);
  });
});
