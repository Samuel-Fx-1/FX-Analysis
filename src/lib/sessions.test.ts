import { describe, expect, it } from 'vitest';
import { sessionStates, zonedTime } from './sessions';

describe('zonedTime', () => {
  it('reads the wall clock in a named zone', () => {
    // 08:00 UTC in June is 09:00 in London (BST) and 17:00 in Tokyo.
    const date = new Date('2025-06-25T08:00:00Z');
    expect(zonedTime(date, 'Europe/London')).toEqual({ hour: 9, minute: 0, label: '09:00' });
    expect(zonedTime(date, 'Asia/Tokyo')).toEqual({ hour: 17, minute: 0, label: '17:00' });
  });

  it('handles standard time in winter', () => {
    const date = new Date('2025-01-15T12:00:00Z');
    expect(zonedTime(date, 'Europe/London')).toEqual({ hour: 12, minute: 0, label: '12:00' });
  });
});

describe('sessionStates', () => {
  it('marks overlapping sessions and the London kill zone', () => {
    const states = sessionStates(new Date('2025-06-25T08:00:00Z'));
    const london = states.find((session) => session.id === 'london');
    const tokyo = states.find((session) => session.id === 'tokyo');
    const newYork = states.find((session) => session.id === 'new-york');

    expect(london?.active).toBe(true);
    expect(london?.killZoneActive).toBe(true);
    expect(tokyo?.active).toBe(true);
    expect(newYork?.active).toBe(false);
  });

  it('closes London and New York outside their local hours', () => {
    // 02:00 UTC in January is 02:00 in London and 21:00 (previous day) in New York.
    const states = sessionStates(new Date('2025-01-15T02:00:00Z'));
    const london = states.find((session) => session.id === 'london');
    const newYork = states.find((session) => session.id === 'new-york');

    expect(london?.active).toBe(false);
    expect(london?.killZoneActive).toBe(false);
    expect(newYork?.active).toBe(false);
    expect(newYork?.killZoneActive).toBe(false);
  });

  it('opens New York and its kill zone in the afternoon UTC', () => {
    // 19:00 UTC in January is 14:00 in New York, inside the 13:00–16:00 kill zone.
    const newYork = sessionStates(new Date('2025-01-15T19:00:00Z')).find((session) => session.id === 'new-york');
    expect(newYork?.active).toBe(true);
    expect(newYork?.killZoneActive).toBe(true);
  });
});
