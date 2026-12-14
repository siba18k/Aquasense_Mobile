import { evaluateReading, PARAMETER_UNITS, CAMPUS_LABELS } from '@/utils/sans241';

describe('SANS 241:2015 evaluateReading', () => {
  test('classifies nominal compliant reading as SAFE with no issues', () => {
    const result = evaluateReading({
      ph: 7.2,
      tds: 320,
      turbidity: 0.8,
      temperature: 21.5,
    });

    expect(result.status).toBe('SAFE');
    expect(result.issues).toEqual([]);
  });

  test('treats exact SAFE threshold boundaries as inclusive', () => {
    expect(
      evaluateReading({ ph: 5.0, tds: 1200, turbidity: 5.0, temperature: 5.0 }).status
    ).toBe('SAFE');
    expect(
      evaluateReading({ ph: 9.7, tds: 0, turbidity: 0, temperature: 25.0 }).status
    ).toBe('SAFE');
  });

  test.each([
    ['low pH caution', { ph: 4.43, tds: 200, turbidity: 1.0, temperature: 20.0 }, ['pH']],
    ['high pH caution', { ph: 10.2, tds: 200, turbidity: 1.0, temperature: 20.0 }, ['pH']],
    ['elevated TDS caution', { ph: 7.0, tds: 1500, turbidity: 1.0, temperature: 20.0 }, ['TDS']],
    ['elevated turbidity caution', { ph: 7.0, tds: 200, turbidity: 7.5, temperature: 20.0 }, ['Turbidity']],
    ['low temperature caution', { ph: 7.0, tds: 200, turbidity: 1.0, temperature: 4.5 }, ['Temperature']],
    ['high temperature caution', { ph: 7.0, tds: 200, turbidity: 1.0, temperature: 29.3 }, ['Temperature']],
  ])('classifies %s as CAUTION', (_label, reading, expectedIssues) => {
    const result = evaluateReading(reading);
    expect(result.status).toBe('CAUTION');
    expect(result.issues).toEqual(expectedIssues);
  });

  test('keeps exact UNSAFE boundary values in CAUTION until strictly exceeded', () => {
    expect(evaluateReading({ ph: 4.0, tds: 2400, turbidity: 10.0, temperature: 20.0 }).status).toBe('CAUTION');
    expect(evaluateReading({ ph: 11.0, tds: 2400, turbidity: 10.0, temperature: 20.0 }).status).toBe('CAUTION');
  });

  test.each([
    ['severely acidic pH', { ph: 3.9, tds: 200, turbidity: 1.0, temperature: 20.0 }, ['pH']],
    ['severely alkaline pH', { ph: 11.1, tds: 200, turbidity: 1.0, temperature: 20.0 }, ['pH']],
    ['severe TDS', { ph: 7.0, tds: 2401, turbidity: 1.0, temperature: 20.0 }, ['TDS']],
    ['severe turbidity', { ph: 7.0, tds: 200, turbidity: 10.1, temperature: 20.0 }, ['Turbidity']],
  ])('classifies %s as UNSAFE', (_label, reading, expectedIssues) => {
    const result = evaluateReading(reading);
    expect(result.status).toBe('UNSAFE');
    expect(result.issues).toEqual(expectedIssues);
  });

  test('reports all simultaneously breached parameters', () => {
    const result = evaluateReading({
      ph: 3.5,
      tds: 2600,
      turbidity: 12.0,
      temperature: 30.5,
    });

    expect(result.status).toBe('UNSAFE');
    expect(result.issues).toEqual(['pH', 'TDS', 'Turbidity', 'Temperature']);
  });

  test('handles missing, null, or undefined fields safely without throwing', () => {
    expect(evaluateReading({}).status).toBe('SAFE');
    expect(
      evaluateReading({ ph: null, tds: undefined, turbidity: 0.5, temperature: null })
    ).toMatchObject({ status: 'SAFE', issues: [] });
  });
});

describe('SANS 241 metadata constants', () => {
  test('exposes units for all four monitored water quality parameters', () => {
    expect(Object.keys(PARAMETER_UNITS)).toEqual(['ph', 'tds', 'turbidity', 'temperature']);
    expect(PARAMETER_UNITS.tds.unit).toBe('mg/L');
    expect(PARAMETER_UNITS.turbidity.unit).toBe('NTU');
  });

  test('maps all four University of Johannesburg campuses', () => {
    expect(Object.keys(CAMPUS_LABELS)).toEqual(['UJ APK', 'UJ APB', 'UJ SWC', 'UJ DFC']);
  });
});
