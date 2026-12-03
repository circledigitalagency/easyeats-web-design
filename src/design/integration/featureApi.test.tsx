import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { defineFeatureApi, missingApis, isLive } from './featureApi';
import ApiNeeded from './ApiNeeded';

interface Demo {
  list(): Promise<string[]>;
  save(): Promise<void>;
}
const mock: Demo = { list: async () => ['mock'], save: async () => undefined };
const needs = {
  list: { method: 'GET', path: '/api/demo', purpose: 'List demo items' },
  save: { method: 'POST', path: '/api/demo', purpose: 'Save a demo item' },
} as const;

describe('defineFeatureApi', () => {
  it('uses the mock and lists every method as missing when nothing is live', async () => {
    const api = defineFeatureApi<Demo>('t1', 'Demo', mock, needs);
    expect(await api.list()).toEqual(['mock']);
    expect(missingApis('t1').map((m) => m.key)).toEqual(['list', 'save']);
  });

  it('uses a live method and stops listing it', async () => {
    const api = defineFeatureApi<Demo>('t2', 'Demo', mock, needs, { list: async () => ['live'] });
    expect(await api.list()).toEqual(['live']);
    expect(isLive('t2', 'list')).toBe(true);
    expect(missingApis('t2').map((m) => m.key)).toEqual(['save']);
  });
});

describe('<ApiNeeded>', () => {
  it('shows the tag while methods are missing', () => {
    defineFeatureApi<Demo>('t3', 'Demo', mock, needs);
    render(<ApiNeeded feature="t3"><p>content</p></ApiNeeded>);
    expect(screen.getByText('content')).toBeTruthy();
    expect(screen.getByText(/API needed/)).toBeTruthy();
  });

  it('disappears once every method is live', () => {
    defineFeatureApi<Demo>('t4', 'Demo', mock, needs, { list: async () => [], save: async () => undefined });
    render(<ApiNeeded feature="t4"><p>content</p></ApiNeeded>);
    expect(screen.getByText('content')).toBeTruthy();
    expect(screen.queryByText(/API needed/)).toBeNull();
  });
});
